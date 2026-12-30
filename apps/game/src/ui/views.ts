import { dt, difficultyName, t, type TextId } from '../text/i18n';
import {
  ActionBit,
  type ComboContext,
  DEFENSE,
  DefEvent,
  kitOf,
  loadoutAction,
  meterPercent,
  escapeOpen,
  holdFrame,
  routeAction,
  type Fighter,
  type FrameInput,
  HEROES,
  MoveState,
  REJECT_TEXT,
  Reject,
  VerdictTo,
  fxToPixels,
  heroOf,
  Protect,
  juggleBand,
  phaseOf,
  recipeAttackSteps,
  recipeDone,
  recipeProgress,
  stunBand,
  EnvEvent,
  WEAPONS,
  WeaponEvent,
  conditionOf,
  ENEMIES,
  budgetOf,
  coopIndex,
  handoffRoute,
  difficultyOf,
  profileOf,
  usage,
  CoopEvent,
  TEAM_FINISHERS,
  handoffLeft,
  inviteLeft,
  ChannelKind,
  DIFFICULTIES,
  RunEvent,
  RunPhase,
  STAGES,
  beatOf,
  clock,
  interactionFor,
  objectiveHint,
  isDowned,
  stageResults,
  CORRIDORS,
  GREENHOUSE,
  ROOMS,
  AssetState,
  ledgerGrade,
  circulating,
  RIDER_ID_BASE,
  mountedKit,
  responseRecord,
  type StageResults,
  type World,
  lockCount,
  stage5Ledgers,
  Clearance,
  Custody,
  RepairState,
  Seal,
  VEHICLE_IDS,
  unpackMedLedger,
  S6_ASSETS,
  assetCondition,
  stage6Confirming,
  Stage7ExitShut,
  stage7ExitShut,
  Stage8ExitShut,
  stage8ExitShut,
  fx,
  HlLedgerState,
  HlGroupState,
  HL_MANDATORY,
  unpackS6Record,
  unpackVsRecord,
  VS_ITEMS,
  VsCustody,
  ItemCondition,
  GroupState,
} from '@ffp/sim';
import {
  ACTION_NAMES,
  type Prompt,
  type PromptContext,
  promptText,
  resolvePrompt,
  S3_PREPARED_ROUTE,
  STAGE3_STORY_SHOTS,
  STORM_STORY_SHOTS,
  STAGE4_STORY_SHOTS,
  S4_MOMENTS,
  SQ_MOMENTS,
  STAGE5_MOMENTS,
  STAGE5_MOMENT_TRIGGERS,
  REEDWATER_MOMENTS,
  REEDWATER_MOMENT_TRIGGERS,
  ledgerName,
} from '@ffp/platform';
import type { GameSession } from '../game';
import {
  COOP_EVENT_TEXT,
  TEAM_DENIED_TEXT,
  BREAKER_DENIED,
  DEFENSE_TEXT,
  GRAB_TEXT,
  VERDICT_TEXT,
  moveInputText,
} from '../text/en';
import {
  type DefenseView,
  type GrabPlayerView,
  HISTORY_LENGTH,
  type HistoryEntry,
  type LabState,
  type PlayerView,
  type RecipePlayerView,
  type TargetView,
  type WeaponPanelView,
  type StageHudView,
  type StagePrompt,
  type ResultsView,
} from './labState';

function stateName(state: number, attackKind: number, action = -1): string {
  if (state !== MoveState.Attack) return STATE_NAMES[state] ?? '?';
  if (action >= 0) return 'action';
  if (attackKind === ActionBit.LowAttack) return 'low attack';
  return 'attack';
}

/** State name of a fighter, naming the category of the running action. */
function fighterState(f: Fighter): string {
  if (f.state !== MoveState.Attack || f.action < 0)
    return stateName(f.state, f.attackKind, f.action);
  const a = kitOf(f)?.actions[f.action];
  return a ? (CATEGORY_NAMES[a.category] ?? 'action') : 'action';
}

const CATEGORY_NAMES: Record<string, string> = {
  special: 'Special',
  ultimate: 'ULTIMATE',
  grab: 'grab attempt',
  grabStrike: 'grab strike',
  throw: 'throw',
};

const STATE_NAMES: Record<number, string> = {
  [MoveState.Idle]: 'idle',
  [MoveState.Walk]: 'walk',
  [MoveState.Dash]: 'dash',
  [MoveState.Air]: 'air',
  [MoveState.Attack]: 'attack',
  [MoveState.Hitstun]: 'hit-stun',
  [MoveState.Launched]: 'airborne',
  [MoveState.Down]: 'down',
  [MoveState.GetUp]: 'getting up',
  [MoveState.Landing]: 'landing recovery',
  [MoveState.Recover]: 'protected landing',
  [MoveState.Guard]: 'guard',
  [MoveState.Blockstun]: 'block-stun',
  [MoveState.GuardCrush]: 'GUARD CRUSH',
  [MoveState.Counter]: 'counter window',
  [MoveState.CounterMiss]: 'counter missed',
  [MoveState.Breaker]: 'COMBO BREAKER',
  [MoveState.Recoil]: 'recoil',
  [MoveState.Grabbing]: 'holding a grab',
  [MoveState.Grabbed]: 'grabbed',
  [MoveState.Restrained]: 'RESTRAINED',
  [MoveState.Flee]: 'fleeing',
  [MoveState.Surrender]: 'surrendered',
  [MoveState.Defeated]: 'defeated',
  [MoveState.PhaseShift]: 'phase change',
  [MoveState.Channel]: 'holding Interact',
};

const PROTECT_TEXT: Record<number, string> = {
  [Protect.GetUp]: 'protected get-up',
  [Protect.AirRecovery]: 'air recovery (juggle budget exhausted)',
  [Protect.SoftReset]: 'soft reset (hit-stun budget exhausted)',
  [Protect.MissedWindow]: 'ground window missed',
  [Protect.Breaker]: 'combo breaker',
};

function groundRouteText(d: Fighter): string {
  const c = d.ctx;
  if (!c.groundOpened) return '—';
  const window = d.groundWindow > 0 ? `window ${d.groundWindow} f` : 'window closed';
  const ext = c.groundExtUsed ? 'extension used' : 'extension available';
  const fin = c.groundFinUsed ? 'finisher used' : 'finisher available';
  return `${window} · ${ext} · ${fin}`;
}

function routeNames(route: readonly number[]): string[] {
  return route.map((code) => routeAction(code)?.name ?? '?');
}

/** Name of a cancel destination code (action index or VerdictTo). */
function destName(f: Fighter, to: number): string {
  if (to >= 0) return kitOf(f)?.actions[to]?.name ?? '?';
  if (to === VerdictTo.Jump) return 'jump';
  if (to === VerdictTo.Dash) return 'dash bridge';
  if (to === VerdictTo.Special) return 'Special';
  if (to === VerdictTo.Ultimate) return 'Ultimate';
  if (to === VerdictTo.Grab) return 'grab';
  return 'press';
}

function verdictText(f: Fighter): string {
  if (f.verdictFrame === 0 && f.verdictTo === VerdictTo.None) return '—';
  const what = destName(f, f.verdictTo);
  return f.verdictReject === Reject.None
    ? `✓ ${what} (frame ${f.verdictFrame})`
    : `✗ ${what}: ${REJECT_TEXT[f.verdictReject]} (frame ${f.verdictFrame})`;
}

function phaseText(f: Fighter): string {
  const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
  if (!a || f.state !== MoveState.Attack) return '—';
  const ph = phaseOf(a, f.stateFrame + 1);
  return `${ph.phase} ${ph.at}/${ph.of}`;
}

const ACTION_BY_BIT = new Map<number, string>(
  Object.entries(ActionBit).map(([name, bit]) => [bit, name]),
);

/** The prompt context for a player right now: device, bindings, glyph family, facing. */
export function promptContext(session: GameSession, lab: LabState, slot: number): PromptContext {
  const hub = session.devices;
  const style = lab.promptStyle.value;
  const detected = hub.padFamilyFor(slot) ?? 'generic';
  return {
    bindings: hub.bindingsFor(slot),
    labels: session.labels,
    family: style === 'auto' ? detected : style,
    facing: heroOf(session.world, slot)?.facing ?? 1,
  };
}

/** The prompts for one frame's input: held directions, then newly pressed actions. */
export function inputPrompts(ctx: PromptContext, input: FrameInput): Prompt[] {
  const out: Prompt[] = [];
  if (input.moveZ === -1) out.push(resolvePrompt(ctx, { dir: 'up' }));
  if (input.moveZ === 1) out.push(resolvePrompt(ctx, { dir: 'down' }));
  if (input.moveX === -1) out.push(resolvePrompt(ctx, { dir: 'left' }));
  if (input.moveX === 1) out.push(resolvePrompt(ctx, { dir: 'right' }));
  for (const name of ACTION_NAMES) {
    if (input.pressed & ActionBit[name]) out.push(resolvePrompt(ctx, { action: name }));
  }
  return out;
}

function deviceLabel(session: GameSession, slot: number): string {
  const s = session.devices.slots[slot];
  if (!s?.joined) return 'not joined';
  if (s.waiting) return 'controller lost';
  if (s.device === 'kb:p1') return 'keyboard';
  if (s.device === 'kb:p2')
    return `split keyboard (${session.devices.keyboardP2.bindings.codes.Attack[0]?.startsWith('Numpad') ? 'numpad' : 'laptop'})`;
  const fam = session.devices.padFamilyFor(slot) ?? 'generic';
  return `gamepad ${s.device?.slice(4)} (${fam})`;
}

const speed = (vx: number, vz: number, vy: number) =>
  `${fxToPixels(vx).toFixed(2)}, ${fxToPixels(vz).toFixed(2)}, ${fxToPixels(vy).toFixed(2)} px/f`;

/** Refreshes the Lab's per-player panels from the session and this frame's inputs. */
export function refreshPlayers(session: GameSession, lab: LabState, steps: FrameInput[][]): void {
  const prev = lab.players.value;
  const next: PlayerView[] = [0, 1].map((slot) => {
    const ctx = promptContext(session, lab, slot);
    const hero = heroOf(session.world, slot);
    const slotState = session.devices.slots[slot]!;
    let history: HistoryEntry[] = prev[slot]?.history ?? [];
    // A rebinding, device or layout change re-resolves the whole visible history.
    const keyOf = (ps: Prompt[]) => (ps.length === 0 ? '·' : ps.map(promptText).join('+'));
    steps.forEach((frameInputs, i) => {
      const input = frameInputs[slot];
      if (!input) return;
      const prompts = inputPrompts(ctx, input);
      const key = keyOf(prompts);
      if (history[0]?.key === key) return;
      const frame = session.world.frame - steps.length + i + 1;
      history = [{ frame, prompts, key }, ...history].slice(0, HISTORY_LENGTH);
    });
    const buffered = hero && hero.bufAction ? (ACTION_BY_BIT.get(hero.bufAction) ?? '?') : '—';
    const target = hero && hero.targetId ? `dummy ${hero.targetId - 100}` : '—';
    return {
      slot,
      joined: slotState.joined,
      device: deviceLabel(session, slot),
      waiting: slotState.waiting,
      state: hero
        ? `${fighterState(hero)} ${hero.state === MoveState.Idle || hero.state === MoveState.Walk ? '' : hero.stateFrame}`.trim()
        : '—',
      hero: HEROES[session.world.playerHero[slot] ?? 0]?.name ?? '—',
      heroId: HEROES[session.world.playerHero[slot] ?? 0]?.id ?? 'mountain',
      action: hero && hero.action >= 0 ? (kitOf(hero)?.actions[hero.action]?.name ?? '—') : '—',
      phase: hero ? phaseText(hero) : '—',
      verdict: hero ? verdictText(hero) : '—',
      meter: hero ? meterPercent(hero) : 0,
      bridge: hero ? (hero.bridged ? 'bridged dash' : '—') : '—',
      speed: hero ? speed(hero.vx, hero.vz, hero.vy) : '—',
      facing: hero ? (hero.facing === 1 ? 'right' : 'left') : '—',
      facingMode: session.world.playerFacing[slot] ?? 'manual',
      target,
      buffered,
      ctx,
      history,
    };
  });
  // Only publish when something visible changed, so Preact does not re-render every frame.
  const signature = JSON.stringify(
    next.map((v) => ({
      ...v,
      ctx: [v.ctx.bindings.codes, v.ctx.family, v.ctx.facing, v.ctx.labels.version],
      history: v.history.map((h) => [h.frame, h.key]),
    })),
  );
  if (signature !== lastSignature) {
    lastSignature = signature;
    lab.players.value = next;
  }
}

let lastSignature = '';

/** Held keys and pad buttons across all devices, for the keyboard-ghosting check. */
export function heldKeys(session: GameSession): string[] {
  const hub = session.devices;
  const keys = new Set([...hub.keyboardP1.held(), ...hub.keyboardP2.held()]);
  const out = [...keys].map((c) => session.labels.label(c));
  for (const pad of hub.pads.values())
    out.push(...pad.heldButtons().map((b) => `pad${pad.index}:${b}`));
  return out;
}

let followed = 0;
let lastTargetSig = '';

