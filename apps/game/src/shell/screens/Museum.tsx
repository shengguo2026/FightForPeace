import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import type { MuseumEntryDef } from '@ffp/sim';
import {
  MUSEUM,
  MUSEUM_SECTIONS,
  STAGE1_ENDING,
  STAGE1_INTRO,
  STAGE1_MUSIC,
  STAGE2_CHAPTERS,
  STAGE2_MUSIC,
  STAGE3_CHAPTERS,
  STAGE3_MUSIC,
  STORM_CHAPTERS,
  STORM_MUSIC,
  STAGE4_CHAPTERS,
  STAGE4_MUSIC,
  STAGE5_CHAPTERS,
  STAGE5_MUSIC,
  REEDWATER_MUSIC,
  MEDICINE_ROAD_MUSIC,
  REEDWATER_CHAPTERS,
  MEDICINE_ROAD_CHAPTERS,
  ACADEMY_MUSIC,
  ACADEMY_CHAPTERS,
  S5_F01,
  dossierView,
  chronicleView,
  museumState,
  openDossierPage,
  markViewed,
  museumSection,
  researchView,
  type MuseumSection,
  STAGE6_CHAPTERS,
  VANISHING_SURVEY_CHAPTERS,
  VANISHING_SURVEY_MUSIC,
  ROAD_BETWEEN_CHAPTERS,
  ROAD_BETWEEN_MUSIC,
  STAGE7_CHAPTERS,
  STAGE7_MUSIC,
  STAGE7_CUE_NAMES,
  STAGE8_CHAPTERS,
  STAGE8_MUSIC,
  STAGE8_CUE_NAMES,
} from '@ffp/platform';
import { Cinematic } from '../../media/Cinematic';
import { Stage8Credits } from './Stage8Ending';
import { audio } from '../../media/audio';
import { locale, t, type TextId } from '../../text/i18n';
import type { Shell } from '../shell';
import { useNav } from '../hooks';
import { ART, Button, Panel, Screen } from '../ui';

/** M21: the Museum's music choice (the director plays it while the Museum is open). */
export const museumListen = signal<{ cue: string; state: string } | null>(null);

/** Music entries reuse the score's localized cue titles (the cue's `title`). */
const SCORE = [
  ...STAGE1_MUSIC,
  ...STAGE2_MUSIC,
  ...STAGE3_MUSIC,
  ...STORM_MUSIC,
  ...STAGE4_MUSIC,
  ...STAGE5_MUSIC,
  ...REEDWATER_MUSIC,
  ...MEDICINE_ROAD_MUSIC,
  ...ACADEMY_MUSIC,
  ...VANISHING_SURVEY_MUSIC,
  ...ROAD_BETWEEN_MUSIC,
  ...STAGE7_MUSIC,
  ...STAGE8_MUSIC,
];

/** The localized name of a Museum entry. */
export function entryName(e: MuseumEntryDef): string {
  if (e.section === 'music') {
    // M39e: Stage 7's cues carry two parts each; the §20 list names every part.
    const [id, state] = e.asset.split(':');
    const part = [...STAGE7_CUE_NAMES, ...STAGE8_CUE_NAMES].find(
      (n) => n.cue === id && n.state === state,
    );
    if (part) return t(part.title as TextId);
    const cue = SCORE.find((c) => c.id === e.asset.split(':')[0]);
    if (cue?.title) return t(cue.title as TextId);
  }
  return t(`museum.${e.id}.name` as TextId);
}

