/**
 * M22 mounted art: which cell of the Stage 2 mounted sheets (2x2 grids of rider and bike)
 * a hero rider, a Road Rider or Marek on his bike shows. Pure, so the choice is tested
 * without a renderer; the corridor's greybox bike is drawn only where no sheet exists.
 *
 * Hero sheets (per hero): `mount-ride` (cruise, steer up, steer down, brake),
 * `mount-attack` (Passing Palm wind-up and strike, kick wind-up and strike),
 * `mount-defense` (hop up, hop landing, lean, lean held), `mount-special` and
 * `mount-ultimate` (four steps each), `mount-stability` (low Stability, skid, dismounted,
 * rescue reach). Road Rider: `mount-ride` (ride, Brake-Fade, Cutoff Line, Breakaway),
 * `mount-attack` (Parallel Check and Passing Boot, wind-up and strike each),
 * `mount-stability` (brace, critical, safe crash, down). Marek: `mounted` (ride, aim,
 * arrival, cut-in) and `mounted-break` (critical, crash, dismounted twice).
 */
import { EnemyState, MountedSlot, RiderState } from '@ffp/sim';

export interface MountPick {
  sheet: string;
  cell: number;
}

/** Hero rider state the picker needs (a subset of the simulation's HeroRider). */
export interface HeroRideView {
  state: number;
  critical: boolean;
  /** Mounted slot of the running action (-1 none). */
  slot: number;
  /** Frames since the action began, and its whole length. */
  actionAge: number;
  actionLength: number;
  /** Signed lane change still to make (pixels; negative is up the screen). */
  steer: number;
  /** Below cruising speed (braking or slowed). */
  braking: boolean;
  /** M27: the simulation frame (the horse's stride). */
  frame?: number;
  /** 2026-11-18: the hero's horse-gallop sheet is loaded (four-frame canter loop). */
  gallop?: boolean;
  /** Frames since the state began. */
  stateAge: number;
}

const STEER_DEADZONE = 12;
/** Simulation frames per gallop cell: a 24-frame stride (0.4 s, the gallop sound's). */
const GALLOP_FRAMES = 6;

/**
 * The hero's mounted cell (null: dismounted at the corridor's end, drawn on foot). M27:
 * `horse` picks the Stage 3 horse sheets (`horse-*`: ride = walk, uphill trot, turn into
 * depth, halt; attack = wind-up, strike, kick wind-up, kick; defense = hop gather, jump,
 * lean, guard; special and ultimate four steps; stability = stumble, shy, standing beside
 * the horse, rescue reach), the same actions with horse timing.
 */
export function heroMountCell(hero: string, r: HeroRideView, horse = false): MountPick | null {
  const sheet = (k: string) => `hero.${hero}.sheet.${horse ? 'horse' : 'mount'}-${k}`;
  if (r.state === RiderState.Done || r.state === RiderState.Out) return null;
  if (r.state === RiderState.Crash) return { sheet: sheet('stability'), cell: 1 };
  if (r.state === RiderState.Downed) return { sheet: sheet('stability'), cell: 2 };
  if (r.state === RiderState.Action && r.slot >= 0) {
    const t = r.actionLength > 0 ? Math.min(0.999, r.actionAge / r.actionLength) : 0;
    const step = Math.floor(t * 4);
    switch (r.slot) {
      case MountedSlot.Neutral:
        if (horse) return { sheet: sheet('attack'), cell: t < 0.35 ? 0 : 1 };
        return { sheet: sheet('attack'), cell: t < 0.35 ? 1 : 0 };
      case MountedSlot.Directional:
        if (horse) return { sheet: sheet('attack'), cell: t < 0.35 ? 2 : 3 };
        return { sheet: sheet('attack'), cell: t < 0.35 ? 3 : 2 };
      case MountedSlot.Hop:
        return { sheet: sheet('defense'), cell: t < 0.6 ? 0 : 1 };
      case MountedSlot.Lean:
        return { sheet: sheet('defense'), cell: t < 0.3 ? 2 : 3 };
      case MountedSlot.Special:
        return { sheet: sheet('special'), cell: step };
      case MountedSlot.Ultimate:
        return { sheet: sheet('ultimate'), cell: step };
    }
  }
  if (r.critical) return { sheet: sheet('stability'), cell: 0 };
  // M28: the horse keeps galloping while it changes lanes (a single turn picture stood the
  // horse still while the ride went on, Guo 2026-11-25); without the GALLOP sheet it steps
  // between its turn picture and its walk.
  const steering = Math.abs(r.steer) > STEER_DEADZONE;
  if (horse && steering && r.frame !== undefined && r.gallop)
    return { sheet: sheet('gallop'), cell: Math.floor(r.frame / GALLOP_FRAMES) % 4 };
  // The horse turns into depth (cell 2) either way and trots uphill (cell 1) when steering
  // down the screen.
  const turn = r.steer < 0 ? (horse ? 2 : 1) : horse ? 1 : 2;
  if (horse && steering && r.frame !== undefined)
    return { sheet: sheet('ride'), cell: Math.floor(r.frame / 8) % 2 === 0 ? turn : 0 };
  if (steering) return { sheet: sheet('ride'), cell: turn };
  if (r.braking) return { sheet: sheet('ride'), cell: 3 };
  // The four-frame canter loop where the GALLOP sheet is loaded; until then the horse
  // steps between its walk and trot poses so its legs move.
  if (horse && r.frame !== undefined && r.gallop)
    return { sheet: sheet('gallop'), cell: Math.floor(r.frame / GALLOP_FRAMES) % 4 };
  if (horse && r.frame !== undefined)
    return { sheet: sheet('ride'), cell: Math.floor(r.frame / 8) % 2 };
  return { sheet: sheet('ride'), cell: 0 };
}