/** Follows the last dummy that was hit and publishes its combo context. */
export function refreshTarget(session: GameSession, lab: LabState): void {
  const dummies = session.world.bodies.filter((b) => b.team === 'enemy');
  const hitNow = dummies.find((d) => d.ctx.open && d.ctx.hits > 0 && d.id !== followed);
  const current = dummies.find((d) => d.id === followed);
  if (hitNow && !(current && current.ctx.open)) followed = hitNow.id;
  const d = dummies.find((x) => x.id === followed);
  if (!d) return;
  const c = d.ctx;
  // A closed combo keeps its final numbers (the simulation leaves them) until the next hit.
  const view: TargetView = {
    name: `Dummy ${d.id - 100}`,
    open: c.open,
    health: `${d.health}/${d.maxHealth}`,
    hits: c.hits,
    damage: c.damage,
    scale: c.scale,
    stunBudget: c.stunBudget,
    stunBand: stunBand(c.stunBudget),
    meterBudget: c.meterBudget,
    juggleBudget: c.juggleBudget,
    juggleBand: juggleBand(c.juggleBudget),
    bridge: c.bridgeUsed,
    exhausted: c.exhausted,
    reaction: stateName(d.state, 0),
    ground:
      c.groundTag === 1 ? 'opens ground window' : c.groundTag === 2 ? 'terminal knockdown' : '—',
    wallBounce: c.wallBounceUsed ? 'used' : 'available',
    groundBounce: c.groundBounceUsed ? 'used' : 'available',
    groundRoute: groundRouteText(d),
    protection: d.protectedRecovery
      ? `protected · ${PROTECT_TEXT[c.ended] ?? 'recovering'}`
      : c.open
        ? '—'
        : (PROTECT_TEXT[c.ended] ?? 'recovered'),
    route: routeNames(c.route),
  };
  const sig = JSON.stringify(view);
  if (sig !== lastTargetSig) {
    lastTargetSig = sig;
    lab.target.value = view;
  }
}

/** Combo contexts already credited per recipe, so each performance counts once. */
const credited = new WeakMap<ComboContext, Set<string>>();
const performedCounts = new Map<string, number>();
let lastRecipeSig = '';

/**
 * Academy recipes for each joined player, ticked off against the route of the dummy the
 * Lab follows. A recipe counts as performed once per combo context.
 */
export function refreshRecipes(session: GameSession, lab: LabState): void {
  const dummies = session.world.bodies.filter((b) => b.team === 'enemy');
  for (const d of dummies) {
    const seen = credited.get(d.ctx) ?? new Set<string>();
    HEROES.forEach((hero, h) => {
      for (const r of hero.recipes) {
        const key = `${hero.id}/${r.id}`;
        if (seen.has(key) || !recipeDone(r, d.ctx.route, h)) continue;
        seen.add(key);
        performedCounts.set(key, (performedCounts.get(key) ?? 0) + 1);
      }
    });
    credited.set(d.ctx, seen);
  }
  const followedDummy = dummies.find((d) => d.id === followed);
  const route = followedDummy?.ctx.route ?? [];
  const views: RecipePlayerView[] = [];
  for (const slot of [0, 1]) {
    const f = heroOf(session.world, slot);
    if (!f) continue;
    const hero = HEROES[f.hero]!;
    views.push({
      slot,
      hero: hero.name,
      recipes: hero.recipes.map((r) => {
        const progress = recipeProgress(r, route, f.hero);
        const attacks = recipeAttackSteps(r).length;
        let k = 0;
        const steps = r.steps.map((s) => {
          if (s.jump) {
            return { label: 'jump chase', jump: true, input: '{action:Jump}', done: progress > k };
          }
          const a = s.any.map((i) => hero.actions[i]!);
          k += 1;
          return {
            label: a.map((x) => x.name).join(' or '),
            jump: false,
            input: a
              .map((x, i) => {
                const t = moveInputText(x.context, x.dir);
                // Alternatives share their context: name it once.
                return i === 0 ? t : t.slice(t.indexOf(': ') + 2);
              })
              .join(' or '),
            done: k <= progress,
          };
        });
        return {
          id: r.id,
          name: r.name,
          family: r.family,
          steps,
          done: progress === attacks,
          performed: performedCounts.get(`${hero.id}/${r.id}`) ?? 0,
          counterHit: r.counterHit,
        };
      }),
    });
  }
  const sig = JSON.stringify(views);
  if (sig !== lastRecipeSig) {
    lastRecipeSig = sig;
    lab.recipes.value = views;
  }
}

const DIR_NAMES: Record<string, string> = {
  '1,0': 'right',
  '-1,0': 'left',
  '0,-1': 'up-stage',
  '0,1': 'down-stage',
  '1,-1': 'right and up',
  '1,1': 'right and down',
  '-1,-1': 'left and up',
  '-1,1': 'left and down',
};

const GOOD = new Set<number>([
  DefEvent.Guard,
  DefEvent.Exact,
  DefEvent.ExactBreak,
  DefEvent.Counter,
  DefEvent.Breaker,
]);

/** The Lab text for a hero's last defensive outcome. */
export function defenseText(f: Fighter): string {
  const t = DEFENSE_TEXT[f.defEvent];
  if (!t) return '';
  const counter =
    f.defEvent === DefEvent.Counter ||
    f.defEvent === DefEvent.CounterMiss ||
    f.defEvent === DefEvent.CounterWrongDir;
  const values: Record<string, string> = {
    o: String(f.defOffset),
    a: f.defAction >= 0 ? (routeAction(f.defAction)?.name ?? 'the attack') : 'the attack',
    w: String(counter ? DEFENSE.counterWindow : DEFENSE.exactWindow),
    reason: BREAKER_DENIED[f.defOffset] ?? '',
  };
  return t.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
}

const COUNT_OF: Partial<Record<number, keyof DefenseView['counts']>> = {
  [DefEvent.Guard]: 'guard',
  [DefEvent.Cooldown]: 'guard',
  [DefEvent.ExactEarly]: 'early',
  [DefEvent.Exact]: 'exact',
  [DefEvent.ExactBreak]: 'exact',
  [DefEvent.Counter]: 'counter',
  [DefEvent.GuardCrush]: 'crush',
  [DefEvent.Breaker]: 'breaker',
  [DefEvent.Hit]: 'hit',
  [DefEvent.Behind]: 'hit',
  [DefEvent.Pierced]: 'hit',
  [DefEvent.Unblockable]: 'hit',
  [DefEvent.CounterWrongDir]: 'hit',
  [DefEvent.CounterUncounterable]: 'hit',
  [DefEvent.Late]: 'late',
};

const seenDefense = new Map<number, string>();
const defenseLogs = new Map<number, DefenseView['log']>();
const defenseCounts = new Map<number, DefenseView['counts']>();
let lastDefenseSig = '';

const emptyCounts = (): DefenseView['counts'] => ({
  guard: 0,
  exact: 0,
  counter: 0,
  crush: 0,
  breaker: 0,
  hit: 0,
  early: 0,
  late: 0,
});

/** F8: each joined hero's Defense meter, guard facing and timing readouts. */
export function refreshDefense(session: GameSession, lab: LabState): void {
  const views: DefenseView[] = [];
  for (const slot of [0, 1]) {
    const f = heroOf(session.world, slot);
    if (!f) continue;
    const counts = defenseCounts.get(slot) ?? emptyCounts();
    let log = defenseLogs.get(slot) ?? [];
    const key = `${f.defEvent}/${f.defFrame}/${f.defOffset}`;
    if (f.defEvent !== DefEvent.None && seenDefense.get(slot) !== key) {
      seenDefense.set(slot, key);
      const c = COUNT_OF[f.defEvent];
      if (c) counts[c] += 1;
      // "Too late" rewrites the hit it follows: replace that line instead of adding one.
      if (f.defEvent === DefEvent.Late) {
        counts.hit = Math.max(0, counts.hit - 1);
        log = log.slice(1);
      }
      log = [{ frame: f.defFrame, text: defenseText(f), good: GOOD.has(f.defEvent) }, ...log].slice(
        0,
        8,
      );
    }
    defenseCounts.set(slot, counts);
    defenseLogs.set(slot, log);
    const pivot =
      f.pivotAt > session.world.frame ? ` · pivoting in ${f.pivotAt - session.world.frame} f` : '';
    views.push({
      slot,
      defense: f.defense,
      state: stateName(f.state, f.attackKind, f.action),
      guard:
        f.state === MoveState.Guard || f.state === MoveState.Blockstun
          ? `facing ${DIR_NAMES[`${f.guardX},${f.guardZ}`] ?? '?'}${pivot}${f.defense > 0 ? '' : ' · no Defense: Exact Block only'}`
          : '—',
      log,
      counts: { ...counts },
    });
  }
  const sig = JSON.stringify(views);
  if (sig !== lastDefenseSig) {
    lastDefenseSig = sig;
    lab.defense.value = views;
  }
}

const grabLogs = new Map<number, GrabPlayerView['log']>();
const seenGrab = new Map<number, string>();
let lastGrabSig = '';

/** The Lab text for a hero's last grab outcome. */
export function grabText(f: Fighter, window = 0): string {
  const t = GRAB_TEXT[f.grabEvent];
  if (!t) return '';
  return t.replace('{o}', String(f.grabOffset)).replace('{w}', String(window));
}

const GOOD_GRAB = new Set([1, 4, 5, 6, 9, 14, 16, 18, 19]);

/** Names in each Special and Ultimate slot of a fighter (neutral, forward, backward, up, down). */
function slotNames(f: Fighter, kind: 'special' | 'ultimate'): string[] {
  return [0, 1, 2, 3, 4].map((dir) => {
    const i = loadoutAction(f, kind, dir);
    return i >= 0 ? (kitOf(f)?.actions[i]?.name ?? '?') : '—';
  });
}

/** F9: each joined hero's grab state, Grab escape window and loadout. */
export function refreshGrab(session: GameSession, lab: LabState): void {
  const world = session.world;
  const views: GrabPlayerView[] = [];
  for (const slot of [0, 1]) {
    const f = heroOf(world, slot);
    if (!f) continue;
    const grabber = f.grabbedBy ? world.bodies.find((b) => b.id === f.grabbedBy) : undefined;
    const ga = grabber && grabber.action >= 0 ? kitOf(grabber)?.actions[grabber.action] : undefined;
    const window = ga?.grab?.escapeWindow ?? 0;
    let log = grabLogs.get(slot) ?? [];
    const key = `${f.grabEvent}/${f.grabFrame}`;
    if (f.grabEvent !== 0 && seenGrab.get(slot) !== key) {
      seenGrab.set(slot, key);
      log = [
        {
          frame: f.grabFrame,
          text: grabText(f, window || lastWindow),
          good: GOOD_GRAB.has(f.grabEvent),
        },
        ...log,
      ].slice(0, 8);
    }
    if (window) lastWindow = window;
    grabLogs.set(slot, log);
    let hold = '—';
    if (f.state === MoveState.Grabbing) {
      const left = f.stun - holdFrame(world, f);
      hold = `holding · ${Math.max(0, left)} f to choose`;
    } else if (f.state === MoveState.Grabbed && grabber && ga?.grab) {
      const h = holdFrame(world, grabber);
      const from = ga.grab.escapeFrom;
      hold = escapeOpen(world, f)
        ? `held by ${ga.name} · ESCAPE open (${from + ga.grab.escapeWindow - h} f left)`
        : h < from
          ? `held by ${ga.name} · escape window in ${from - h} f`
          : `held by ${ga.name} · window passed`;
      if (f.escapeTried) hold += ' · attempt used';
    } else if (f.state === MoveState.Grabbed) hold = 'held';
    else if (f.state === MoveState.Restrained)
      hold = `restrained · ${Math.max(0, f.stun - f.stateFrame)} f left`;
    views.push({
      slot,
      state: fighterState(f),
      hold,
      escape: escapeOpen(world, f),
      log,
      specials: slotNames(f, 'special'),
      ultimates: slotNames(f, 'ultimate'),
      meter: meterPercent(f),
    });
  }
  const sig = JSON.stringify(views);
  if (sig !== lastGrabSig) {
    lastGrabSig = sig;
    lab.grab.value = views;
  }
}

let lastWindow = 0;

const WEAPON_TEXT: Record<number, { text: string; good: boolean }> = {
  [WeaponEvent.Pickup]: { text: 'picked up', good: true },
  [WeaponEvent.Throw]: { text: 'threw it', good: true },
  [WeaponEvent.Break]: { text: 'weapon broke', good: false },
  [WeaponEvent.Disarmed]: { text: 'disarmed: reclaim it within 45 f of it landing', good: false },
  [WeaponEvent.Disarm]: { text: 'disarmed the target', good: true },
  [WeaponEvent.Clash]: { text: 'clash', good: true },
  [WeaponEvent.Reclaim]: { text: 'reclaimed (Short Reclaim Priority)', good: true },
  [WeaponEvent.Contested]: { text: 'pickup contested: the other fighter was closer', good: false },
  [WeaponEvent.Deflect]: { text: 'exact block deflected the thrown weapon', good: true },
  [WeaponEvent.Return]: { text: 'counter returned the thrown weapon', good: true },
  [WeaponEvent.Blocked]: { text: 'guarded the thrown weapon', good: true },
  [WeaponEvent.Discard]: { text: 'dropped it', good: true },
  [WeaponEvent.StruckAside]: { text: 'struck the thrown weapon aside', good: true },
};
const ITEM_STATE = ['on the floor', 'held', 'flying', 'settling', 'gone'];
const BREAK_STATE = ['intact', 'loosened', 'critical', 'broken'];
const HAZARD_PHASE = ['at rest', 'WARNING', 'ACTIVE'];
const CONDITION = ['Ready', 'Worn', 'Critical'];
const weaponLogs = new Map<number, { frame: number; text: string; good: boolean }[]>();
const seenWeapon = new Map<number, string>();

