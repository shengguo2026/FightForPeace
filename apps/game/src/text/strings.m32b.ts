import type { Catalog } from '@ffp/platform';

/**
 * M32b Stage 5 journey (*The Bell Before Dawn*): the briefing, the story captions over the
 * fight, the hand-over announcements, the results in three parts (Fixed Historical Outcome,
 * Player Performance, Run Integrity), the ledgers and their states (§24.5), the What's New
 * cards, the epilogue cards, the rewards, "Not Applicable in This Stage", and the Chinese and
 * German names of the beats, arenas, branches, ride and achievements (§15.2, §24.5). Only the
 * inserts vary with the run, never a fact. The English data names come from the data files.
 */
export const M32B_EN = {
  // The briefing.
  'm32b.brief.1':
    'An emergency purchase order, a reserve ledger, a merchant seal and a wagon weight. Lay them side by side before dawn.',
  'm32b.brief.2':
    'If the merchants at the trade entrance are not what their papers say, they will not wait to be found out.',
  'm32b.brief.3':
    'Du Shan’s porters, Fang Ru’s reserve staff and Tan Xiu’s evacuees are in your care. Keep every one of them out of harm.',
  'm32b.brief.4':
    'Grain, seed, medicine, tools and the trade strongbox are the village’s tomorrow. Take back anything they carry off.',
  'm32b.brief.5':
    'Rovan Kest leads them. Stop him, and take him alive: what he carries must answer for Oren’s order.',
  'm32b.brief.objective':
    'Expose the false convoy, protect the people and the communal reserve, stop Rovan Kest and take him into custody alive.',

  // Story moments over the fight (captions until the stills arrive in M32c).
  'm32b.story.opening':
    'A corroborated reconstruction, about forty years before Stage 1: young Sheng Guo and Liang Zhen at the Ledger Annex.',
  'm32b.story.qiao':
    'Qiao Lan runs for the bell platform. The warning rings, and she holds the damaged mechanism.',
  'm32b.story.warning': 'The warning was raised. Qiao Lan’s post on the platform stands empty.',
  'm32b.story.stew': 'The reserve kitchen sends out the Communal Stew.',
  'm32b.story.rovan': 'Rovan Kest rides out of the storehouse road.',
  'm32b.story.rovan-withdraws':
    'Rovan pulls back towards the warning gate. Nothing he lost comes back.',
  'm32b.story.handoff-sheng':
    'Liang Zhen braces the broken wagon while the evacuees clear. Sheng Guo fights on.',
  'm32b.story.handoff-liang':
    'Liang Zhen braces the broken wagon and is hurt. Sheng Guo pulls him clear and takes up the fight.',
  'm32b.story.handoff-coop':
    'Liang Zhen is hurt bracing the broken wagon. He stays at his post: Field Protector Support.',
  'm32b.story.last-stand': 'Rovan Kest’s last stand at the warning gate.',

  // Results in three parts (§19.3).
  'm32b.resultsTitle': 'The Bell Before Dawn',
  'm32b.closingLine':
    'Oren’s order is proven. What the village does with that proof is the Month of Reckoning.',
  'm32b.grade.combat': 'Combat mastery',
  'm32b.grade.people': 'People protection',
  'm32b.grade.reserve': 'Reserve stewardship',
  'm32b.grade.infrastructure': 'Infrastructure discipline',
  'm32b.grade.transport': 'Transport control',
  'm32b.grade.boss': 'Boss discipline',
  'm32b.section.fact': 'Fixed historical outcome',
  'm32b.section.performance': 'Player performance',
  'm32b.section.integrity': 'Run integrity',
  'm32b.fact.qiao': 'Qiao Lan raised the warning and was the one defender killed.',
  'm32b.fact.liang': 'Liang Zhen saved the evacuees and kept his injury for life.',
  'm32b.fact.rovan': 'Rovan Kest was defeated and taken alive.',
  'm32b.fact.oren': 'Oren Rell enabled the assault; the evidence proved his guilt alone.',
  'm32b.reserveLine': 'Reserve: {list}',
  'm32b.reserve.grain': 'grain',
  'm32b.reserve.seed': 'seed',
  'm32b.reserve.medicine': 'medicine',
  'm32b.reserve.tools': 'tools',
  'm32b.reserve.strongbox': 'strongbox',
  'm32b.reserveState.secured': 'Secured',
  'm32b.reserveState.recovered': 'Secured after recovery',
  'm32b.reserveState.contested': 'Contested',
  'm32b.reserveState.lost': 'Lost',
  'm32b.warningLine': 'Warning Raised · perimeter {state}',
  'm32b.perimeter.contained': 'Contained',
  'm32b.perimeter.strained': 'Strained',
  'm32b.anchorsLine': 'Evidence anchors committed: {n} of 4',
  'm32b.collateralLine': 'Property incidents caused by the heroes: {n}',
  'm32b.transportLine': 'Forced dismounts on the ride: {n} · supply wagon {state}',
  'm32b.wagon.intact': 'Intact',
  'm32b.wagon.damaged': 'Damaged',
  'm32b.wagon.critical': 'Critical',
  'm32b.capture.resolve': 'Rovan taken into custody: his Resolve broke',
  'm32b.capture.forced': 'Rovan taken into custody: forced capture',
  'm32b.bonusLine': 'Branch bonus: +{n} leaderboard points (not part of the rank)',
  'm32b.continued': 'Continued run: {n} continues (no rank rewards, no competitive record)',
  'm32b.unbroken': 'Unbroken run: no continue',
  'm32b.integrity.handover': 'Hand-over after the Broken Wagon: Sheng Guo finished the stage',
  'm32b.integrity.supporter': 'Liang Zhen’s player finished as the Field Protector',

  // Ledger states, people and cases (§24.5).
  'objective.ladder.people.secure': 'Secure',
  'objective.ladder.people.strained': 'Strained',
  'm25.unit.du-shan-workers': 'Du Shan and the porters',
  'm25.unit.fang-ru-staff': 'Fang Ru and the reserve staff',
  'm25.unit.su-yan-clerks': 'Su Yan and the annex clerks',
  'm25.unit.tan-xiu-evacuees': 'Tan Xiu and the evacuees',
  'm25.case.su-yan-receipts': 'Su Yan’s receipts',
  'm25.case.concealed-weapons': 'Concealed weapons',
  'm25.case.brann-testimony': 'Brann Holt’s testimony',
  'm25.case.route-records': 'Route and depot records',
  'm25.case.grain': 'Grain',
  'm25.case.seed': 'Seed',
  'm25.case.medicine': 'Medicine',
  'm25.case.tools': 'Tools',
  'm25.case.strongbox': 'Trade strongbox',
  'm25.case.annex-ledgers': 'Annex ledgers',
  'm25.case.qiao-mallet': 'Qiao Lan’s mallet',
  'm25.case.warning-component': 'The original warning catch',
  'secrets.notApplicable': 'Not Applicable in This Stage',
  'm32b.case.seal': 'Collected: hold Interact to seal it before you go on',

  // Rewards (§15.3).
  'reward.emblem.warning-bell': 'Warning Bell',
  'reward.title.keeper-of-the-first-warning': 'Keeper of the First Warning',

  // What's New before the first run.
  'm21.whatsNew.two-defenders.title': 'Two defenders',
  'm21.whatsNew.two-defenders.text':
    'Play young Sheng Guo or Liang Zhen; in co-op you play both. Liang hits harder and lasts longer; Sheng is quicker.',
  'm21.whatsNew.ledgers.title': 'Four ledgers',
  'm21.whatsNew.ledgers.text':
    'People, the communal reserve, the warning and the evidence. Only a visible hostile action changes a ledger.',
  'm21.whatsNew.warning.title': 'The warning',
  'm21.whatsNew.warning.text':
    'Wagon Guards work the old gate. Stop them before a channel completes and the perimeter stays contained.',
  'm21.whatsNew.reserve-wagon.title': 'The reserve wagon',
  'm21.whatsNew.reserve-wagon.text':
    'Ride the platform with the supply wagon and keep raiders off it. It never breaks, but every hold you lose shows.',
  'm21.whatsNew.field-protector.title': 'Field Protector Support',
  'm21.whatsNew.field-protector.text':
    'In co-op, after the Broken Wagon Liang’s player supports from his post: warn the lane, brace the gate, redirect debris, hand over a provision. Each once.',
  'm21.whatsNew.rovan.title': 'Rovan Kest, the Road-Cutter',
  'm21.whatsNew.rovan.text':
    'Mounted Road-Cutter, Convoy Weapon Control, Road-Cutter’s Last Stand. Defeat him, then take him into custody alive.',

  // Epilogue cards: the fixed order, only the inserts vary.
  'epilogue.stage5.capture.resolve':
    'Rovan Kest’s Resolve broke at the warning gate. He was disarmed, restrained, treated, and taken alive.',
  'epilogue.stage5.capture.forced':
    'Rovan Kest fought to the end and was taken alive. He was disarmed, restrained and treated.',
  'epilogue.stage5.people.du-shan-workers.secure':
    'Du Shan’s porters came back from the trade entrance without a blow aimed at any of them.',
  'epilogue.stage5.people.du-shan-workers.strained':
    'Du Shan’s porters were shoved back once at the gate. All of them came home.',
  'epilogue.stage5.people.fang-ru-staff.secure':
    'Fang Ru’s reserve staff left the reserve untouched.',
  'epilogue.stage5.people.fang-ru-staff.strained':
    'Fang Ru’s staff were caught in the scramble once. Every one of them reached safety.',
  'epilogue.stage5.people.tan-xiu-evacuees.secure':
    'Tan Xiu and her children led the evacuees off the platforms untouched.',
  'epilogue.stage5.people.tan-xiu-evacuees.strained':
    'Tan Xiu’s line was broken once on the platforms. The evacuees regrouped and all of them got out.',
  'epilogue.stage5.reserve.whole':
    'Grain, seed, medicine, tools and the trade strongbox stayed in the village’s hands.',
  'epilogue.stage5.reserve.recovered':
    'Part of the reserve was carried off and taken back. Nothing that was recovered was lost again.',
  'epilogue.stage5.reserve.diminished':
    'Some of the reserve was still contested when the defenders moved on. The village went short that winter.',
  'epilogue.stage5.perimeter.contained':
    'The old gate held while the warning rang: the larger force never gained rapid entry.',
  'epilogue.stage5.perimeter.strained':
    'The old gate gave a little before the warning rang, and the line held behind it.',
  'epilogue.stage5.anchors':
    'Su Yan’s receipts, the concealed weapons, Brann Holt’s testimony and the route records lay side by side. Oren’s order was proven.',
  'epilogue.stage5.branch.ledger-holds':
    'Su Yan’s clerks came out of the burning annex with the ledgers that show the order was forged.',
  'epilogue.stage5.branch.warning-endures':
    'Qiao Lan’s mallet and the original warning catch were carried out of her workshop.',
  'epilogue.stage5.brann': 'Brann Holt testified to what he was told to carry and who told him.',
  'epilogue.stage5.oren':
    'Oren Rell enabled the armed entry for money and passage. The evidence proved his guilt, and his alone.',
  'epilogue.stage5.reckoning':
    'A month of reckoning: Qiao was mourned. Sheng Guo proposed individual judgment; Zhao Heng refused and exiled the whole family.',
  'epilogue.stage5.present':
    'In the present, Sheng Guo says it plainly: stopping Oren was right, the exile was wrong, and he did not resist it enough.',
  'epilogue.stage5.stage6': 'The record is complete. What remains is what to do with it.',
} as const satisfies Catalog;

