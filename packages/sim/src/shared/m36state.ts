/**
 * M36b Stage 6 *The Price of Leverage* district systems state (plan
 * docs/superpowers/plans/2026-12-16-m36b-stage6-district-systems.md, decisions 1–11): the live
 * Stage 6 record (the M36a ledger, cargo, loads, pressure and robot record, written only by the
 * channels and holds that may write it), the bridge corridors, the district people, the carts,
 * the jammer, *Keep the Current* and the channel budget. A world whose room has no `district`
 * has no `m36` field and encodes exactly as before, so every replay keeps its hash (lesson P2).
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import { type S6Record, newS6Record, packS6Record } from '../objectives/s6ledger';
import { type CrewState, encodeCrew } from './m36crew';

/** A corridor group's phases (plan decision 1). Numbers are encoded; never renumber. */
export const CorridorPhase = {
  /** At its start: its hostiles have not come yet, or one stands in its zone. */
  Held: 0,
  Moving: 1,
  /** Stopped on the way: a hostile stepped into its zone. */
  Waiting: 2,
  /** At the end of its route (locked). */
  Safe: 3,
} as const;

/** A district person's modes (plan decision 11). Numbers are encoded; never renumber. */
export const PersonMode = {
  Stand: 0,
  Walk: 1,
  /** A technician waiting for the area to be safe. */
  Wait: 2,
  /** At the end of the route. */
  Done: 3,
} as const;

/** *Keep the Current* results (plan decision 5; S6 `optional` microgrid values). */
export const CurrentResult = { Open: 0, Stabilized: 1, IsolationUsed: 2 } as const;

/** M36 events for the Lab, captions and tests (the last one is kept). Never renumber. */
export const M36Event = {
  None: 0,
  CorridorMoving: 1,
  CorridorWaiting: 2,
  CorridorSafe: 3,
  /** A device channel started (a: device index, b: actor). */
  DeviceStart: 4,
  /** A device channel completed: one ledger step (a: device, b: asset). */
  DeviceDone: 5,
  /** The channeller is outside the tether or reeling: progress paused (a: device). */
  DevicePaused: 6,
  /** The channel ended: the channeller was downed (a: device). */
  DeviceEnded: 7,
  /** The override rig was broken: its channel ended (a: device). */
  RigBroken: 8,
  /** The jammer was broken: the markers are back. */
  JammerBroken: 9,
  /** The training actor holds a cargo group's firing position (a: cargo). */
  CargoPosition: 10,
  /** A Cargo Breach completed: the group is Damaged, one round spent (a: cargo). */
  CargoBreach: 11,
  /** A Cargo Breach was interrupted (a: cargo). */
  CargoInterrupted: 12,
  /** A cart moved (a: cart). */
  CartMoved: 13,
  /** A cart braked before a person, robot, equipment or a boundary (a: cart). */
  CartBraked: 14,
  /** A cart's door came off (a: cart, b: the door's item id). */
  CartDoor: 15,
  /** A cart was damaged: it is static cover now (a: cart). */
  CartDamaged: 16,
  /** *Keep the Current* step done (a: step 1–3). */
  StepDone: 17,
  /** The interruption team came on (during step 3). */
  Team: 18,
  Stabilized: 19,
  IsolationUsed: 20,
  /** The co-op budget gave a later channel its bounded extension after a down (a: channel). */
  Extension: 21,
  // --- M36c: the crew (a: slot or index, b: fighter id) ---
  /** A crew job was offered (a: JobKind, b: actor). */
  JobStart: 22,
  /** A load was picked up or resumed: the Striker carries it (a: load slot, b: carrier). */
  LoadCarried: 23,
  /** A carried load dropped at its fixed marker (a: load slot). */
  LoadDropped: 24,
  /** A load was secured in the extraction truck (a: load slot, b: carrier). */
  LoadVehicle: 25,
  /** The custody confirmation recovered every moved load. */
  LoadsRecovered: 26,
  /** A hero tried to take a load: heroes never carry one (a: load slot, b: hero). */
  LoadRefused: 27,
  /** The last hostile fell: the truck is immobilized. */
  TruckImmobilized: 28,
  /** The interior boundary refused a hero holding the heavy gun (b: hero). */
  GunRefused: 29,
  /** The heavy gun was surrendered at the disposal clamp (b: hero). */
  GunClamped: 30,
  /** Tieniu was requested at a station (a: station, b: hero). */
  StationRequested: 31,
  /** Tieniu's approach was disrupted (a: station, b: hostile). */
  StationDisrupted: 32,
  /** The cooldown ended: one retry is open (a: station). */
  StationRetry: 33,
  /** Tieniu's intervention is active (a: station). */
  StationActive: 34,
  /** The intervention ended (a: station). */
  StationConsumed: 35,
  /** A request was refused: busy, used, or held by the Breacher (a: station, b: hero). */
  StationRefused: 36,
  /** An evacuation area was cleared (a: area slot). */
  AreaCleared: 37,
  /** A hostile held a cleared area past its warning: the emergency reroute (a: area slot). */
  Reroute: 38,
  /** A civilian robot left its rack (a: robot slot, b: hero). */
  RobotReleased: 39,
  RobotSaved: 40,
  /** A hostile held a robot's route to its end: it stopped safely (a: robot slot). */
  RobotStopped: 41,
  /** Every Helping Hand: all three saved (the history alcove opens). */
  RobotsProtected: 42,
  RobotsLosses: 43,
  /** The courier placed the jammer (b: courier). */
  JammerPlaced: 44,
  /** The courier was captured and handed over the device: the Concourse lead (b: courier). */
  DeviceHandover: 45,
  /** The Recovery Specialist picked up a dropped firearm (a: item, b: specialist). */
  FirearmRecovered: 46,
  /** The Recovery Specialist restarted a broken rig (a: device, b: specialist). */
  RigRestarted: 47,
  /** The Breacher took a barrier or unused station (a: breach slot, b: Breacher). */
  BreachTaken: 48,
  /** The Breacher fell: the target is free again (a: breach slot). */
  BreachReleased: 49,
  /** A crew job's channel was interrupted (a: JobKind, b: target). */
  JobInterrupted: 50,
} as const;