function envText(world: GameSession['world']): string {
  const l = world.environment.log;
  switch (l.kind) {
    case EnvEvent.Impact:
      return `frame ${l.frame}: IMPACT on the pillar, ${l.damage} damage (${l.detail === 1 ? 'wall rebound' : 'terminal slam'}); one per combo`;
    case EnvEvent.Separation:
      return `frame ${l.frame}: pillar contact, separation only (allowance spent, too slow or not eligible)`;
    case EnvEvent.Break:
      return `frame ${l.frame}: boards took ${l.damage} break power → ${BREAK_STATE[l.detail]}`;
    case EnvEvent.Fragment:
      return `frame ${l.frame}: a timber board fell out (a usable weapon)`;
    case EnvEvent.Corrected:
      return `frame ${l.frame}: landing corrected to ${l.detail === 1 ? 'its spawn spot' : 'the nearest legal spot'}`;
    case EnvEvent.HazardHit:
      return `frame ${l.frame}: the cog hit for ${l.damage}; 120 f hazard safety`;
    case EnvEvent.HazardGuard:
      return `frame ${l.frame}: guarded the cog`;
    default:
      return 'no environment event yet';
  }
}

/** F10: what each hero holds, every item on stage and the scenery's state. */
export function refreshWeapons(session: GameSession, lab: LabState): void {
  if (!lab.weaponOpen.value) return;
  const world = session.world;
  const players: WeaponPanelView['players'] = [];
  for (const slot of [0, 1]) {
    const f = heroOf(world, slot);
    if (!f) continue;
    const item = world.items.find((i) => i.id === f.item);
    const def = item ? WEAPONS[item.def] : undefined;
    const holding =
      item && def
        ? `${def.name} · ${CONDITION[conditionOf(def, item.integrity)]} ${item.integrity}/${def.integrity.max}${def.ammo > 0 ? ` · ammo ${item.ammo}/${def.ammo}` : ''}${def.hands === 2 ? ' · two-handed: Specials and Ultimates locked' : ''}`
        : 'empty hands · Interact next to a weapon picks it up';
    let log = weaponLogs.get(slot) ?? [];
    const key = `${f.weaponEvent}/${f.weaponFrame}`;
    const t = WEAPON_TEXT[f.weaponEvent];
    if (t && seenWeapon.get(slot) !== key) {
      seenWeapon.set(slot, key);
      log = [{ frame: f.weaponFrame, ...t }, ...log].slice(0, 8);
    }
    weaponLogs.set(slot, log);
    players.push({ slot, holding, log });
  }
  const items = world.items.map((i) => {
    const def = WEAPONS[i.def]!;
    const who = i.holder
      ? ` by ${i.holder < 100 ? `P${i.holder}` : `Dummy ${i.holder - 100}`}`
      : '';
    const reserved =
      i.reserveFor && world.frame < i.reserveUntil
        ? ` · reserved for ${i.reserveFor < 100 ? `P${i.reserveFor}` : `Dummy ${i.reserveFor - 100}`} ${i.reserveUntil - world.frame} f`
        : '';
    return `${def.name}: ${ITEM_STATE[i.state]}${who} · ${i.integrity}/${def.integrity.max}${reserved}`;
  });
  const env = world.environment;
  const scenery = [
    ...env.surfaces.map(
      (s) => `Stone pillar: ${s.cracked ? 'cracked' : 'intact'} · ${s.impacts} impacts`,
    ),
    ...env.breakables.map(
      (b) => `Sluice boards: ${BREAK_STATE[b.state]} · ${b.power}/${b.thresholds[2]} break power`,
    ),
    ...env.hazards.map((h) => {
      const left = (h.phase === 0 ? h.rest : h.phase === 1 ? h.warn : h.active) - h.phaseFrame;
      return `Mill cog: ${HAZARD_PHASE[h.phase]} · ${left} f · ${h.damage} damage`;
    }),
  ];
  lab.weapons.value = { players, items, scenery, lastEvent: envText(world) };
}

const AI_MODE = [
  'idle',
  'approach',
  'hold',
  'flank',
  'kite',
  'warning',
  'group',
  'weapon',
  'objective',
  'enter',
];

/** M7 arena panel: budget used / total, pressure per hero, the director's last verdict. */
const HOLD_TEXT: Partial<Record<number, TextId>> = {
  [ChannelKind.Worker]: 'prompt.holdWorker',
  [ChannelKind.Revive]: 'prompt.holdRevive',
  [ChannelKind.Clue]: 'prompt.holdClue',
  [ChannelKind.Evidence]: 'prompt.holdEvidence',
};
const holdText = (kind: number) => {
  const k = HOLD_TEXT[kind];
  return k ? t(k) : '';
};
/** Frames a clue or the evidence text stays on screen; frames a notice stays. */
const STORY_FRAMES = 600;
const NOTICE_FRAMES = 150;
/** The results screen opens this long after the evidence is secured. */
export const RESULTS_DELAY = 150;

/** M9: the stage's interaction prompts, story text, notices and the results screen. */
export function refreshStage(session: GameSession, lab: LabState): void {
  const world = session.world;
  const run = world.run;
  if (!run) {
    if (lab.stage.value.active)
      lab.stage.value = { active: false, prompts: [], story: '', notice: '' };
    if (lab.results.value) lab.results.value = null;
    return;
  }
  const beat = beatOf(world)!;
  const prompts: StagePrompt[] = [];
  for (const slot of [0, 1]) {
    const h = heroOf(world, slot);
    if (!h || run.phase === RunPhase.Complete) continue;
    if (isDowned(h)) {
      if (world.bodies.some((b) => b.team === 'hero' && b !== h && !b.ko))
        prompts.push({ slot, text: t('prompt.downedWait'), progress: -1 });
      continue;
    }
    const c = run.channel[slot];
    if (h.state === MoveState.Channel && c && c.kind !== ChannelKind.None) {
      prompts.push({
        slot,
        text: holdText(c.kind),
        progress: c.progress / Math.max(1, c.need),
      });
      continue;
    }
    // M28: a captive or the research record, named with the player's own Interact key.
    const hold = world.objectives?.hold[slot];
    if (h.state === MoveState.Channel && hold && hold.kind !== 0) {
      prompts.push({
        slot,
        text: t(`m28.hold.${hold.kind}` as TextId),
        progress: hold.progress / Math.max(1, hold.need),
      });
      continue;
    }
    const goal = objectiveHint(world, h);
    if (goal !== 0) {
      prompts.push({ slot, text: t(`m28.hold.${goal}` as TextId), progress: -1 });
      continue;
    }
    const kind = interactionFor(world, h);
    if (kind !== ChannelKind.None) prompts.push({ slot, text: holdText(kind), progress: -1 });
  }
  // M36e (plan decision 3): leaving an unfinished Stage 6 side task is confirmed by staying at
  // the exit; the bar shows how far the confirmation has run.
  // M39e: at a Stage 7 room's closed exit (within 520 px, as M38d), say what still holds it
  // (lesson AP5).
  const shut = stage7ExitShut(world);
  const nearExit = world.bodies.some(
    (b) => b.team === 'hero' && !b.ko && b.x > world.bounds.maxX - fx(520),
  );
  if (
    shut !== Stage7ExitShut.Open &&
    run.phase === RunPhase.Walk &&
    nearExit &&
    !prompts.some((p) => p.slot === 0)
  )
    prompts.push({ slot: 0, text: t(`m39e.exit.${shut}` as TextId), progress: -1 });
  // M40f: and at a Stage 8 room's (a custody still being handed off).
  const shut8 = stage8ExitShut(world);
  if (
    shut8 !== Stage8ExitShut.Open &&
    run.phase === RunPhase.Walk &&
    nearExit &&
    !prompts.some((p) => p.slot === 0)
  )
    prompts.push({ slot: 0, text: t(`m40f.exit.${shut8}` as TextId), progress: -1 });
  const leaving = stage6Confirming(world);
  if (leaving > 0 && !prompts.some((p) => p.slot === 0))
    prompts.push({ slot: 0, text: t('m36e.leaveBranch' as TextId), progress: leaving / 100 });
  const e = run.event;
  const age = world.frame - e.frame;
  let story = '';
  const beatKey = `stage.${STAGES[run.stage]!.id}.beat.${beat.id}`;
  if (e.kind === RunEvent.Clue && age < STORY_FRAMES && beat.clue)
    story = dt(`${beatKey}.clue`, beat.clue.text);
  if (e.kind === RunEvent.Complete && beat.evidence)
    story = dt(`${beatKey}.evidence`, beat.evidence.text);
  else if (!story) story = stage4Caption(world);
  const notices: Partial<Record<number, string>> = {
    [RunEvent.Checkpoint]: t('run.checkpoint'),
    [RunEvent.WorkerFreed]: t('run.workerFreed'),
    [RunEvent.CacheOpen]: t('run.cacheOpen'),
    [RunEvent.ContinueUsed]: t('run.continued'),
    [RunEvent.StageRestart]: t('run.restarted'),
    [RunEvent.ExitOpen]: t('run.exitOpen'),
    [RunEvent.Revived]: t('run.revived', { n: e.detail + 1 }),
    [RunEvent.Rejoined]: t('run.rejoined', { n: e.detail + 1 }),
    [RunEvent.Downed]: t('run.downed', { n: e.detail + 1 }),
  };
  notices[RunEvent.Rescued] = t('m28.rescued');
  const notice = age < NOTICE_FRAMES ? (notices[e.kind] ?? '') : '';
  const pip = stage5Pip(world) ?? reedwaterPip(world) ?? storyPip(world);
  const next: StageHudView = {
    active: true,
    prompts,
    story,
    notice,
    ...(pip ? { pip } : {}),
    ...(run.remix ? { remix: true } : {}),
    ...stage5LedgerStrip(world),
    ...medicineStrip(world),
    ...stage6Strip(world),
    ...surveyStrip(world),
    ...stage7Strip(world),
  };
  const prev = lab.stage.value;
  if (JSON.stringify(prev) !== JSON.stringify(next)) lab.stage.value = next;
  const done = run.phase === RunPhase.Complete && world.frame - run.phaseFrame >= RESULTS_DELAY;
  if (!done) {
    if (lab.results.value) lab.results.value = null;
    return;
  }
  if (lab.results.value) return;
  const r = stageResults(world)!;
  const st = r.stats;
  const stage2 = r.stage !== 'stage1';
  const view: ResultsView = {
    title:
      r.stage === 'stage8'
        ? t('m40f.resultsTitle' as TextId)
        : r.stage === 'stage7'
          ? t('m39e.resultsTitle' as TextId)
          : r.stage === 'roadbetween'
            ? t('m38d.resultsTitle' as TextId)
            : r.stage === 'vanishingsurvey'
              ? t('m37d.resultsTitle' as TextId)
              : r.stage === 'stage6'
                ? t('m36e.resultsTitle' as TextId)
                : r.stage === 'medicineroad'
                  ? t('m34d.resultsTitle')
                  : r.stage === 'reedwater'
                    ? t('m33b.resultsTitle')
                    : r.stage === 'stage5'
                      ? t('m32b.resultsTitle')
                      : r.stage === 'stage4'
                        ? t('m31b.resultsTitle')
                        : r.stage === 'storm'
                          ? t('m30.resultsTitle')
                          : r.stage === 'stage3'
                            ? t('m28.resultsTitle')
                            : stage2
                              ? t('m20.resultsTitle')
                              : t('run.resultsTitle'),
    difficulty:
      difficultyName(DIFFICULTIES[r.difficulty]?.id ?? '') +
      (r.startBeat > 0 ? ` · ${t('run.practice', { n: r.startBeat + 1 })}` : ''),
    startBeat: r.startBeat,
    grades: r.grades.map((g) => ({
      // M28: Stage 3 grades its own categories (the rescue counts captives, not workers).
      // M30: Storm over Qinglan's four (rescue, route, combat, efficiency).
      label:
        r.stage === 'stage8'
          ? dt(`m40f.grade.${g.id}`, g.id)
          : r.stage === 'stage7'
            ? dt(`s7.grade.${g.id}`, g.id)
            : r.stage === 'roadbetween'
              ? dt(`rb.grade.${g.id}`, g.id)
              : r.stage === 'vanishingsurvey'
                ? dt(`m37d.grade.${g.id}`, g.id)
                : r.stage === 'stage6'
                  ? dt(`m36e.grade.${g.id}`, g.id)
                  : r.stage === 'medicineroad'
                    ? dt(`m34d.grade.${g.id}`, g.id)
                    : r.stage === 'reedwater'
                      ? dt(`m33b.grade.${g.id}`, g.id)
                      : r.stage === 'stage5'
                        ? dt(`m32b.grade.${g.id}`, g.id)
                        : r.stage === 'stage4'
                          ? dt(`m31b.grade.${g.id}`, g.id)
                          : r.stage === 'storm'
                            ? dt(`m30.grade.${g.id}`, g.id)
                            : r.stage === 'stage3'
                              ? dt(`m28.grade.${g.id}`, g.id)
                              : dt(`grade.${g.id}`, g.id),
      value:
        r.stage === 'stage3' && g.id === 'record'
          ? dt(`objective.case.${g.value}`, String(g.value))
          : r.stage === 'stage4' && g.id === 'custody'
            ? dt(`m31b.originals.${g.value}`, String(g.value))
            : g.value,
      grade: g.grade,
    })),
    overall: r.overall,
    ...(r.stage === 'stage6' &&
    r.journey?.stage6 &&
    (r.journey.stage6.integrity === 'cheat' || r.journey.stage6.integrity === 'party')
      ? { rankNote: t(`m36e.integrity.${r.journey.stage6.integrity}` as TextId) }
      : {}),
    ...(r.journey?.survey &&
    (r.journey.survey.integrity === 'cheat' || r.journey.survey.integrity === 'party')
      ? { rankNote: t(`m37d.integrity.${r.journey.survey.integrity}` as TextId) }
      : r.journey?.survey && !r.journey.survey.valid
        ? { rankNote: t('m37d.invalid' as TextId) }
        : {}),
    // M39e (Stage 7 §15, §17): the Hidden Ledger's integrity, or why a clear is not valid.
    ...(r.journey?.stage7 &&
    (r.journey.stage7.integrity === 'cheat' || r.journey.stage7.integrity === 'party')
      ? { rankNote: t(`m39e.integrity.${r.journey.stage7.integrity}` as TextId) }
      : r.journey?.stage7 && !r.journey.stage7.valid
        ? { rankNote: t('m39e.invalid' as TextId) }
        : {}),
    // M40f (Stage 8 §17, §18): the Intervention record's integrity, or why a clear is not valid.
    ...(r.journey?.stage8 &&
    (r.journey.stage8.integrity === 'cheat' || r.journey.stage8.integrity === 'party')
      ? { rankNote: t(`m40f.integrity.${r.journey.stage8.integrity}` as TextId) }
      : r.journey?.stage8 && !r.journey.stage8.valid
        ? { rankNote: t('m40f.invalid' as TextId) }
        : {}),
    // M38d (Road Between §10): the Chronicle's integrity, or why a clear is not valid.
    ...(r.journey?.road &&
    (r.journey.road.integrity === 'cheat' || r.journey.road.integrity === 'party')
      ? { rankNote: t(`m38d.integrity.${r.journey.road.integrity}` as TextId) }
      : r.journey?.road && !r.journey.road.valid
        ? { rankNote: t('m38d.invalid' as TextId) }
        : {}),
    points: r.points,
    capped: r.capped ? dt(`grade.${r.capped}`, r.capped) : null,
    score: r.score,
    standard: r.standard,
    cheatAssisted: r.cheatAssisted,
    cheatCodes: r.cheatCodes,
    ...(world.run?.remix ? { remix: true } : {}),
    lines: [
      t('results.line1', { time: clock(st.frames), n: r.continuesUsed }),
      t('results.line2', { defeated: st.defeated, surrendered: st.surrendered, fled: st.fled }),
      t('results.line3', { damage: st.damageTaken, food: st.food }),
      t('results.line4', { downs: st.downs, revives: st.revives }),
      ...stage2Lines(r),
      r.stage === 'stage8'
        ? r.journey?.stage8?.valid
          ? t('m40f.closingLine' as TextId)
          : ''
        : r.stage === 'stage7'
          ? r.journey?.stage7?.valid
            ? t('m39e.closingLine' as TextId)
            : ''
          : r.stage === 'roadbetween'
            ? t('m38d.closingLine' as TextId)
            : r.stage === 'vanishingsurvey'
              ? t('m37d.closingLine' as TextId)
              : r.stage === 'stage6'
                ? t('m36e.closingLine' as TextId)
                : r.stage === 'medicineroad'
                  ? t('m34d.closingLine')
                  : r.stage === 'reedwater'
                    ? t('m33b.closingLine')
                    : r.stage === 'stage5'
                      ? t('m32b.closingLine')
                      : r.stage === 'stage4'
                        ? t('m31b.closingLine')
                        : r.stage === 'storm'
                          ? t('m30.sponsorHook')
                          : r.stage === 'stage3'
                            ? t('m28.sponsorHook')
                            : stage2
                              ? t('m20.sponsorHook')
                              : t('run.sponsorHook'),
    ].filter((l) => l !== ''),
    sections:
      r.stage === 'stage8'
        ? stage8Sections(r)
        : r.stage === 'stage7'
          ? stage7Sections(r)
          : r.stage === 'roadbetween'
            ? roadSections(r)
            : r.stage === 'vanishingsurvey'
              ? surveySections(r)
              : r.stage === 'stage6'
                ? stage6Sections(r)
                : r.stage === 'medicineroad'
                  ? medicineSections(r)
                  : r.stage === 'reedwater'
                    ? reedwaterSections(r)
                    : r.stage === 'stage5'
                      ? stage5Sections(r)
                      : r.stage === 'stage4'
                        ? stage4Sections(r)
                        : stage2Sections(r),
    epilogue: r.epilogue.map((k) => dt(`epilogue.${r.stage}.${k}`, k)),
    epilogueIds: [...r.epilogue],
  };
  lab.results.value = view;
}