/** Road Rider or Marek state the picker needs. */
export interface EnemyRideView {
  boss: boolean;
  state: number;
  critical: boolean;
  /** Rider action index (0 Parallel Check, 1 Passing Boot). */
  attack: number;
  /** M27: the simulation frame (the horse's stride). */
  frame?: number;
  /** 2026-11-18: the raider horse's mount-gallop sheet is loaded. */
  gallop?: boolean;
}

/**
 * M27: a Mounted Raider's cell on the bandit horse (RIDER3: ride = gallop, steer into depth,
 * hard halt, circling; attack = wind-up, strike, riding past low, pointing; disengage =
 * stumble, sliding off, the horse trotting away, on foot).
 */
export function raiderHorseCell(e: EnemyRideView, art = 'rider3'): MountPick {
  if (art === 'raidrider') return villageRaiderCell(e);
  const ride = 'enemy.rider3.sheet.mount-ride';
  const atk = 'enemy.rider3.sheet.mount-attack';
  const off = 'enemy.rider3.sheet.mount-disengage';
  switch (e.state) {
    case EnemyState.Windup:
      return { sheet: atk, cell: 0 };
    case EnemyState.Strike:
      return { sheet: atk, cell: e.attack === 1 ? 2 : 1 };
    case EnemyState.Recover:
      return { sheet: off, cell: 0 };
    case EnemyState.Cutoff:
      return { sheet: ride, cell: 1 };
    case EnemyState.Fade:
      return { sheet: ride, cell: 2 };
    case EnemyState.Leave:
      return { sheet: ride, cell: 3 };
    case EnemyState.Crash:
      return { sheet: off, cell: 1 };
    case EnemyState.Down:
      return { sheet: off, cell: 3 };
  }
  if (e.critical) return { sheet: off, cell: 0 };
  if (e.gallop && e.frame !== undefined)
    return {
      sheet: 'enemy.rider3.sheet.mount-gallop',
      cell: Math.floor(e.frame / GALLOP_FRAMES) % 4,
    };
  // Without the GALLOP sheet the gallop and the gathered stride alternate.
  return { sheet: ride, cell: e.frame !== undefined && Math.floor(e.frame / 6) % 2 === 1 ? 2 : 0 };
}

