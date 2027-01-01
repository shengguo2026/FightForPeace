import { signal } from '@preact/signals';
import {
  OPERATIONS_STINGERS,
  OPS_BOARD_BG,
  OPS_CARD_STILL,
  OPS_F01,
  enemyArt,
  opsGeneratedMusic,
  opsIcon,
  operationPool,
  type OperationPool,
} from '@ffp/platform';
import {
  ENEMIES,
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_SEED_LIMIT,
  opsArena,
  opsEnemy,
  opsGenerate,
  type OpsEnemySource,
  type OpsManifest,
  type OpsObjective,
} from '@ffp/sim';
import { difficultyName, dt, heroName, locale, stageName, t, type TextId } from '../../text/i18n';
import { audio } from '../../media/audio';
import { opsBoardMusic } from '../../media/director';
import { opsBandText } from '../../ui/OperationsHud';
import { OPS_GENERATED, type OpsOrigin, type Shell } from '../shell';
import {
  RewardsPanel,
  SavePanel,
  SavedList,
  ShareLine,
  SharedEntry,
  VariantPanel,
} from './OpsShare';
import { useNav } from '../hooks';
import { ART, Button, Choice, Panel, Screen, hoverFocus } from '../ui';
import { MissionTitleLoop, loopMoves } from './MissionLoop';

/**
 * M41a Random Operations board (plan
 * docs/superpowers/plans/2026-12-30-m41a-random-operations-frame-and-generator.md, decision 4;
 * spec §5.5.2): the duty-room board over UI-RO-BOARD-BG, RO-F01 in its window (its start still
 * under reduced motion or with video off), the steps on one screen in the spec's order
 * (objective, players, difficulty, heroes, loadout, seed rule), Generate, and the briefing as
 * label and value lines with Regenerate and Back to the board. Start stays disabled until M41b
 * (Defeat) and M41c (Safeguard). The next-step guide line says what the board still needs
 * (lesson AZ5b). The root seed comes from `crypto.getRandomValues`, never the clock; the
 * generator itself never reads a clock, a profile or a world.
 */

export type OpsLoadout = 'standard' | 'open';

export interface OpsForm {
  objective: OpsObjective | null;
  players: 1 | 2;
  difficulty: string;
  heroes: (string | null)[];
  loadout: OpsLoadout;
  /** Guo 2026-12-30: enemies from every cleared stage (mixed) or the place's own stage. */
  enemies: OpsEnemySource;
  /** Guo 2026-12-30: the start's extras (cover props, floor weapons, mounted troublemakers). */
  cover: boolean;
  arms: boolean;
  mounted: boolean;
  /** Keep the last root seed on the next Generate (offered once a seed exists). */
  keep: boolean;
  seed: number | null;
}

const FRESH: OpsForm = {
  objective: null,
  players: 1,
  difficulty: 'medium',
  heroes: [null],
  loadout: 'standard',
  enemies: 'mixed',
  cover: false,
  arms: false,
  mounted: false,
  keep: false,
  seed: null,
};

/** The board's choices (kept for the session; saving an operation is M41d). */
export const opsForm = signal<OpsForm>(FRESH);
/** The generated operation the briefing shows, or null on the board. */
export const opsBriefing = signal<OpsManifest | null>(null);
/** The last Generate found no arena that can hold the request. */
export const opsNone = signal(false);
/** M41d: where the briefing's operation came from (generated, saved, a code or a file). */
export const opsOrigin = signal<OpsOrigin>(OPS_GENERATED);

/**
 * M41d: opens an operation on the briefing (a saved one, a code, a file or a variant): the board
 * takes its objective, players, difficulty, options and seed, keeps the heroes that still fit,
 * and co-op gets a partner seat.
 */
export function openOperation(shell: Shell, m: OpsManifest, origin: OpsOrigin): void {
  const pool = shell.active.value ? operationPool(shell.active.value).heroes : [];
  const form = opsForm.value;
  const players = m.players > 1 ? 2 : 1;
  opsForm.value = {
    ...form,
    objective: m.objective,
    players,
    difficulty: m.difficulty,
    enemies: m.enemies,
    cover: m.extras.cover,
    arms: m.extras.arms,
    mounted: m.extras.mounted,
    seed: m.seed,
    keep: true,
    heroes: opsSeats(form.heroes, players, pool),
  };
  if (players === 2 && !shell.partner.value) void shell.setPartnerProfile('guest');
  if (players === 1) shell.partner.value = null;
  opsOrigin.value = origin;
  opsNone.value = false;
  opsBriefing.value = m;
  opsBoardMusic.value = opsGeneratedMusic(m.objective);
  audio.sting(OPERATIONS_STINGERS.generated);
}

