import type { Catalog } from '@ffp/platform';

/**
 * M31b Stage 4 journey (*The Weight of Inheritance*): the Assisted aids, the briefing, the
 * story captions over the fight, the Chain-of-Custody Result Ledger, the grade and its caps,
 * the What's New cards, *Truth Under Seal* told by the epilogue cards, the rewards, and the
 * Chinese and German names of the beats, arenas, branches, corridor and achievements. The
 * names are the spec's agreed names (Stage 4 §14, §15, §24.2, §24.4). No line names the
 * sponsor or the Compact. The English data names come from the data files.
 */
export const M31B_EN = {
  // Assisted aids (§18.2) on the stage screen.
  'm31b.aid.off': 'Off',
  'm31b.aid.on': 'On',
  'm31b.aid.protection': 'Extended Protection Window',
  'm31b.aid.road': 'Guided Road Control',
  'm31b.aid.grapple': 'Extended Grapple Response',
  'm31b.aid.note': 'Assisted aids are optional. Any aid keeps this run in the Assisted records.',
  'm31b.aid.assisted':
    'Assisted run: its records are kept apart, and each aid makes the achievement it names unavailable.',

  // The briefing.
  'm31b.brief.1':
    'The Regional Council has authorized the transfer. The sealed originals leave the yard today.',
  'm31b.brief.2':
    'Wen Shuyi, the archivist, travels with them and will authenticate the seals at the facility.',
  'm31b.brief.3':
    'Travelers on the Changling road and the waystation people are in the convoy’s path. Keep every one of them out of harm.',
  'm31b.brief.4':
    'A road crew and riders will try to stop the convoy. Restrain them; nobody needs to be hurt for this.',
  'm31b.brief.5':
    'If the originals are disturbed, recover and reseal them before you move on. The chain of custody must not break.',
  'm31b.brief.objective':
    'Bring the sealed originals, Wen Shuyi and the travelers to the Regional Council evidence facility, and take Kael Rell into custody alive.',

  // Story moments over the fight (captions; Kael's moment also shows its still, M31c).
  'm31b.story.transfer':
    'Transfer authorized. Seal the originals and see the convoy and everyone with it to the Regional Council.',
  'm31b.story.soren': 'Soren Beck steps onto the road shoulder: the convoy stops here.',
  'm31b.story.soren-withdraws':
    'Soren breaks off to shield the travelers from a runaway cart, and withdraws.',
  'm31b.story.chen': 'Chen Yue blocks the evacuation corridor.',
  'm31b.story.chen-withdraws':
    'Chen Yue turns from the fight to tend the injured at the waystation, and withdraws.',
  'm31b.story.final-withdrawal':
    'Soren and Chen urge Kael to pull back. He sends them to escort the civilians and stays to answer for the road himself.',
  'm31b.story.kael': 'Kael Rell waits at the facility gate, alone.',

  // Results: the Chain-of-Custody Result Ledger (§19.2).
  'm31b.resultsTitle': 'The Weight of Inheritance: Truth Under Seal',
  'm31b.grade.custody': 'Evidence and chain of custody',
  'm31b.grade.people': 'People protected',
  'm31b.grade.control': 'Combat and nonlethal control',
  'm31b.grade.efficiency': 'Resources and active time',
  'm31b.originals.documented': 'Secure',
  'm31b.originals.recovered': 'Recovered',
  'm31b.originals.disturbed': 'Disturbed',
  'm31b.originals.missing': 'Not yet recorded',
  'grade.custody.breach-and-disruption': 'a breach and a disruption in one run',
  'grade.custody.second-breach': 'a second breach',
  'grade.custody.protected-damage': 'two groups disrupted',
  'm31b.closingLine':
    'The originals are in authenticated custody. What they show will reach further than this road.',
  'm31b.section.evidence': 'Evidence Integrity',
  'm31b.section.people': 'People Protected',
  'm31b.section.combat': 'Combat and Restraint',
  'm31b.section.road': 'Road Performance',
  'm31b.section.records': 'Recognition and Records',
  'm31b.originalsLine': 'Sealed originals: {state}',
  'm31b.breachesLine': 'Breaches recovered: {n}',
  'm31b.recorderLine': 'Convoy recorder: {state}',
  'm31b.recorder.intact': 'Intact',
  'm31b.recorder.damaged': 'Damaged',
  'm31b.recorder.lost': 'Lost',
  'm31b.capture.resolve': 'Kael Rell: in custody, his resolve spent',
  'm31b.capture.forced': 'Kael Rell: in custody (forced capture)',
  'm31b.restraintLine': 'Defeated {defeated} · surrendered {surrendered}',
  'm31b.withdrawal.soren-withdraws': 'Soren Beck withdrew to shield the travelers (never scored)',
  'm31b.withdrawal.chen-withdraws': 'Chen Yue withdrew to tend the injured (never scored)',
  'm31b.roadLine': 'Bike Stability breaks on the broken road: {n}',
  'm31b.recordCheat': 'Cheat-Assisted: no grade, Credits or competitive records',
  'm31b.recordAssisted': 'Assisted ({aids}): kept in the Assisted records',
  'm31b.recordStandard': 'Standard loadout',
  'm31b.recordOpen': 'Open loadout',
  'm31b.continuesLine': 'Continues used: {n}',
  'm25.unit.waystation': 'He Dalin and the waystation group',
  'm25.unit.annex': 'Ma Jun and the annex group',

  // Rewards (§15).
  'reward.emblem.verified-passage': 'Verified Passage',
  'reward.title.keeper-of-the-chain': 'Keeper of the Chain',

  // What's New (shown before the first run of Stage 4).
  'm21.whatsNew.chain.title': 'The chain of custody',
  'm21.whatsNew.chain.text':
    'The sealed originals start Secure in the convoy. If a hostile action disturbs them, recover and reseal them: the exit waits until they are back.',
  'm21.whatsNew.people.title': 'People in your care',
  'm21.whatsNew.people.text':
    'Wen Shuyi and each group walk to safety when you signal them. A marked hostile action can disrupt a group once; stop the enemy working it.',
  'm21.whatsNew.tools.title': 'Road tools and provisions',
  'm21.whatsNew.tools.text':
    'The Tire Iron opens barriers and the Road Baton holds a lane. Noodle boxes heal, drinks restore Defense and nut bars fill the meter.',
  'm21.whatsNew.bikes.title': 'Council bikes and pursuers',
  'm21.whatsNew.bikes.text':
    'Ride the broken road after the convoy. A Bike Pursuer warns before each pass: guard the pass, then strike the rider while the bike stands.',
  'm21.whatsNew.rivals.title': 'Soren Beck and Chen Yue',
  'm21.whatsNew.rivals.text':
    'Their Resolve has a floor: they never fall and never surrender. They withdraw to protect civilians, and a withdrawal is never scored.',
  'm21.whatsNew.kael.title': 'Kael Rell’s three phases',
  'm21.whatsNew.kael.text':
    'Measured Pursuit, Chain Control, Burdened Resolve. Defeat him, then take him into custody alive.',

  // Truth Under Seal (§5.3, §5.4): the epilogue cards. Only the inserts vary, never a fact.
  'epilogue.stage4.capture.resolve':
    'Kael Rell’s resolve gave out before his strength did. He was restrained, the medics saw to him at once, and he was treated with dignity.',
  'epilogue.stage4.capture.forced':
    'Kael Rell fought to the last and was brought into custody alive. His injuries were treated before anyone asked him a question, and he was treated with dignity.',
  'epilogue.stage4.originals.secure':
    'The sealed originals reached the Regional Council evidence facility with every seal unbroken.',
  'epilogue.stage4.originals.recovered':
    'The originals were disturbed on the road, then recovered and resealed. Wen Shuyi logged every transfer, and the chain held.',
  'epilogue.stage4.people.archivist.protected':
    'Wen Shuyi travelled the whole road undisturbed and authenticated the seals herself.',
  'epilogue.stage4.people.archivist.disrupted':
    'Wen Shuyi was shoved aside once at the convoy. She steadied herself, and her examination was no less exact.',
  'epilogue.stage4.people.travelers.protected':
    'Pei Lan’s travelers reached the convoy without a blow aimed at any of them.',
  'epilogue.stage4.people.travelers.disrupted':
    'A cart broke Pei Lan’s line once. The travelers regrouped, and every one of them reached the convoy.',
  'epilogue.stage4.people.waystation.protected':
    'He Dalin led the waystation group out through the corridor untouched.',
  'epilogue.stage4.people.waystation.disrupted':
    'He Dalin’s group was held up once in the corridor. All of them came through, and the clinic saw to the shaken.',
  'epilogue.stage4.branch.no-one-left':
    'Ma Jun’s annex group came out with the rest. In the annex lay a road-guardian training token, worn smooth by many hands.',
  'epilogue.stage4.branch.record-survives':
    'The convoy recorder was carried off the broken road; its log follows the seals hour by hour.',
  'epilogue.stage4.recorder.intact': 'The recorder came through intact.',
  'epilogue.stage4.recorder.damaged':
    'The recorder is damaged, but its readable hours confirm the route.',
  'epilogue.stage4.recorder.lost':
    'The recorder was lost on the broken road. The seals and Wen Shuyi’s log carry the record without it.',
  'epilogue.stage4.escort':
    'Soren Beck and Chen Yue saw the civilians to safety, as Kael had told them to, and did not come back to fight.',
  'epilogue.stage4.seals':
    'Wen Shuyi laid four authenticated groups side by side: Garran’s invoice and procurement batch, Tomas’s formula dispute and the broker trail, Xu Lian’s sealed financial and legal records, and Tomas’s instructions to Kael.',
  'epilogue.stage4.distinction':
    'Sheng Guo set the father’s genuine betrayal apart from the unjust exile of the whole family. That injustice explains Tomas’s pain; it does not excuse his fraud, his manipulation or his violence.',
  'epilogue.stage4.xu-lian':
    'Xu Lian’s name was disclosed to Kael. Whether he ever meets her is his to choose.',
  'epilogue.stage4.decision':
    'Kael accepted responsibility for the road. He suspended his allegiance to Tomas and chose to stand neutral. He did not join the village, and no one pretended he was absolved.',
  'epilogue.stage4.stage5':
    'The records contradict the histories everyone was taught. The reconstruction begins.',
};