/** M32c: the Stage 5 ledger strip of the HUD (icon states and the screen-reader text). */
function stage5LedgerStrip(world: World): Pick<StageHudView, 'ledgers'> {
  const run = world.run;
  const def = run ? STAGES[run.stage] : undefined;
  if (!run || def?.id !== 'stage5') return {};
  const l = stage5Ledgers(run, def);
  if (!l) return {};
  const reserve = l.reserve.some((c) => c.state === 'lost' || c.state === 'contested')
    ? 1
    : l.reserve.some((c) => c.state === 'recovered')
      ? 2
      : 0;
  const warning = !l.warning ? 0 : l.perimeter === 'strained' ? 1 : 2;
  const committed = l.anchors.filter((a) => a.state === 'committed').length;
  const evidence =
    l.anchors.length > 0 && committed === l.anchors.length
      ? 2
      : l.anchors.some((a) => a.state !== 'identified')
        ? 1
        : 0;
  const text = t('m32c.ledgerAnnounce', {
    reserve: t(`m32c.ledgerState.reserve.${reserve}` as TextId),
    warning: t(`m32c.ledgerState.warning.${warning}` as TextId),
    evidence: t(`m32c.ledgerState.evidence.${evidence}` as TextId),
  });
  const label = (id: 'reserve' | 'warning' | 'evidence', v: number): [string, string] => [
    t(`m32c.ledgerName.${id}` as TextId),
    t(`m32c.ledgerShort.${id}.${v}` as TextId),
  ];
  const labels = {
    reserve: label('reserve', reserve),
    warning: label('warning', warning),
    evidence: label('evidence', evidence),
  };
  return { ledgers: { reserve, warning, evidence, text, labels } };
}

/** M34d: the Medicine Road convoy strip of the HUD (B8 icons, names, states, the sentence). */
function medicineStrip(world: World): Pick<StageHudView, 'medicine'> {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.mr || STAGES[run.stage]?.id !== 'medicineroad') return {};
  const l = unpackMedLedger(j.mr);
  const vehicle = l.vehicle;
  const cases = l.cases.some((c) => c.custody === Custody.Displaced)
    ? 1
    : l.cases.some((c) => c.custody === Custody.Recovered)
      ? 2
      : 0;
  const secured = l.cases.filter((c) => c.custody !== Custody.Displaced).length;
  const scuffed = l.cases.filter((c) => c.seal === Seal.Scuffed).length;
  const repairs = l.repairs.some((r) => r.state === RepairState.Interrupted)
    ? 1
    : l.repairs.every((r) => r.state === RepairState.Completed)
      ? 2
      : 0;
  const route = l.obstructions.every((o) => o.state === Clearance.Reopened)
    ? 2
    : l.obstructions.some((o) => o.state === Clearance.BeingCleared)
      ? 1
      : 0;
  const icons = [
    {
      id: 'vehicle',
      sheet: 'icons-mr-vehicle',
      col: vehicle,
      row: 0,
      name: t('m34d.hud.vehicle'),
      state: t(`m34d.vehicle.${VEHICLE_IDS[vehicle] ?? 'roadworthy'}` as TextId),
    },
    {
      id: 'cases',
      sheet: 'icons-mr-cases',
      col: cases,
      row: 1,
      name: t('m34d.hud.cases'),
      state: t('m34d.hud.casesState', { n: secured }),
    },
    {
      id: 'seals',
      sheet: 'icons-mr-branch',
      col: scuffed > 0 ? 1 : 0,
      row: 0,
      name: t('m34d.hud.seals'),
      state: t('m34d.hud.sealsState', { n: 6 - scuffed }),
    },
    {
      id: 'repairs',
      sheet: 'icons-mr-route',
      col: repairs,
      row: 0,
      name: t('m34d.hud.repairs'),
      state: t(`m34d.hud.repairs.${repairs}` as TextId),
    },
    {
      id: 'route',
      sheet: 'icons-mr-route',
      col: route,
      row: 1,
      name: t('m34d.hud.route'),
      state: t(`m34d.hud.route.${route}` as TextId),
    },
  ];
  const text = icons.map((i) => `${i.name}: ${i.state}`).join('. ');
  return { medicine: { icons, text } };
}

/** M31b: per world, the Stage 4 story moments already captioned and the one on screen. */
const CAPTION = new WeakMap<World, { seen: string[]; key: string; at: number }>();

/**
 * M31b: Stage 4's story moments as captions over the fight (M31c adds Kael's still as a
 * picture-in-picture): the
 * transfer, Soren and Chen arriving and withdrawing, the final withdrawal and Kael. A world
 * restored from a continue does not replay a moment it already holds.
 */
function stage4Caption(world: World): string {
  const run = world.run;
  const j = run?.journey;
  // M32c: a Mission Remix tells no canonical story over the fight (S5-1).
  if (!run || !j || run.remix) return '';
  const def = STAGES[run.stage]!;
  if (def.id !== 'stage4' && def.id !== 'stage5') return '';
  const flags = [
    ...j.story.map((b) => def.beats[b]?.story ?? ''),
    ...j.storyClear.map((b) => def.beats[b]?.storyClear ?? ''),
    ...(j.withdrawals ?? []).map((b) => def.beats[b]?.withdraw ?? ''),
    // M32b: Qiao's run to the bell and the injury's hand-over, as the run records them.
    ...(j.s5?.warning ? ['qiao'] : []),
    ...(j.s5?.injured ? [handoffKey(world)] : []),
  ].filter((f) => f !== '');
  let s = CAPTION.get(world);
  if (!s) {
    const fresh = run.beat === 0 && world.frame < 120;
    CAPTION.set(world, (s = { seen: fresh ? [] : [...flags], key: '', at: 0 }));
  }
  const added = flags.find((f) => !s.seen.includes(f));
  if (added) {
    s.seen.push(added);
    s.key = added;
    s.at = world.frame;
  }
  if (!s.key || world.frame - s.at >= STORY_FRAMES) return '';
  return t(`${def.id === 'stage5' ? 'm32b' : 'm31b'}.story.${s.key}` as TextId);
}

/**
 * M32b (Stage 5 §9.2–§9.3): the hand-over announcement after the Broken Wagon: co-op (Liang
 * becomes the Field Protector), solo Liang (control passes to Sheng) or solo Sheng (Sheng
 * fights on while Liang braces the wagon).
 */
function handoffKey(world: World): string {
  const s5 = world.run?.journey?.s5;
  if (!s5) return '';
  if (s5.supporter >= 0) return 'handoff-coop';
  const liang = HEROES.findIndex((h) => h.id === 'liang-zhen');
  return s5.picks[0] === liang ? 'handoff-liang' : 'handoff-sheng';
}

/**
 * M32b: the Stage 5 results in three parts (spec §19.3): the Fixed Historical Outcome (the
 * same text in every run), Player Performance (the ledgers, the ride and the wagon, the
 * branches and their bonus, Rovan) and Run Integrity (Standard, Assisted, Cheat-Assisted,
 * Continued, the hand-over).
 */
/**
 * M33b results (§28), three blocks as in Stage 5: the fixed outcome (four custody records,
 * property returned, passage restored), the run (the three assets and any consumed
 * consequence, the three zones, protected collateral, branches and per-hero recovery, the
 * gate, the caps with their causes), and integrity. A Cheat-Assisted result says which
 * access unlock persists (Lin Lan) and that nothing else does.
 */
/**
 * M34d (Medicine Road §24.1): the Delivery Report (the six cases, the truck, both repairs, the
 * route and the incidents with their causes), Protective Duty (collateral, branches, Luo's
 * custody, the bikes), the co-op contributions without a winner, and the Highlights.
 */
