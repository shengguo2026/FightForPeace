# Review 13 · Stage 4 Production Readiness — "The Weight of Inheritance"

**Date:** 2026-11-29
**Reviewed:** `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-4-specification.md` (1.0, approved 2026-11-02), `story_line.md` (Stage 4, §8.3, §8.6, §9.6), `docs/production/campaign_music_direction.md` (Stage 4), the roadmap (M29 to M43 and the campaign decisions), `lessons_learned.md`, review 07 (the Stage 3 template for this check) and the Pictures repository.
**Verdict:** Stage 4 is the most complete stage specification so far: grade, achievements, stable state names, provisions and localized branch names are already written. What is still open is production detail: the people's names and looks, encounter and boss-phase names, which art is new and which is reused, the shot list and the music plan. Sixteen items need a decision before the Stage 4 build milestone (M31); none blocks M29 or M30. The proposals below are my recommendations; the three Stage 4 prompt files in the Pictures repository use them, so you can approve most of them by approving the anchor pictures.

Also checked: **M30 (*Storm over Qinglan* and Release 1) is ready to start as soon as M29 is green.** All 128 pictures of `codex_prompts_storm_over_qinglan.md`, both clips (W01 and W02, delivered as `-v2`), the five Storm cues and the stinger candidates, all 115 outfit-matrix sheets and the five Stage 3 gallop sheets are in the Pictures repository. The Storm specification is approved; the M30 plan is written at the start of the milestone, as for every milestone. One small task for the M30 builder: the stinger candidates (`06-C1` to `06-C5`, `06 v1` to `v3`) still need mapping to the six stinger roles.

---

## 1 · What is solid

- **Story.** A clear chain-of-custody stage: courier delivery, false premise (Kael believes the evidence is forged), growing doubt, *Truth Under Seal*, Kael's free choice to join the road guardians. Kael is defeated legally and stays neutral until the evidence convinces him; mandatory truth and Stage 5 access cannot be lost.
- **Route.** Five acts, ten mandatory encounters, one boss, two branches, five checkpoints, 35 to 45 minute first clear. Convoy movement is authored, not an escort AI; no hidden timer.
- **State model.** Sealed originals (Secure, Disturbed, Recovered), four protected groups (Protected, Evacuating, Cleared), recorder (Intact, Damaged, Lost), exactly two fixed breach opportunities. Each has one owner and a bounded effect on the grade.
- **Systems.** Two pickable tools, the deterministic roadside impact network, four provision families, a bounded motorbike pursuit with safe dismount, Soren and Chen as Resolve-limited rivals who withdraw, Kael's three phases with partner rescue and readable self-escape.
- **Rewards and records.** Grade, achievements, branch names and the Museum combination reward are already defined (§14, §15).

## 2 · Items to decide