const ZH: Catalog = {
  'm31b.aid.off': '关',
  'm31b.aid.on': '开',
  'm31b.aid.protection': '延长保护窗口',
  'm31b.aid.road': '道路引导操控',
  'm31b.aid.grapple': '延长摔投反应',
  'm31b.aid.note': '辅助选项可自由选择。开启任意一项，本局纪录都将归入辅助类别。',
  'm31b.aid.assisted': '辅助局：纪录单独保存，每项辅助会使其对应的成就无法获得。',

  'm31b.brief.1': '地区议会已批准移交。封存的原件今天离开转运场。',
  'm31b.brief.2': '档案员温书仪随行，她会在证据设施核验封签。',
  'm31b.brief.3': '长岭路上的行人和驿站的人们都在车队的路线上。不要让任何一个人受到伤害。',
  'm31b.brief.4': '一队路工和追骑会设法拦下车队。制服他们，这件事不需要任何人受伤。',
  'm31b.brief.5': '原件一旦受扰，先追回并重新封存，再继续前进。证据链不能断。',
  'm31b.brief.objective': '把封存原件、温书仪和行人们送到地区议会证据设施，并活捉凯尔·雷尔。',

  'm31b.story.transfer': '移交已获批准。封存原件，护送车队和随行的每个人抵达地区议会。',
  'm31b.story.soren': '索伦·贝克踏上路肩：车队到此为止。',
  'm31b.story.soren-withdraws': '索伦脱离战斗，挡住冲向行人的失控推车，随后撤离。',
  'm31b.story.chen': '陈悦堵住了疏散通道。',
  'm31b.story.chen-withdraws': '陈悦放下战斗，转身去照料驿站的伤者，随后撤离。',
  'm31b.story.final-withdrawal':
    '索伦和陈悦劝凯尔撤退。他让两人护送平民离开，自己留下来为这条路负责。',
  'm31b.story.kael': '凯尔·雷尔独自等在设施门前。',

  'm31b.resultsTitle': '传承之重：封存的真相',
  'm31b.grade.custody': '证据与证据链',
  'm31b.grade.people': '人员保护',
  'm31b.grade.control': '战斗与非致命控制',
  'm31b.grade.efficiency': '资源与有效时间',
  'm31b.originals.documented': '安全',
  'm31b.originals.recovered': '已追回',
  'm31b.originals.disturbed': '受扰',
  'm31b.originals.missing': '尚未记录',
  'grade.custody.breach-and-disruption': '同一局内既有破坏又有干扰',
  'grade.custody.second-breach': '第二次破坏',
  'grade.custody.protected-damage': '两组人员受到干扰',
  'm31b.closingLine': '原件已进入经核验的保管。它们揭示的东西，将走得比这条路更远。',
  'm31b.section.evidence': '证据完整性',
  'm31b.section.people': '人员保护',
  'm31b.section.combat': '战斗与克制',
  'm31b.section.road': '道路表现',
  'm31b.section.records': '认可与纪录',
  'm31b.originalsLine': '封存原件：{state}',
  'm31b.breachesLine': '已追回的破坏：{n}',
  'm31b.recorderLine': '车队记录仪：{state}',
  'm31b.recorder.intact': '完好',
  'm31b.recorder.damaged': '受损',
  'm31b.recorder.lost': '遗失',
  'm31b.capture.resolve': '凯尔·雷尔：意志耗尽，已被羁押',
  'm31b.capture.forced': '凯尔·雷尔：已被羁押（强制擒获）',
  'm31b.restraintLine': '击倒 {defeated} · 投降 {surrendered}',
  'm31b.withdrawal.soren-withdraws': '索伦·贝克为保护行人而撤离（不计分）',
  'm31b.withdrawal.chen-withdraws': '陈悦为照料伤者而撤离（不计分）',
  'm31b.roadLine': '断路上的摩托稳定度崩溃：{n}',
  'm31b.recordCheat': '秘籍辅助：无评级、积分和竞技纪录',
  'm31b.recordAssisted': '辅助（{aids}）：归入辅助纪录',
  'm31b.recordStandard': '标准配招',
  'm31b.recordOpen': '开放配招',
  'm31b.continuesLine': '使用续关：{n}',
  'm25.unit.waystation': '何大林与驿站众人',
  'm25.unit.annex': '马骏与附楼众人',

  'reward.emblem.verified-passage': '核验通行',
  'reward.title.keeper-of-the-chain': '证据链守护者',

  'm21.whatsNew.chain.title': '证据链',
  'm21.whatsNew.chain.text':
    '封存原件在车队中以“安全”状态出发。若被敌方行动扰动，就把它追回并重新封存：出口会等到它回来。',
  'm21.whatsNew.people.title': '你守护的人',
  'm21.whatsNew.people.text':
    '向温书仪和每组人发出信号，他们就会走向安全处。被标记的敌方行动最多能干扰一组人一次；阻止正在执行的敌人。',
  'm21.whatsNew.tools.title': '道路工具与补给',
  'm21.whatsNew.tools.text':
    '撬胎棍能打开路障，路政警棍能守住一条道。面盒恢复生命，饮料恢复防御，坚果棒充能。',
  'm21.whatsNew.bikes.title': '议会摩托与追骑',
  'm21.whatsNew.bikes.text':
    '骑上断路追赶车队。摩托追骑每次冲刺前都会预警：防住冲刺，再趁摩托停下时攻击骑手。',
  'm21.whatsNew.rivals.title': '索伦·贝克与陈悦',
  'm21.whatsNew.rivals.text':
    '他们的意志有底线：不会倒下，也不会投降。他们会为保护平民而撤离，撤离永不计分。',
  'm21.whatsNew.kael.title': '凯尔·雷尔的三个阶段',
  'm21.whatsNew.kael.text': '步步紧逼、连锁控制、负重之志。击败他，再将他活着羁押。',

  'epilogue.stage4.capture.resolve':
    '凯尔·雷尔的意志先于体力耗尽。他被制服，医护立即为他检查，他受到了有尊严的对待。',
  'epilogue.stage4.capture.forced':
    '凯尔·雷尔战至最后，被活着带入羁押。在任何人问话之前，他的伤先得到了治疗，他受到了有尊严的对待。',
  'epilogue.stage4.originals.secure': '封存原件抵达地区议会证据设施，每一枚封签都完好无损。',
  'epilogue.stage4.originals.recovered':
    '原件在路上受扰，随后被追回并重新封存。温书仪记录了每一次交接，证据链没有断。',
  'epilogue.stage4.people.archivist.protected': '温书仪一路未受干扰，亲手核验了封签。',
  'epilogue.stage4.people.archivist.disrupted':
    '温书仪在车队旁被推开过一次。她站稳了身子，核验依旧一丝不苟。',
  'epilogue.stage4.people.travelers.protected': '裴兰带领的行人抵达车队，没有一个人遭到攻击。',
  'epilogue.stage4.people.travelers.disrupted':
    '一辆推车冲散过裴兰的队伍一次。行人们重新集合，每个人都抵达了车队。',
  'epilogue.stage4.people.waystation.protected': '何大林带着驿站众人，毫发无伤地穿过了通道。',
  'epilogue.stage4.people.waystation.disrupted':
    '何大林的队伍在通道里被拦过一次。所有人都走了出来，受惊的人由诊所照料。',
  'epilogue.stage4.branch.no-one-left':
    '马骏的附楼众人和大家一起撤了出来。附楼里有一枚护路训练牌，被许多双手磨得光滑。',
  'epilogue.stage4.branch.record-survives':
    '车队记录仪从断路上被带了回来，它的日志与封签一小时一小时地对应。',
  'epilogue.stage4.recorder.intact': '记录仪完好无损。',
  'epilogue.stage4.recorder.damaged': '记录仪受损，但可读的时段证实了路线。',
  'epilogue.stage4.recorder.lost':
    '记录仪遗失在断路上。即使没有它，封签和温书仪的日志也足以记录一切。',
  'epilogue.stage4.escort': '索伦·贝克和陈悦按凯尔的吩咐把平民送到了安全处，没有再回来战斗。',
  'epilogue.stage4.seals':
    '温书仪把四组经核验的材料并排放好：加兰的发票与采购批次、托马斯的药方纠纷与中间人线索、许莲封存的财务与法律记录，以及托马斯给凯尔的指示。',
  'epilogue.stage4.distinction':
    '盛国把父亲真实的背叛与整个家族不公的流放区分开来。那份不公解释了托马斯的痛苦，却不能为他的欺诈、操纵和暴力开脱。',
  'epilogue.stage4.xu-lian': '凯尔得知了许莲的名字。是否去见她，由他自己选择。',
  'epilogue.stage4.decision':
    '凯尔为这条路承担了责任。他中止了对托马斯的效忠，选择保持中立。他没有加入村子，也没有人假装他已被宽恕。',
  'epilogue.stage4.stage5': '这些记录与人们所学的历史相互矛盾。重建开始了。',

  // Data names (§14, §15, §24.4).
  'stage.stage4.beat.seals-gate.name': '封签之门',
  'stage.stage4.beat.seals-gate.objective': '把原件封存在车厢里，清空大门',
  'stage.stage4.beat.convoy-release.name': '车队放行',
  'stage.stage4.beat.convoy-release.objective': '示意温书仪走向车厢，放行车队',
  'stage.stage4.beat.changling-barrier.name': '长岭路障',
  'stage.stage4.beat.changling-barrier.objective': '打开长岭路上的路障',
  'stage.stage4.beat.travelers-shoulder.name': '路肩行人',
  'stage.stage4.beat.travelers-shoulder.objective': '把裴兰的行人带到车队，守住索伦的防线',
  'stage.stage4.beat.shutters-down.name': '卷帘落下',
  'stage.stage4.beat.shutters-down.objective': '清空驿站院子',
  'stage.stage4.beat.annex.name': '驿站不留一人',
  'stage.stage4.beat.annex.objective': '把马骏的附楼众人带出服务附楼',
  'stage.stage4.beat.evacuation-corridor.name': '疏散通道',
  'stage.stage4.beat.evacuation-corridor.objective': '带何大林的队伍撤出，挣脱陈悦的擒锁',
  'stage.stage4.beat.broken-road-ride.name': '断路',
  'stage.stage4.beat.broken-road-ride.objective': '骑上断路追赶车队',
  'stage.stage4.beat.broken-road-riders.name': '断路追骑',
  'stage.stage4.beat.broken-road-riders.objective': '把摩托追骑逼下摩托',
  'stage.stage4.beat.record-survives.name': '记录留存',
  'stage.stage4.beat.record-survives.objective': '找回车队记录仪',
  'stage.stage4.beat.road-gives-way.name': '路基塌处',
  'stage.stage4.beat.road-gives-way.objective': '穿过路基塌陷之处',
  'stage.stage4.beat.dividers-carts.name': '隔栏与文件车',
  'stage.stage4.beat.dividers-carts.objective': '在设施入口路上保持原件封存',
  'stage.stage4.beat.last-barrier.name': '最后的闸栏',
  'stage.stage4.beat.last-barrier.objective': '冲破最后的闸栏',
  'stage.stage4.beat.kael.name': '他背负的重量',
  'stage.stage4.beat.kael.objective': '击败凯尔·雷尔，并将他活着羁押',
  'stage.stage4.beat.kael.evidence':
    '四枚封签，赭色、青色、梅紫与石板灰，完好无损。温书仪把经核验的记录并排摆开，让凯尔亲眼看。',
  'stage.stage4.branch.no-one-left': '驿站不留一人',
  'stage.stage4.branch.no-one-left.artifact': '护路训练牌',
  'stage.stage4.branch.record-survives': '记录留存',
  'stage.stage4.branch.record-survives.artifact': '车队记录仪',
  'arena.s4-seals-gate.name': '封签之门',
  'arena.s4-convoy-release.name': '车队放行',
  'arena.s4-changling-barrier.name': '长岭路障',
  'arena.s4-travelers-shoulder.name': '路肩行人',
  'arena.s4-shutters-down.name': '卷帘落下',
  'arena.s4-annex.name': '驿站不留一人',
  'arena.s4-evacuation-corridor.name': '疏散通道',
  'arena.s4-broken-road-riders.name': '断路追骑',
  'arena.s4-record-survives.name': '记录留存',
  'arena.s4-road-gives-way.name': '路基塌处',
  'arena.s4-dividers-carts.name': '隔栏与文件车',
  'arena.s4-last-barrier.name': '最后的闸栏',
  'arena.s4-kael.name': '他背负的重量',
  'corridor.s4-broken-road.name': '断路',
  'corridor.s4-broken-road.goal': '骑上断路追赶车队',
  'ach.stage4.weight-of-inheritance.name': '传承之重',
  'ach.stage4.no-one-left.name': '驿站不留一人',
  'ach.stage4.record-survives.name': '记录留存',
  'ach.stage4.people-and-proof.name': '人证物证皆保全',
  'ach.stage4.unbroken-chain.name': '证据链无损',
  'ach.stage4.safe-testimony.name': '证人安然',
  'ach.stage4.broken-road.name': '断路疾行',
  'ach.stage4.together-on-the-road.name': '同路并肩',
};

