# Review 14 · Stage 5 Production Readiness — "The Bell Before Dawn"

**Date:** 2026-11-30
**Reviewed:** `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-5-specification.md` (1.0, approved 2026-11-02), `story_line.md` (§8.4, §8.5, §9.1, §9.2, Stage 5 records), `Features_Decisions.md` (Stage 5 rows), `docs/production/campaign_music_direction.md` (Stage 5), the roadmap (M31 to M43, campaign decisions 4 to 6), `lessons_learned.md` (checklist items 1 to 23), review 13 (the Stage 4 template for this check), `packages/data/missions/missions.yaml` and the Pictures repository.
**Verdict:** the Stage 5 specification fixes the story, the five acts, the ledgers, the kits, the boss, the branches, the grade and the achievements. What is still open is mostly production detail (names, looks, encounter names, the shot list, the sheet list, the music plan), plus four real gaps: what *Mission Remix* does with Liang's injury when other heroes play it, where young Sheng Guo and Liang Zhen may be played after the clear, which weapon art the modern heroes use in Remix, and two different cue lists for the music. None of them blocks M31. The proposals below are my recommendations; the three Stage 5 prompt files in the Pictures repository use them.

---

## 1 · What is solid

- **Story and canon.** Fixed history with variable service: Qiao Lan's warning and death, Liang's injury, the wagon and gate damage, Rovan's live capture, Oren's proven guilt, Zhao Heng's collective exile. Performance changes grade, protection, optional property and Museum records only.
- **Route.** Five acts, eight ordinary encounters, a continuous three-phase boss, two branches, five checkpoints, 40 to 50 minute first clear.
- **State model.** Four ledgers with stable state names, one owner each and a bounded grade effect.
- **Kits.** Fifteen named normals, three Specials and an Ultimate per hero, the solo ratio handoff, the one-use cache and the four Field Protector Support actions.
- **Data.** `chronicle.bell-before-dawn` and `remix.bell-before-dawn` are already packages in `missions.yaml` (M26), with the hero IDs `young-sheng-guo` and `liang-zhen`.

## 2 · Items to decide