/** A fresh 40-bit root seed from the platform's random source (never the clock). */
export function opsRootSeed(): number {
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  return ((a[0]! & 0xff) * 2 ** 32 + a[1]!) % OPS_SEED_LIMIT;
}

/** A seed as ten hex digits in two groups (`3F2A9-1C07B`). */
export function opsSeedText(seed: number): string {
  const h = seed.toString(16).toUpperCase().padStart(10, '0');
  return `${h.slice(0, 5)}-${h.slice(5)}`;
}

/** The localized name of an operation arena (`ops-arena.stage1.canal`). */
export const opsArenaName = (id: string) => dt(`ops.arena.${id.replace(/^ops-arena\./, '')}`, id);
/** The localized name of a target (`ops-target.engineer`). */
export const opsTargetName = (id: string) =>
  dt(`ops.target.${id.replace(/^ops-target\./, '')}`, id);
const enemyName = (kit: string) => dt(`enemy.${kit}.name`, kit);

/** The next-step guide line (lesson AZ5b): what the board still needs. */
export function opsGuide(
  form: OpsForm,
  briefing: OpsManifest | null,
  pool: Pick<OperationPool, 'packages'>,
): { key: TextId; n?: number } {
  if (pool.packages.length === 0) return { key: 'ops.guide.locked' };
  if (briefing)
    return {
      key:
        briefing.objective === 'defeat'
          ? 'ops.guide.briefing.defeat'
          : 'ops.guide.briefing.safeguard',
    };
  if (!form.objective) return { key: 'ops.guide.objective' };
  const seat = form.heroes.findIndex((h) => !h);
  if (seat >= 0) return { key: 'ops.guide.hero', n: seat + 1 };
  return { key: 'ops.guide.generate' };
}

/** Seats resized to the player count; a hero no longer in the pool (or taken) is cleared. */
export function opsSeats(
  heroes: readonly (string | null)[],
  players: number,
  pool: readonly string[],
): (string | null)[] {
  const out: (string | null)[] = [];
  for (let i = 0; i < players; i += 1) {
    const h = heroes[i] ?? null;
    out.push(h && pool.includes(h) && !out.includes(h) ? h : null);
  }
  return out;
}

function generate(shell: Shell, pool: OperationPool, fresh: boolean): void {
  const form = opsForm.value;
  if (!form.objective || form.heroes.some((h) => !h)) return;
  const seed = !fresh && form.keep && form.seed !== null ? form.seed : opsRootSeed();
  const m = opsGenerate({
    seed,
    objective: form.objective,
    difficulty: form.difficulty,
    players: form.players,
    pool: pool.signature,
    enemies: form.enemies,
    cover: form.cover,
    arms: form.arms,
    mounted: form.mounted,
  });
  opsForm.value = { ...form, seed };
  opsNone.value = !m;
  opsBriefing.value = m;
  opsOrigin.value = OPS_GENERATED;
  if (!m) return;
  opsBoardMusic.value = opsGeneratedMusic(m.objective);
  audio.sfx(fresh ? 'sfx.ops.regenerate' : 'sfx.ops.generate', 'ui');
  audio.sting(OPERATIONS_STINGERS.generated);
  void shell;
}

function backToBoard(): void {
  opsBriefing.value = null;
  opsBoardMusic.value = null;
  // Back to the board keeps the seed: the next Generate reuses it unless New seed is picked.
  opsForm.value = { ...opsForm.value, keep: opsForm.value.seed !== null };
}