export const M32B_ZH = {
  'm32b.brief.1': '一张紧急采购单、一本储备账册、一枚商印、一车货的重量。天亮前把它们摆在一起。',
  'm32b.brief.2': '如果商贸入口的商人并非文书上写的那样，他们不会等着被揭穿。',
  'm32b.brief.3': '杜山的脚夫、方茹的储备人员和谭秀带领的撤离者都交给你们了。别让任何人受到伤害。',
  'm32b.brief.4': '粮、种、药、工具和商贸钱箱是村子的明天。被抢走的，都要夺回来。',
  'm32b.brief.5': '领头的是罗万·凯斯特。拦住他，活捉他：他身上的东西要为奥伦的命令作证。',
  'm32b.brief.objective': '揭穿假商队，守护众人和公共储备，拦住罗万·凯斯特并将他活着羁押。',
  'm32b.story.opening': '一段有据可查的重现，约在第一关的四十年前：年轻的盛国与梁震在账册附屋。',
  'm32b.story.qiao': '乔岚奔向钟台。警钟响起，她死死守住损坏的机括。',
  'm32b.story.warning': '警报已响。乔岚在钟台上的位置空了。',
  'm32b.story.stew': '储备厨房送来了大锅炖菜。',
  'm32b.story.rovan': '罗万·凯斯特从仓库路上骑马杀出。',
  'm32b.story.rovan-withdraws': '罗万退向警钟门。他失去的，一样也补不回来。',
  'm32b.story.handoff-sheng': '梁震撑住断车，让撤离者脱身。盛国继续战斗。',
  'm32b.story.handoff-liang': '梁震撑住断车时受了伤。盛国把他拉开，接过了战斗。',
  'm32b.story.handoff-coop': '梁震撑住断车时受了伤。他守在原位：护场支援。',
  'm32b.story.last-stand': '罗万·凯斯特在警钟门前的最后一搏。',
  'm32b.resultsTitle': '黎明前的钟声',
  'm32b.closingLine': '奥伦的命令已被证实。村子如何面对这份证据，便是清算之月。',
  'm32b.grade.combat': '战斗掌控',
  'm32b.grade.people': '人员保护',
  'm32b.grade.reserve': '储备守护',
  'm32b.grade.infrastructure': '设施克制',
  'm32b.grade.transport': '运输掌控',
  'm32b.grade.boss': '首领处置',
  'm32b.section.fact': '既定历史结局',
  'm32b.section.performance': '玩家表现',
  'm32b.section.integrity': '流程完整性',
  'm32b.fact.qiao': '乔岚敲响了警钟，是唯一牺牲的守卫者。',
  'm32b.fact.liang': '梁震救下了撤离者，伤势伴随他一生。',
  'm32b.fact.rovan': '罗万·凯斯特被击败并被活捉。',
  'm32b.fact.oren': '奥伦·雷尔为袭击打开了门；证据只证明了他一人的罪。',
  'm32b.reserveLine': '储备：{list}',
  'm32b.reserve.grain': '粮',
  'm32b.reserve.seed': '种',
  'm32b.reserve.medicine': '药',
  'm32b.reserve.tools': '工具',
  'm32b.reserve.strongbox': '钱箱',
  'm32b.reserveState.secured': '已保全',
  'm32b.reserveState.recovered': '夺回后保全',
  'm32b.reserveState.contested': '争夺中',
  'm32b.reserveState.lost': '已失去',
  'm32b.warningLine': '警报已响 · 防线{state}',
  'm32b.perimeter.contained': '已控制',
  'm32b.perimeter.strained': '吃紧',
  'm32b.anchorsLine': '已立证的证据：{n}/4',
  'm32b.collateralLine': '英雄造成的财物事故：{n}',
  'm32b.transportLine': '骑行中被迫下马：{n} · 补给车{state}',
  'm32b.wagon.intact': '完好',
  'm32b.wagon.damaged': '受损',
  'm32b.wagon.critical': '危急',
  'm32b.capture.resolve': '罗万被羁押：意志崩溃',
  'm32b.capture.forced': '罗万被羁押：强制擒获',
  'm32b.bonusLine': '支线奖励：排行榜 +{n} 分（不计入评级）',
  'm32b.continued': '接关流程：接关 {n} 次（无评级奖励，无竞技记录）',
  'm32b.unbroken': '一气呵成：未接关',
  'm32b.integrity.handover': '断车之后的交接：由盛国完成本关',
  'm32b.integrity.supporter': '梁震的玩家以护场支援完成本关',
  'objective.ladder.people.secure': '安全',
  'objective.ladder.people.strained': '吃紧',
  'm25.unit.du-shan-workers': '杜山与脚夫们',
  'm25.unit.fang-ru-staff': '方茹与储备人员',
  'm25.unit.su-yan-clerks': '苏妍与附屋书吏',
  'm25.unit.tan-xiu-evacuees': '谭秀与撤离者',
  'm25.case.su-yan-receipts': '苏妍的收据',
  'm25.case.concealed-weapons': '藏匿的兵器',
  'm25.case.brann-testimony': '布兰·霍尔特的证词',
  'm25.case.route-records': '路线与据点记录',
  'm25.case.grain': '粮',
  'm25.case.seed': '种',
  'm25.case.medicine': '药',
  'm25.case.tools': '工具',
  'm25.case.strongbox': '商贸钱箱',
  'm25.case.annex-ledgers': '附屋账册',
  'm25.case.qiao-mallet': '乔岚的木槌',
  'm25.case.warning-component': '原警钟机括',
  'secrets.notApplicable': '本关不适用',
  'm32b.case.seal': '已收集：按住互动键封存后才能继续',
  'reward.emblem.warning-bell': '警钟',
  'reward.title.keeper-of-the-first-warning': '初警守望者',
  'm21.whatsNew.two-defenders.title': '两位守卫者',
  'm21.whatsNew.two-defenders.text':
    '可以选择年轻的盛国或梁震；双人模式两人都上。梁震出手更重、更耐打；盛国更快。',
  'm21.whatsNew.ledgers.title': '四本账',
  'm21.whatsNew.ledgers.text': '人员、公共储备、警报和证据。只有看得见的敌对行动才会改变账目。',
  'm21.whatsNew.warning.title': '警报',
  'm21.whatsNew.warning.text': '护车卫在撬旧门。在他们完成之前拦下，防线就能保持控制。',
  'm21.whatsNew.reserve-wagon.title': '储备车',
  'm21.whatsNew.reserve-wagon.text':
    '和补给车一起乘上平台，把劫匪挡在车外。车不会坏，但每次失守都会留下记录。',
  'm21.whatsNew.field-protector.title': '护场支援',
  'm21.whatsNew.field-protector.text':
    '双人模式中，断车之后梁震的玩家在原位支援：提醒路线、撑住大门、拨开碎物、递上干粮。每样一次。',
  'm21.whatsNew.rovan.title': '截路者罗万·凯斯特',
  'm21.whatsNew.rovan.text': '马上截路者、夺械控车、截路者的最后一搏。击败他，再将他活着羁押。',
  'epilogue.stage5.capture.resolve':
    '罗万·凯斯特在警钟门前意志崩溃。他被缴械、捆住、救治，并被活捉。',
  'epilogue.stage5.capture.forced': '罗万·凯斯特战到最后，被活捉。他被缴械、捆住并得到救治。',
  'epilogue.stage5.people.du-shan-workers.secure': '杜山的脚夫们从商贸入口回来，没有人挨过一下。',
  'epilogue.stage5.people.du-shan-workers.strained':
    '杜山的脚夫们在门前被推开过一次。所有人都回了家。',
  'epilogue.stage5.people.fang-ru-staff.secure': '方茹的储备人员毫发无伤地离开了储备库。',
  'epilogue.stage5.people.fang-ru-staff.strained':
    '方茹的人在混乱中被冲散过一次。每个人都到了安全的地方。',
  'epilogue.stage5.people.tan-xiu-evacuees.secure': '谭秀和孩子们带着撤离者毫发无伤地离开了平台。',
  'epilogue.stage5.people.tan-xiu-evacuees.strained':
    '谭秀的队伍在平台上被冲散过一次。撤离者重新聚拢，全部脱身。',
  'epilogue.stage5.reserve.whole': '粮、种、药、工具和商贸钱箱都留在了村子手里。',
  'epilogue.stage5.reserve.recovered': '部分储备被抢走又被夺回。夺回的东西再没有失去。',
  'epilogue.stage5.reserve.diminished': '守卫者离开时，部分储备仍在争夺中。那年冬天村里吃了紧。',
  'epilogue.stage5.perimeter.contained': '警钟响起时旧门守住了：大部队始终没能迅速冲进来。',
  'epilogue.stage5.perimeter.strained': '警钟响起前旧门松动了一些，门后的防线守住了。',
  'epilogue.stage5.anchors':
    '苏妍的收据、藏匿的兵器、布兰·霍尔特的证词和路线记录摆在一起。奥伦的命令得到了证实。',
  'epilogue.stage5.branch.ledger-holds':
    '苏妍的书吏们带着证明命令伪造的账册，从着火的附屋里出来了。',
  'epilogue.stage5.branch.warning-endures': '乔岚的木槌和原警钟机括从她的作坊里被带了出来。',
  'epilogue.stage5.brann': '布兰·霍尔特供出了他被吩咐运送什么、又是谁吩咐的。',
  'epilogue.stage5.oren': '奥伦·雷尔为钱财和通行放武装进村。证据证明了他的罪，只是他一人的罪。',
  'epilogue.stage5.reckoning':
    '清算之月：人们哀悼乔岚。盛国提议逐人审判；赵衡拒绝了，并放逐了整个家族。',
  'epilogue.stage5.present':
    '回到现在，盛国说得很直白：拦住奥伦是对的，放逐是错的，而他当年反对得不够。',
  'epilogue.stage5.stage6': '记录已经完整。剩下的，是如何面对它。',
  // Data names (§15.2, §24.5).
  'arena.s5-ledger-annex.name': '账册附屋',
  'arena.s5-weight-mismatch.name': '对不上的重量',
  'arena.s5-false-colours.name': '假旗落地',
  'arena.s5-old-gate.name': '守住旧门',
  'arena.s5-reserve.name': '粮、种与药',
  'arena.s5-ledger-holds.name': '账册得存',
  'arena.s5-buckets.name': '水桶对火把',
  'arena.s5-wagon-passage.name': '储备车通道',
  'arena.s5-riders.name': '平台前的骑手',
  'arena.s5-storehouse-line.name': '仓前防线',
  'arena.s5-interception.name': '仓前截击',
  'arena.s5-warning-endures.name': '警钟长鸣',
  'arena.s5-last-approach.name': '最后的路口',
  'arena.s5-road-cutter.name': '截路者止步',
  'stage.stage5.beat.ledger-annex.name': '账册附屋',
  'stage.stage5.beat.ledger-annex.objective': '比对采购单、账册、商印和重量',
  'stage.stage5.beat.weight-mismatch.name': '对不上的重量',
  'stage.stage5.beat.weight-mismatch.objective': '在附屋院子里拦住潜入者',
  'stage.stage5.beat.false-colours.name': '假旗落地',
  'stage.stage5.beat.false-colours.objective': '揭穿假商人，核验他们藏起的东西',
  'stage.stage5.beat.old-gate.name': '守住旧门',
  'stage.stage5.beat.old-gate.objective': '把杜山的脚夫带回来，守住旧门',
  'stage.stage5.beat.relay-ride.name': '储备驿路骑行',
  'stage.stage5.beat.relay-ride.objective': '沿驿路骑往公共储备库',
  'stage.stage5.beat.reserve.name': '粮、种与药',
  'stage.stage5.beat.reserve.objective': '守住储备，把方茹的人带到安全处',
  'stage.stage5.beat.ledger-holds.name': '账册得存',
  'stage.stage5.beat.ledger-holds.objective': '把苏妍的书吏带出来，保住附屋账册',
  'stage.stage5.branch.ledger-holds': '账册得存',
  'stage.stage5.branch.ledger-holds.artifact': '附屋账册',
  'stage.stage5.beat.buckets.name': '水桶对火把',
  'stage.stage5.beat.buckets.objective': '扑灭火把，保住工具和钱箱',
  'stage.stage5.beat.wagon-passage.name': '储备车通道',
  'stage.stage5.beat.wagon-passage.objective': '护送补给车穿过平台',
  'stage.stage5.beat.riders.name': '平台前的骑手',
  'stage.stage5.beat.riders.objective': '把骑马的劫匪打下马',
  'stage.stage5.beat.storehouse-line.name': '仓前防线',
  'stage.stage5.beat.storehouse-line.objective': '带谭秀的撤离者离开平台',
  'stage.stage5.beat.interception.name': '仓前截击',
  'stage.stage5.beat.interception.objective': '在仓库前拦住罗万·凯斯特',
  'stage.stage5.beat.warning-endures.name': '警钟长鸣',
  'stage.stage5.beat.warning-endures.objective': '守住乔岚的作坊：柜子、木槌和警钟机括',
  'stage.stage5.branch.warning-endures': '警钟长鸣',
  'stage.stage5.branch.warning-endures.artifact': '乔岚的木槌',
  'stage.stage5.beat.last-approach.name': '最后的路口',
  'stage.stage5.beat.last-approach.objective': '清出通往警钟门的路',
  'stage.stage5.beat.road-cutter.name': '截路者止步',
  'stage.stage5.beat.road-cutter.objective': '将罗万·凯斯特活着羁押，并核验路线记录',
  'stage.stage5.beat.road-cutter.evidence':
    '四件证据摆在一起：苏妍的收据、藏匿的兵器、布兰·霍尔特的证词和路线记录。奥伦的命令直到此刻才得以立证。',
  'corridor.s5-relay-ride.name': '储备驿路骑行',
  'corridor.s5-relay-ride.goal': '沿驿路骑往公共储备库',
  'ach.stage5.bell-before-dawn.name': '黎明前的钟声',
  'ach.stage5.ledger-holds.name': '账册得存',
  'ach.stage5.warning-endures.name': '警钟长鸣',
  'ach.stage5.memory-defended.name': '记忆得守',
  'ach.stage5.every-evacuee-safe.name': '撤离者皆安',
  'ach.stage5.reserve-for-tomorrow.name': '为明日留粮',
  'ach.stage5.steady-through-the-alarm.name': '警钟声中稳行',
  'ach.stage5.road-cutter-bound.name': '截路者伏法',
} as const satisfies Catalog;