/** A Road Rider's or Marek's mounted cell. */
export function enemyMountCell(e: EnemyRideView): MountPick {
  if (e.boss) {
    const ride = 'enemy.marek.sheet.mounted';
    const brk = 'enemy.marek.sheet.mounted-break';
    switch (e.state) {
      case EnemyState.Crash:
        return { sheet: brk, cell: 1 };
      case EnemyState.Down:
      case EnemyState.Leave:
        return { sheet: brk, cell: 2 };
      case EnemyState.Enter:
        return { sheet: ride, cell: 2 };
      case EnemyState.Windup:
      case EnemyState.Strike:
        return { sheet: ride, cell: 1 };
      case EnemyState.Cutoff:
        return { sheet: ride, cell: 3 };
    }
    return e.critical ? { sheet: brk, cell: 0 } : { sheet: ride, cell: 0 };
  }
  const ride = 'enemy.rider.sheet.mount-ride';
  const atk = 'enemy.rider.sheet.mount-attack';
  const stab = 'enemy.rider.sheet.mount-stability';
  const pair = e.attack === 1 ? 2 : 0;
  switch (e.state) {
    case EnemyState.Windup:
      return { sheet: atk, cell: pair + 1 };
    case EnemyState.Strike:
      return { sheet: atk, cell: pair };
    case EnemyState.Recover:
      return { sheet: stab, cell: 0 };
    case EnemyState.Cutoff:
      return { sheet: ride, cell: 2 };
    case EnemyState.Fade:
      return { sheet: ride, cell: 1 };
    case EnemyState.Leave:
      return { sheet: ride, cell: 3 };
    case EnemyState.Crash:
      return { sheet: stab, cell: 2 };
    case EnemyState.Down:
      return { sheet: stab, cell: 3 };
  }
  return e.critical ? { sheet: stab, cell: 1 } : { sheet: ride, cell: 0 };
}

/**
 * M36c (Stage 6 §9): a pursuit escort is the Mercenary Striker on his bike: the ride loop,
 * the screen cells while he works his gate (STRIKER-SCREEN 0 screen, 1 shove on a strike,
 * 2 stopped once crashed, 3 safe dismount when down). An escort that escaped rides away on
 * the ride loop (Guo 2026-12-23: the dismount picture slid along the road).
 */
export function s6EscortCell(e: EnemyRideView & { frame: number }, screening: boolean): MountPick {
  const ride = 'enemy.striker.sheet.mount-ride';
  const screen = 'enemy.striker.sheet.mount-screen';
  switch (e.state) {
    case EnemyState.Crash:
      return { sheet: screen, cell: 2 };
    case EnemyState.Down:
      return { sheet: screen, cell: 3 };
    case EnemyState.Windup:
    case EnemyState.Strike:
      return { sheet: screen, cell: 1 };
  }
  if (screening) return { sheet: screen, cell: 0 };
  return { sheet: ride, cell: Math.floor(e.frame / 8) % 4 };
}

/**
 * M36c (Stage 6 §9): the courier riding ahead (the ride loop) or held in a gate (COURIER-EVADE
 * 0 guarded, 1 pressured, 2 the evasive route, 3 arrived at the Yard). `state` is CourierRide.
 */
export function s6CourierCell(state: number, pressured: boolean, frame: number): MountPick {
  const evade = 'enemy.courier.sheet.mount-evade';
  if (state === 1) return { sheet: evade, cell: pressured ? 1 : 0 };
  if (state === 2) return { sheet: evade, cell: 2 };
  if (state === 3) return { sheet: evade, cell: 3 };
  return { sheet: 'enemy.courier.sheet.mount-ride', cell: Math.floor(frame / 8) % 4 };
}

/**
 * M32a: the Stage 5 Mounted Raider on the raider horse (RAIDRIDER: ride = walk, trot, turn
 * into depth, halt; attack = charging, pole strike, angled pass, pulling away; dismount =
 * uneasy, swinging down, beside the calm horse, the horse trotting away; gallop = canter).
 */
function villageRaiderCell(e: EnemyRideView): MountPick {
  const k = (s: string) => `enemy.raidrider.sheet.mount-${s}`;
  switch (e.state) {
    case EnemyState.Windup:
      return { sheet: k('attack'), cell: 0 };
    case EnemyState.Strike:
      return { sheet: k('attack'), cell: e.attack === 1 ? 2 : 1 };
    case EnemyState.Recover:
      return { sheet: k('dismount'), cell: 0 };
    case EnemyState.Cutoff:
      return { sheet: k('ride'), cell: 2 };
    case EnemyState.Fade:
      return { sheet: k('ride'), cell: 3 };
    case EnemyState.Leave:
      return { sheet: k('attack'), cell: 3 };
    case EnemyState.Crash:
      return { sheet: k('dismount'), cell: 1 };
    case EnemyState.Down:
      return { sheet: k('dismount'), cell: 3 };
  }
  if (e.critical) return { sheet: k('dismount'), cell: 0 };
  if (e.gallop && e.frame !== undefined)
    return { sheet: k('gallop'), cell: Math.floor(e.frame / GALLOP_FRAMES) % 4 };
  return {
    sheet: k('ride'),
    cell: e.frame !== undefined && Math.floor(e.frame / 6) % 2 === 1 ? 1 : 0,
  };
}