/** The Random Operations board and its briefing. */
export function OperationsScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const briefing = opsBriefing.value;
  useNav(() => (opsBriefing.value ? backToBoard() : leave(shell)));
  const p = shell.active.value;
  if (!p) return null;
  const pool = operationPool(p, shell.partner.value);
  const form = opsForm.value;
  const seats = opsSeats(
    form.heroes.length === form.players ? form.heroes : [...form.heroes, null],
    form.players,
    pool.heroes,
  );
  if (seats.join() !== form.heroes.join()) opsForm.value = { ...form, heroes: seats };
  const guide = opsGuide({ ...form, heroes: seats }, briefing, pool);
  const moves = loopMoves(shell);
  return (
    <Screen bg={ART(OPS_BOARD_BG)} align="start" testId="operations">
      <Panel
        style={{
          border: '2px solid #ff9f4a',
          background: 'rgba(36,24,12,0.9)',
          width: '1040px',
          maxHeight: '90vh',
          overflow: 'auto',
          display: 'flex',
          gap: '20px',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div class="ffp-hint">{t('m26.family.operation')}</div>
          <h1 class="ffp-title">{t('ops.board.title')}</h1>
          <p class="ffp-hint" data-testid="ops-guide" style={{ color: '#ffd28a', marginTop: 0 }}>
            {t(guide.key, guide.n !== undefined ? { n: guide.n } : undefined)}
          </p>
          {briefing ? (
            <Briefing shell={shell} m={briefing} pool={pool} form={form} />
          ) : (
            <Board shell={shell} pool={pool} form={{ ...form, heroes: seats }} />
          )}
        </div>
        <div style={{ width: '384px', flex: 'none' }}>
          {briefing ? (
            <BriefingPreview m={briefing} />
          ) : (
            <>
              <div
                data-testid="ops-window"
                style={{
                  position: 'relative',
                  width: '384px',
                  height: '216px',
                  overflow: 'hidden',
                  border: '6px solid #6b4a2a',
                  borderRadius: '4px',
                  background: `center / cover url(${ART(OPS_CARD_STILL)})`,
                  zIndex: 0,
                }}
              >
                {moves ? (
                  <MissionTitleLoop
                    shell={shell}
                    loop={OPS_F01}
                    testId="ro-f01-loop"
                    style={{ zIndex: 0 }}
                  />
                ) : null}
              </div>
              <p class="ffp-hint">{t('ops.board.intro')}</p>
              <Pool pool={pool} />
            </>
          )}
        </div>
      </Panel>
    </Screen>
  );
}

/** Mounted troublemakers in an operation. */
const riders = (m: OpsManifest) =>
  m.acts.reduce(
    (n, a) =>
      n + a.units.reduce((k, u) => k + (opsEnemy(u.kit)?.exclude === 'mounted' ? u.count : 0), 0),
    0,
  );

/** The picture of a profile's place, made from its backdrop layers (tools/art/ops_previews.py). */
export const opsPlaceArt = (arena: string) =>
  ART(`ro-place-${(opsArena(arena)?.place ?? '').replace(/\./g, '-')}`);
/** A kit's standing still (tools/art/ops_previews.py). */
export const opsUnitArt = (kit: string) =>
  ART(`ro-unit-${enemyArt(kit, ENEMIES.find((e) => e.id === kit)?.art)}`);

/** M41c: person or object by target id. */
const OPS_TARGET_KIND: Record<string, string> = Object.fromEntries(
  OPS_DATA.targets.map((x) => [x.id, x.kind]),
);
/** M41c: a Safeguard target's still (tools/art/ops_previews.py targets). */
export const opsTargetArt = (id: string) => ART(`ro-target-${id.replace(/^ops-target\./, '')}`);

/**
 * Guo 2026-12-30 (M41b playtest): the briefing shows the generated place instead of the duty
 * room, and under it each troublemaker of the operation once (the captain marked), so the
 * players recognise where they fight and whom before Start or Generate again.
 */
function BriefingPreview({ m }: { m: OpsManifest }) {
  const captain = m.acts[m.acts.length - 1]?.captain ?? null;
  const kits: string[] = [];
  for (const a of m.acts) for (const u of a.units) if (!kits.includes(u.kit)) kits.push(u.kit);
  if (captain) {
    kits.splice(kits.indexOf(captain), 1);
    kits.unshift(captain);
  }
  return (
    <div data-testid="ops-preview">
      <div
        data-testid="ops-place"
        data-place={opsArena(m.arena)?.place ?? ''}
        role="img"
        aria-label={opsArenaName(m.arena)}
        style={{
          width: '384px',
          height: '216px',
          border: '6px solid #6b4a2a',
          borderRadius: '4px',
          background: `center / cover url(${opsPlaceArt(m.arena)})`,
          boxSizing: 'border-box',
        }}
      />
      {m.target ? (
        // M41c: whom or what the players protect, beside the place.
        <div
          data-testid="ops-protect"
          data-target={m.target}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '6px 0 0' }}
        >
          <div
            role="img"
            aria-label={opsTargetName(m.target)}
            style={{
              width: '96px',
              height: '110px',
              flex: 'none',
              background: `center bottom / contain no-repeat url(${opsTargetArt(m.target)}), rgba(0,0,0,0.25)`,
              border: '2px solid #7ddc7d',
              borderRadius: '4px',
            }}
          />
          <span style={{ fontSize: '13px', lineHeight: 1.3 }}>
            <span class="ffp-hint">{t('ops.brief.protectPicture')}</span>
            <br />
            <b>{opsTargetName(m.target)}</b>
            <br />
            <span class="ffp-hint">
              {t(
                OPS_TARGET_KIND[m.target] === 'object'
                  ? 'ops.brief.kind.object'
                  : 'ops.brief.kind.person',
              )}
            </span>
          </span>
        </div>
      ) : null}
      <p class="ffp-hint" style={{ margin: '6px 0 4px' }}>
        {opsArenaName(m.arena)} · {t('ops.brief.units')}
      </p>
      <div data-testid="ops-units" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {kits.map((kit) => (
          <div
            data-testid={`ops-unit-${kit}`}
            data-captain={kit === captain ? 'true' : 'false'}
            style={{
              width: '88px',
              textAlign: 'center',
              fontSize: '11px',
              lineHeight: 1.2,
              color: kit === captain ? '#ffb36b' : '#f6ead6',
            }}
          >
            <div
              role="img"
              aria-label={enemyName(kit)}
              style={{
                height: '92px',
                background: `center bottom / contain no-repeat url(${opsUnitArt(kit)}), rgba(0,0,0,0.25)`,
                border: `2px solid ${kit === captain ? '#ffb36b' : 'rgba(255,255,255,0.15)'}`,
                borderRadius: '4px',
              }}
            />
            {kit === captain ? '★ ' : ''}
            {enemyName(kit)}
            {opsEnemy(kit)?.exclude === 'mounted' ? ` · ${t('ops.brief.mountedTag')}` : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

function leave(shell: Shell): void {
  opsBoardMusic.value = null;
  shell.go('missions');
}

function ObjectiveCard({
  objective,
  picked,
  onPick,
  index,
}: {
  objective: OpsObjective;
  picked: boolean;
  onPick: () => void;
  index: number;
}) {
  return (
    <button
      type="button"
      class="ffp-btn"
      data-nav
      data-testid={`ops-objective-${objective}`}
      data-picked={picked ? 'true' : 'false'}
      aria-pressed={picked}
      onClick={onPick}
      onMouseMove={hoverFocus}
      style={{
        flex: 1,
        display: 'flex',
        gap: '10px',
        alignItems: 'center',
        color: '#2a1d10',
        background: `center / 100% 100% no-repeat url(${ART(`ro-card-${index}`)})`,
        outline: picked ? '3px solid #ff9f4a' : undefined,
        minHeight: '150px',
        padding: '40px 22px 22px',
        fontSize: '0.85em',
      }}
    >
      <img src={ART(opsIcon(objective))} alt="" width={56} height={56} />
      <span class="ffp-col" style={{ textAlign: 'left' }}>
        <b>
          {picked ? '● ' : ''}
          {t(`ops.objective.${objective}` as TextId)}
        </b>
        <span style={{ fontSize: '0.8em' }}>{t(`ops.objective.${objective}.desc` as TextId)}</span>
      </span>
    </button>
  );
}

function Board({ shell, pool, form }: { shell: Shell; pool: OperationPool; form: OpsForm }) {
  const set = (patch: Partial<OpsForm>) => {
    opsForm.value = { ...opsForm.value, ...patch };
    opsNone.value = false;
  };
  const open = pool.packages.length > 0;
  const ready = open && !!form.objective && form.heroes.every((h) => !!h);
  const profiles = shell.profiles.value.filter((x) => x.id !== shell.active.value?.id);
  const partnerId = shell.partner.value?.guest ? 'guest' : (shell.partner.value?.id ?? 'guest');
  const heroOptions = (seat: number) => {
    const taken = form.heroes.filter((h, i) => i !== seat && h);
    const list = pool.heroes
      .filter((h) => !taken.includes(h))
      .map((h) => ({ value: h as string, label: heroName(h) }));
    return form.heroes[seat] ? list : [{ value: '', label: t('ops.hero.none') }, ...list];
  };
  return (
    <div data-testid="ops-board">
      <h2>{t('ops.step.objective')}</h2>
      <div style={{ display: 'flex', gap: '10px' }}>
        {(['defeat', 'safeguard'] as const).map((o, i) => (
          <ObjectiveCard
            objective={o}
            index={i}
            picked={form.objective === o}
            onPick={() => {
              set({ objective: o });
              audio.sfx('sfx.ops.card-pin', 'ui');
            }}
          />
        ))}
      </div>
      <Choice
        label={t('ops.step.players')}
        value={form.players}
        options={[
          { value: 1 as const, label: t('ops.players.solo') },
          { value: 2 as const, label: t('ops.players.coop') },
        ]}
        onChange={(v) => {
          set({ players: v, heroes: opsSeats(form.heroes, v, pool.heroes) });
          if (v === 2 && !shell.partner.value) void shell.setPartnerProfile('guest');
          if (v === 1) shell.partner.value = null;
        }}
        testId="ops-players"
      />
      {form.players === 2 ? (
        <Choice
          label={t('ops.step.partner')}
          value={partnerId}
          options={[
            { value: 'guest', label: t('ops.partner.guest') },
            ...profiles.map((x) => ({ value: x.id, label: x.name })),
          ]}
          onChange={(v) => void shell.setPartnerProfile(v)}
          testId="ops-partner"
        />
      ) : null}
      <Choice
        label={t('play.difficulty')}
        value={form.difficulty}
        options={OPS_DIFFICULTIES.map((d) => ({ value: d as string, label: difficultyName(d) }))}
        onChange={(v) => set({ difficulty: v })}
        testId="ops-difficulty"
      />
      {form.heroes.map((h, seat) => (
        <Choice
          label={t('ops.step.hero', { n: seat + 1 })}
          value={h ?? ''}
          options={heroOptions(seat)}
          onChange={(v) => set({ heroes: form.heroes.map((x, i) => (i === seat ? v || null : x)) })}
          testId={`ops-hero-${seat + 1}`}
        />
      ))}
      <Choice
        label={t('ops.step.loadout')}
        value={form.loadout}
        options={[
          { value: 'standard' as const, label: t('ops.loadout.standard') },
          { value: 'open' as const, label: t('ops.loadout.open') },
        ]}
        onChange={(v) => set({ loadout: v })}
        testId="ops-loadout"
      />
      <Choice
        label={t('ops.step.enemies')}
        value={form.enemies}
        options={[
          { value: 'mixed' as const, label: t('ops.enemies.mixed') },
          { value: 'local' as const, label: t('ops.enemies.local') },
        ]}
        onChange={(v) => set({ enemies: v })}
        testId="ops-enemies"
      />
      <Choice
        label={t('ops.step.cover')}
        value={form.cover}
        options={[
          { value: false, label: t('ops.extra.place') },
          { value: true, label: t('ops.extra.cover') },
        ]}
        onChange={(v) => set({ cover: v })}
        testId="ops-cover"
      />
      <Choice
        label={t('ops.step.arms')}
        value={form.arms}
        options={[
          { value: false, label: t('ops.extra.place') },
          { value: true, label: t('ops.extra.arms') },
        ]}
        onChange={(v) => set({ arms: v })}
        testId="ops-arms"
      />
      <Choice
        label={t('ops.step.mounted')}
        value={form.mounted}
        options={[
          { value: false, label: t('ops.extra.noRiders') },
          { value: true, label: t('ops.extra.riders') },
        ]}
        onChange={(v) => set({ mounted: v })}
        testId="ops-mounted"
      />
      {form.seed !== null ? (
        <Choice
          label={t('ops.step.seed')}
          value={form.keep}
          options={[
            { value: false, label: t('ops.seed.new') },
            { value: true, label: `${t('ops.seed.keep')} · ${opsSeedText(form.seed)}` },
          ]}
          onChange={(v) => set({ keep: v })}
          testId="ops-seed"
        />
      ) : null}
      {opsNone.value ? (
        <p class="ffp-hint" data-testid="ops-none" style={{ color: '#ffb36b' }}>
          {t('ops.none')}
        </p>
      ) : null}
      <Button
        label={t('ops.generate')}
        disabled={!ready}
        onPress={() => generate(shell, pool, false)}
        testId="ops-generate"
        autofocus={open}
      />
      <Button
        label={t('common.back')}
        onPress={() => leave(shell)}
        testId="ops-back"
        autofocus={!open}
      />
      {open ? (
        <>
          <SavedList shell={shell} onOpen={(m, o) => openOperation(shell, m, o)} />
          <SharedEntry shell={shell} onOpen={(m, o) => openOperation(shell, m, o)} />
        </>
      ) : null}
    </div>
  );
}

function Line({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div style={{ display: 'flex', gap: '12px' }} data-testid={testId}>
      <span class="ffp-hint" style={{ width: '9em', flex: 'none' }}>
        {label}
      </span>
      <b>{value}</b>
    </div>
  );
}

function Briefing({
  shell,
  m,
  pool,
  form,
}: {
  shell: Shell;
  m: OpsManifest;
  pool: OperationPool;
  form: OpsForm;
}) {
  const count = m.acts.reduce((n, a) => n + a.units.reduce((k, u) => k + u.count, 0), 0);
  const captain = m.acts[m.acts.length - 1]?.captain ?? null;
  return (
    <div
      data-testid="ops-briefing"
      data-seed={m.seed}
      data-arena={m.arena}
      data-source={opsOrigin.value.source}
    >
      <h2>{t('ops.brief.title')}</h2>
      {opsOrigin.value.name ? (
        <Line label={t('opsd.name.label')} value={opsOrigin.value.name} testId="ops-brief-name" />
      ) : null}
      <Line
        label={t('ops.brief.objective')}
        value={t(`ops.objective.${m.objective}` as TextId)}
        testId="ops-brief-objective"
      />
      <Line label={t('ops.brief.arena')} value={opsArenaName(m.arena)} testId="ops-brief-arena" />
      {m.target ? (
        <Line
          label={t('ops.brief.protect')}
          value={opsTargetName(m.target)}
          testId="ops-brief-protect"
        />
      ) : null}
      {m.objective === 'defeat' ? (
        <Line
          label={t('ops.brief.waves')}
          value={t('ops.brief.wavesValue', {
            n: m.acts.length,
            count,
            captain: captain ? enemyName(captain) : '—',
          })}
          testId="ops-brief-waves"
        />
      ) : (
        <Line
          label={t('ops.brief.phases')}
          value={t('ops.brief.phasesValue', { n: m.acts.length, count })}
          testId="ops-brief-phases"
        />
      )}
      <Line
        label={t('ops.brief.difficulty')}
        value={difficultyName(m.difficulty)}
        testId="ops-brief-difficulty"
      />
      <Line
        label={t('ops.brief.heroes')}
        value={form.heroes.map((h) => (h ? heroName(h) : '—')).join(' + ')}
        testId="ops-brief-heroes"
      />
      <Line
        label={t('ops.brief.loadout')}
        value={t(`ops.loadout.${form.loadout}` as TextId)}
        testId="ops-brief-loadout"
      />
      <Line
        label={t('ops.brief.enemies')}
        value={t(`ops.enemies.${m.enemies}` as TextId)}
        testId="ops-brief-enemies"
      />
      {m.extras.cover || m.extras.arms || m.extras.mounted ? (
        <Line
          label={t('ops.brief.extras')}
          value={[
            m.extras.cover
              ? m.extras.props.length > 0
                ? t('ops.brief.extra.cover', { n: m.extras.props.length })
                : t('ops.brief.extra.noCover')
              : '',
            m.extras.arms
              ? t('ops.brief.extra.arms', {
                  list: m.extras.items
                    .map((i) => dt(`weapon.${i.weapon}.name`, i.weapon))
                    .join(', '),
                })
              : '',
            m.extras.mounted
              ? riders(m) > 0
                ? t('ops.brief.extra.riders', { n: riders(m) })
                : t('ops.brief.extra.noRoom')
              : '',
          ]
            .filter((x) => x !== '')
            .join(' · ')}
          testId="ops-brief-extras"
        />
      ) : null}
      <Line label={t('ops.brief.seed')} value={opsSeedText(m.seed)} testId="ops-brief-seed" />
      {/* M41b: an operation starts from the briefing with the board's heroes and loadout (M41c:
          Safeguard too, its line saying until when the target is protected). */}
      <Button
        label={t('ops.start')}
        detail={m.objective === 'safeguard' ? t('ops.start.safeguard') : undefined}
        onPress={() => {
          audio.sfx('sfx.ops.briefing', 'ui');
          opsBoardMusic.value = null;
          shell.startOperation(
            m,
            form.heroes.filter((h): h is string => !!h),
            form.loadout,
            opsOrigin.value,
          );
        }}
        testId="ops-start"
        autofocus
      />
      <Button
        label={t('ops.regenerate')}
        onPress={() => generate(shell, pool, true)}
        testId="ops-regenerate"
      />
      <Button label={t('ops.backBoard')} onPress={backToBoard} testId="ops-back-board" />
      {/* M41d (spec §5.5.7): save, share and vary the operation from the briefing. */}
      <ShareLine shell={shell} m={m} name={opsOrigin.value.name} />
      <SavePanel
        shell={shell}
        m={m}
        source={
          opsOrigin.value.source === 'code' || opsOrigin.value.source === 'file'
            ? opsOrigin.value.source
            : 'generated'
        }
        onSaved={(x) => (opsOrigin.value = { ...opsOrigin.value, savedId: x.id, name: x.name })}
      />
      <VariantPanel m={m} onOpen={(v, o) => openOperation(shell, v, o)} />
      {m.players > 1 ? <p class="ffp-hint">{t('opsd.wifi.hint')}</p> : null}
    </div>
  );
}

/** The content pool the board draws from (the M26 counts, read from pool v2). */
function Pool({ pool }: { pool: OperationPool }) {
  return (
    <div class="ffp-hint" data-testid="ops-pool">
      <div data-testid="ops-stages">
        {t('m26.ops.stages', {
          list: pool.stages.length ? pool.stages.map(stageName).join(', ') : t('m26.ops.none'),
        })}
      </div>
      <div data-testid="ops-arenas">{t('m26.ops.arenas', { n: pool.arenas })}</div>
      <div data-testid="ops-enemies">{t('m26.ops.enemies', { n: pool.enemies.length })}</div>
    </div>
  );
}

/**
 * M41b: the result of a *Defeat* operation (spec §5.5.6, RO-16): *Field Secured* or *Regroup and
 * Retry*, the Operations Ledger's four lines and rank (none on a failure or a Cheat-Assisted
 * run), the record's facts, and Play again or Back to the board. Saving, codes, the archive and
 * rewards come in M41d.
 */
export function OpsResultsScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const r = shell.opsResult.value;
  useNav(() => shell.leaveOperation());
  if (!r) return null;
  const ok = r.outcome === 'cleared';
  const cats = Object.fromEntries(r.ledger.lines.map((l) => [l.id, l]));
  // M41c: a Safeguard result names the target and its condition (spec §5.5.6, RO-16).
  const g = r.guard ?? null;
  const target = g ? opsTargetName(g.target) : '';
  const band = (n: number) => (g ? opsBandText(g.person, Math.min(3, n)) : '');
  const title: TextId = g
    ? ok
      ? 'ops.result.title.transfer'
      : g.lost
        ? g.person
          ? 'ops.result.title.evacuated'
          : 'ops.result.title.lost'
        : 'ops.result.title.failed'
    : ok
      ? 'ops.result.title.cleared'
      : 'ops.result.title.failed';
  const line: TextId = g
    ? ok
      ? 'ops.result.transfer'
      : g.lost
        ? g.person
          ? 'ops.result.evacuated'
          : 'ops.result.lost'
        : 'ops.result.guardDown'
    : ok
      ? 'ops.result.cleared'
      : 'ops.result.failed';
  const value = (id: string): string => {
    switch (id) {
      case 'objective':
        return g
          ? t('ops.result.value.band', { band: band(g.band) })
          : t('ops.result.value.objective', { n: r.clean });
      case 'combat':
        return t('ops.result.value.combat', { n: Math.max(0, 100 - r.lostPercent) });
      case 'efficiency':
        return g
          ? t('ops.result.value.stopped', { a: g.interrupted, b: g.started })
          : t('ops.result.value.efficiency', { n: r.activeSeconds });
      default:
        return difficultyName(r.manifest.difficulty);
    }
  };
  return (
    <Screen bg={ART(OPS_BOARD_BG)} align="start" testId="ops-results">
      <Panel
        style={{
          border: '2px solid #ff9f4a',
          background: 'rgba(36,24,12,0.92)',
          width: '760px',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
      >
        <div class="ffp-hint">
          {t(g ? 'ops.objective.safeguard' : 'ops.objective.defeat')} ·{' '}
          {opsArenaName(r.manifest.arena)}
        </div>
        {g ? (
          <div
            role="img"
            aria-label={target}
            data-testid="ops-result-target"
            style={{
              float: 'right',
              width: '96px',
              height: '110px',
              background: `center bottom / contain no-repeat url(${opsTargetArt(g.target)})`,
              filter: g.lost && !g.person ? 'grayscale(1) brightness(0.6)' : undefined,
            }}
          />
        ) : null}
        <h1 class="ffp-title" data-testid="ops-result-title" data-outcome={r.outcome}>
          {t(title)}
        </h1>
        <p>{t(line, { target })}</p>
        <h2>
          {t('ops.result.ledger')} ·{' '}
          <span data-testid="ops-result-rank" data-rank={r.ledger.overall}>
            {r.ledger.overall === '-'
              ? t('ops.result.noRank')
              : t('ops.result.rank', { rank: r.ledger.overall })}
          </span>
          {ok && r.ledger.overall !== '-' ? (
            <span data-testid="ops-result-points">
              {' '}
              · {t('ops.result.points', { n: r.ledger.points })}
            </span>
          ) : null}
        </h2>
        {r.cheat ? <p class="ffp-hint">{t('ops.result.cheat')}</p> : null}
        {(['objective', 'combat', 'efficiency', 'difficulty'] as const).map((id) => (
          <div style={{ display: 'flex', gap: '12px' }} data-testid={`ops-result-${id}`}>
            <span class="ffp-hint" style={{ width: '9em', flex: 'none' }}>
              {t(`ops.result.line.${id}` as TextId)}
            </span>
            <span style={{ flex: 1 }}>{value(id)}</span>
            <b>{ok ? `${cats[id]?.points ?? 0} / ${cats[id]?.weight ?? 0}` : '—'}</b>
          </div>
        ))}
        {g ? (
          <p class="ffp-hint" data-testid="ops-result-guard">
            {t('ops.result.guardFacts', {
              band: band(g.worst),
              s: t(g.stabilized ? 'ops.result.stab.used' : 'ops.result.stab.unused'),
            })}
          </p>
        ) : null}
        <p class="ffp-hint" data-testid="ops-result-facts">
          {t('ops.result.facts', { a: r.defeated, b: r.surrendered, c: r.withdrawn })}
          {r.scenery.of > 0
            ? ` · ${t('ops.result.scenery', { a: r.scenery.intact, b: r.scenery.of })}`
            : ''}
          {g ? '' : ` · ${t('ops.result.caches', { n: r.caches.length })}`}
        </p>
        <Line
          label={t('ops.brief.heroes')}
          value={r.heroes.map(heroName).join(' + ')}
          testId="ops-result-heroes"
        />
        <Line
          label={t('ops.brief.seed')}
          value={opsSeedText(r.manifest.seed)}
          testId="ops-result-seed"
        />
        <RewardsPanel s={r.settlement} />
        {/* M41d (spec §5.5.7): Save Operation (success or failure), Update Name, Save as Copy. */}
        <SavePanel
          shell={shell}
          m={r.manifest}
          source={
            r.origin.source === 'code' || r.origin.source === 'file' ? r.origin.source : 'generated'
          }
          onSaved={(x) => shell.noteOperationSaved(x.id, x.name)}
        />
        <ShareLine shell={shell} m={r.manifest} name={r.origin.name} />
        <Button
          label={r.net ? t('opsd.net.back') : t('ops.result.again')}
          detail={r.net ? undefined : t('opsd.replay.detail')}
          onPress={() => shell.operationAgain()}
          testId="ops-result-again"
          autofocus
        />
        <Button
          label={t('ops.result.board')}
          onPress={() => shell.leaveOperation()}
          testId="ops-result-board"
        />
      </Panel>
    </Screen>
  );
}