export const M32B_DE = {
  'm32b.brief.1':
    'Ein Eilauftrag, ein Vorratsbuch, ein Kaufmannssiegel und ein Wagengewicht. Legt sie vor dem Morgengrauen nebeneinander.',
  'm32b.brief.2':
    'Wenn die Händler am Handelstor nicht sind, was ihre Papiere sagen, werden sie nicht warten, bis man es merkt.',
  'm32b.brief.3':
    'Du Shans Träger, Fang Rus Vorratsleute und Tan Xius Evakuierte sind in eurer Obhut. Keinem von ihnen darf etwas geschehen.',
  'm32b.brief.4':
    'Korn, Saat, Arznei, Werkzeug und die Handelskasse sind das Morgen des Dorfes. Holt zurück, was sie wegtragen.',
  'm32b.brief.5':
    'Rovan Kest führt sie an. Haltet ihn auf und nehmt ihn lebend: Was er bei sich trägt, muss für Orens Befehl zeugen.',
  'm32b.brief.objective':
    'Entlarvt den falschen Konvoi, schützt die Menschen und den Gemeinschaftsvorrat, haltet Rovan Kest auf und nehmt ihn lebend in Gewahrsam.',
  'm32b.story.opening':
    'Eine belegte Rekonstruktion, etwa vierzig Jahre vor Stage 1: der junge Sheng Guo und Liang Zhen im Rechnungsanbau.',
  'm32b.story.qiao':
    'Qiao Lan rennt zur Glockenplattform. Die Warnung ertönt, und sie hält die beschädigte Mechanik fest.',
  'm32b.story.warning': 'Die Warnung wurde ausgelöst. Qiao Lans Platz auf der Plattform ist leer.',
  'm32b.story.stew': 'Die Vorratsküche schickt den Gemeinschaftseintopf.',
  'm32b.story.rovan': 'Rovan Kest reitet aus der Lagerstraße heran.',
  'm32b.story.rovan-withdraws':
    'Rovan zieht sich zum Warntor zurück. Nichts, was er verloren hat, kommt zurück.',
  'm32b.story.handoff-sheng':
    'Liang Zhen stemmt sich gegen den gebrochenen Wagen, während die Evakuierten entkommen. Sheng Guo kämpft weiter.',
  'm32b.story.handoff-liang':
    'Liang Zhen stemmt sich gegen den gebrochenen Wagen und wird verletzt. Sheng Guo zieht ihn heraus und übernimmt den Kampf.',
  'm32b.story.handoff-coop':
    'Liang Zhen wird am gebrochenen Wagen verletzt. Er bleibt auf seinem Posten: Unterstützung des Feldschützers.',
  'm32b.story.last-stand': 'Rovan Kests letztes Gefecht am Warntor.',
  'm32b.resultsTitle': 'Die Glocke vor der Morgendämmerung',
  'm32b.closingLine':
    'Orens Befehl ist bewiesen. Was das Dorf mit diesem Beweis macht, ist der Monat der Abrechnung.',
  'm32b.grade.combat': 'Kampfbeherrschung',
  'm32b.grade.people': 'Schutz der Menschen',
  'm32b.grade.reserve': 'Sorge um den Vorrat',
  'm32b.grade.infrastructure': 'Schonung der Anlagen',
  'm32b.grade.transport': 'Transportkontrolle',
  'm32b.grade.boss': 'Disziplin gegen den Anführer',
  'm32b.section.fact': 'Feststehender geschichtlicher Ausgang',
  'm32b.section.performance': 'Spielleistung',
  'm32b.section.integrity': 'Unversehrtheit des Laufs',
  'm32b.fact.qiao': 'Qiao Lan löste die Warnung aus und war die einzige getötete Verteidigerin.',
  'm32b.fact.liang':
    'Liang Zhen rettete die Evakuierten und behielt seine Verletzung ein Leben lang.',
  'm32b.fact.rovan': 'Rovan Kest wurde besiegt und lebend gefasst.',
  'm32b.fact.oren':
    'Oren Rell ermöglichte den Überfall; die Beweise bewiesen seine Schuld, und nur seine.',
  'm32b.reserveLine': 'Vorrat: {list}',
  'm32b.reserve.grain': 'Korn',
  'm32b.reserve.seed': 'Saat',
  'm32b.reserve.medicine': 'Arznei',
  'm32b.reserve.tools': 'Werkzeug',
  'm32b.reserve.strongbox': 'Handelskasse',
  'm32b.reserveState.secured': 'Gesichert',
  'm32b.reserveState.recovered': 'Zurückgeholt und gesichert',
  'm32b.reserveState.contested': 'Umkämpft',
  'm32b.reserveState.lost': 'Verloren',
  'm32b.warningLine': 'Warnung ausgelöst · Grenze {state}',
  'm32b.perimeter.contained': 'Eingedämmt',
  'm32b.perimeter.strained': 'Bedrängt',
  'm32b.anchorsLine': 'Festgestellte Beweise: {n} von 4',
  'm32b.collateralLine': 'Sachschäden durch die Helden: {n}',
  'm32b.transportLine': 'Erzwungene Abstiege beim Ritt: {n} · Vorratswagen {state}',
  'm32b.wagon.intact': 'Intakt',
  'm32b.wagon.damaged': 'Beschädigt',
  'm32b.wagon.critical': 'Kritisch',
  'm32b.capture.resolve': 'Rovan in Gewahrsam: sein Wille brach',
  'm32b.capture.forced': 'Rovan in Gewahrsam: erzwungene Festnahme',
  'm32b.bonusLine': 'Zweigbonus: +{n} Ranglistenpunkte (nicht Teil des Rangs)',
  'm32b.continued':
    'Fortgesetzter Lauf: {n} Fortsetzungen (keine Rangbelohnungen, kein Wettbewerbseintrag)',
  'm32b.unbroken': 'Ununterbrochener Lauf: keine Fortsetzung',
  'm32b.integrity.handover': 'Übergabe nach dem gebrochenen Wagen: Sheng Guo beendete die Stage',
  'm32b.integrity.supporter': 'Liang Zhens Spieler beendete sie als Feldschützer',
  'objective.ladder.people.secure': 'Sicher',
  'objective.ladder.people.strained': 'Bedrängt',
  'm25.unit.du-shan-workers': 'Du Shan und die Träger',
  'm25.unit.fang-ru-staff': 'Fang Ru und die Vorratsleute',
  'm25.unit.su-yan-clerks': 'Su Yan und die Schreiber des Anbaus',
  'm25.unit.tan-xiu-evacuees': 'Tan Xiu und die Evakuierten',
  'm25.case.su-yan-receipts': 'Su Yans Quittungen',
  'm25.case.concealed-weapons': 'Versteckte Waffen',
  'm25.case.brann-testimony': 'Brann Holts Aussage',
  'm25.case.route-records': 'Routen- und Depotaufzeichnungen',
  'm25.case.grain': 'Korn',
  'm25.case.seed': 'Saat',
  'm25.case.medicine': 'Arznei',
  'm25.case.tools': 'Werkzeug',
  'm25.case.strongbox': 'Handelskasse',
  'm25.case.annex-ledgers': 'Bücher des Anbaus',
  'm25.case.qiao-mallet': 'Qiao Lans Holzhammer',
  'm25.case.warning-component': 'Die ursprüngliche Warnmechanik',
  'secrets.notApplicable': 'In dieser Stage nicht anwendbar',
  'm32b.case.seal': 'Eingesammelt: Interaktion halten und versiegeln, bevor es weitergeht',
  'reward.emblem.warning-bell': 'Warnglocke',
  'reward.title.keeper-of-the-first-warning': 'Hüter der ersten Warnung',
  'm21.whatsNew.two-defenders.title': 'Zwei Verteidiger',
  'm21.whatsNew.two-defenders.text':
    'Spielt den jungen Sheng Guo oder Liang Zhen, im Koop beide. Liang schlägt härter und hält mehr aus; Sheng ist schneller.',
  'm21.whatsNew.ledgers.title': 'Vier Bücher',
  'm21.whatsNew.ledgers.text':
    'Menschen, Gemeinschaftsvorrat, Warnung und Beweise. Nur eine sichtbare feindliche Handlung ändert ein Buch.',
  'm21.whatsNew.warning.title': 'Die Warnung',
  'm21.whatsNew.warning.text':
    'Wagenwächter machen sich am alten Tor zu schaffen. Haltet sie auf, bevor sie fertig sind, dann bleibt die Grenze eingedämmt.',
  'm21.whatsNew.reserve-wagon.title': 'Der Vorratswagen',
  'm21.whatsNew.reserve-wagon.text':
    'Fahrt mit dem Vorratswagen auf der Plattform und haltet die Räuber fern. Er bricht nie, aber jeder verlorene Griff zählt.',
  'm21.whatsNew.field-protector.title': 'Unterstützung des Feldschützers',
  'm21.whatsNew.field-protector.text':
    'Im Koop unterstützt Liangs Spieler nach dem gebrochenen Wagen von seinem Posten: Gasse warnen, Tor stützen, Trümmer umlenken, Proviant reichen. Jedes einmal.',
  'm21.whatsNew.rovan.title': 'Rovan Kest, der Straßenräuber',
  'm21.whatsNew.rovan.text':
    'Der berittene Straßenräuber, Herr der Konvoiwaffen, Das letzte Gefecht des Straßenräubers. Besiegt ihn und nehmt ihn lebend in Gewahrsam.',
  'epilogue.stage5.capture.resolve':
    'Rovan Kests Wille brach am Warntor. Er wurde entwaffnet, gefesselt, versorgt und lebend gefasst.',
  'epilogue.stage5.capture.forced':
    'Rovan Kest kämpfte bis zuletzt und wurde lebend gefasst. Er wurde entwaffnet, gefesselt und versorgt.',
  'epilogue.stage5.people.du-shan-workers.secure':
    'Du Shans Träger kamen vom Handelstor zurück, ohne dass ein Schlag einen von ihnen traf.',
  'epilogue.stage5.people.du-shan-workers.strained':
    'Du Shans Träger wurden am Tor einmal zurückgestoßen. Alle kamen nach Hause.',
  'epilogue.stage5.people.fang-ru-staff.secure':
    'Fang Rus Vorratsleute verließen den Vorrat unversehrt.',
  'epilogue.stage5.people.fang-ru-staff.strained':
    'Fang Rus Leute gerieten einmal ins Gedränge. Jeder von ihnen erreichte Sicherheit.',
  'epilogue.stage5.people.tan-xiu-evacuees.secure':
    'Tan Xiu und ihre Kinder führten die Evakuierten unversehrt von den Plattformen.',
  'epilogue.stage5.people.tan-xiu-evacuees.strained':
    'Tan Xius Reihe wurde auf den Plattformen einmal gesprengt. Die Evakuierten sammelten sich, und alle kamen heraus.',
  'epilogue.stage5.reserve.whole':
    'Korn, Saat, Arznei, Werkzeug und die Handelskasse blieben in den Händen des Dorfes.',
  'epilogue.stage5.reserve.recovered':
    'Ein Teil des Vorrats wurde weggetragen und zurückgeholt. Was zurückkam, ging nicht wieder verloren.',
  'epilogue.stage5.reserve.diminished':
    'Ein Teil des Vorrats war noch umkämpft, als die Verteidiger weiterzogen. Das Dorf litt in jenem Winter Mangel.',
  'epilogue.stage5.perimeter.contained':
    'Das alte Tor hielt, während die Warnung läutete: Die größere Truppe kam nie schnell herein.',
  'epilogue.stage5.perimeter.strained':
    'Das alte Tor gab etwas nach, bevor die Warnung läutete, und die Linie dahinter hielt.',
  'epilogue.stage5.anchors':
    'Su Yans Quittungen, die versteckten Waffen, Brann Holts Aussage und die Routenaufzeichnungen lagen nebeneinander. Orens Befehl war bewiesen.',
  'epilogue.stage5.branch.ledger-holds':
    'Su Yans Schreiber kamen mit den Büchern aus dem brennenden Anbau, die den gefälschten Befehl zeigen.',
  'epilogue.stage5.branch.warning-endures':
    'Qiao Lans Holzhammer und die ursprüngliche Warnmechanik wurden aus ihrer Werkstatt getragen.',
  'epilogue.stage5.brann':
    'Brann Holt sagte aus, was er tragen sollte und wer es ihm aufgetragen hatte.',
  'epilogue.stage5.oren':
    'Oren Rell ließ die Bewaffneten für Geld und freies Geleit herein. Die Beweise bewiesen seine Schuld, und nur seine.',
  'epilogue.stage5.reckoning':
    'Ein Monat der Abrechnung: Man trauerte um Qiao. Sheng Guo schlug Einzelurteile vor; Zhao Heng lehnte ab und verbannte die ganze Familie.',
  'epilogue.stage5.present':
    'In der Gegenwart sagt Sheng Guo es offen: Oren aufzuhalten war richtig, die Verbannung war falsch, und er hat sich nicht genug gewehrt.',
  'epilogue.stage5.stage6':
    'Die Aufzeichnung ist vollständig. Bleibt die Frage, was man mit ihr tut.',
  'arena.s5-ledger-annex.name': 'Der Rechnungsanbau',
  'arena.s5-weight-mismatch.name': 'Das Gewicht, das nicht stimmte',
  'arena.s5-false-colours.name': 'Falsche Farben fallen',
  'arena.s5-old-gate.name': 'Haltet das alte Tor',
  'arena.s5-reserve.name': 'Korn, Saat und Arznei',
  'arena.s5-ledger-holds.name': 'Das Hauptbuch bleibt',
  'arena.s5-buckets.name': 'Eimer gegen Fackeln',
  'arena.s5-wagon-passage.name': 'Durchfahrt des Vorratswagens',
  'arena.s5-riders.name': 'Reiter an den Plattformen',
  'arena.s5-storehouse-line.name': 'Die Linie vor dem Lager',
  'arena.s5-interception.name': 'Abfangen am Lager',
  'arena.s5-warning-endures.name': 'Die Warnung bleibt',
  'arena.s5-last-approach.name': 'Der letzte Zugang',
  'arena.s5-road-cutter.name': 'Der Straßenräuber gestoppt',
  'stage.stage5.beat.ledger-annex.name': 'Der Rechnungsanbau',
  'stage.stage5.beat.ledger-annex.objective': 'Vergleicht Auftrag, Vorratsbuch, Siegel und Gewicht',
  'stage.stage5.beat.weight-mismatch.name': 'Das Gewicht, das nicht stimmte',
  'stage.stage5.beat.weight-mismatch.objective': 'Haltet die Eindringlinge im Hof des Anbaus auf',
  'stage.stage5.beat.false-colours.name': 'Falsche Farben fallen',
  'stage.stage5.beat.false-colours.objective':
    'Entlarvt die falschen Händler und beglaubigt, was sie versteckten',
  'stage.stage5.beat.old-gate.name': 'Haltet das alte Tor',
  'stage.stage5.beat.old-gate.objective': 'Holt Du Shans Träger zurück und haltet das alte Tor',
  'stage.stage5.beat.relay-ride.name': 'Der Ritt über die Vorratsstraße',
  'stage.stage5.beat.relay-ride.objective': 'Reitet über die Relaisstraße zum Gemeinschaftsvorrat',
  'stage.stage5.beat.reserve.name': 'Korn, Saat und Arznei',
  'stage.stage5.beat.reserve.objective':
    'Haltet den Vorrat und bringt Fang Rus Leute in Sicherheit',
  'stage.stage5.beat.ledger-holds.name': 'Das Hauptbuch bleibt',
  'stage.stage5.beat.ledger-holds.objective':
    'Holt Su Yans Schreiber heraus und bewahrt die Bücher des Anbaus',
  'stage.stage5.branch.ledger-holds': 'Das Hauptbuch bleibt',
  'stage.stage5.branch.ledger-holds.artifact': 'Bücher des Anbaus',
  'stage.stage5.beat.buckets.name': 'Eimer gegen Fackeln',
  'stage.stage5.beat.buckets.objective': 'Löscht die Fackeln und bewahrt Werkzeug und Handelskasse',
  'stage.stage5.beat.wagon-passage.name': 'Durchfahrt des Vorratswagens',
  'stage.stage5.beat.wagon-passage.objective': 'Bringt den Vorratswagen über die Plattformen',
  'stage.stage5.beat.riders.name': 'Reiter an den Plattformen',
  'stage.stage5.beat.riders.objective': 'Holt die berittenen Räuber herunter',
  'stage.stage5.beat.storehouse-line.name': 'Die Linie vor dem Lager',
  'stage.stage5.beat.storehouse-line.objective': 'Führt Tan Xius Evakuierte von den Plattformen',
  'stage.stage5.beat.interception.name': 'Abfangen am Lager',
  'stage.stage5.beat.interception.objective': 'Haltet Rovan Kest am Lager auf',
  'stage.stage5.beat.warning-endures.name': 'Die Warnung bleibt',
  'stage.stage5.beat.warning-endures.objective':
    'Bewahrt Qiaos Werkstatt: den Schrank, den Hammer und die Warnmechanik',
  'stage.stage5.branch.warning-endures': 'Die Warnung bleibt',
  'stage.stage5.branch.warning-endures.artifact': 'Qiao Lans Holzhammer',
  'stage.stage5.beat.last-approach.name': 'Der letzte Zugang',
  'stage.stage5.beat.last-approach.objective': 'Macht den Weg zum Warntor frei',
  'stage.stage5.beat.road-cutter.name': 'Der Straßenräuber gestoppt',
  'stage.stage5.beat.road-cutter.objective':
    'Nehmt Rovan Kest lebend in Gewahrsam und beglaubigt die Routenaufzeichnungen',
  'stage.stage5.beat.road-cutter.evidence':
    'Die vier Beweise nebeneinander: Su Yans Quittungen, die versteckten Waffen, Brann Holts Aussage und die Routenaufzeichnungen. Erst jetzt ist Orens Befehl festgestellt.',
  'corridor.s5-relay-ride.name': 'Der Ritt über die Vorratsstraße',
  'corridor.s5-relay-ride.goal': 'Reitet über die Relaisstraße zum Gemeinschaftsvorrat',
  'ach.stage5.bell-before-dawn.name': 'Die Glocke vor der Morgendämmerung',
  'ach.stage5.ledger-holds.name': 'Das Hauptbuch bleibt',
  'ach.stage5.warning-endures.name': 'Die Warnung bleibt',
  'ach.stage5.memory-defended.name': 'Bewahrte Erinnerung',
  'ach.stage5.every-evacuee-safe.name': 'Alle Evakuierten sicher',
  'ach.stage5.reserve-for-tomorrow.name': 'Vorrat für morgen',
  'ach.stage5.steady-through-the-alarm.name': 'Sicher durch den Alarm',
  'ach.stage5.road-cutter-bound.name': 'Der Straßenräuber gefasst',
} as const satisfies Catalog;
