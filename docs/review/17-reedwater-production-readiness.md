# Review 17 · *No Escape at Reedwater* Production Readiness (M33)

**Date:** 2026-12-06
**Reviewed:** `docs/superpowers/specs/2026-11-02-fight-for-peace-no-escape-at-reedwater-specification.md` (1.0, approved 2026-11-02), `no_escape_at_reedwater_feature_story_line.md`, `story_line.md` (Curated Mission 4, §8), `Features_Decisions.md` (Reedwater rows), `docs/production/campaign_music_direction.md` (Reedwater), the roadmap (M33 to M35, campaign decisions 4 to 6), campaign review G8, `lessons_learned.md` (A1 to T5, checklist items 1 to 24), review 14 (the template for this check), `packages/data/missions/missions.yaml` and the Pictures repository.
**Verdict:** the Reedwater specification fixes the story, the five links, the Escape-Network Ledger, the civilian zones, the custody pipeline, the boss, the branches, the grade and the achievements. What is still open is production detail (Lin Lan's move list, names, looks, encounter names in Chinese and German, the shot list, the sheet list, the music plan) plus five real gaps: Lin Lan's kit was never written (the roadmap asks for it first), where Lin may play after the clear without her sheets for other weapons, which sheets the four heroes use for the two new tools, the restraint interaction that no hero has a sheet for, and the spec's pickup rule, which contradicts lesson T3. None of them blocks M32. The proposals below were my recommendations; Guo's decisions are in §7. The three Reedwater prompt files in the Pictures repository use them.

---

## 1 · What is solid

- **Story and canon.** A side story four weeks after Stage 3 with one fixed outcome: three lieutenants and Cassian Rook in documented live custody, property returned, the toll removed, no sponsor or Tomas evidence. Asset, civilian, collateral and branch states change grade, results and bounded coda inserts only.
- **Route.** Five links, eight ordinary encounters, a continuous three-phase boss, two optional branches, four checkpoints, 30 to 40 minutes for a first clear.
- **State model.** The Escape-Network Ledger (relay, winch, motorbike: Active to Disabled or Used, once), three civilian zones (Occupied, Evacuating, Cleared, at most one disruption each) and the seven-step custody pipeline are stable and bounded, with a 64-set outcome matrix for the grade.
- **Lin's access model.** Guest in Reedwater and its drill, unlocked by any valid clear, never in Story Mode or Chapter Challenge, and never required.
- **Data.** `curated.no-escape-at-reedwater` already exists in `missions.yaml` (M26) with its gate, objective and players; its hero pool still lists only the four heroes (RW-11).

## 2 · Items to decide

| # | Item | Problem | Recommendation |
|---|---|---|---|
| RW-1 | **Lin Lan's kit** | The roadmap says "Lin Lan's playable kit (written first, campaign review G8)", but no move list exists: the spec defers it (§32), and without it no pose sheet can be prompted. | Use the Stage 5 hero contract (15 normals, three Specials, one Ultimate) with the names in §3 below. Her identity: circular footwork, redirection, short strikes and Qinna joint control; light, fluid, protective. Frame data stays Combat Lab work in M33. |
| RW-2 | **Where Lin plays after the clear** | The unlock opens Academy, Curated Missions, completed Mission Remixes and Random Operations. Each of those hands her weapons (staff, handwheel, lance, axe, hammer, saber, hook pole, cudgel, tire iron ...) and some put her on a horse or a motorbike. | **Decided by Guo (2026-12-06):** draw them now. Batch B11 of the picture file gives Lin every weapon sheet the four heroes have (Stages 1 to 5 and *Storm over Qinglan*), an armed walk for every carried weapon, the two rescue-action sheets, 7 horse sheets and 6 motorbike sheets: 42 pictures. Her unlock then opens every mode it names as soon as they are imported. |
| RW-3 | **The heroes' tools** | Mooring Hook and Short Restraint Baton are new weapons. Lesson T2 asks for a sheet and an armed walk for every hero and outfit: 32 new sheets for the four heroes. | Draw the Mooring Hook to match the Quarry Hookstaff and the Restraint Baton to match the Folding Road Baton (the prop sheet copies them), and reuse the heroes' existing `HOOKSTAFF`, `HOOKSTAFF-WALK`, `BATON` and `BATON-WALK` sheets, which exist in both outfits. The two tools keep their own move data (spec §15). Lin's own `HOOKSTAFF` and `BATON` sheets then also serve those weapons later. Zero new hero weapon sheets. |
| RW-4 | **The restraint interaction** | Custody happens four times a run and the spec asks for "visible restraint", but no hero has a restraint sheet (the game has only grab and throw poses). | One new `RESTRAIN` sheet per hero and outfit (kneel, control the wrist, strap, check, wave the officer in, stand): 8 for the four heroes plus Lin's. The held tool is set aside first (spec §11.3). |
| RW-5 | **Pickup rule** | Spec §19 and the decision record say provisions use the shared `J` pickup; lesson T3 says life-recovery items are taken by walking over them. | Follow T3: the four provisions (rice bowl, tea, crisp, lunchbox) are eaten by walking over them when they help; the two tools, the recovered permits and bags and the mooring lines are taken only with Grab. The *Secure Every Line* recovery stays a choice card, not a pickup. The spec gets this as an explicit note in version 1.1. |
| RW-6 | **The one clip** | Guo wants one Flow clip, the title loop. *Storm over Qinglan* had no title loop because a mission starts from the Mission Hub. | **RW-F01**, the ferry crossing at first light without people, loops behind the Reedwater case page in the Mission Hub and behind the briefing menu. The title screen keeps the latest story stage's loop. Everything else is a still sequence. |
| RW-7 | **Music** | The spec names five cues; lesson C4 asks for the fewest generations. | Four generations: *Reedwater Before the Bell*; *Close the Crossing* and *Lines Under Tension* as one piece in two parts (same key and tempo, so they switch cleanly); *The Tollmaster's Last Run* as one long cue for all three phases and the custody; *Passage Restored*. Stingers are cut from them. No earlier cue fits the ferry-bell motif. |
| RW-8 | **Names of the new people** | The lieutenants, the dispatcher, the witnesses and the civilians have no names. | Relay lieutenant **Ivo Strand** (伊沃·斯特兰德), 34, former ferry signalman; winch lieutenant **Hu Dagang** (胡大刚), 47, former crane operator; bike captain **Nadia Sorel** (娜迪亚·索雷尔), 31, former courier rider. Council dispatcher **Ruan Qiu** (阮秋), 45. Witnesses **Peng Shou** (彭寿), 68, tea-stall keeper, and **Ada Kerr**, 29, seed trader. Civilians: market **Gu Fen** (顾芬) and **Tao Xiaoyu** (陶小雨), workers **Ma Kun** (马坤) and **Lu Qing** (卢青), passengers **He Ping** (何萍) with her toddler and **Grandpa Yu** (余老伯). German keeps the Latin names. |
| RW-9 | **Looks** | Spec §12 fixes Cassian's coat, helmet and baton; Lin's look is deferred; the band's look is "mismatched ferry workwear". | Proposals in the anchor prompts (Batch A1); approving the anchors approves them. Lin's ID colour is **wheat-gold** (a dry-reed field jacket, charcoal-brown, a reed-green sash, a reed-leaf emblem), unused by every hero and rival so far. Cassian's navy and rust come from the spec and sit close to Kael's indigo and rust, so his sheet makes him clearly older, heavier and long-coated, with no zip jacket or scarf. The band shares one faded rust-orange armband, no symbol. |
| RW-10 | **Encounter, phase and state names** | English only in the spec. | Tables in §4 below. |
| RW-11 | **Stable IDs** | Lin, the tools, branches and Museum entries have no IDs; the package's hero pool lacks Lin. | Hero `lin-lan`, added to the package pool in M33 with `guest: reedwater`. Tools `mooring-hook`, `restraint-baton`. Provisions `fish-rice-bowl`, `citrus-barley-tea`, `peanut-sesame-crisp`, `reedwater-lunchbox`. Branches `branch.reedwater.right_to_passage`, `branch.reedwater.secure_every_line`. Museum `museum.reedwater.toll_baton`, `museum.reedwater.returned_permits`, `museum.reedwater.mooring_line`; archive `archive.reedwater.civic_passage`. Cinematics `cine.reedwater.toll-at-dawn` and `cine.reedwater.passage-restored` (unique last segments, lesson S1). |
| RW-12 | **Shot list** | Spec §22 asks for two cinematics with "generated video"; decision 5 makes every scene with people a still sequence. | 26 story pictures (`codex_prompts_no_escape_at_reedwater.md`, Batch B1): *The Toll at Dawn* in four start/end pairs, three briefing backdrops (empty, Lin, the dispatcher when Lin is selected), Cassian's entrance, the recovered-records close-up, *Passage Restored* in four pairs and five state inserts. |
| RW-13 | **File and ID clashes (lesson T4)** | "Enforcer", "Runner", "Captain", "Feinter", "Interceptor" and "Rider" are already folders of other stages. | Reedwater-only folders and IDs: `tollenforcer` (`TOLLENF`), `signalrunner` (`SIGRUN`), `cargoctl`, `bikeint`, `ferryfeint`, `lockcpt`, `relaylt`, `winchlt`, `bikecpt`, `cassian`, `heroes/linlan` (`LIN`), and the `-RW-` prefix for NPCs, props, UI, vehicles, plates and story shots. All 277 Save as paths were checked against the Pictures repository: none exists. |
| RW-14 | **Movement coverage (lesson T1)** | The spec's custody and withdrawal moments would otherwise be one-pose slides. | Every mover has a six-pose cycle: escape runs for the lieutenants, flee runs for every band role, escorted custody walks for Cassian and the lieutenants, walks for the Council officer and medic who lead them away, for the six civilians and the two witnesses. Riderless bikes never move. The game plays a cycle whenever a body moves (T1 code rule). |
| RW-15 | **Academy and Guide** | §26.2 asks for the *Reedwater Apprehension Drill*; the roadmap puts Academy courses in M35. | M33 builds the *Apprehension Operations* Guide card (and its pause entry). The drill joins M35's curriculum with the other courses; until then guest Lin is selectable in Reedwater only. |
| RW-16 | **Builder review** | §3.1 and §33.1 ask to pin the shared runtime and define Lin's guest-hero interface before planning. | Do a builder review at the start of M33 (as review 11 did for Stage 3): the pickable-weapon, custody, protected-actor and mission-package interfaces it uses, and how a guest hero enters the roster. |
| RW-17 | **Milestone size** | M33 is one 8-week row. | Split into **M33a** systems in the Combat Lab (Lin's kit, the two tools, restraint, the six roles, the three lieutenants, Cassian's three phases and bike Stability, the Ledger and zones, about 4 weeks) and **M33b** mission (the five links, branches, checkpoints, grade, results, media, Hub, Museum, three languages, acceptance, about 4 weeks). |
| RW-18 | **Lin's outfits** | Decision 6: a new hero starts with one outfit; the spec mentions "costumes" as deferred. | One outfit, no Store family in M33. The first-A and first-S rewards are the *Open Passage* emblem and the *Keeper of Safe Passage* title (spec §21). |
| RW-19 | **Ordinary enemies in custody** | §11.4 allows surrender, withdrawal or group custody without the full pipeline. | Each band role's hit sheet ends with surrender (kneeling, hands open), group custody (seated, strapped) and standing to be led; they then leave on their flee run or with the Council officer. No restraint interaction and no score for them (anti-farm, §20.3). |
| RW-20 | **Lin in two places** | §6.3: she must never be shown in the field and at the post at once. | Two briefing stills (Lin at the map, or the dispatcher Ruan Qiu) and coda shots that show Lin only on the quay, which is true in both cases. |

## 3 · Lin Lan's kit (RW-1)

Identity: circular footwork, redirection, short strikes and Qinna joint control that ends in a controlled takedown or a seated hold; lower raw damage than Mountain, high Resolve and guard pressure, strong at turning enemies away from protected space. Never cruel, no flips, no supernatural or water effects.

| Route | English | 中文 | Deutsch |
|---|---|---|---|
| Standing 1 | Ripple Palm | 涟漪掌 | Wellenhand |
| Standing 2 | Reed Elbow | 苇肘 | Schilfellbogen |
| Standing 3 | Turning Tide | 回潮 | Kehrende Flut |
| Standing (forward) | Eddy Step | 漩步 | Wirbelschritt |
| Standing (back) | Wrist Turn | 扣腕转 | Handgelenkwende |
| Standing (up, anti-air) | Heron Rise | 鹭起 | Reiheraufstieg |
| Standing (heavy) | Ferry-Line Pull | 渡索牵 | Fährseilzug |
| Aerial | Kingfisher Drop | 翠鸟落 | Eisvogelsturz |
| Aerial | Spinning Reed | 旋苇 | Wirbelndes Schilf |
| Aerial | Wading Heron | 涉鹭 | Watender Reiher |
| Ground | Settling Ripple | 落涟 | Sinkende Welle |
| Ground | Riverbank Hold | 岸边按 | Ufergriff |
| Ground (wake-up) | Rising Tide | 涨潮 | Steigende Flut |
| Dash | Current Glide | 顺流滑步 | Strömungsgleiten |
| Low | Reed-Cutter Sweep | 割苇扫 | Schilfschnitt |

Initial techniques:

- `U` **Whirlpool Guard** 漩涡守 *Strudelwehr*: a circling forearm parry that turns an eligible strike aside and ends in a rising palm check; no automatic armour.
- `Forward + U` **Crossing Wake** 渡痕 *Kielwasser*: a long circling step that carries the target away from protected space or civilians; punishable on whiff.
- `Backward + U` **Reed Warden's Lock** 芦卫锁 *Griff der Schilfwächterin*: catches an eligible strike into a wrist-and-elbow lock and a controlled takedown; failed-catch recovery is visible.
- `H` **Still Water, Open Passage** 静水开渡 *Stilles Wasser, offene Passage*: a calm breath, then a redirect, palm and circling sweep that separates everything around her widely; high Resolve pressure, moderate Health damage.

Sheets: model sheet, idle, walk, run, dash, jump, the 15 normals, guard, Exact Block and Counter, hurt, knockdown, Combo Breaker and pickup, grab and throw, back throw, withdrawal and victory, three Specials, Ultimate, team attack, restraint, Mooring Hook (hookstaff) and Restraint Baton each with an armed walk, expressions, portrait and select render: 42. Batch B11 adds 42 more for every other weapon and mount (RW-2), with her mounted moves *Ripple Pass and Reed Kick*, *Ford Hop and Reed Lean*, *Wake Pass* (U) and *Open Passage Ride* (H).

## 4 · Names (RW-10)

Encounters:

| ID | English | 中文 | Deutsch |
|---|---|---|---|
| E1 | Market Toll Line | 集市收费线 | Die Zolllinie am Markt |
| E2 | Market Evacuation | 集市疏散 | Räumung des Marktes |
| E3 | Warehouse Approach | 仓库外围 | Vor dem Lagerhaus |
| E4 | Relay Control | 中继控制室 | Der Relaisraum |
| E5 | Crane Yard Entry | 吊机场入口 | Einfahrt zum Kranhof |
| E6 | Winch Control | 绞盘控制 | Am Frachtwindwerk |
| E7 | Loading Approach | 装载平台前 | Vor der Verladerampe |
| E8 | Bike Captain | 车队头目 | Die Motorradführerin |
| Branch | The Right to Passage | 通行之权 | Recht auf freie Passage |
| Branch | Secure Every Line | 缆索全安 | Jede Leine sichern |

Cassian's phases: *Mounted Toll Run* 骑行闯卡 *Die Zollflucht*; *Deck Counter-Control* 甲板反制 *Gegenwehr an Deck*; *The Last Tollgate* 最后一道卡 *Das letzte Zolltor*.

States:

| Group | English | 中文 | Deutsch |
|---|---|---|---|
| Ledger | Active / Disabled / Used | 运作中 / 已瘫痪 / 已动用 | Aktiv / Ausgeschaltet / Benutzt |
| Zones | Occupied / Evacuating / Cleared · Disrupted | 滞留 / 疏散中 / 已撤离 · 疏散受扰 | Belegt / Wird geräumt / Geräumt · Räumung gestört |
| Custody | Resolve Broken / Controlled / Restrained / Assessment / Documented / Handed Off | 斗志已破 / 已制住 / 已约束 / 医疗检查 / 已登记 / 已移交 | Wille gebrochen / Unter Kontrolle / Gesichert / Ärztliche Prüfung / Erfasst / Übergeben |
| Scenery | Protected / Expendable / Objective / Required | 受保护 / 可损坏 / 任务相关 / 必经 | Geschützt / Entbehrlich / Einsatzrelevant / Erforderlich |
| Tools | Mooring Hook / Short Restraint Baton | 系泊钩 / 短制伏棍 | Festmacherhaken / Kurzer Festnahmestab |

Museum: *Cassian's Toll Baton* 卡西安的收费棍 *Cassians Zollstab*; *The Returned Permits* 归还的通行证 *Die zurückgegebenen Passierscheine*; *The Emergency Mooring Line* 应急系泊缆 *Die Notfall-Festmacherleine*.

## 5 · Media prompt files (Pictures repository)

| File | Contents |
|---|---|
| `codex_prompts_no_escape_at_reedwater.md` | 277 pictures. Part A, 30 anchors (9 model sheets, the RW-F01 still, 13 first gameplay sheets, 7 plates) for Codex; Part B the rest: 26 story, 40 Lin Lan, 8 hero restraints, 14 Cassian, 20 lieutenants, 31 band roles, 13 civilians, witnesses and Council, 13 props, bikes and effects, 28 layers, 12 portraits and UI, and 42 for Lin's other weapons and mounts (RW-2). |
| `flow_prompts_no_escape_at_reedwater.md` | RW-F01, the title loop (the only clip, RW-6). |
| `music_prompts_no_escape_at_reedwater.md` | Four cues and the stinger cut list (RW-7). |

Every walk, run, flee and escorted-walk prompt carries the viewer-side swap block from its first version (T5) and ends with the cell-4-over-cell-1 check. Every transparent picture asks for a fully transparent background and fully opaque figures. No Save as path exists yet in the Pictures repository (T4).

## 6 · Smaller notes

- **Shared art.** The four heroes reuse every sheet (Stage 3 outfit by default, base selectable, as in Stage 4); the Council field team copies `NPC-S4-COUNCIL`.
- **Motorbikes.** Only enemies ride. Each mounted sheet is a four-frame loop (lesson K4); safe dismounts leave the bike standing or laid down, never crashed.
- **Nobody in the water.** No picture shows anyone in the river or falling; rails and catch nets are props.
- **No readable writing** in any picture: permits, receipts, the toll board, tablets and the map are blank; the game draws their text.
- **Sound effects** are coded recipes (J1); the prompt files list none.
- **Packages.** The portable build always has the mission installed, so *Unlocked, Assets Not Installed* (spec §3.3) only matters for a later store build; M33 keeps the state in data and tests it, without UI work.

## 7 · Decision

Guo accepted RW-1 and RW-3 to RW-20 as written on 2026-12-06. For RW-2 Guo chose to draw Lin's sheets for every other weapon and mount now, in the Reedwater picture file, so the topic is not forgotten (Batch B11). At the start of M33 the decisions are folded into the Reedwater specification as version 1.1 (new §34 *Production decisions*), the roadmap row M33 is split as in RW-17, and the M33a plan is written at the start of the milestone.

**Update 2026-12-11 (start of M33).** The decisions are folded into the specification as version 1.1 (§34). RW-17 became three parts instead of two: M33a systems in the Combat Lab (with Lin Lan playable and the Phase A scale check of lesson W2), M33b the mission, M33c Lin Lan in every mode her unlock opens, the RW-F01 loop, the music and acceptance. The RW-16 builder review is `docs/review/19-reedwater-builder-review.md`; the plans are `docs/superpowers/plans/2026-12-11-m33a-reedwater-systems.md`, `-m33b-reedwater-mission.md` and `-m33c-lin-lan-everywhere-media.md`.