export interface CorridorRec {
  x: number;
  z: number;
  /** Index of the route point it walks to next. */
  leg: number;
  phase: number;
  since: number;
}

export interface PersonRec {
  x: number;
  z: number;
  leg: number;
  mode: number;
  since: number;
  facing: number;
}

export interface CartRec {
  /** The hero pushing it (fighter id, 0 = none). */
  pusher: number;
  /** Braked before something this frame (drawn with the brake lights). */
  braked: boolean;
  /** The removable door is still on. */
  door: boolean;
  /** Damaged: static cover for the rest of the run (never repaired). */
  damaged: boolean;
}

export interface M36Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M36State {
  /** The live Stage 6 record (M36a): every write goes through its pure functions. */
  record: S6Record;
  corridors: CorridorRec[];
  people: PersonRec[];
  carts: CartRec[];
  /** The courier's jammer was placed (`yard_preparation_denied` false). */
  jammer: boolean;
  /** *Keep the Current*: the interruption team came on, and the result (CurrentResult). */
  team: boolean;
  result: number;
  /** Rounds the completed Cargo Breaches spent (one each). */
  shots: number;
  /** The co-op budget extension: the channel index and the frame it ends (-1: none). */
  extChannel: number;
  extUntil: number;
  /** The frame the last district channel's warning began (warning spacing). */
  lastWarn: number;
  log: M36Log;
  /** M36c: the crew systems (null: the room has no crew; nothing is encoded). */
  crew: CrewState | null;
}

export function newM36(): M36State {
  return {
    record: newS6Record(),
    corridors: [],
    people: [],
    carts: [],
    jammer: false,
    team: false,
    result: CurrentResult.Open,
    shots: 0,
    extChannel: -1,
    extUntil: 0,
    lastWarn: -100000,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
    crew: null,
  };
}

export function m36Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m36) world.m36.log = { kind, frame: world.frame, a, b };
}

/** Appends the M36 state to the canonical encoding (nothing when absent). */
export function encodeM36(w: ByteWriter, world: World): void {
  const s = world.m36;
  if (!s) return;
  w.u8(0xb6);
  const r = packS6Record(s.record);
  for (const list of [r.assets, r.optional, r.cargo, r.loads, r.robot]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(r.pressure);
  w.u32(s.corridors.length);
  for (const c of s.corridors) {
    for (const v of [c.x, c.z, c.leg, c.since]) w.i32(v);
    w.u8(c.phase);
  }
  w.u32(s.people.length);
  for (const p of s.people) {
    for (const v of [p.x, p.z, p.leg, p.since, p.facing]) w.i32(v);
    w.u8(p.mode);
  }
  w.u32(s.carts.length);
  for (const c of s.carts) {
    w.i32(c.pusher);
    w.u8((c.braked ? 1 : 0) | (c.door ? 2 : 0) | (c.damaged ? 4 : 0));
  }
  w.u8((s.jammer ? 1 : 0) | (s.team ? 2 : 0));
  w.u8(s.result);
  for (const v of [s.shots, s.extChannel, s.extUntil, s.lastWarn]) w.i32(v);
  w.u8(s.log.kind);
  for (const v of [s.log.frame, s.log.a, s.log.b]) w.i32(v);
  if (s.crew) encodeCrew(w, s.crew);
}