| # | Item | Problem | Recommendation |
|---|---|---|---|
| S5-1 | **Remix with other heroes** | Mission Remix opens Stage 5 to any hero (§4, story line §9.2), but the Broken Wagon injury, the solo handoff and Measured Hand Stand are written for Sheng and Liang only. With Mountain and River, nobody can be "Liang". | In Remix nobody is injured. The Broken Wagon stays a warned wagon hazard during the evacuation, Rovan withdraws to the Warning Gate, and the last phase is fought by every hero of the run (no support mode, no cache, no handoff). Qiao's warning stays as a world event, but the story stills are replaced by a short Remix card, because Remix is non-canonical. |
| S5-2 | **Where young Sheng and Liang play after the clear** | §15.3 grants "approved historical-hero Mission access" without listing the modes. Every mode they enter needs their sheets for its weapons and mounts. | For now: Stage 5 only (Canonical Replay, Stage 5 Remix, later Stage 5 Chapter Challenge) plus Academy Free Practice. They are not offered in Stages 1–4, Curated Missions or Random Operations; each later mode that wants them decides it then and adds their sheets. |
| S5-3 | **Modern heroes' Stage 5 weapons** | In Remix the four modern heroes can pick up the four Stage 5 weapons. Decision 6 asks for every new weapon in both outfits, which would be 64 new sheets. | Draw the Village Gate Staff, Carpenter's Work Axe and Wagon Hook Pole so they match the existing Hiking Staff, Wood Axe and Quarry Hookstaff, and reuse those sheets (both outfits and walks already exist). Only the **Raider Short Saber** is new for them: 8 sheets (4 heroes × 2 outfits, one-handed, so no walk sheet, like the cudgel and baton). |
| S5-4 | **Music cue names** | Spec §17.2 lists seven cues (*Records under Lamplight* … *What Judgment Left Behind*); the music direction lists seven different ones (*The Reserve at First Light* … *Names Preserved in the Archive*). | Use the spec names (the spec outranks the direction) and fix the direction document. Five generations, following lesson C4: *Before the Bell*, *The Bell Carries* (with *False Colours at the Gate* cut from its start), *Timber and Duty*, *Cut the Road No More* (one long cue, three phases and the capture), *What Judgment Left Behind* (with *Records under Lamplight* cut from its first part). |
| S5-5 | **Outfits** | New heroes start with one outfit (decision 6); §16.3 promises two Store families. Modern heroes in Remix need an outfit rule. | Young Sheng and Liang have one playable outfit, their canonical default. Their *Historical Civic-Defender Interpretation* and *Village Archive Commemoration Attire* are Store previews only, tagged **Coming soon** (4 pictures). Modern heroes play the Remix in the Stage 3 outfit, base outfit selectable, as in Stage 4. |
| S5-6 | **Young heroes' sheet list** | Two complete new kits. | Per hero, like Wind and Fire in Stage 2: model sheet, idle, walk, run, dash, jump, one sheet per normal (15), guard, Exact Block and Counter, hurt, knockdown, Combo Breaker and pickup, grab and throw, back throw, withdrawal and victory, three Specials and the Ultimate, team attack, four weapon sheets with three armed walks (the saber is one-handed), seven horse sheets (ride, gallop, attack, defense, Special, Ultimate, Stability), expressions, portrait, select render. 51 each; Liang has two more (wagon injury, Field Protector Support). |
| S5-7 | **How Qiao's warning and Liang's injury are shown** | §17.1 asks for both in-engine; decision 5 makes every scene with people a still sequence. | Hybrid. In-engine sprites for the action the player sees (Qiao runs to the bell, rings it and holds the mechanism; Liang braces the wagon, is struck and falls to one knee), then a short still sequence for what must never be animated: the cutaway to the empty post at dawn, and Sheng lifting Liang clear. Her death and his wound are never drawn. |
| S5-8 | **Names of the new people** | The three People groups have no faces; the archivist is unnamed in §5.1. | The neutral archivist is **Wen Shuyi (温书仪)** from Stage 4. **Du Shan (杜山)**, 45, porter foreman, leads the trade-entrance workers; **Fang Ru (方茹)**, 50, reserve keeper, leads the reserve staff; **Tan Xiu (谭秀)**, 38, weaver with two children, leads the storehouse evacuees; **Su Yan** leads the annex clerks in *The Ledger Holds*. Oren's wife stays unnamed. |
| S5-9 | **Character looks** | Story line §8.4 and §8.5 leave the looks of Su Yan, Brann, Qiao, her family, Rovan, Zhao Heng and Lin Mei unresolved. | Proposals in the anchor prompts (Batch A1); approving the anchor pictures approves them. Ages from the story line: Sheng 26, Liang 31, Rovan 40, Oren 42, Su Yan 24, Brann 33, Qiao 36, Chen Wei 38, Chen An 11, Zhao Heng 58, Lin Mei 44, Tomas 9. Young Sheng copies the elder's face (`R-02_elder_v2.png`) forty years younger. Oren shares Tomas's and Kael's narrow nose and straight brows. |
| S5-10 | **The historical look** | No era description beyond "manual warnings, physical ledgers, horses". | The same river village about forty years before Stage 1: timber-and-tile houses, packed-earth lanes, stone terraces, a timber warning platform with a bronze bell, oil lanterns, carts and horses. No electricity poles, engines, plastic, radios, greenhouses or modern fabrics. Hemp and cotton work clothes. Rovan's band wears dust-brown, ochre, faded blue-grey and oxblood road clothes with faces uncovered and no emblem; no firearms. |
| S5-11 | **Encounter, phase and state names** | Not named in any language. | Tables below. |
| S5-12 | **Stable IDs** | Story, branch and Museum IDs are not named. | Keep `chronicle.bell-before-dawn` and `remix.bell-before-dawn`. Branches `branch.stage5.ledger_holds`, `branch.stage5.warning_endures`; Museum `museum.stage5.trade_ledger`, `museum.stage5.qiao_mallet`, `museum.stage5.warning_component`, `museum.stage5.first_warning_bell`; dossier `dossier.stage5.road_cutter_routes`. |
| S5-13 | **Shot list and Flow** | §17.1 names six presentation units; decision 5 limits Flow to scenes without people. | 25 story shots, mostly start and end frames (37 pictures, list in `codex_prompts_stage5.md`, Batch B1). One Flow clip needed: **F01**, the title loop (the old warning gate before dawn, no people). One optional: **P03**, the repaired bell at the rebuilt gate today, no people. |
| S5-14 | **Academy, Chapter Challenge** | The six Academy lessons (§18.2) and the Stage 5 Chapter Challenge (§19.4). | The lessons belong to M35 (Academy curriculum for Stages 1–5) and the Chapter Challenge to M42, as the roadmap already says. M32 builds the *Answer the Bell* Guide and keeps the data hooks. |
| S5-15 | **Builder review** | §23 lists ten builder checks. | Do them at the start of M32, as review 11 did for Stage 3. |
| S5-16 | **Milestone size** | M32 is one 24-week row. | Split into **M32a** systems (young Sheng and Liang kits, horses and wagon, the four weapons, the six enemy roles and Rovan's three phases in the Combat Lab, the handoff and support, about 9 weeks), **M32b** journey (five acts, ledgers, branches, checkpoints, grade, results, about 8 weeks), **M32c** Chronicle, Remix and media (the Hub records, Remix rules, art and music import, stills, Museum, Guide, three languages, acceptance, about 7 weeks). |

Encounter and boss names for S5-11:

| Act | English | 中文 | Deutsch |
|---|---|---|---|
| 1 | The Weight That Did Not Match | 对不上的重量 | Das Gewicht, das nicht stimmte |
| 2 | False Colours Fall | 假旗落地 | Falsche Farben fallen |
| 2 | Hold the Old Gate | 守住旧门 | Haltet das alte Tor |
| 3 | Grain, Seed and Medicine | 粮、种与药 | Korn, Saat und Arznei |
| 3 | Buckets against Torches | 水桶对火把 | Eimer gegen Fackeln |
| 4 | Riders at the Platforms | 平台前的骑手 | Reiter an den Plattformen |
| 4 | The Storehouse Line | 仓前防线 | Die Linie vor dem Lager |
| 5 | The Last Approach | 最后的路口 | Der letzte Zugang |
| Boss | The Road-Cutter Stopped | 截路者止步 | Der Straßenräuber gestoppt |

Rovan's phases: *Mounted Road-Cutter* 马上截路者 *Der berittene Straßenräuber*; *Convoy Weapon Control* 夺械控车 *Herr der Konvoiwaffen*; *Road-Cutter's Last Stand* 截路者的最后一搏 *Das letzte Gefecht des Straßenräubers*. Hero support mode: *Field Protector Support* 护场支援 *Unterstützung des Feldschützers*.

Ledger states:

| Ledger | English | 中文 | Deutsch |
|---|---|---|---|
| People | Secure / Strained / Cleared | 安全 / 吃紧 / 已撤离 | Sicher / Bedrängt / In Sicherheit |
| Reserve | Protected / Contested / Secured | 受保护 / 争夺中 / 已保全 | Geschützt / Umkämpft / Gesichert |
| Warning | Warning Raised · Contained / Strained | 警报已响 · 已控制 / 吃紧 | Warnung ausgelöst · Eingedämmt / Bedrängt |
| Evidence | Identified / Authenticated / Committed | 已识别 / 已核验 / 已立证 | Erkannt / Beglaubigt / Festgestellt |
| Infrastructure | Intact / Damaged / Critical / Broken | 完好 / 受损 / 危急 / 损毁 | Intakt / Beschädigt / Kritisch / Zerstört |

Museum names: *The Trade Ledger* 商贸账册 *Das Handelsbuch*; *Qiao Lan's Mallet* 乔岚的木槌 *Qiao Lans Holzhammer*; *The Original Warning Catch* 原警钟机括 *Die ursprüngliche Warnmechanik*; *The First Warning Bell* 初警之钟 *Die Glocke der ersten Warnung*.

## 3 · Media prompt files (Pictures repository)

| File | Contents |
|---|---|
| `codex_prompts_stage5.md` | 282 pictures. Part A, 30 anchors (model sheets, the F01 still, first gameplay sheets, seven plates) for Codex; Part B the rest (37 story, 49 Sheng, 51 Liang, 11 Rovan, 29 raiders, 11 people, 11 props and effects, 28 layers, 13 portraits and UI, 4 Store previews, 8 Remix sabers) for Codex or Google Flow. |
| `flow_prompts_stage5.md` | F01 title loop (needed), P03 the bell today (optional). |
| `music_prompts_stage5.md` | Five cues and the stinger cut list (S5-4). |

## 4 · Smaller notes

- **Shared art.** Present-day scenes reuse the elder, Kael (Stage 4 conditions sheet) and Wen Shuyi; the evidence room reuses `S4-REVIEW`. Modern heroes in Remix reuse every existing sheet plus the eight saber sheets (S5-3).
- **Horses.** The heroes' village horses and the raiders' horses use the proportions of the Stage 3 horse sheets with older tack, so the riding sheets animate the same way. Rovan's horse is a dark bay with a white blaze.
- **Looters** in *The Warning Endures* reuse the Torch Saboteur and Wagon Guard sheets.
- **No readable writing** in any picture: receipts, ledgers, seals and route records are blank shapes; the game draws their text (§17.1).
- **Sound effects** are coded recipes (J1); the prompt files list none.

## 5 · Decision

Guo chose S5-1 (nobody is injured in Remix), S5-2 (Stage 5 only, for now) S5-3 (reuse the staff, axe and hookstaff sheets; new saber) and S5-4 (spec cue names, five generations; the music direction is corrected) on 2026-11-30. Guo accepted S5-5 to S5-16 as written on the same day. At the start of M32 the decisions are folded into the Stage 5 specification as version 1.1 (new §24 *Production decisions*), the roadmap row M32 is split as in S5-16, and the M32a plan is written at the start of the milestone.