const DE: Catalog = {
  'm31b.aid.off': 'Aus',
  'm31b.aid.on': 'Ein',
  'm31b.aid.protection': 'Verlängertes Schutzfenster',
  'm31b.aid.road': 'Geführte Straßensteuerung',
  'm31b.aid.grapple': 'Verlängerte Griffreaktion',
  'm31b.aid.note':
    'Hilfen sind freiwillig. Mit jeder Hilfe zählt dieser Lauf zu den Rekorden mit Hilfen.',
  'm31b.aid.assisted':
    'Lauf mit Hilfen: Die Rekorde werden getrennt geführt, und jede Hilfe sperrt den Erfolg, den sie nennt.',

  'm31b.brief.1':
    'Der Regionalrat hat die Übergabe genehmigt. Die versiegelten Originale verlassen heute den Hof.',
  'm31b.brief.2':
    'Die Archivarin Wen Shuyi reist mit und beglaubigt die Siegel in der Beweisstelle.',
  'm31b.brief.3':
    'Reisende auf der Changling-Straße und die Leute der Raststation sind auf dem Weg des Geleits. Haltet jeden von ihnen aus der Gefahr.',
  'm31b.brief.4':
    'Ein Straßentrupp und Reiter werden versuchen, das Geleit aufzuhalten. Haltet sie zurück; niemand muss dabei verletzt werden.',
  'm31b.brief.5':
    'Werden die Originale gestört, holt sie zurück und versiegelt sie neu, bevor ihr weiterzieht. Die Beweiskette darf nicht reißen.',
  'm31b.brief.objective':
    'Bringt die versiegelten Originale, Wen Shuyi und die Reisenden zur Beweisstelle des Regionalrats und nehmt Kael Rell lebend in Gewahrsam.',

  'm31b.story.transfer':
    'Übergabe genehmigt. Versiegelt die Originale und bringt das Geleit und alle, die mitreisen, zum Regionalrat.',
  'm31b.story.soren': 'Soren Beck tritt an den Straßenrand: Hier hält das Geleit.',
  'm31b.story.soren-withdraws':
    'Soren bricht ab, um die Reisenden vor einem losen Wagen zu schützen, und zieht sich zurück.',
  'm31b.story.chen': 'Chen Yue versperrt den Evakuierungskorridor.',
  'm31b.story.chen-withdraws':
    'Chen Yue wendet sich vom Kampf ab, versorgt die Verletzten der Raststation und zieht sich zurück.',
  'm31b.story.final-withdrawal':
    'Soren und Chen drängen Kael zum Rückzug. Er schickt sie, die Zivilisten zu geleiten, und bleibt, um selbst für die Straße einzustehen.',
  'm31b.story.kael': 'Kael Rell wartet allein am Tor der Beweisstelle.',

  'm31b.resultsTitle': 'Die Last des Erbes: Wahrheit unter Siegel',
  'm31b.grade.custody': 'Beweise und Beweiskette',
  'm31b.grade.people': 'Geschützte Menschen',
  'm31b.grade.control': 'Kampf und gewaltfreie Kontrolle',
  'm31b.grade.efficiency': 'Ressourcen und aktive Zeit',
  'm31b.originals.documented': 'Gesichert',
  'm31b.originals.recovered': 'Zurückgewonnen',
  'm31b.originals.disturbed': 'Gestört',
  'm31b.originals.missing': 'Noch nicht erfasst',
  'grade.custody.breach-and-disruption': 'ein Bruch und eine Störung im selben Lauf',
  'grade.custody.second-breach': 'ein zweiter Bruch',
  'grade.custody.protected-damage': 'zwei gestörte Gruppen',
  'm31b.closingLine':
    'Die Originale sind in beglaubigter Verwahrung. Was sie zeigen, reicht weiter als diese Straße.',
  'm31b.section.evidence': 'Unversehrtheit der Beweise',
  'm31b.section.people': 'Geschützte Menschen',
  'm31b.section.combat': 'Kampf und Zurückhaltung',
  'm31b.section.road': 'Leistung auf der Straße',
  'm31b.section.records': 'Anerkennung und Rekorde',
  'm31b.originalsLine': 'Versiegelte Originale: {state}',
  'm31b.breachesLine': 'Zurückgeholte Brüche: {n}',
  'm31b.recorderLine': 'Fahrtenschreiber des Geleits: {state}',
  'm31b.recorder.intact': 'Intakt',
  'm31b.recorder.damaged': 'Beschädigt',
  'm31b.recorder.lost': 'Verloren',
  'm31b.capture.resolve': 'Kael Rell: in Gewahrsam, seine Entschlossenheit erschöpft',
  'm31b.capture.forced': 'Kael Rell: in Gewahrsam (erzwungene Festnahme)',
  'm31b.restraintLine': 'Besiegt {defeated} · ergeben {surrendered}',
  'm31b.withdrawal.soren-withdraws':
    'Soren Beck zog sich zurück, um die Reisenden zu schützen (nie gewertet)',
  'm31b.withdrawal.chen-withdraws':
    'Chen Yue zog sich zurück, um die Verletzten zu versorgen (nie gewertet)',
  'm31b.roadLine': 'Stabilitätsbrüche des Motorrads auf der zerbrochenen Straße: {n}',
  'm31b.recordCheat': 'Mit Geheimnissen: keine Wertung, keine Credits, keine Wettbewerbsrekorde',
  'm31b.recordAssisted': 'Mit Hilfen ({aids}): in den Rekorden mit Hilfen',
  'm31b.recordStandard': 'Standard-Ausrüstung',
  'm31b.recordOpen': 'Offene Ausrüstung',
  'm31b.continuesLine': 'Genutzte Fortsetzungen: {n}',
  'm25.unit.waystation': 'He Dalin und die Leute der Raststation',
  'm25.unit.annex': 'Ma Jun und die Gruppe im Nebengebäude',

  'reward.emblem.verified-passage': 'Beglaubigte Durchfahrt',
  'reward.title.keeper-of-the-chain': 'Hüter der Beweiskette',

  'm21.whatsNew.chain.title': 'Die Beweiskette',
  'm21.whatsNew.chain.text':
    'Die versiegelten Originale starten gesichert im Geleit. Stört eine feindliche Handlung sie, holt sie zurück und versiegelt sie neu: Der Ausgang wartet, bis sie zurück sind.',
  'm21.whatsNew.people.title': 'Menschen in eurer Obhut',
  'm21.whatsNew.people.text':
    'Wen Shuyi und jede Gruppe gehen in Sicherheit, sobald ihr ihnen ein Zeichen gebt. Eine markierte feindliche Handlung kann eine Gruppe einmal stören; haltet den Gegner auf, der sie ausführt.',
  'm21.whatsNew.tools.title': 'Straßenwerkzeug und Proviant',
  'm21.whatsNew.tools.text':
    'Das Reifeneisen öffnet Sperren, der Straßenschlagstock hält eine Spur. Nudelboxen heilen, Getränke stellen Verteidigung wieder her, Nussriegel füllen die Leiste.',
  'm21.whatsNew.bikes.title': 'Ratsmotorräder und Verfolger',
  'm21.whatsNew.bikes.text':
    'Fahrt die zerbrochene Straße dem Geleit nach. Ein Motorradverfolger warnt vor jeder Durchfahrt: Blockt sie und trefft den Fahrer, solange das Motorrad steht.',
  'm21.whatsNew.rivals.title': 'Soren Beck und Chen Yue',
  'm21.whatsNew.rivals.text':
    'Ihre Entschlossenheit hat eine Untergrenze: Sie fallen nie und ergeben sich nie. Sie ziehen sich zurück, um Zivilisten zu schützen, und ein Rückzug wird nie gewertet.',
  'm21.whatsNew.kael.title': 'Kael Rells drei Phasen',
  'm21.whatsNew.kael.text':
    'Gemessene Verfolgung, Kettenkontrolle, Belastete Entschlossenheit. Besiegt ihn und nehmt ihn lebend in Gewahrsam.',

  'epilogue.stage4.capture.resolve':
    'Kael Rells Entschlossenheit gab vor seiner Kraft nach. Er wurde festgehalten, die Sanitäter versorgten ihn sofort, und er wurde mit Würde behandelt.',
  'epilogue.stage4.capture.forced':
    'Kael Rell kämpfte bis zuletzt und wurde lebend in Gewahrsam genommen. Seine Verletzungen wurden versorgt, bevor ihm jemand eine Frage stellte, und er wurde mit Würde behandelt.',
  'epilogue.stage4.originals.secure':
    'Die versiegelten Originale erreichten die Beweisstelle des Regionalrats mit jedem Siegel unversehrt.',
  'epilogue.stage4.originals.recovered':
    'Die Originale wurden unterwegs gestört, dann zurückgeholt und neu versiegelt. Wen Shuyi hielt jede Übergabe fest, und die Kette hielt.',
  'epilogue.stage4.people.archivist.protected':
    'Wen Shuyi reiste die ganze Straße ungestört und beglaubigte die Siegel selbst.',
  'epilogue.stage4.people.archivist.disrupted':
    'Wen Shuyi wurde am Geleit einmal beiseitegestoßen. Sie fing sich, und ihre Prüfung war nicht weniger genau.',
  'epilogue.stage4.people.travelers.protected':
    'Pei Lans Reisende erreichten das Geleit, ohne dass ein Schlag einem von ihnen galt.',
  'epilogue.stage4.people.travelers.disrupted':
    'Ein Wagen brach Pei Lans Reihe einmal auf. Die Reisenden sammelten sich, und jeder von ihnen erreichte das Geleit.',
  'epilogue.stage4.people.waystation.protected':
    'He Dalin führte die Leute der Raststation unversehrt durch den Korridor.',
  'epilogue.stage4.people.waystation.disrupted':
    'He Dalins Gruppe wurde im Korridor einmal aufgehalten. Alle kamen durch, und die Klinik kümmerte sich um die Erschrockenen.',
  'epilogue.stage4.branch.no-one-left':
    'Ma Juns Gruppe aus dem Nebengebäude kam mit den anderen heraus. Im Nebengebäude lag eine Trainingsmarke der Wegwächter, von vielen Händen glatt gerieben.',
  'epilogue.stage4.branch.record-survives':
    'Der Fahrtenschreiber wurde von der zerbrochenen Straße geborgen; sein Protokoll folgt den Siegeln Stunde um Stunde.',
  'epilogue.stage4.recorder.intact': 'Der Fahrtenschreiber blieb intakt.',
  'epilogue.stage4.recorder.damaged':
    'Der Fahrtenschreiber ist beschädigt, doch seine lesbaren Stunden bestätigen die Route.',
  'epilogue.stage4.recorder.lost':
    'Der Fahrtenschreiber ging auf der zerbrochenen Straße verloren. Die Siegel und Wen Shuyis Protokoll tragen den Bericht auch ohne ihn.',
  'epilogue.stage4.escort':
    'Soren Beck und Chen Yue brachten die Zivilisten in Sicherheit, wie Kael es ihnen aufgetragen hatte, und kehrten nicht zum Kampf zurück.',
  'epilogue.stage4.seals':
    'Wen Shuyi legte vier beglaubigte Gruppen nebeneinander: Garrans Rechnung und Beschaffungscharge, Tomas’ Streit um die Arzneiformel und die Spur des Vermittlers, Xu Lians versiegelte Finanz- und Rechtsunterlagen sowie Tomas’ Anweisungen an Kael.',
  'epilogue.stage4.distinction':
    'Sheng Guo trennte den echten Verrat des Vaters von der ungerechten Verbannung der ganzen Familie. Dieses Unrecht erklärt Tomas’ Schmerz; es entschuldigt nicht seinen Betrug, seine Manipulation oder seine Gewalt.',
  'epilogue.stage4.xu-lian':
    'Kael erfuhr Xu Lians Namen. Ob er ihr je begegnet, entscheidet er selbst.',
  'epilogue.stage4.decision':
    'Kael übernahm die Verantwortung für die Straße. Er setzte seine Treue zu Tomas aus und entschied sich für Neutralität. Er schloss sich dem Dorf nicht an, und niemand tat so, als sei ihm vergeben.',
  'epilogue.stage4.stage5':
    'Die Unterlagen widersprechen der Geschichte, die alle gelernt haben. Die Rekonstruktion beginnt.',

  'stage.stage4.beat.seals-gate.name': 'Siegel am Tor',
  'stage.stage4.beat.seals-gate.objective':
    'Versiegelt die Originale im Geleitwagen und räumt das Tor',
  'stage.stage4.beat.convoy-release.name': 'Freigabe des Geleits',
  'stage.stage4.beat.convoy-release.objective':
    'Gebt Wen Shuyi das Zeichen zum Wagen und gebt das Geleit frei',
  'stage.stage4.beat.changling-barrier.name': 'Sperre über Changling',
  'stage.stage4.beat.changling-barrier.objective': 'Öffnet die Sperre auf der Changling-Straße',
  'stage.stage4.beat.travelers-shoulder.name': 'Reisende am Straßenrand',
  'stage.stage4.beat.travelers-shoulder.objective':
    'Bringt Pei Lans Reisende zum Geleit und haltet Sorens Linie stand',
  'stage.stage4.beat.shutters-down.name': 'Die Rollläden fallen',
  'stage.stage4.beat.shutters-down.objective': 'Räumt den Hof der Raststation',
  'stage.stage4.beat.annex.name': 'Niemand bleibt an der Raststation',
  'stage.stage4.beat.annex.objective': 'Bringt Ma Juns Gruppe aus dem Nebengebäude',
  'stage.stage4.beat.evacuation-corridor.name': 'Der Evakuierungskorridor',
  'stage.stage4.beat.evacuation-corridor.objective':
    'Führt He Dalins Gruppe hinaus und brecht Chen Yues Griff',
  'stage.stage4.beat.broken-road-ride.name': 'Die zerbrochene Straße',
  'stage.stage4.beat.broken-road-ride.objective': 'Fahrt die zerbrochene Straße dem Geleit nach',
  'stage.stage4.beat.broken-road-riders.name': 'Reiter auf der zerbrochenen Straße',
  'stage.stage4.beat.broken-road-riders.objective':
    'Holt die Motorradverfolger von ihren Motorrädern',
  'stage.stage4.beat.record-survives.name': 'Die Aufzeichnung bleibt erhalten',
  'stage.stage4.beat.record-survives.objective': 'Holt den Fahrtenschreiber des Geleits zurück',
  'stage.stage4.beat.road-gives-way.name': 'Wo die Straße nachgibt',
  'stage.stage4.beat.road-gives-way.objective': 'Überquert die Stelle, wo die Straße nachgibt',
  'stage.stage4.beat.dividers-carts.name': 'Absperrungen und Aktenwagen',
  'stage.stage4.beat.dividers-carts.objective':
    'Haltet die Originale auf dem Weg zur Beweisstelle versiegelt',
  'stage.stage4.beat.last-barrier.name': 'Die letzte Schranke',
  'stage.stage4.beat.last-barrier.objective': 'Durchbrecht die letzte Schranke',
  'stage.stage4.beat.kael.name': 'Die Last, die er trägt',
  'stage.stage4.beat.kael.objective': 'Besiegt Kael Rell und nehmt ihn lebend in Gewahrsam',
  'stage.stage4.beat.kael.evidence':
    'Die vier Siegel, ocker, türkis, pflaumenfarben und schiefergrau, unversehrt. Wen Shuyi legt die beglaubigten Unterlagen nebeneinander, damit Kael sie sieht.',
  'stage.stage4.branch.no-one-left': 'Niemand bleibt an der Raststation',
  'stage.stage4.branch.no-one-left.artifact': 'Trainingsmarke der Wegwächter',
  'stage.stage4.branch.record-survives': 'Die Aufzeichnung bleibt erhalten',
  'stage.stage4.branch.record-survives.artifact': 'Fahrtenschreiber des Geleits',
  'arena.s4-seals-gate.name': 'Siegel am Tor',
  'arena.s4-convoy-release.name': 'Freigabe des Geleits',
  'arena.s4-changling-barrier.name': 'Sperre über Changling',
  'arena.s4-travelers-shoulder.name': 'Reisende am Straßenrand',
  'arena.s4-shutters-down.name': 'Die Rollläden fallen',
  'arena.s4-annex.name': 'Niemand bleibt an der Raststation',
  'arena.s4-evacuation-corridor.name': 'Der Evakuierungskorridor',
  'arena.s4-broken-road-riders.name': 'Reiter auf der zerbrochenen Straße',
  'arena.s4-record-survives.name': 'Die Aufzeichnung bleibt erhalten',
  'arena.s4-road-gives-way.name': 'Wo die Straße nachgibt',
  'arena.s4-dividers-carts.name': 'Absperrungen und Aktenwagen',
  'arena.s4-last-barrier.name': 'Die letzte Schranke',
  'arena.s4-kael.name': 'Die Last, die er trägt',
  'corridor.s4-broken-road.name': 'Die zerbrochene Straße',
  'corridor.s4-broken-road.goal': 'Fahrt die zerbrochene Straße dem Geleit nach',
  'ach.stage4.weight-of-inheritance.name': 'Die Last des Erbes',
  'ach.stage4.no-one-left.name': 'Niemand bleibt an der Raststation',
  'ach.stage4.record-survives.name': 'Die Aufzeichnung bleibt erhalten',
  'ach.stage4.people-and-proof.name': 'Menschen und Beweise bewahrt',
  'ach.stage4.unbroken-chain.name': 'Lückenlose Beweiskette',
  'ach.stage4.safe-testimony.name': 'Sichere Aussage',
  'ach.stage4.broken-road.name': 'Ungebrochene Fahrt',
  'ach.stage4.together-on-the-road.name': 'Gemeinsam auf der Straße',
};

export const M31B_ZH: Catalog = ZH;
export const M31B_DE: Catalog = DE;