| # | Item | Problem | Recommendation |
|---|---|---|---|
| S4-1 | **Which outfit Stage 4 is played in** | §16.1 describes the current heroes; campaign decision 6 limits playable outfits to base and Stage 3. | Stage 4 is played in the Stage 3 outfit (the latest playable one), the base outfit stays selectable. No Stage 4 default evolution. |
| S4-2 | **Motorbike art** | §12 asks for "utility motorbikes". New bike sheets for four heroes in two outfits would be about 48 new pictures. | Reuse the Stage 2 hero bike and the existing `MOUNT-*` sheets (both outfits already exist through the outfit matrix); only the enemy Bike Pursuer is new. The bike is presented as a Council utility bike by a small decal on the existing art. **This is the one choice with a real cost difference; see the decision card.** |
| S4-3 | **Tool sheets** | Folding Road Baton and Tire Iron are new weapons, so decision 6 asks for them in both outfits. | One combat sheet per tool per hero (standing, low, aerial and ground actions, throw/discard), drawn first in the Stage 3 outfit, base twins through `tools/outfit_matrix.py`. No separate walk sheet: tools are carried with the existing armed-walk pose. 16 sheets in total. |
| S4-4 | **Cinematics** | §17 and §22.D ask for generated shots with start and end frames; Flow's success rate is low and most Stage 4 scenes have people (decision 5). | Still sequences for every scene with people (30 story pictures, start/end pairs where a clip could later be added). Only two Flow clips: **F01**, the title loop (people-free road and convoy at dusk), needed; **E06**, the record before dawn (people-free), optional. Every clip has its still fallback. |
| S4-5 | **The neutral examiner** | §5.3 has a "neutral examiner"; §7.2 a "neutral archivist". | One person: the archivist who travels with the convoy is the examiner who authenticates the seals in *Truth Under Seal*. One model sheet, one voice. |
| S4-6 | **Names of the new people** | Archivist, traveler leader, waystation keeper and annex worker are unnamed. | **Wen Shuyi (温书仪)**, 46, Council archivist; **Pei Lan (裴兰)**, 52, leader of the trade-road travelers; **He Dalin (何大林)**, 58, waystation keeper; **Ma Jun (马骏)**, 41, service-annex worker. The courier stays unnamed. |
| S4-7 | **Stable IDs** | Package IDs are not named. | `story.stage4.weight_of_inheritance`; branches `branch.stage4.no_one_left`, `branch.stage4.record_survives`; Museum `museum.stage4.road_guardian_token`, `museum.stage4.truth_under_seal`; dossier `dossier.stage4.broker_trail`. |
| S4-8 | **Encounter names** | The ten encounters and the boss have no names. | Transfer Yard: *Seals at the Gate*, *Release of the Convoy*. Trade Road: *Barrier across Changling*, *Travelers on the Shoulder*, *Soren's Line*. Waystation: *Shutters Down*, *The Evacuation Corridor*, *Chen Yue's Hold*. Broken Road: *Riders on the Broken Road*, *Where the Road Gives Way*. Facility: *Dividers and Document Carts*, *The Last Barrier*. Boss: *The Weight He Carries*. (Soren's and Chen's appearances are phases of the counted encounters, so the count stays ten.) |
| S4-9 | **Localized phase, state and Museum names** | Kael's phases and the state words exist only in English. | Phases: *Measured Pursuit* 步步紧逼 *Gemessene Verfolgung*; *Chain Control* 连锁控制 *Kettenkontrolle*; *Burdened Resolve* 负重之志 *Belastete Entschlossenheit*. States as in the table below. Museum: *Road-Guardian Training Token* 护路训练牌 *Trainingsmarke der Wegwächter*; *The Four Seals* 四枚封签 *Die vier Siegel*. |
| S4-10 | **Crew look** | The enemy crew needs a look that is not a faction symbol (the sponsor stays hidden). | Indigo, charcoal, dust-tan and rust work clothes, scarves and gloves, no emblem or mark. |
| S4-11 | **Character looks and ages** | §16.2 and §16.3 give roles but not ages or details for the backstory chapter. | Kael about 26, Soren about 27, Chen Yue about 25. Backstory: Tomas at 28 and 37, Xu Lian at 26 and 35, Kael at 9 and 14. Seals: ochre square, teal circle, plum diamond, slate triangle (shape and colour, never text). |
| S4-12 | **Music plan** | The direction lists seven cues. | Five generations (lesson C4): *Records in Transit*, *Wheels under Pressure*, *Three Who Stand Together*, *Kael · Inherited Weight* (one long cue cut into three phases and the capture), *Truth under Seal* (ending in *A Road Chosen Freely*). Stingers cut from these. A new **Wayfarer motif** (searching four-note road figure, completed only at the end). |
| S4-13 | **Base twins** | Tool sheets need base-outfit twins. | `codex_prompts_stage4.md` lists the eight base twins after the eight Stage 3 originals, so draw the originals first. `tools/outfit_matrix.py` (Pictures) now knows the two tools and the Stage 4 prompt file, so its completeness check counts them. |
| S4-14 | **Kael's outfits and kits** | §16.2 mentions Kael's later looks. | Kael's playable outfits and kit pictures belong to his recruitment milestone (M38), not M31. Stage 4 draws only the boss Kael with his four conditions. |
| S4-15 | **Builder review** | §23 lists eight builder checks. | Do the builder review at the start of M31, as review 11 did for Stage 3. |
| S4-16 | **Milestone size** | M31 is one 18-week row. | Split into **M31a** systems (evidence state, protected actors, tools, pursuit, rivals and Kael in the Combat Lab, about 6 weeks), **M31b** journey (five acts, encounters, branches, *Truth Under Seal*, results, about 7 weeks), **M31c** media, localization and hardening (art, music, stills, Guide, Museum, acceptance, about 5 weeks). |