function medicineSections(r: StageResults): { title: string; lines: string[] }[] {
  const m = r.journey?.medicine;
  if (!m) return [];
  const report: string[] = [
    t('m34d.partsLine', {
      cargo: m.parts.cargo,
      vehicle: m.parts.vehicle,
      repairs: m.parts.repairs,
      route: m.parts.route,
    }),
    ...m.cases.map((c) =>
      t('m34d.caseLine', {
        name: `${dt(`mr.case.${c.id.slice(5).split('-')[0]}`, c.id)} ${c.id.split('-').at(-1)}`,
        custody: t(`m34d.custody.${c.custody}` as TextId),
        seal: t(`m34d.seal.${c.seal}` as TextId),
      }),
    ),
    t('m34d.vehicleLine', { state: t(`m34d.vehicle.${m.vehicle}` as TextId) }),
    ...m.repairs.map((x) =>
      t('m34d.repairLine', {
        name: t(`m34d.repair.${x.id}` as TextId),
        state: t(`m34d.repairState.${x.state}` as TextId),
        n: x.interruptions,
      }),
    ),
    t('m34d.routeLine', {
      done: m.obstructions.reopened,
      total: m.obstructions.total,
      fallbacks: m.obstructions.fallbacks,
    }),
    t('m34d.incidentLine', { n: m.incidents }),
    ...m.causes.map((c) => t('m34d.capLine', { cause: dt(`m34d.cap.${c}`, c) })),
  ];
  const duty: string[] = [
    t('m34d.collateralLine', { n: m.collateral }),
    t(m.beacon ? 'm34d.branch.beacon.done' : 'm34d.branch.beacon.council'),
    t(m.parcel ? 'm34d.branch.parcel.done' : 'm34d.branch.parcel.council'),
    t(m.luoCustody ? 'm34d.luo.custody' : 'm34d.luo.open'),
    ...m.bikes.map((b, slot) =>
      b.available
        ? t('m34d.bikeLine', { n: slot + 1, stability: b.stability })
        : t('m34d.bikeLost', { n: slot + 1 }),
    ),
  ];
  if (m.bonus > 0) duty.push(t('m34d.bonusLine', { n: m.bonus }));
  const out = [
    { title: t('m34d.section.delivery'), lines: report },
    { title: t('m34d.section.duty'), lines: duty },
  ];
  if (m.players > 1)
    out.push({
      title: t('m34d.section.team'),
      lines: m.work.slice(0, m.players).map((w, slot) =>
        t('m34d.workLine', {
          n: slot + 1,
          repairs: w.repairs,
          clears: w.clears,
          recovered: w.recovered,
          racked: w.racked,
        }),
      ),
    });
  out.push({
    title: t('m34d.section.highlights'),
    lines:
      m.highlights.length > 0
        ? m.highlights.map((h) => t(`m34d.highlight.${h.family}` as TextId))
        : [t('m34d.highlight.none')],
  });
  if (r.cheatAssisted)
    out.push({ title: t('m34d.section.integrity'), lines: [t('m34d.recordCheat')] });
  return out;
}

function reedwaterSections(r: StageResults): { title: string; lines: string[] }[] {
  const l = r.journey?.reedwater;
  const def = STAGES.find((s) => s.id === r.stage)!;
  const out: { title: string; lines: string[] }[] = [];
  out.push({
    title: t('m33b.section.fact'),
    lines: [t('m33b.fact.custody'), t('m33b.fact.property'), t('m33b.fact.passage')],
  });
  const perf: string[] = [];
  if (l) {
    perf.push(
      t('m33b.custodyLine', {
        list: l.custody.map((id) => t(`m33b.target.${id}` as TextId)).join(', '),
      }),
    );
    for (const a of l.assets)
      perf.push(
        `${t(`m33b.asset.${a.id}` as TextId)}: ${t(`m33b.assetState.${a.state}` as TextId)}`,
      );
    for (const z of l.zones)
      perf.push(
        `${t(`m33b.zone.${z.id}` as TextId)}: ${t(z.disrupted ? 'm33b.zoneDisrupted' : 'm33b.zoneSafe')}`,
      );
    if (l.evidence.length > 0)
      perf.push(
        t('m33b.evidenceLine', {
          list: l.evidence.map((id) => dt(`weapon.${id}.name`, id)).join(', '),
        }),
      );
    perf.push(t('m33b.collateralLine', { n: l.incidents }));
    perf.push(t(`m33b.gate.${l.gate}` as TextId));
    l.recovery.forEach((c, slot) => {
      if (c > 0)
        perf.push(
          t('m33b.recoveryLine', { n: slot + 1, choice: t(`m33b.recovery.${c}` as TextId) }),
        );
    });
    for (const c of l.causes)
      perf.push(t('m33b.capLine', { cause: t(`m33b.cap.${c.slice(10)}` as TextId) }));
  }
  for (const b of r.branches) {
    const key = `stage.${r.stage}.branch.${b.id}`;
    const name = dt(key, def.beats[b.beat]?.branch?.name ?? b.id);
    perf.push(`${name}: ${t(`m20.outcome.${b.outcome}` as TextId)}`);
  }
  if (l && l.bonus > 0) perf.push(t('m32b.bonusLine', { n: l.bonus }));
  out.push({ title: t('m33b.section.performance'), lines: perf });
  out.push({
    title: t('m33b.section.integrity'),
    lines: [
      r.cheatAssisted
        ? t('m33b.recordCheat')
        : r.standard
          ? t('m31b.recordStandard')
          : t('m31b.recordOpen'),
      r.continuesUsed > 0 ? t('m32b.continued', { n: r.continuesUsed }) : t('m32b.unbroken'),
    ],
  });
  return out;
}

function stage5Sections(r: StageResults): { title: string; lines: string[] }[] {
  const j = r.journey;
  const l = j?.stage5;
  const def = STAGES.find((s) => s.id === r.stage)!;
  const out: { title: string; lines: string[] }[] = [];
  out.push({
    title: t('m32b.section.fact'),
    lines: [t('m32b.fact.qiao'), t('m32b.fact.liang'), t('m32b.fact.rovan'), t('m32b.fact.oren')],
  });
  const perf: string[] = [];
  if (l) {
    perf.push(
      ...(j?.rescues ?? []).map(
        (x) =>
          `${t(`m25.unit.${x.id}` as TextId)}: ${t(`objective.ladder.people.${x.stateId}` as TextId)}` +
          (x.branch ? ` · ${t('m28.branchRescue')}` : ''),
      ),
    );
    perf.push(
      t('m32b.reserveLine', {
        list: l.reserve
          .map(
            (c) =>
              `${t(`m32b.reserve.${c.id}` as TextId)} ${t(`m32b.reserveState.${c.state}` as TextId)}`,
          )
          .join(', '),
      }),
    );
    perf.push(t('m32b.warningLine', { state: t(`m32b.perimeter.${l.perimeter}` as TextId) }));
    perf.push(
      t('m32b.anchorsLine', { n: l.anchors.filter((a) => a.state === 'committed').length }),
    );
    perf.push(t('m32b.collateralLine', { n: l.incidents }));
    perf.push(
      t('m32b.transportLine', { n: l.dismounts, state: t(`m32b.wagon.${l.wagon}` as TextId) }),
    );
  }
  const cap = r.capture;
  if (cap) perf.push(t(`m32b.capture.${cap.route === 1 ? 'resolve' : 'forced'}` as TextId));
  for (const b of r.branches) {
    const key = `stage.${r.stage}.branch.${b.id}`;
    const name = dt(key, def.beats[b.beat]?.branch?.name ?? b.id);
    perf.push(`${name}: ${t(`m20.outcome.${b.outcome}` as TextId)}`);
  }
  if (l && l.bonus > 0) perf.push(t('m32b.bonusLine', { n: l.bonus }));
  out.push({ title: t('m32b.section.performance'), lines: perf });
  out.push({
    title: t('m32b.section.integrity'),
    lines: [
      r.cheatAssisted
        ? t('m31b.recordCheat')
        : (r.aids ?? []).length > 0
          ? t('m31b.recordAssisted', {
              aids: (r.aids ?? []).map((a) => t(`m31b.aid.${a}` as TextId)).join(', '),
            })
          : r.standard
            ? t('m31b.recordStandard')
            : t('m31b.recordOpen'),
      r.continuesUsed > 0 ? t('m32b.continued', { n: r.continuesUsed }) : t('m32b.unbroken'),
      ...(l?.injured
        ? [t(l.supporter >= 0 ? 'm32b.integrity.supporter' : 'm32b.integrity.handover')]
        : []),
    ],
  });
  return out;
}

/** M28: per world, the story moments already seen and the one on screen (from its frame). */
const PIP = new WeakMap<World, { seen: number; shot: string; at: number }>();

/**
 * M28: the Prepared Route's moment over the fight once the run reaches it (the radio, the
 * cabin, the escape). A world that already holds a moment (a continue) does not replay it.
 */
function storyPip(world: World): { shot: string; ms: number } | null {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j) return null;
  const def = STAGES[run.stage]!;
  const flags = [
    ...j.story.map((b) => def.beats[b]?.story ?? ''),
    ...j.storyClear.map((b) => def.beats[b]?.storyClear ?? ''),
  ];
  let s = PIP.get(world);
  if (!s) PIP.set(world, (s = { seen: flags.length, shot: '', at: 0 }));
  if (flags.length > s.seen) {
    s.seen = flags.length;
    s.shot =
      STAGE3_STORY_SHOTS[flags.at(-1)!] ??
      STORM_STORY_SHOTS[flags.at(-1)!] ??
      STAGE4_STORY_SHOTS[flags.at(-1)!] ??
      '';
    s.at = world.frame;
  }
  const shot = [...S3_PREPARED_ROUTE.shots, ...SQ_MOMENTS.shots, ...S4_MOMENTS.shots].find(
    (x) => !('motif' in x) && x.id === s.shot,
  );
  const ms = Math.round(((world.frame - s.at) * 1000) / 60);
  if (!shot || 'motif' in shot || ms >= shot.ms) return null;
  return { shot: s.shot, ms };
}

/** M32c: per world, the Stage 5 moments already shown and the one on screen (from its frame). */
const PIP5 = new WeakMap<World, { seen: Set<string>; cine: string; at: number }>();

/** M32c: which Stage 5 moments the run has reached (by its record and the beat it is in). */
function stage5Reached(world: World): string[] {
  const run = world.run!;
  const def = STAGES[run.stage]!;
  const s5 = run.journey?.s5;
  const beat = def.beats[run.beat]?.id ?? '';
  const boss = world.encounter?.boss;
  return STAGE5_MOMENT_TRIGGERS.filter((t) => {
    const on = t.on;
    if ('enter' in on) return on.enter === beat;
    if (on.flag === 'warning') return (s5?.warning ?? 0) > 0;
    if (on.flag === 'injury') return (s5?.injured ?? 0) > 0;
    return beat === 'road-cutter' && (boss?.capture ?? 0) > 0;
  }).map((t) => t.cine);
}

/**
 * M32c (plan decision 4): Stage 5's in-stage chapters as a picture-in-picture over the fight
 * (the fight never stops, so co-op and Wi-Fi stay in step): *The Weight That Did Not Match*,
 * *False Colours*, *The Empty Post*, *Lifted Clear* (inside the protected transition's hold)
 * and *The Road-Cutter in Custody*. A multi-shot moment plays its shots in turn. A world
 * restored from a continue does not replay what it already holds; a Remix shows none (its
 * chapters are Remix cards).
 */
function stage5Pip(world: World): { shot: string; ms: number } | null {
  const run = world.run;
  if (!run || run.remix || STAGES[run.stage]?.id !== 'stage5') return null;
  const reached = stage5Reached(world);
  let s = PIP5.get(world);
  if (!s) {
    const fresh = run.beat === 0 && world.frame < 120;
    PIP5.set(world, (s = { seen: new Set(fresh ? [] : reached), cine: '', at: 0 }));
  }
  const added = reached.find((c) => !s.seen.has(c));
  if (added) {
    s.seen.add(added);
    s.cine = added;
    s.at = world.frame;
  }
  const cine = STAGE5_MOMENTS.find((c) => c.id === s.cine);
  if (!cine) return null;
  let ms = Math.round(((world.frame - s.at) * 1000) / 60);
  for (const shot of cine.shots) {
    if ('motif' in shot) continue;
    if (ms < shot.ms) return { shot: shot.id, ms };
    ms -= shot.ms;
  }
  return null;
}

/** M33b: per world, the Reedwater moments already shown and the one on screen. */
const PIPRW = new WeakMap<World, { seen: Set<string>; cine: string; at: number }>();

/**
 * M33b: Cassian's entrance (entering the Toll Run) and the recovered records (Cassian
 * handed off on the deck) as pictures-in-picture over the fight. A world restored from a
 * continue does not replay what it already holds.
 */
function reedwaterPip(world: World): { shot: string; ms: number } | null {
  const run = world.run;
  if (!run || STAGES[run.stage]?.id !== 'reedwater') return null;
  const beat = STAGES[run.stage]!.beats[run.beat]?.id ?? '';
  const reached = REEDWATER_MOMENT_TRIGGERS.filter((x) =>
    'enter' in x.on
      ? x.on.enter === beat
      : ((run.journey?.rw?.custody ?? 0) & 8) !== 0 && beat === 'ferry-deck',
  ).map((x) => x.cine);
  let s = PIPRW.get(world);
  if (!s) {
    const fresh = world.frame < 120;
    PIPRW.set(world, (s = { seen: new Set(fresh ? [] : reached), cine: '', at: 0 }));
  }
  const added = reached.find((c) => !s.seen.has(c));
  if (added) {
    s.seen.add(added);
    s.cine = added;
    s.at = world.frame;
  }
  const cine = REEDWATER_MOMENTS.find((c) => c.id === s.cine);
  const shot = cine?.shots[0];
  if (!shot || 'motif' in shot) return null;
  const ms = Math.round(((world.frame - s.at) * 1000) / 60);
  return ms < shot.ms ? { shot: shot.id, ms } : null;
}

