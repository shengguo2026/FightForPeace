import { useRef, useState } from 'preact/hooks';
import {
  OPS_SAVED_LIMIT,
  opsAccess,
  opsDelete,
  opsOf,
  opsRename,
  opsSave,
  opsSaveCopy,
  opsSavedOf,
  opsIcon,
  type OpsAccess,
  type OpsMissingHint,
  type OpsSettlement,
  type SavedOperation,
} from '@ffp/platform';
import {
  OPS_CODE_ALPHABET,
  OPS_DIFFICULTIES,
  OPS_FILE_EXTENSION,
  OPS_GENERATOR_VERSION,
  OPS_NAME_LIMIT,
  opsCode,
  opsDecode,
  opsFileName,
  opsFileText,
  opsGenerate,
  opsReadFile,
  opsRequestOf,
  opsUpdatedVariant,
  opsVariant,
  type OpsManifest,
  type OpsObjective,
} from '@ffp/sim';
import { difficultyName, dt, heroName, t, type TextId } from '../../text/i18n';
import { audio } from '../../media/audio';
import type { OpsOrigin, Shell } from '../shell';
import { ART, Button, Choice } from '../ui';
import { missionName } from './MissionHub';

/**
 * M41d Random Operations sharing and saves (expanded game modes spec §5.5.7, §13, §14; plan
 * docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md): the saved
 * operations on the board, opening a share code (typed, pasted or picked on the character pad
 * without a keyboard) or a `.ffp-operation` file with its spoiler-safe missing-content report,
 * the briefing's and result's Save Operation, Update Name, Save as Copy, the code with Copy, the
 * file export, Regenerate Variant, Create Updated Variant, and the result's rewards.
 */

export type OpenOperation = (m: OpsManifest, origin: OpsOrigin) => void;

const objectiveName = (o: OpsObjective) => t(`ops.objective.${o}` as TextId);
const playersName = (n: number) => t(n > 1 ? 'opsd.players.coop' : 'opsd.players.solo');

/** One line of an operation's identity: objective, difficulty, players and its code. */
export function opsSummary(m: OpsManifest): string {
  return `${objectiveName(m.objective)} · ${difficultyName(m.difficulty)} · ${playersName(m.players)} · ${opsCode(m)}`;
}

/** The spoiler-safe line for one thing still to clear (never an enemy, place or target). */
export function opsHintText(h: OpsMissingHint): string {
  return h.kind === 'stage'
    ? t('opsd.missing.stage', { n: h.n })
    : t('opsd.missing.mission', { name: missionName(h.id) });
}

/** What keeps an operation from being played as it is, or null when it can be. */
function AccessNote({ a, testId }: { a: OpsAccess; testId: string }) {
  if (a.playable) return null;
  return (
    <div class="ffp-hint" data-testid={testId} style={{ color: '#ffb36b' }}>
      {a.legacy ? <div data-testid={`${testId}-legacy`}>{t('opsd.access.legacy')}</div> : null}
      {a.unknown.length > 0 ? (
        <div data-testid={`${testId}-unknown`}>
          {t('opsd.access.unknown', { n: a.unknown.length })}
        </div>
      ) : null}
      {a.missing.map((h) => (
        <div data-testid={`${testId}-missing`}>{opsHintText(h)}</div>
      ))}
    </div>
  );
}

/** Downloads text as a file. */
export function downloadText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function copyCode(shell: Shell, m: OpsManifest): void {
  const code = opsCode(m);
  const done = () => {
    audio.sfx('sfx.ops.code-copied', 'ui');
    shell.showToast(t('opsd.code.copied', { code }));
  };
  const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (clip)
    clip.writeText(code).then(done, () => shell.showToast(t('opsd.code.copyFailed', { code })));
  else shell.showToast(t('opsd.code.copyFailed', { code }));
}