State names for S4-9:

| English | 中文 | Deutsch |
|---|---|---|
| Secure / Disturbed / Recovered | 安全 / 受扰 / 已追回 | Gesichert / Gestört / Zurückgewonnen |
| Protected / Evacuating / Cleared | 受保护 / 疏散中 / 已撤离 | Geschützt / In Evakuierung / In Sicherheit |
| Intact / Damaged / Lost | 完好 / 受损 / 遗失 | Intakt / Beschädigt / Verloren |

Encounter names for S4-8:

| English | 中文 | Deutsch |
|---|---|---|
| Seals at the Gate | 封签之门 | Siegel am Tor |
| Release of the Convoy | 车队放行 | Freigabe des Geleits |
| Barrier across Changling | 长岭路障 | Sperre über Changling |
| Travelers on the Shoulder | 路肩行人 | Reisende am Straßenrand |
| Soren's Line | 索伦的防线 | Sorens Linie |
| Shutters Down | 卷帘落下 | Die Rollläden fallen |
| The Evacuation Corridor | 疏散通道 | Der Evakuierungskorridor |
| Chen Yue's Hold | 陈悦的擒锁 | Chen Yues Griff |
| Riders on the Broken Road | 断路追骑 | Reiter auf der zerbrochenen Straße |
| Where the Road Gives Way | 路基塌处 | Wo die Straße nachgibt |
| Dividers and Document Carts | 隔栏与文件车 | Absperrungen und Aktenwagen |
| The Last Barrier | 最后的闸栏 | Die letzte Schranke |
| The Weight He Carries (boss) | 他背负的重量 | Die Last, die er trägt |

## 3 · Media prompt files (Pictures repository)

| File | Contents |
|---|---|
| `codex_prompts_stage4.md` | 178 pictures, the 31 anchors first (model sheets, F01 start frame, gameplay anchors, six region plates) so they can all be made with Codex; the rest can go to Google Flow when the Codex quota runs out. |
| `flow_prompts_stage4.md` | F01 title loop (needed), E06 record before dawn (optional). |
| `music_prompts_stage4.md` | Five cues and the stinger cut list (S4-12). |

## 4 · Smaller notes

- **Shared art.** Stage 4 reuses the hero bike and mount sheets (S4-2), and the Stage 3 and base outfit sheets of every hero (idle, walk, run and the earlier weapons).
- **Outfit previews.** The eight Stage 4 Store outfits (Convoy and Homecoming sets) are drawn only as Store preview pictures marked "Coming soon" (decision 6).
- **Backstory chapter.** Courtship, marriage, parenthood, separation and custody, and the son's isolation (§9.6 of the story line) are three still flashbacks with warm, faded colour; no violence is shown.
- **Sponsor.** The broker trail in the evidence stays a dossier entry; the sponsor is never named or shown.

## 5 · Decision

Guo chose S4-2 (reuse the existing bike sheets) and accepted all other proposals on 2026-11-29. At the start of M31 the proposals are folded into the Stage 4 specification as version 1.1 (new §24 *Production decisions*), the roadmap row M31 is split as in S4-16, and the M31a plan is written at the start of the milestone.