/** M28 results lines: each rescue's condition, the research record, horses, Garran. */
function stage3Lines(r: StageResults): string[] {
  const j = r.journey;
  if (!j) return [];
  const out: string[] = [];
  out.push(t('m28.recordLine', { state: t(`objective.case.${j.record}` as TextId) }));
  out.push(t('m28.horsesLine', { n: j.breaks }));
  const c = r.capture;
  if (c)
    out.push(
      `${t(`m28.capture.${c.route}` as TextId)} · ${t(`m28.hook.${c.gunLost}` as TextId)} · ${t('m28.redirects', { n: j.redirects })}`,
    );
  return out;
}

/** M30 results lines: the bridge anchor, the wagon brake, the recoveries, Mara. */
function stormLines(r: StageResults): string[] {
  const j = r.journey;
  if (!j) return [];
  const out: string[] = [];
  out.push(t('m30.anchorLine', { state: t(`m30.anchor.${j.record}` as TextId) }));
  out.push(t(`m30.brake.${j.brake ?? 'none'}` as TextId));
  out.push(t('m30.recoveries', { n: j.rescues.filter((x) => x.recovered).length }));
  const c = r.capture;
  if (c) out.push(t(`m28.capture.${c.route}` as TextId));
  return out;
}

/**
 * M31b: the Chain-of-Custody Result Ledger (Stage 4 spec §19.2) in its five sections:
 * Evidence Integrity, People Protected, Combat and Restraint, Road Performance, and
 * Recognition and Records. A rival's withdrawal is told, never counted.
 */
function stage4Sections(r: StageResults): { title: string; lines: string[] }[] {
  const j = r.journey;
  const c = j?.custody;
  const def = STAGES.find((s) => s.id === r.stage)!;
  const out: { title: string; lines: string[] }[] = [];
  if (c)
    out.push({
      title: t('m31b.section.evidence'),
      lines: [
        t('m31b.originalsLine', { state: dt(`m31b.originals.${c.originals}`, c.originals) }),
        t('m31b.breachesLine', { n: c.breaches }),
        t('m31b.recorderLine', { state: t(`m31b.recorder.${c.recorder}` as TextId) }),
      ],
    });
  if (j)
    out.push({
      title: t('m31b.section.people'),
      lines: j.rescues.map(
        (x) =>
          `${t(`m25.unit.${x.id}` as TextId)}: ${t(`objective.ladder.testimony.${x.stateId}` as TextId)}` +
          (x.branch ? ` · ${t('m28.branchRescue')}` : ''),
      ),
    });
  const st = r.stats;
  const cap = r.capture;
  out.push({
    title: t('m31b.section.combat'),
    lines: [
      ...(cap ? [t(`m31b.capture.${cap.route === 1 ? 'resolve' : 'forced'}` as TextId)] : []),
      t('m31b.restraintLine', { defeated: st.defeated, surrendered: st.surrendered }),
      ...(j?.withdrawals ?? []).map((w) => t(`m31b.withdrawal.${w}` as TextId)),
    ],
  });
  out.push({
    title: t('m31b.section.road'),
    lines: [
      t('m31b.roadLine', { n: j?.breaks ?? 0 }),
      ...r.branches.map((b) => {
        const key = `stage.${r.stage}.branch.${b.id}`;
        const name = dt(key, def.beats[b.beat]?.branch?.name ?? b.id);
        return `${name}: ${t(`m20.outcome.${b.outcome}` as TextId)}`;
      }),
    ],
  });
  out.push({
    title: t('m31b.section.records'),
    lines: [
      r.cheatAssisted
        ? t('m31b.recordCheat')
        : (r.aids ?? []).length > 0
          ? t('m31b.recordAssisted', {
              aids: (r.aids ?? []).map((a) => t(`m31b.aid.${a}` as TextId)).join(', '),
            })
          : r.standard
            ? t('m31b.recordStandard')
            : t('m31b.recordOpen'),
      t('m31b.continuesLine', { n: r.continuesUsed }),
    ],
  });
  return out;
}

/** M20 results lines: Preservation, Civil-Protection Response and Marek's capture. */
function stage2Lines(r: StageResults): string[] {
  if (
    r.stage === 'stage4' ||
    r.stage === 'stage5' ||
    r.stage === 'reedwater' ||
    r.stage === 'medicineroad' ||
    r.stage === 'stage6' ||
    r.stage === 'vanishingsurvey' ||
    r.stage === 'roadbetween' ||
    r.stage === 'stage7' ||
    r.stage === 'stage8'
  )
    return [];
  if (r.journey && r.stage === 'storm') return stormLines(r);
  if (r.journey) return stage3Lines(r);
  const out: string[] = [];
  const p = r.preservation;
  if (p) {
    const band = GREENHOUSE!.grades.find((g) => g.id === p.grade);
    out.push(
      t('m20.preservation', {
        grade: dt(`gh.grade.${p.grade}`, band?.name ?? p.grade),
        n: p.percent,
      }),
    );
  }
  const res = r.response;
  if (res) out.push(t('m20.response', { grade: res.grade, n: res.percent, r: res.rewinds }));
  const c = r.capture;
  if (c) {
    const gun = t(`m20.gun.${c.gunLost}` as TextId, { n: c.gunAmmo });
    const scorch =
      c.scorch === 0
        ? t('m20.scorch.0')
        : c.scorchStops > 0 && c.scorch !== 3
          ? t('m20.scorch.stopped')
          : t('m20.scorch.done');
    out.push(
      `${t(`m20.capture.${c.route}` as TextId)} · ${t(`m20.intercept.${c.intercept}` as TextId)} · ${gun} · ${scorch}`,
    );
  }
  return out;
}

/** M20 results sections: the branch outcomes and the itemised Preservation Ledger. */
function stage2Sections(r: StageResults): { title: string; lines: string[] }[] {
  const out: { title: string; lines: string[] }[] = [];
  const def = STAGES.find((s) => s.id === r.stage)!;
  // M28: every rescued person's condition (the branch's operator marked).
  if (r.journey && r.journey.rescues.length > 0)
    out.push({
      title: t('m28.rescuesTitle'),
      lines: r.journey.rescues.map(
        (x) =>
          `${t(`m25.unit.${x.id}` as TextId)}: ${t(`objective.ladder.rescue.${x.stateId}` as TextId)}` +
          (x.branch ? ` · ${t('m28.branchRescue')}` : '') +
          (x.recovered ? ` · ${t('m30.recovered')}` : ''),
      ),
    });
  if (r.branches.length > 0)
    out.push({
      title: t('m20.branchesTitle'),
      lines: r.branches.map((b) => {
        const key = `stage.${r.stage}.branch.${b.id}`;
        const name = dt(key, def.beats[b.beat]?.branch?.name ?? b.id);
        const outcome = t(`m20.outcome.${b.outcome}` as TextId);
        const artifact =
          b.outcome === 1
            ? ` · ${t('m20.artifact', { name: dt(`${key}.artifact`, def.beats[b.beat]?.branch?.artifactName ?? b.artifact) })}`
            : '';
        return `${name}: ${outcome}${artifact}`;
      }),
    });
  const p = r.preservation;
  if (p)
    out.push({
      title: t('m20.ledgerTitle'),
      lines: p.assets.map((a) => {
        const beat = def.beats[a.beat]!;
        const room = dt(`stage.${r.stage}.beat.${beat.id}.name`, beat.name);
        const kind = GREENHOUSE!.ledger[a.kind]!;
        return `${room} · ${dt(`gh.asset.${kind.id}`, kind.name)} ${a.condition}/${kind.condition} · ${t(`gh.state.${a.state}` as TextId)}`;
      }),
    });
  return out;
}

/** M9 Arena panel lines for a stage run: beat, phase, locks, continues and checkpoint. */
function stageLines(session: GameSession): string[] {
  const world = session.world;
  const run = world.run;
  if (!run) return [];
  const def = STAGES[run.stage]!;
  const beat = def.beats[run.beat]!;
  const phase = ['walking', 'camera lock', 'transition', 'defeated', 'complete'][run.phase] ?? '?';
  const cp = run.checkpoint ? `beat ${run.checkpoint.beat + 1}` : 'none';
  return [
    `${def.name} · beat ${run.beat + 1}/${def.beats.length} ${beat.name} · ${phase}`,
    `locks ${run.locksDone}/${lockCount(beat)} · continues ${run.continues} (used ${run.continuesUsed}) · checkpoint ${cp}`,
    `workers ${run.stats.workersFreed}/${run.workersTotal} · clues ${run.stats.clues + run.stats.evidence}/${run.cluesTotal} · time ${clock(run.stats.frames)}`,
  ];
}

const RIDER_STATE_TEXT = ['riding', 'action', 'skid', 'down: rescue window', 'out', 'dismounted'];
const ENEMY_STATE_TEXT = [
  'entering (warned)',
  'approach',
  'wind-up',
  'strike',
  'recovery',
  'cutoff',
  'brake-fade',
  'crash',
  'dismounted',
  'breakaway',
];

/** M17 Arena panel lines for a mounted pursuit: riders, Road Riders and the record. */
function pursuitLines(session: GameSession): string[] {
  const p = session.world.pursuit!;
  const c = CORRIDORS[p.corridor]!;
  const r = p.record;
  const pct = (x: number) => Math.round((100 * (x - c.start)) / (c.finish - c.start));
  const riders = p.riders.map((x) => {
    const f = heroOf(session.world, x.slot);
    const kit = f ? mountedKit(f.hero) : [];
    const act = x.action >= 0 ? ` · ${kit[x.action]?.name ?? ''}` : '';
    return `P${x.slot + 1} ${RIDER_STATE_TEXT[x.state] ?? '?'}${act} · ${pct(x.x)}% · Stability ${x.stability}${x.critical ? ' CRITICAL' : ''} · speed ${(x.speed / 256).toFixed(1)}`;
  });
  const enemies = p.enemies.map(
    (e) =>
      `Road Rider ${e.id - RIDER_ID_BASE + 1}: ${ENEMY_STATE_TEXT[e.state] ?? '?'} · Stability ${e.stability}/${e.maxStability}${e.critical ? ' CRITICAL' : ''} · Health ${e.health}${e.target >= 0 ? ` · on P${e.target + 1}` : e.equipment >= 0 ? ' · on equipment' : ''}`,
  );
  const rec = responseRecord(p);
  const phase = ['riding', 'braking at the gate', 'complete'][p.phase] ?? '?';
  return [
    `${c.name} · ${phase} · gate ${p.checkpoint + 1}/${c.checkpoints.length} · time ${clock(r.frames)}${p.assist ? ' · steering assistance' : ''}`,
    ...riders,
    `impacts ${r.impacts} · crashes ${r.crashes} · rewinds ${r.rewinds} · rescues ${r.rescues}/${r.rescueChances} · dismounted ${r.dismounted} · broke away ${r.brokeAway} · equipment lost ${r.equipmentLost} · saves ${r.saves} · intercepts ${r.intercepts}`,
    `record ${rec.lines.map((l) => `${l.id} ${l.grade}`).join(' · ')} · mastery ${rec.mastery ? 'yes' : 'no'}`,
    ...enemies.slice(0, 6),
  ];
}

const ASSET_STATE_TEXT = ['sound', 'damaged', 'critical', 'safe fallback', 'lost'];

/** M18 Arena panel lines for a greenhouse room: the Ledger, the room's systems and the record. */
function greenhouseLines(session: GameSession): string[] {
  const gh = session.world.greenhouse;
  if (!gh) return [];
  const room = ROOMS[gh.room]!;
  const G = GREENHOUSE!;
  const grade = ledgerGrade(gh);
  const r = gh.record;
  const assets = gh.assets.map(
    (a) =>
      `${a.name} ${a.condition}/${G.ledger[a.kind]!.condition} ${ASSET_STATE_TEXT[a.state] ?? '?'}`,
  );
  const lost = gh.assets.filter((a) => a.state === AssetState.Lost).length;
  return [
    `${room.name} · Ledger ${grade.name} ${grade.score}% · circulation ${circulating(gh) ? 'on' : 'off'} · lost ${lost}`,
    assets.join(' · '),
    `opened ${r.opened} · broken ${r.broken} · eaten ${r.eaten} · repairs ${r.repairs} (+${r.repaired}) · asset hits ${r.assetHits} (-${r.damage}) · fallbacks ${r.fallbacks}`,
    `rack topples ${r.topples} · righted ${r.rights} · fits ${r.fits} · purges ${r.purges} · redirects ${r.redirects} (co-op ${r.coopRedirects}) · lashes ${r.lashes} · grenades: blasts ${r.blasts} secured ${r.secured} returned ${r.returned}`,
  ];
}