const CINEMA: Record<string, typeof STAGE1_INTRO> = {
  'cine.stage1.intro': STAGE1_INTRO,
  'cine.stage1.ending': STAGE1_ENDING,
  ...Object.fromEntries(STAGE2_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE3_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STORM_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE4_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE5_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(REEDWATER_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(MEDICINE_ROAD_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(ACADEMY_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE6_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(VANISHING_SURVEY_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(ROAD_BETWEEN_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE7_CHAPTERS.map((c) => [c.id, c])),
  ...Object.fromEntries(STAGE8_CHAPTERS.map((c) => [c.id, c])),
  [S5_F01.id]: S5_F01,
};

/** The ending as the best outcome (the Museum shows the whole story). */
const BEST = {
  workersFreed: 1,
  workersTotal: 1,
  clues: 1,
  cluesTotal: 1,
  preservation: 0,
  rescueCritical: 0,
  rescueStrained: 0,
  branchAnnex: 1,
  branchRecord: 1,
  branchLedger: 1,
  branchWarning: 1,
};

/**
 * M21 Village Museum and Archive (Stage 2 spec §14.2, F&D §9.1): Picture, Cinema, Music,
 * Sound, Collection and Investigation. Pages of a stage that is not open are not shown;
 * locked entries of an open stage are undiscovered and nameless. Opening an entry marks
 * it viewed (a Guest looks but keeps nothing).
 */
export function MuseumScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const p = shell.active.value;
  // Two levels: the section list (null), then one section's entries.
  const [section, setSection] = useState<MuseumSection | null>(null);
  const [last, setLast] = useState<MuseumSection>('picture');
  const [open, setOpen] = useState<string | null>(null);
  const [cinema, setCinema] = useState<string | null>(null);
  const leave = () => {
    museumListen.value = null;
    shell.go('village');
  };
  const toSections = () => {
    setSection(null);
    setOpen(null);
  };
  useNav(() => (cinema ? setCinema(null) : section ? toSections() : leave()));
  useEffect(() => () => void (museumListen.value = null), []);
  if (!p) return null;
  const s = p.settings;
  // M40f: *Those Who Built Peace* replays from the Museum.
  if (cinema === 'cine.stage8.credits')
    return <Stage8Credits shell={shell} onDone={() => setCinema(null)} />;
  if (cinema) {
    const def = CINEMA[cinema];
    if (def)
      return (
        <Cinematic
          def={def}
          state={BEST}
          stills={s.cinematics === 'stills'}
          speakerLabels={s.speakerLabels}
          ctx={shell.lab.players.value[0]!.ctx}
          testId="museum-cinema"
          onDone={() => setCinema(null)}
        />
      );
  }
  const special = (sec: MuseumSection | null) => sec === 'investigation' || sec === 'chronicle';
  const entries = !section || special(section) ? [] : museumSection(p, section);
  const fresh = (sec: MuseumSection) =>
    special(sec)
      ? 0
      : museumSection(p, sec).filter((x) => x.state === 'unlocked' && !x.viewed).length;
  const sel = MUSEUM.find((m) => m.id === open);
  const view = (e: MuseumEntryDef) => {
    setOpen(e.id);
    if (!p.guest) shell.update((x) => markViewed(x, e.id));
  };
  return (
    <Screen key={section ?? 'sections'} bg={ART('menu-bg')} dim align="start" testId="museum">
      <div class="ffp-row" style={{ width: '90vw', alignItems: 'flex-start' }}>
        <Panel style={{ width: '520px', maxHeight: '88vh', overflow: 'auto' }}>
          <h1 class="ffp-title">
            {section
              ? `${t('m21.museum')} · ${t(`m21.section.${section}` as TextId)}`
              : t('m21.museum')}
          </h1>
          {!section
            ? MUSEUM_SECTIONS.map((sec) => (
                <Button
                  label={t(`m21.section.${sec}` as TextId)}
                  testId={`museum-section-${sec}`}
                  mark={fresh(sec) > 0 ? t('m21.newMark', { n: fresh(sec) }) : ''}
                  autofocus={sec === last}
                  onPress={() => {
                    setSection(sec);
                    setLast(sec);
                    setOpen(null);
                  }}
                />
              ))
            : null}
          {section && !special(section) && entries.length === 0 ? (
            <p data-testid="museum-empty">{t('m21.museumEmpty')}</p>
          ) : null}
          {entries.map(({ def, state, viewed }, i) =>
            state === 'unlocked' ? (
              <Button
                label={entryName(def)}
                mark={viewed ? '' : t('m21.newMark', { n: 1 })}
                testId={`museum-entry-${def.id}`}
                autofocus={i === 0}
                onFocus={() => setOpen(def.id)}
                onPress={() => view(def)}
              />
            ) : (
              <Button
                label={t('m21.undiscovered')}
                disabled
                testId={`museum-locked-${def.id}`}
                onPress={() => {}}
              />
            ),
          )}
          {p.guest ? <p class="ffp-hint">{t('m21.guestMuseum')}</p> : null}
          {section ? (
            <Button
              label={t('m21.allSections')}
              onPress={toSections}
              testId="museum-sections"
              autofocus={special(section)}
            />
          ) : (
            <Button label={t('common.back')} onPress={leave} testId="museum-back" />
          )}
        </Panel>
        <Panel
          style={{
            flex: 1,
            marginLeft: 'auto',
            maxWidth: '620px',
            maxHeight: '88vh',
            overflow: 'auto',
          }}
          testId="museum-detail"
          scrollLabel={t(`m21.section.${section ?? last}` as TextId)}
        >
          {section === 'investigation' ? (
            <Investigation shell={shell} />
          ) : section === 'chronicle' ? (
            <Chronicle shell={shell} />
          ) : section && sel && sel.section === section ? (
            <EntryDetail e={sel} play={(c) => setCinema(c)} shell={shell} />
          ) : (
            <p>{t(`m21.sectionIntro.${section ?? last}` as TextId)}</p>
          )}
        </Panel>
      </div>
    </Screen>
  );
}

/** M28: the Silvermist Ecology Folio is upgraded once both Stage 3 branches were completed. */
const FOLIO_PAGES = ['collection.qinglan-rescue-bell', 'collection.gao-wen-trail-ledger'];
/**
 * M31c (Stage 4 §14): the road-guardian training token is upgraded once both Stage 4 branches
 * were completed in one eligible run (the People and Proof Preserved achievement).
 */
const PEOPLE_AND_PROOF = 'ach.stage4.people-and-proof';
/** M32c: the Stage 5 pieces whose notes read Memory Defended after both branches in one run. */
const MEMORY_DEFENDED = 'ach.stage5.memory-defended';
const STAGE5_PIECES = [
  'collection.warning-bell',
  'collection.trade-ledger',
  'collection.qiao-mallet',
  'collection.warning-catch',
];

function EntryDetail({
  e,
  play,
  shell,
}: {
  e: MuseumEntryDef;
  play: (cine: string) => void;
  shell: Shell;
}) {
  const listening = museumListen.value;
  const [cue, state] = e.asset.split(':');
  const on = !!listening && listening.cue === cue && listening.state === state;
  return (
    <div data-testid="museum-entry">
      <h2 style={{ marginTop: 0 }} data-testid="museum-entry-name">
        {entryName(e)}
      </h2>
      {e.section === 'picture' ? (
        <img
          src={ART(e.asset)}
          alt={entryName(e)}
          data-testid="museum-picture"
          style={{ width: '100%', borderRadius: '6px' }}
        />
      ) : null}
      {e.section === 'cinema' ? (
        <>
          <p>{t(`museum.${e.id}.desc` as TextId)}</p>
          <Button
            label={t('m21.play')}
            testId="museum-play"
            autofocus
            onPress={() => play(e.asset)}
          />
        </>
      ) : null}
      {e.section === 'music' ? (
        <Button
          label={on ? t('m21.stop') : t('m21.listen')}
          testId="museum-listen"
          autofocus
          onPress={() =>
            (museumListen.value = on ? null : { cue: cue!, state: state ?? 'explore' })
          }
        />
      ) : null}
      {e.section === 'sound' ? (
        <Button
          label={t('m21.play')}
          testId="museum-sound"
          autofocus
          onPress={() => {
            audio.unlock();
            audio.sfx(e.asset, 'ui');
          }}
        />
      ) : null}
      {e.section === 'collection' ? (
        <>
          <img
            src={ART(`artifact-${e.asset}`)}
            alt={entryName(e)}
            data-testid="museum-collection-art"
            style={{
              display: 'block',
              width: '240px',
              maxWidth: '100%',
              aspectRatio: '1',
              margin: '0 auto 10px',
              borderRadius: '8px',
              background: 'radial-gradient(circle, #c9a86a55, #6b5a3a22 70%)',
            }}
          />
          <p data-testid="museum-collection-desc">{t(`museum.${e.id}.desc` as TextId)}</p>
          {e.id === 'collection.stage6-abandoned-instrument' ? <AbandonedInstrument /> : null}
          {e.id === 'collection.silvermist-ecology-folio' ? (
            <p class="ffp-hint" data-testid="museum-folio-edition">
              {FOLIO_PAGES.every((id) => {
                const p = shell.active.value;
                const def = MUSEUM.find((m) => m.id === id);
                return !!p && !!def && museumState(p, def) === 'unlocked';
              })
                ? t('m28.folioComplete')
                : t('m28.folioPartial')}
            </p>
          ) : null}
          {e.id === 'collection.trade-ledger' ? (
            <p class="ffp-hint" data-testid="museum-ledger-edition">
              {shell.active.value?.progress.achievements['ach.stage5.ledger-holds'] !== undefined
                ? t('m32c.ledgerPreserved')
                : t('m32c.ledgerScorched')}
            </p>
          ) : null}
          {STAGE5_PIECES.includes(e.id) &&
          shell.active.value?.progress.achievements[MEMORY_DEFENDED] !== undefined ? (
            <p class="ffp-hint" data-testid="museum-memory-defended">
              {t('m32c.memoryDefended')}
            </p>
          ) : null}
          {e.id === 'collection.road-guardian-token' ? (
            <p class="ffp-hint" data-testid="museum-token-edition">
              {shell.active.value?.progress.achievements[PEOPLE_AND_PROOF] !== undefined
                ? t('m31c.tokenComplete')
                : t('m31c.tokenPartial')}
            </p>
          ) : null}
          {e.id === 'collection.road-guardian-token' &&
          shell.active.value?.progress.achievements['ach.road-between.clear'] !== undefined ? (
            // M38d (Road Between §13): the token's new commentary after the Chronicle.
            <p class="ffp-hint" data-testid="museum-token-road-between">
              {t('m38d.tokenCommentary' as TextId)}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/**
 * M32c Campaign Chronicle: the present and the reconstructed timelines of Stage 5, each entry
 * labelled Confirmed, Corroborated or Unresolved; Stage 6 is a locked entry with a clue.
 */
function Chronicle({ shell }: { shell: Shell }) {
  const list = chronicleView(shell.active.value!);
  if (list.length === 0) return <p data-testid="chronicle-empty">{t('m32c.chron.empty')}</p>;
  return (
    <div data-testid="chronicle">
      {(['present', 'reconstructed', 'link'] as const).map((tl) => (
        <>
          <h2 style={{ marginTop: tl === 'present' ? 0 : undefined }}>
            {t(`m32c.chron.timeline.${tl}` as TextId)}
          </h2>
          {list
            .filter((e) => e.timeline === tl)
            .map((e) => (
              <div
                class="ffp-panel"
                style={{ padding: '8px 12px', margin: '6px 0' }}
                data-testid={`chronicle-${e.id}`}
                data-label={e.label}
              >
                <span class="ffp-scope" style={{ marginLeft: 0 }}>
                  {t(`m32c.label.${e.label}` as TextId)}
                </span>{' '}
                <b>{t(`m32c.chron.${e.id}.name` as TextId)}</b>
                <div class="ffp-hint">{t(`m32c.chron.${e.id}` as TextId)}</div>
              </div>
            ))}
        </>
      ))}
    </div>
  );
}

/** Investigation: the Sponsor Dossier (facts and the current theory) and formula research. */
function Investigation({ shell }: { shell: Shell }) {
  const p = shell.active.value!;
  const d = dossierView(p);
  const r = researchView(p);
  const [page, setPage] = useState<string | null>(null);
  const opened = d.pages.find((x) => x.id === page);
  if (opened)
    return (
      <div data-testid="dossier-page">
        <h2 style={{ marginTop: 0 }}>{t(`dossier.${opened.id}.name` as TextId)}</h2>
        {opened.asset ? (
          <img
            src={ART(opened.asset)}
            alt={t(`dossier.${opened.id}.name` as TextId)}
            style={{ width: '100%', borderRadius: '6px' }}
          />
        ) : null}
        <p data-testid="dossier-page-text">{t(`dossier.${opened.id}` as TextId)}</p>
        <Button label={t('common.back')} testId="dossier-page-back" onPress={() => setPage(null)} />
      </div>
    );
  return (
    <div data-testid="museum-investigation">
      <h2 style={{ marginTop: 0 }}>{t('m21.dossierTitle')}</h2>
      {d.facts.length === 0 && !d.theory ? <p>{t('m21.dossierEmpty')}</p> : null}
      {d.pages.map((x) => (
        <Button
          label={t(`dossier.${x.id}.name` as TextId)}
          detail={t('m28.dossierOpen')}
          testId={`dossier-open-${x.id.split('.').pop()}`}
          onPress={() => {
            setPage(x.id);
            // M28 Paper Trail: opening the page is remembered (a Guest keeps nothing).
            if (!p.guest) {
              let earned: string[] = [];
              shell.update((y) => (earned = openDossierPage(y, x.id)));
              for (const id of earned)
                shell.showToast(t('m28.achievementEarned', { name: t(`${id}.name` as TextId) }));
            }
          }}
        />
      ))}
      {d.facts.length > 0 ? <h3>{t('m21.factsTitle')}</h3> : null}
      {d.facts.map((f) => (
        <p data-testid="dossier-fact">{t(`dossier.${f.id}` as TextId)}</p>
      ))}
      {d.theory ? (
        <>
          <h3>{t('m21.theoryTitle')}</h3>
          <p data-testid="dossier-theory">{t(`dossier.${d.theory.id}` as TextId)}</p>
        </>
      ) : null}
      {r.shown ? (
        <>
          <h2>{t('m21.researchTitle')}</h2>
          <p class="ffp-hint">{t('m21.researchIntro')}</p>
          {r.milestones.map((m) => (
            <p data-testid={`research-${m.id}`}>
              {m.complete ? '✓ ' : '○ '}
              <b>{t(`research.${m.id}.name` as TextId)}</b>
              {' · '}
              {m.complete ? t('m21.milestoneDone') : t('m21.milestoneOpen')}
              <br />
              <span class="ffp-hint">{t(`research.${m.id}.desc` as TextId)}</span>
            </p>
          ))}
          {r.inputs.length > 0 ? <h3>{t('m21.inputsTitle')}</h3> : null}
          {r.inputs.map((i) => (
            <p data-testid="research-input">{t(`research.input.${i}` as TextId)}</p>
          ))}
        </>
      ) : null}
    </div>
  );
}

/**
 * M36e (Stage 6 spec §26): *The Abandoned Instrument*, the recovered order in six controlled
 * fields and the three source classes. It names no organization: the sponsor stays unresolved.
 */
const INSTRUMENT_FIELDS = ['header', 'cutouts', 'subsidy', 'seizure', 'extraction', 'testimony'];
const INSTRUMENT_SOURCES = ['confirmed', 'corroborated', 'unresolved'];

function AbandonedInstrument() {
  return (
    <div data-testid="museum-instrument" style={{ textAlign: 'left', margin: '8px 0' }}>
      <dl style={{ margin: 0 }}>
        {INSTRUMENT_FIELDS.map((f) => (
          <div key={f} data-testid={`museum-instrument-${f}`} style={{ marginBottom: '6px' }}>
            <dt style={{ fontWeight: 'bold' }}>{t(`m36e.instrument.${f}.label` as TextId)}</dt>
            <dd style={{ margin: 0 }}>{t(`m36e.instrument.${f}.text` as TextId)}</dd>
          </div>
        ))}
      </dl>
      {INSTRUMENT_SOURCES.map((c) => (
        <p key={c} class="ffp-hint" data-testid={`museum-source-${c}`}>
          <b>{t(`m36e.source.${c}` as TextId)}</b> {t(`m36e.source.${c}.text` as TextId)}
        </p>
      ))}
    </div>
  );
}