/** The share line: the code, Copy code and Export file (spec §5.5.7). */
export function ShareLine({ shell, m, name }: { shell: Shell; m: OpsManifest; name: string }) {
  return (
    <div data-testid="opsd-share">
      <div style={{ display: 'flex', gap: '12px', alignItems: 'baseline' }}>
        <span class="ffp-hint" style={{ width: '9em', flex: 'none' }}>
          {t('opsd.code')}
        </span>
        <b data-testid="opsd-code" style={{ fontFamily: 'monospace', letterSpacing: '1px' }}>
          {opsCode(m)}
        </b>
      </div>
      <div class="ffp-row" style={{ gap: '8px' }}>
        <Button label={t('opsd.code.copy')} onPress={() => copyCode(shell, m)} testId="opsd-copy" />
        <Button
          label={t('opsd.file.export')}
          detail={t('opsd.file.exportDetail')}
          onPress={() => {
            downloadText(opsFileName(m, name), opsFileText(m, name));
            shell.showToast(t('opsd.file.exported'));
          }}
          testId="opsd-export"
        />
      </div>
    </div>
  );
}

/**
 * Save Operation with an optional name, or, once saved, Update Name and Save as Copy (spec
 * §5.5.7). Saving pays nothing.
 */
export function SavePanel({
  shell,
  m,
  source = 'generated',
  onSaved,
}: {
  shell: Shell;
  m: OpsManifest;
  source?: SavedOperation['source'];
  onSaved?: (s: SavedOperation) => void;
}) {
  const p = shell.active.value;
  const saved = p ? opsSavedOf(p, m) : undefined;
  const [name, setName] = useState(saved?.name ?? '');
  if (!p) return null;
  const full = opsOf(p).saved.length >= OPS_SAVED_LIMIT;
  const input = (
    <input
      data-nav
      data-testid="opsd-name"
      value={name}
      maxLength={OPS_NAME_LIMIT}
      placeholder={t('opsd.name.placeholder')}
      aria-label={t('opsd.name.label')}
      onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
      style={{ font: 'inherit', padding: '6px 10px', borderRadius: '6px', flex: 1, minWidth: 0 }}
    />
  );
  return (
    <div data-testid="opsd-save" data-saved={saved ? 'true' : 'false'}>
      <div class="ffp-row" style={{ alignItems: 'center', gap: '8px' }}>
        <span class="ffp-hint" style={{ width: '9em', flex: 'none' }}>
          {t('opsd.name.label')}
        </span>
        {input}
      </div>
      {saved ? (
        <>
          <p class="ffp-hint" data-testid="opsd-saved-as">
            <img src={ART(opsIcon('saved'))} alt="" width={20} height={20} />{' '}
            {t('opsd.saved.as', { name: saved.name || t('opsd.unnamed') })}
          </p>
          <div class="ffp-row" style={{ gap: '8px' }}>
            <Button
              label={t('opsd.rename')}
              onPress={() => {
                shell.update((x) => void opsRename(x, saved.id, name));
                shell.noteOperationSaved(saved.id, name);
                shell.showToast(t('opsd.renamed'));
              }}
              testId="opsd-rename"
            />
            <Button
              label={t('opsd.copy')}
              disabled={full}
              onPress={() => {
                let made: SavedOperation | null = null;
                shell.update((x) => void (made = opsSaveCopy(x, saved.id, name)));
                if (made) shell.showToast(t('opsd.copied'));
              }}
              testId="opsd-save-copy"
            />
          </div>
        </>
      ) : (
        <Button
          label={t('opsd.save')}
          detail={full ? t('opsd.save.full', { n: OPS_SAVED_LIMIT }) : t('opsd.save.detail')}
          disabled={full}
          onPress={() => {
            let made: SavedOperation | null = null;
            shell.update((x) => void (made = opsSave(x, m, name, source)));
            if (made) {
              audio.sfx('sfx.ops.saved', 'ui');
              shell.showToast(t('opsd.saved'));
              onSaved?.(made);
            }
          }}
          testId="opsd-save-button"
        />
      )}
    </div>
  );
}

/**
 * Regenerate Variant (§5.5.7): the same seed, pool and options with another objective,
 * difficulty or player count.
 */