export function refreshArena(session: GameSession, lab: LabState): void {
  const world = session.world;
  if (lab.riding.value !== (world.pursuit !== null)) lab.riding.value = world.pursuit !== null;
  if (world.pursuit) {
    if (!lab.visible.value && lab.arena.value.running) return;
    const lines = pursuitLines(session);
    const prev = lab.arena.value;
    if (!(prev.running && prev.lines.join('|') === lines.join('|')))
      lab.arena.value = { running: true, lines };
    return;
  }
  const enc = world.encounter;
  if (!enc) {
    if (lab.arena.value.running || lab.arena.value.lines.length === 0)
      lab.arena.value = { running: false, lines: ['Lab mode: pick an arena and press Start.'] };
    return;
  }
  if (!lab.visible.value && lab.arena.value.running) return;
  const d = difficultyOf(world);
  const u = usage(world);
  const heroes = [0, 1].flatMap((slot) => {
    const h = heroOf(world, slot);
    return h ? [`P${slot + 1} pressure ${u.pressure.get(h.id) ?? 0}/${d.cap}`] : [];
  });
  const l = enc.log;
  const who = world.bodies.find((b) => b.id === l.enemy);
  const verdict =
    l.frame > 0 && who
      ? `last: ${ENEMIES[who.hero]?.name ?? '?'} ${routeAction(l.code)?.name ?? ''} → ${VERDICT_TEXT[l.verdict] ?? '?'} (f${l.frame})`
      : 'last: no decision yet';
  const enemies = world.bodies
    .filter((b) => b.team === 'enemy' && profileOf(b))
    .map((e) => {
      const mode = e.threat > 0 ? `commits ${e.threat}` : (AI_MODE[e.aiMode] ?? '');
      return `${ENEMIES[e.hero]?.name ?? '?'} ${e.health}/${e.maxHealth} · ${STATE_NAMES[e.state] ?? e.state} · ${mode}`;
    });
  const lines = [
    ...stageLines(session),
    ...greenhouseLines(session),
    `threat ${u.total}/${budgetOf(world)} · attackers ${u.attackers}/${d.attackers[coopIndex(world)]} · projectiles ${u.projectiles}/${d.projectiles[coopIndex(world)]} · hard CC ${u.hardCC}/${d.hardCC}`,
    heroes.join(' · '),
    `peak committed ${enc.peakCommitted} · off-screen warned ${enc.offscreenWarned} · unwarned ${enc.offscreenUnwarned}`,
    verdict,
    ...enemies.slice(0, 8),
  ];
  const prev = lab.arena.value;
  if (prev.running && prev.lines.join('|') === lines.join('|')) return;
  lab.arena.value = { running: true, lines };
}

const TARGET_STATE_TEXT = ['', 'airborne', 'stagger', 'down'];

/** M16: a reciprocal handoff names its route (Crosswind Temper, Rising Ember Relay). */
function routeText(b: Fighter): string {
  const r = handoffRoute(b);
  return r ? ` (${r.name})` : '';
}

/** M8 Co-op panel: invitation, open handoffs, the last bundle and event, telemetry. */
export function refreshCoop(session: GameSession, lab: LabState): void {
  const world = session.world;
  const c = world.coop;
  const who = (id: number) => {
    const b = world.bodies.find((x) => x.id === id);
    if (!b) return '?';
    if (b.team === 'hero') return `P${b.slot + 1}`;
    return kitOf(b)?.name ?? ENEMIES[b.hero]?.name ?? 'Dummy';
  };
  const inv = c.invite;
  const from = inv ? world.bodies.find((b) => b.id === inv.from) : undefined;
  const invite =
    inv && from
      ? {
          from: from.slot,
          to: 1 - from.slot,
          left: inviteLeft(world),
          name: TEAM_FINISHERS[inv.finisher]?.name ?? 'Team finisher',
        }
      : null;
  const handoffs = world.bodies
    .filter((b) => b.handoff > 0 && world.frame >= b.handoffAt)
    .map(
      (b) =>
        `handoff on ${who(b.id)}: ${TARGET_STATE_TEXT[b.handoff] ?? '?'}${routeText(b)} from ${who(b.handoffFrom)}, ${handoffLeft(world, b)} frames left`,
    );
  const l = c.log;
  const denied =
    l.kind === CoopEvent.Unavailable || l.kind === CoopEvent.Invalid
      ? ` (${TEAM_DENIED_TEXT[l.detail] ?? '?'})`
      : '';
  const last =
    l.frame > 0
      ? `last: ${COOP_EVENT_TEXT[l.kind] ?? '?'}${denied} · ${who(l.actor)} (f${l.frame})`
      : 'last: none yet';
  const bundle =
    c.bundleFrame > 0
      ? `last bundle: ${c.bundleHits} hits on ${who(c.bundleTarget)}, dominant ${routeAction(c.bundleDominant)?.name ?? '?'} (f${c.bundleFrame})`
      : 'last bundle: none yet';
  const lines = [
    invite
      ? `invitation: P${invite.from + 1} → P${invite.to + 1} confirm, ${invite.left} frames left`
      : 'invitation: none',
    ...(handoffs.length ? handoffs : ['handoff: none open']),
    bundle,
    last,
    `handoffs ${c.handoffs} (reciprocal ${c.reciprocal}) · team finishers ${c.finishers} · bundles ${c.bundles} · assists ${c.assists} · rescues ${c.rescues}`,
  ];
  const prev = lab.coop.value;
  const same =
    prev.lines.join('|') === lines.join('|') &&
    JSON.stringify(prev.invite) === JSON.stringify(invite);
  if (!same) lab.coop.value = { lines, invite };
}

/**
 * M36e (Stage 6 §23, plan decision 8): the five assets with their causes, the optional
 * results, cargo, loads, pressure, Collateral Care and the branch bonus; the integrity; the
 * co-op contributions without a winner. No Story Highlights (§31).
 */
function stage6Sections(r: StageResults): { title: string; lines: string[] }[] {
  const m = r.journey?.stage6;
  if (!m) return [];
  const state = (id: string) => dt(`s6.state.${id}`, id);
  const assets = m.assets.map((a) =>
    t('m36e.assetLine' as TextId, {
      name: dt(`s6.asset.${a.id.replace(/^asset\./, '')}`, a.id),
      state: state(a.condition),
      causes: a.causes.length
        ? a.causes.map((c) => dt(`m36b.device.${c.split('.').at(-1)}`, c)).join(', ')
        : t('m36e.noCause' as TextId),
    }),
  );
  const duty: string[] = [
    m.microgrid === 'open'
      ? t('m36e.branchOpen' as TextId, { name: t('s6.branch.keep-the-current' as TextId) })
      : t(`s6.state.microgrid.${m.microgrid}` as TextId),
    m.robots === 'open'
      ? t('m36e.branchOpen' as TextId, { name: t('s6.branch.every-helping-hand' as TextId) })
      : t(`s6.state.robots.${m.robots}` as TextId),
    ...m.cargo.map((c, i) =>
      t('m36e.cargoLine' as TextId, { n: i + 1, state: state(c.state), k: c.interruptions }),
    ),
    ...m.loads.map((l, i) =>
      t('m36e.loadLine' as TextId, { n: i + 1, state: dt(`m36e.load.${l.state}`, l.state) }),
    ),
    t('m36e.pressureLine' as TextId, { n: m.pressure.count, escorts: m.escorts }),
    ...m.bikes.map((b, slot) =>
      b.available
        ? t('m36e.bikeLine' as TextId, { n: slot + 1, stability: b.stability })
        : t('m36e.bikeLost' as TextId, { n: slot + 1 }),
    ),
    t('m36e.collateralLine' as TextId, { n: m.collateral, k: m.incidents }),
    t('m36e.tomasLine' as TextId),
  ];
  if (m.bonus > 0) duty.push(t('m36e.bonusLine' as TextId, { n: m.bonus }));
  duty.push(t(`m36e.integrity.${m.integrity}` as TextId));
  const out = [
    { title: t('m36e.section.assets' as TextId), lines: assets },
    { title: t('m36e.section.duty' as TextId), lines: duty },
  ];
  if (m.players > 1)
    out.push({
      title: t('m36e.section.team' as TextId),
      lines: [t('m36e.teamLine' as TextId)],
    });
  return out;
}

/**
 * M39e (Stage 7 §16, §17): the Ledger Report. Each record's state and integrity (named only once
 * authenticated, plan decision 10), each group's state and condition, the property ledgers,
 * Wenshou's allocations, the ride's gates, the nodes, Silas's purge and custody, the crew's
 * custody, the branches, active time and the integrity. No Story Highlights (§20).
 */
function stage7Sections(r: StageResults): { title: string; lines: string[] }[] {
  const m = r.journey?.stage7;
  if (!m) return [];
  const LEDGER = [
    'unlocated',
    'identified',
    'under-erasure',
    'stabilized',
    'secured',
    'authenticated',
  ];
  const INTEG = ['preserved', 'reconstructed', 'essential-core'];
  const GROUP = ['sheltered', 'route-authorized', 'protected-transfer', 'council-safe'];
  const COND = ['protected', 'disrupted', 'emergency-extracted'];
  const records = m.ledgers.map((l) =>
    t('m39e.ledgerLine' as TextId, {
      name: t(ledgerName(l.id, l.state === 'authenticated') as TextId),
      state: t(`s7.ledger.state.${Math.max(0, LEDGER.indexOf(l.state))}` as TextId),
      integrity: t(`s7.integrity.${Math.max(0, INTEG.indexOf(l.integrity))}` as TextId),
    }),
  );
  const people = m.groups
    .filter((g) => g.mandatory || g.state !== 'sheltered')
    .map((g) =>
      t('m39e.groupLine' as TextId, {
        name: t(`s7.group.${g.id.replace(/^group\./, '')}` as TextId),
        state: t(`s7.group.state.${Math.max(0, GROUP.indexOf(g.state))}` as TextId),
        condition: t(`s7.condition.${Math.max(0, COND.indexOf(g.condition))}` as TextId),
      }),
    );
  const conduct: string[] = [
    ...m.property.map((p) =>
      t('m39e.propertyLine' as TextId, {
        name: dt(`m39e.property.${p.id.replace(/^property\./, '')}`, p.id),
        state: dt(`m39e.property.state.${p.state}`, p.state),
      }),
    ),
    t('m39e.robotLine' as TextId, {
      n: m.robot.filter((a) => a.state === 'consumed').length,
      of: m.robot.length,
    }),
    t('m39e.gateLine' as TextId, { n: m.gates, setup: dt(`m39e.setup.${m.setup}`, m.setup) }),
    t('m39e.nodeLine' as TextId, { n: m.nodeIncidents }),
    t(m.captured ? 'm39e.silas.custody' : 'm39e.silas.open'),
    t('m39e.purgeLine' as TextId, { n: m.purge }),
    t('m39e.custodyLine' as TextId, { n: m.custody, fled: m.fled }),
    ...m.branches.map((b) =>
      t(b.done ? 'm39e.branch.done' : b.skipped ? 'm39e.branch.skipped' : 'm39e.branch.open', {
        name: t(`s7.branch.${b.id.replace(/^branch\.stage7\./, '')}` as TextId),
      }),
    ),
    t('m39e.timeLine' as TextId, {
      time: clock(m.seconds * 60),
      branch: clock(m.branchSeconds * 60),
    }),
    ...m.causes.map((c) => t('m39e.capLine' as TextId, { cause: dt(`m39e.cap.${c}`, c) })),
  ];
  if (m.branchPoints > 0) conduct.push(t('m39e.bonusLine' as TextId, { n: m.branchPoints }));
  conduct.push(t(`m39e.integrity.${m.integrity}` as TextId));
  const out = [
    { title: t('m39e.section.records' as TextId), lines: records },
    { title: t('m39e.section.people' as TextId), lines: people },
    { title: t('m39e.section.conduct' as TextId), lines: conduct },
  ];
  if (m.players > 1)
    out.push({ title: t('m39e.section.team' as TextId), lines: [t('m39e.teamLine' as TextId)] });
  return out;
}

/**
 * M40f (Stage 8 §18, §19): the Intervention Report. The cohorts, the archive and its tokens, the
 * three leaders and the custody ledger, the property ledgers, Wenshou's allocations, the Yard's
 * route and the Hub's gates, Rhea's wearables and answers, ordinary custody, the branches, active
 * time, the caps and the integrity. No Story Highlights.
 */