/** M39c: simulation frames per pedalling cell of the cargo bike (a 32-frame crank turn). */
const PEDAL_FRAMES = 8;
/** M39c: frames the step-off picture holds before the hero is drawn on foot. */
const STEP_OFF = 40;

/**
 * M39c (spec §25.2, B2): the hero's cell on the Council cargo bike, `cbike-*` sheets of 2x2
 * cells each: ride = the four-frame pedalling loop; action = the gate actions (push the
 * screen, pull the release, press the case, a shoulder push) for Neutral, Directional,
 * Special and Ultimate; defense = duck (the hop), lean back (the lean), brake hard, swerve
 * (steering); stability = wobble (low Stability), skid (a crash), the safe step-off and
 * standing beside the parked bike. Null: on foot (drawn as the hero), after the step-off.
 */
export function cargoBikeCell(hero: string, r: HeroRideView): MountPick | null {
  const sheet = (k: string) => `hero.${hero}.sheet.cbike-${k}`;
  if (r.state === RiderState.Out) return null;
  if (r.state === RiderState.Done) return { sheet: sheet('stability'), cell: 3 };
  if (r.state === RiderState.OnFoot)
    return r.stateAge < STEP_OFF ? { sheet: sheet('stability'), cell: 2 } : null;
  if (r.state === RiderState.Crash || r.state === RiderState.Downed)
    return { sheet: sheet('stability'), cell: 1 };
  if (r.state === RiderState.Action && r.slot >= 0) {
    switch (r.slot) {
      case MountedSlot.Neutral:
        return { sheet: sheet('action'), cell: 0 };
      case MountedSlot.Directional:
        return { sheet: sheet('action'), cell: 1 };
      case MountedSlot.Special:
        return { sheet: sheet('action'), cell: 2 };
      case MountedSlot.Ultimate:
        return { sheet: sheet('action'), cell: 3 };
      case MountedSlot.Hop:
        return { sheet: sheet('defense'), cell: 0 };
      case MountedSlot.Lean:
        return { sheet: sheet('defense'), cell: 1 };
    }
  }
  if (r.critical) return { sheet: sheet('stability'), cell: 0 };
  if (Math.abs(r.steer) > STEER_DEADZONE) return { sheet: sheet('defense'), cell: 3 };
  if (r.braking) return { sheet: sheet('defense'), cell: 2 };
  return { sheet: sheet('ride'), cell: Math.floor((r.frame ?? 0) / PEDAL_FRAMES) % 4 };
}

/**
 * M39c: the Credential Courier on the corridor. Riding: ENM-CREDCOUR-RIDE (a four-frame pedal
 * loop). At the reader: ENM-CREDCOUR-TRANSFER (slowing with a hand to the case, holding it
 * out); startled as the transfer is stopped (TRANSFER 2), then riding on (TRANSFER 3). At the
 * Exchange: his bike parked (VEH-S7-CREDBIKE 0), the case gone once the transfer was stopped
 * (1). `state` is the simulation's S7Courier.
 */
export function s7CourierCell(
  state: number,
  age: number,
  frame: number,
  stopped: boolean,
): MountPick {
  if (state === 1) return { sheet: 'enemy.credcourier.sheet.transfer', cell: age < 20 ? 0 : 1 };
  if (state === 2) return { sheet: 'enemy.credcourier.sheet.transfer', cell: age < 30 ? 2 : 3 };
  if (state === 3) return { sheet: 'vehicle.s7-credbike.states', cell: stopped ? 1 : 0 };
  return { sheet: 'enemy.credcourier.sheet.ride', cell: Math.floor(frame / PEDAL_FRAMES) % 4 };
}