export function VariantPanel({ m, onOpen }: { m: OpsManifest; onOpen: OpenOperation }) {
  const [objective, setObjective] = useState<OpsObjective>(m.objective);
  const [difficulty, setDifficulty] = useState(m.difficulty);
  const [players, setPlayers] = useState(m.players);
  const [none, setNone] = useState(false);
  const same = objective === m.objective && difficulty === m.difficulty && players === m.players;
  return (
    <details data-testid="opsd-variant">
      <summary>
        <img src={ART(opsIcon('regenerate'))} alt="" width={20} height={20} />{' '}
        {t('opsd.variant.title')}
      </summary>
      <p class="ffp-hint">{t('opsd.variant.detail')}</p>
      <Choice
        label={t('ops.step.objective')}
        value={objective}
        options={(['defeat', 'safeguard'] as const).map((o) => ({
          value: o,
          label: objectiveName(o),
        }))}
        onChange={(v) => setObjective(v)}
        testId="opsd-variant-objective"
      />
      <Choice
        label={t('play.difficulty')}
        value={difficulty}
        options={OPS_DIFFICULTIES.map((d) => ({ value: d as string, label: difficultyName(d) }))}
        onChange={(v) => setDifficulty(v)}
        testId="opsd-variant-difficulty"
      />
      <Choice
        label={t('ops.step.players')}
        value={players}
        options={[1, 2].map((n) => ({ value: n, label: playersName(n) }))}
        onChange={(v) => setPlayers(v)}
        testId="opsd-variant-players"
      />
      {none ? (
        <p class="ffp-hint" style={{ color: '#ffb36b' }} data-testid="opsd-variant-none">
          {t('ops.none')}
        </p>
      ) : null}
      <Button
        label={t('opsd.variant.make')}
        disabled={same}
        onPress={() => {
          const v = opsVariant(m, { objective, difficulty, players });
          setNone(!v);
          if (v) {
            audio.sfx('sfx.ops.regenerate', 'ui');
            onOpen(v, { source: 'generated', shared: false, savedId: null, name: '' });
          }
        }}
        testId="opsd-variant-make"
      />
    </details>
  );
}