function stage8Sections(r: StageResults): { title: string; lines: string[] }[] {
  const m = r.journey?.stage8;
  if (!m) return [];
  const short = (id: string) => id.replace(/^[a-z]+\./, '');
  const people = m.cohorts.map((c) =>
    t('m40f.cohortLine' as TextId, {
      name: t(`m40f.cohort.${short(c.id)}` as TextId),
      state: t(`m40f.cohortState.${c.state}` as TextId),
      condition: t(`m40f.condition.${c.condition}` as TextId),
    }),
  );
  const archive = [
    t('m40f.archiveLine' as TextId, { state: t(`m40f.archive.${m.archive}` as TextId) }),
    ...m.tokens.map((k) =>
      t(k.spent ? 'm40f.tokenSpent' : 'm40f.tokenKept', {
        name: t(`m40f.token.${short(k.id)}` as TextId),
      }),
    ),
  ];
  if (m.repeats > 0) archive.push(t('m40f.repeatLine' as TextId, { n: m.repeats }));
  if (m.sealed) archive.push(t('m40f.sealedLine' as TextId));
  const leaders = [
    ...m.leaders.map((l) =>
      t(l.captured ? 'm40f.leader.custody' : 'm40f.leader.open', {
        name: t(`m40f.leader.${l.id}` as TextId),
      }),
    ),
    t('m40f.custodyLedger' as TextId, { n: m.custodyEntries }),
    t('m40f.custodyLine' as TextId, { n: m.custody, fled: m.fled }),
  ];
  const conduct: string[] = [
    ...m.property.map((p) =>
      t('m40f.propertyLine' as TextId, {
        name: t(`m40f.property.${short(p.id)}` as TextId),
        state: t(`m40f.propertyState.${p.state}` as TextId),
      }),
    ),
    t('m40f.robotLine' as TextId, {
      n: m.robot.filter((a) => a.state === 'consumed').length,
      of: m.robot.length,
    }),
    t('m40f.routeLine' as TextId, { state: t(`m40f.route.${m.route}` as TextId), n: m.gates }),
    t('m40f.rheaLine' as TextId, { wearables: m.wearables, answers: m.answers }),
    ...m.branches.map((b) =>
      t(b.done ? 'm40f.branch.done' : b.skipped ? 'm40f.branch.skipped' : 'm40f.branch.open', {
        name: t(`m40f.branch.${b.id.replace(/^branch\.stage8\./, '')}` as TextId),
      }),
    ),
    t('m40f.timeLine' as TextId, {
      time: clock(m.seconds * 60),
      branch: clock(m.branchSeconds * 60),
    }),
    ...m.causes.map((c) => t('m40f.capLine' as TextId, { cause: dt(`m40f.cap.${c}`, c) })),
  ];
  if (m.branchPoints > 0) conduct.push(t('m40f.bonusLine' as TextId, { n: m.branchPoints }));
  conduct.push(t(`m40f.integrity.${m.integrity}` as TextId));
  const out = [
    { title: t('m40f.section.people' as TextId), lines: people },
    { title: t('m40f.section.archive' as TextId), lines: archive },
    { title: t('m40f.section.leaders' as TextId), lines: leaders },
    { title: t('m40f.section.conduct' as TextId), lines: conduct },
  ];
  if (m.players > 1)
    out.push({ title: t('m40f.section.team' as TextId), lines: [t('m40f.teamLine' as TextId)] });
  return out;
}

/**
 * M39e (Stage 7 §20): the record strip from the B11 sheets (3 × 2 cells): the three records'
 * states (named only once authenticated) and the mandatory groups, from the live record, and
 * the sentence for a screen reader.
 */
function stage7Strip(world: World): Pick<StageHudView, 'stage7'> {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.hl || STAGES[run.stage]?.id !== 'stage7') return {};
  const rec = world.m39?.record ?? j.hl;
  const icons = rec.ledgers.map((l, i) => {
    const id = ['acquisition', 'operations', 'strategy'][i]!;
    return {
      id,
      sheet: 'icons-s7-evidence',
      col: l.state % 3,
      row: Math.floor(l.state / 3),
      name: t(ledgerName(`ledger.${id}`, l.state === HlLedgerState.Authenticated) as TextId),
      state: t(`s7.ledger.state.${l.state}` as TextId),
    };
  });
  const mandatory = rec.groups.slice(0, HL_MANDATORY);
  const safe = mandatory.filter((g) => g.state === HlGroupState.CouncilSafe).length;
  const moving = mandatory.some(
    (g) => g.state === HlGroupState.RouteAuthorized || g.state === HlGroupState.ProtectedTransfer,
  );
  const disrupted = mandatory.some((g) => g.actions > 0 && g.state !== HlGroupState.CouncilSafe);
  icons.push({
    id: 'witnesses',
    sheet: 'icons-s7-witness',
    col: disrupted ? 1 : safe === mandatory.length ? 0 : moving ? 2 : 0,
    row: disrupted ? 1 : safe === mandatory.length ? 1 : 0,
    name: t('m39e.hud.witnesses' as TextId),
    state: t('m39e.hud.witnessesState' as TextId, { n: safe, of: mandatory.length }),
  });
  const text = icons.map((i) => `${i.name}: ${i.state}`).join('. ');
  return { stage7: { icons, text } };
}

const S6_CONDITION = ['protected', 'functional', 'bypass'] as const;

/**
 * M36e (plan decision 13): the five Stage 6 assets on the B11 asset sheet (3 × 2 cells), each
 * with its name and its condition from the live record, and the sentence for a screen reader.
 */
function stage6Strip(world: World): Pick<StageHudView, 'stage6'> {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.s6 || STAGES[run.stage]?.id !== 'stage6') return {};
  const rec = world.m36?.record ?? unpackS6Record(j.s6);
  const icons = S6_ASSETS.map((id, a) => {
    const c = assetCondition(rec.ledger, a);
    return {
      id: id.replace(/^asset\./, ''),
      sheet: 'icons-s6-assets',
      col: a % 3,
      row: Math.floor(a / 3),
      name: dt(`s6.asset.${id.replace(/^asset\./, '')}`, id),
      state: t(`s6.state.${S6_CONDITION[c] ?? 'protected'}` as TextId),
    };
  });
  const text = icons.map((i) => `${i.name}: ${i.state}`).join('. ');
  return { stage6: { icons, text } };
}

/**
 * M37d (Vanishing Survey §22, §20): the Survey Report. Every genuine item's custody, condition
 * and causes; the decoys and the wrong marks with their time debits; the terraces, the
 * property ledgers, Ivo's escape pressure; each player's work (no winner) and the Highlights.
 */
function surveySections(r: StageResults): { title: string; lines: string[] }[] {
  const v = r.journey?.survey;
  if (!v) return [];
  const report = v.items.map((i) =>
    t('m37d.itemLine' as TextId, {
      name: dt(`vs.item.${i.id.replace(/^case\./, '')}`, i.id),
      custody: dt(`vs.custody.${i.custody}`, i.custody),
      condition: dt(`vs.condition.${i.condition}`, i.condition),
      causes: i.causes.length
        ? i.causes.map((c) => dt(`m37d.cause.${c}`, c)).join(', ')
        : t('m37d.noCause' as TextId),
    }),
  );
  report.push(
    t('m37d.decoyLine' as TextId, {
      n: v.decoysIdentified,
      of: v.decoys.length,
      wrong: v.wrongMarks,
      seconds: v.debitSeconds,
    }),
  );
  const duty: string[] = [
    ...v.groups.map((g) =>
      t('m37d.groupLine' as TextId, {
        name: dt(`m37d.group.${g.id}`, g.id),
        state: t(
          (g.disrupted
            ? 'vs.group.disrupted'
            : g.cleared
              ? 'vs.group.cleared'
              : 'vs.group.occupied') as TextId,
        ),
      }),
    ),
    ...v.property.map((p) =>
      t('m37d.propertyLine' as TextId, {
        name: dt(`m37d.property.${p.id}`, p.id),
        state: dt(`vs.property.${p.state}`, p.state),
      }),
    ),
    t('m37d.escapeLine' as TextId, { n: v.escape }),
    t(v.captured ? 'm37d.ivo.custody' : 'm37d.ivo.open'),
    t(v.branches[0] ? 'm37d.branch.bench.done' : 'm37d.branch.bench.open'),
    t(v.branches[1] ? 'm37d.branch.margin.done' : 'm37d.branch.margin.open'),
    t('m37d.timeLine' as TextId, {
      time: clock(v.seconds * 60),
      branch: clock(v.branchSeconds * 60),
    }),
    ...v.causes.map((c) => t('m37d.capLine' as TextId, { cause: dt(`grade.${c}`, c) })),
  ];
  if (v.branchPoints > 0) duty.push(t('m37d.bonusLine' as TextId, { n: v.branchPoints }));
  duty.push(t(`m37d.integrity.${v.integrity}` as TextId));
  const out = [
    { title: t('m37d.section.report' as TextId), lines: report },
    { title: t('m37d.section.duty' as TextId), lines: duty },
  ];
  if (v.players > 1)
    out.push({
      title: t('m37d.section.team' as TextId),
      lines: v.work.slice(0, v.players).map((w, slot) =>
        t('m37d.workLine' as TextId, {
          n: slot + 1,
          inspected: w.inspected,
          marked: w.marked,
          tagged: w.tagged,
        }),
      ),
    });
  out.push({
    title: t('m37d.section.highlights' as TextId),
    lines:
      v.highlights.length > 0
        ? v.highlights.map((h) => t(`m34d.highlight.${h.family}` as TextId))
        : [t('m34d.highlight.none')],
  });
  return out;
}

/**
 * M38d (Road Between §10): the Caravan Report. The truck and each crate with its state and
 * condition, each traveller group; conduct (custody, fled, the disarm, the route and the
 * Cache Hut); the branch, the active time, the caps and the integrity; Highlights.
 */
function roadSections(r: StageResults): { title: string; lines: string[] }[] {
  const v = r.journey?.road;
  if (!v) return [];
  const caravan = [
    t('m38d.truckLine' as TextId, { state: dt(`m38d.truck.${v.truck}`, v.truck) }),
    ...v.crates.map((c) =>
      t('m38d.crateLine' as TextId, {
        name: dt(`rb.crate.${c.id.replace(/^crate\./, '')}`, c.id),
        state: dt(`m38d.crate.${c.state}`, c.state),
        condition: dt(`rb.crate.state.${c.condition}`, c.condition),
      }),
    ),
    ...v.travellers.map((g) =>
      t('m38d.groupLine' as TextId, {
        name: dt(`rb.group.${g.id.replace(/^group\./, '')}`, g.id),
        state: t(`rb.group.state.${g.left ? 'left' : g.stumbled ? 'stumbled' : 'with'}` as TextId),
      }),
    ),
  ];
  const conduct: string[] = [
    t('m38d.custodyLine' as TextId, { n: v.custody, fled: v.fled }),
    t(`m38d.disarm.${v.disarm}` as TextId),
    t(v.captured ? 'm38d.renqiao.custody' : 'm38d.renqiao.open'),
    ...v.property.map((p) =>
      t('m38d.propertyLine' as TextId, {
        name: dt(`rb.property.${p.id}`, p.id),
        state: dt(`m38d.property.${p.state}`, p.state),
      }),
    ),
    t(v.branch ? 'm38d.branch.done' : 'm38d.branch.open'),
    t('m38d.timeLine' as TextId, {
      time: clock(v.seconds * 60),
      branch: clock(v.branchSeconds * 60),
    }),
    ...v.causes.map((c) => t('m38d.capLine' as TextId, { cause: dt(`grade.${c}`, c) })),
  ];
  if (v.branchPoints > 0) conduct.push(t('m38d.bonusLine' as TextId, { n: v.branchPoints }));
  conduct.push(t(`m38d.integrity.${v.integrity}` as TextId));
  return [
    { title: t('m38d.section.caravan' as TextId), lines: caravan },
    { title: t('m38d.section.conduct' as TextId), lines: conduct },
    {
      title: t('m38d.section.highlights' as TextId),
      lines:
        v.highlights.length > 0
          ? v.highlights.map((h) => t(`m34d.highlight.${h.family}` as TextId))
          : [t('m34d.highlight.none')],
    },
  ];
}

/**
 * M37d (Vanishing Survey §20): the survey strip from the UI-VS icon sheets (3 × 2 cells):
 * the genuine items' custody, their condition, the market terraces and Ivo's lift, each with
 * its name and state, and the sentence for a screen reader.
 */
function surveyStrip(world: World): Pick<StageHudView, 'survey'> {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.vs || !j.vsr || STAGES[run.stage]?.id !== 'vanishingsurvey') return {};
  const rec = world.m37?.record ?? unpackVsRecord(j.vs);
  const tagged = rec.items.filter(
    (i) => i.custody === VsCustody.Tagged || i.custody === VsCustody.Council,
  ).length;
  const carried = rec.items.some((i) => i.custody === VsCustody.Carried);
  const worst = Math.max(0, ...rec.items.map((i) => i.condition));
  const cleared = rec.groups.filter((g) => g.state === GroupState.Cleared).length;
  const disrupted = rec.groups.some((g) => g.disrupted && g.state !== GroupState.Cleared);
  const moving = rec.groups.some((g) => g.state === GroupState.Evacuating);
  const icons = [
    {
      id: 'items',
      sheet: 'icons-vs-custody',
      col: tagged === VS_ITEMS.length ? 1 : carried ? 0 : 2,
      row: tagged === VS_ITEMS.length ? 1 : 0,
      name: t('m37d.hud.items' as TextId),
      state: t('m37d.hud.itemsState' as TextId, { n: tagged, of: VS_ITEMS.length }),
    },
    {
      id: 'condition',
      sheet: 'icons-vs-condition',
      col: worst,
      row: 0,
      name: t('m37d.hud.condition' as TextId),
      state: t(
        `vs.condition.${worst === ItemCondition.Damaged ? 'damaged' : worst === ItemCondition.Scuffed ? 'scuffed' : 'intact'}` as TextId,
      ),
    },
    {
      id: 'market',
      sheet: 'icons-vs-civic',
      col: disrupted ? 0 : moving ? 1 : 0,
      row: disrupted ? 1 : 0,
      name: t('m37d.hud.market' as TextId),
      state: t('m37d.hud.marketState' as TextId, { n: cleared, of: rec.groups.length }),
    },
    {
      id: 'lift',
      sheet: 'icons-vs-machine',
      col: 2,
      row: 1,
      name: t('m37d.hud.lift' as TextId),
      state: rec.captured
        ? t('m37d.ivo.custody' as TextId)
        : t('m37d.hud.liftState' as TextId, { n: rec.escape }),
    },
  ];
  const text = icons.map((i) => `${i.name}: ${i.state}`).join('. ');
  return { survey: { icons, text } };
}