/** The board's saved operations: open, update a legacy one, export, delete (§5.5.7, §12). */
export function SavedList({ shell, onOpen }: { shell: Shell; onOpen: OpenOperation }) {
  const p = shell.active.value;
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!p) return null;
  const list = opsOf(p).saved;
  return (
    <div data-testid="opsd-saved">
      <h2>
        <img src={ART(opsIcon('saved'))} alt="" width={28} height={28} /> {t('opsd.saved.title')}
      </h2>
      {list.length === 0 ? <p class="ffp-hint">{t('opsd.saved.none')}</p> : null}
      {list.map((s) => {
        const a = opsAccess(p, s.manifest);
        const origin: OpsOrigin = {
          source: 'saved',
          shared: s.source !== 'generated',
          savedId: s.id,
          name: s.name,
        };
        return (
          <div
            class="ffp-panel"
            style={{ padding: '6px 10px', margin: '4px 0' }}
            data-testid="opsd-saved-row"
            data-playable={a.playable ? 'true' : 'false'}
          >
            <b>{s.name || t('opsd.unnamed')}</b>
            <div class="ffp-hint">{opsSummary(s.manifest)}</div>
            <AccessNote a={a} testId="opsd-saved-access" />
            <div class="ffp-row" style={{ gap: '8px' }}>
              {a.legacy ? (
                <Button
                  label={t('opsd.updated.make')}
                  onPress={() => {
                    const v = opsUpdatedVariant(opsRequestOf(s.manifest));
                    if (v) onOpen(v, { ...origin, source: 'generated', savedId: null });
                    else shell.showToast(t('ops.none'));
                  }}
                  testId="opsd-saved-update"
                />
              ) : (
                <Button
                  label={t('opsd.open')}
                  disabled={!a.playable}
                  onPress={() => onOpen(s.manifest, origin)}
                  testId="opsd-saved-open"
                />
              )}
              <Button
                label={t('opsd.file.export')}
                onPress={() =>
                  downloadText(opsFileName(s.manifest, s.name), opsFileText(s.manifest, s.name))
                }
                testId="opsd-saved-export"
              />
              {confirm === s.id ? (
                <Button
                  label={t('opsd.delete.confirm')}
                  onPress={() => {
                    shell.update((x) => void opsDelete(x, s.id));
                    setConfirm(null);
                  }}
                  testId="opsd-saved-delete-confirm"
                />
              ) : (
                <Button
                  label={t('opsd.delete')}
                  onPress={() => setConfirm(s.id)}
                  testId="opsd-saved-delete"
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

type ImportState =
  | null
  | { kind: 'error'; key: TextId }
  | {
      kind: 'blocked';
      m: OpsManifest;
      a: OpsAccess;
      name: string;
      source: 'code' | 'file';
      updated: OpsManifest | null;
    };

/**
 * Opening a shared operation (§5.5.7, §14): a code (typed or pasted, or picked on the character
 * pad with a gamepad) or a `.ffp-operation` file. What cannot be played as it is gets its reason:
 * a wrong code or file, another generator version (Create Updated Variant), content this copy of
 * the game does not know, or content this profile has not cleared, said spoiler-safely. A file
 * can be saved anyway (kept and exportable, §12).
 */
export function SharedEntry({ shell, onOpen }: { shell: Shell; onOpen: OpenOperation }) {
  const [code, setCode] = useState('');
  const [pad, setPad] = useState(false);
  const [state, setState] = useState<ImportState>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const p = shell.active.value;
  if (!p) return null;
  const open = (m: OpsManifest, name: string, source: 'code' | 'file') => {
    const a = opsAccess(p, m);
    if (a.playable) {
      setState(null);
      audio.sfx('sfx.ops.card-pin', 'ui');
      onOpen(m, { source, shared: true, savedId: null, name });
      return;
    }
    const updated = a.legacy && a.unknown.length === 0 ? opsUpdatedVariant(opsRequestOf(m)) : null;
    setState({ kind: 'blocked', m, a, name, source, updated });
  };
  const openCode = () => {
    const d = opsDecode(code);
    if (!d.ok) {
      setState({ kind: 'error', key: `opsd.code.error.${d.error}` as TextId });
      return;
    }
    if (d.generator !== OPS_GENERATOR_VERSION) {
      const updated = opsUpdatedVariant(d.request);
      setState(
        updated
          ? {
              kind: 'blocked',
              m: updated,
              a: { ...opsAccess(p, updated), legacy: true, playable: false },
              name: '',
              source: 'code',
              updated,
            }
          : { kind: 'error', key: 'opsd.code.error.none' },
      );
      return;
    }
    const m = opsGenerate(d.request);
    if (!m) {
      setState({ kind: 'error', key: 'opsd.code.error.none' });
      return;
    }
    open(m, '', 'code');
  };
  const readFile = async (f: File) => {
    const text = f.size > 256 * 1024 ? '' : await f.text();
    const r = text ? opsReadFile(text) : ({ ok: false, error: 'size' } as const);
    if (!r.ok) {
      setState({ kind: 'error', key: `opsd.file.error.${r.error}` as TextId });
      return;
    }
    open(r.manifest, r.name, 'file');
  };
  return (
    <div data-testid="opsd-shared">
      <h2>
        <img src={ART(opsIcon('code'))} alt="" width={28} height={28} /> {t('opsd.shared.title')}
      </h2>
      <div class="ffp-row" style={{ alignItems: 'center', gap: '8px' }}>
        <input
          data-nav
          data-testid="opsd-code-input"
          value={code}
          maxLength={40}
          placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
          aria-label={t('opsd.code.label')}
          onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') openCode();
          }}
          style={{
            font: 'inherit',
            fontFamily: 'monospace',
            padding: '6px 10px',
            borderRadius: '6px',
            flex: 1,
            minWidth: 0,
            textTransform: 'uppercase',
          }}
        />
        <Button label={t('opsd.code.open')} onPress={openCode} testId="opsd-code-open" />
      </div>
      <Button
        label={pad ? t('opsd.pad.hide') : t('opsd.pad.show')}
        onPress={() => setPad(!pad)}
        testId="opsd-pad-toggle"
      />
      {pad ? (
        <div
          data-testid="opsd-pad"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '4px' }}
        >
          {[...OPS_CODE_ALPHABET].map((c) => (
            <button
              type="button"
              class="ffp-btn"
              data-nav
              style={{ fontFamily: 'monospace', padding: '4px' }}
              onClick={() => setCode(padAppend(code, c))}
            >
              {c}
            </button>
          ))}
          <button
            type="button"
            class="ffp-btn"
            data-nav
            data-testid="opsd-pad-back"
            style={{ gridColumn: 'span 4' }}
            onClick={() => setCode(code.replace(/-?.$/, ''))}
          >
            {t('opsd.pad.back')}
          </button>
          <button
            type="button"
            class="ffp-btn"
            data-nav
            style={{ gridColumn: 'span 4' }}
            onClick={openCode}
          >
            {t('opsd.code.open')}
          </button>
        </div>
      ) : null}
      <Button
        label={t('opsd.file.import')}
        detail={t('opsd.file.importDetail', { ext: OPS_FILE_EXTENSION })}
        onPress={() => fileRef.current?.click()}
        testId="opsd-file-import"
      />
      <input
        ref={fileRef}
        type="file"
        accept={`${OPS_FILE_EXTENSION},application/json`}
        data-testid="opsd-file-input"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = (e.currentTarget as HTMLInputElement).files?.[0];
          if (f) void readFile(f);
          (e.currentTarget as HTMLInputElement).value = '';
        }}
      />
      {state?.kind === 'error' ? (
        <p class="ffp-hint" style={{ color: '#ffb36b' }} data-testid="opsd-import-error">
          {t(state.key)}
        </p>
      ) : null}
      {state?.kind === 'blocked' ? (
        <div class="ffp-panel" style={{ padding: '6px 10px' }} data-testid="opsd-import-blocked">
          <b>{state.name || t('opsd.unnamed')}</b>
          <div class="ffp-hint">{opsSummary(state.m)}</div>
          <AccessNote a={state.a} testId="opsd-import-access" />
          {state.updated ? (
            <Button
              label={t('opsd.updated.make')}
              detail={t('opsd.updated.detail')}
              disabled={!opsAccess(p, state.updated).playable}
              onPress={() =>
                onOpen(state.updated!, {
                  source: state.source,
                  shared: true,
                  savedId: null,
                  name: state.name,
                })
              }
              testId="opsd-import-update"
            />
          ) : null}
          {state.source === 'file' ? (
            <Button
              label={t('opsd.keep')}
              detail={t('opsd.keep.detail')}
              onPress={() => {
                shell.update((x) => void opsSave(x, state.m, state.name, 'file'));
                shell.showToast(t('opsd.saved'));
                setState(null);
              }}
              testId="opsd-import-keep"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** The character pad writes the dashes itself, after every fifth character. */
function padAppend(code: string, c: string): string {
  const raw = code.toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (raw.length >= 20) return code;
  const next = raw + c;
  return next.replace(/(.{5})(?=.)/g, '$1-');
}

/** The result's rewards (spec §5.5.6): what was paid, or why nothing was. */
export function RewardsPanel({ s }: { s: OpsSettlement | null }) {
  if (!s) return null;
  return (
    <div data-testid="opsd-rewards" data-withheld={s.withheld ?? 'none'}>
      <h2>{t('opsd.rewards.title')}</h2>
      {s.withheld ? (
        <p class="ffp-hint" data-testid="opsd-rewards-withheld">
          {t(s.withheld === 'failed' ? 'opsd.rewards.failed' : 'opsd.rewards.cheat')}
        </p>
      ) : (
        <>
          {s.lines.map((l) => (
            <div class="ffp-hint" data-testid="opsd-reward-line" data-line={l.id}>
              {l.id === 'achievement'
                ? t('opsd.rewards.achievement', { name: dt(`${l.ref}.name`, l.ref ?? '') })
                : l.id === 'mastery'
                  ? t('opsd.rewards.mastery', { hero: heroName(l.ref ?? '') })
                  : t(`opsd.rewards.${l.id}` as TextId)}{' '}
              · +{l.amount}
            </div>
          ))}
          <p data-testid="opsd-rewards-total">
            <b>{t('opsd.rewards.total', { n: s.total })}</b>
            {s.newBest ? ` · ${t('opsd.rewards.newBest')}` : ''}
          </p>
          <p class="ffp-hint" data-testid="opsd-rewards-mastery">
            {t('opsd.rewards.heroMastery', {
              hero: heroName(s.mastery.hero),
              n: s.mastery.gained,
              level: s.mastery.to,
            })}
          </p>
        </>
      )}
    </div>
  );
}
