import type { Catalog } from '@ffp/platform';
import { ENEMIES } from '@ffp/sim';

/**
 * M30 Curated Mission *Storm over Qinglan*: the *Storm Warning* and *After the Storm* lines
 * (stable ids `sq.line.*`), the briefing, the results, epilogue cards, the rescue groups,
 * the anchor, the Museum record, the emblem and title, the eight achievements and the
 * *Hands through the Rain* cue titles. The achievement, branch, food, Mara and archive
 * names are the agreed names of the story record (§6, §10, §11, §13) in all three
 * languages. The English stage, beat, arena, enemy, weapon and achievement names come from
 * the data files; ZH and DE add them here. No sponsor, Tomas or Meridian clue (story §2).
 */
export const M30_EN = {
  'speaker.gaowen': 'Gao Wen',
  'speaker.luya': 'Dr. Lu Ya',
  'm30.debris': 'Rolling debris',
  'm30.timber': 'Loose timber',

  'm22.chapter.warning': 'Storm Warning',
  'm22.chapter.after': 'After the Storm',
  'm22.chapter.moments': 'At the Turnout',

  // Storm Warning.
  'sq.line.w01a': 'Days after the mountain rescue, a storm crosses the Silvermist Highlands.',
  'sq.line.w01b':
    'Runoff closes the mountain road, and the warning relay above Qinglan falls silent.',
  'sq.line.w02a': 'Timber across the road, water rising. My team and our patients cannot move.',
  'sq.line.w02b':
    'Downstream, the cable bridge loses part of its anchor, and families shelter by the old service tunnel.',
  'sq.line.w03a':
    'Looters are taking the marked relief crates at the staging yard. We need help, now.',
  'sq.line.w03b':
    'Go. Gao Wen coordinates on site. Bring every group to shelter, and bring the looters in alive.',

  // After the Storm.
  'sq.line.a01a':
    'By nightfall every group is under one roof: the clinic team, the bridge crew, the families.',
  'sq.line.a01b': 'Blankets first, then water, then the hot meals. Every crate goes to a name.',
  'sq.line.asecure': 'Nobody needs more than a dry blanket and a warm bowl.',
  'sq.line.astrained':
    'Some are bruised and exhausted. Dr. Lu Ya’s team stays with them through the night, and every one recovers.',
  'sq.line.a02a':
    'Hold still. Your shoulder is sprained, nothing more. You will stand before the magistrate on your own feet.',
  'sq.line.a02b':
    'Mara Venn is examined, documented and handed into custody. Her ledger names only local buyers.',
  'sq.line.a03a': 'At sunrise, Qinglan and the bridge crew raise the new safety anchor together.',
  'sq.line.a03b': 'Storms come back. So do we. That is how a village stands.',

  // At the Turnout (picture over the fight).
  'sq.line.maraa':
    'At the turnout, Mara Venn waits beside the relief wagon, recovery hook in hand.',
  'sq.line.marab': 'She calls it salvage. Those crates have names on them. Take her alive.',

  // Briefing (the elder).
  'm30.brief.1':
    'Three groups are cut off: Dr. Lu Ya’s clinic team on the runoff road, Bao Shun’s bridge crew and the families at the tunnel.',
  'm30.brief.2':
    'Each group shows its condition: Secure, Strained or Critical. Nobody is lost, but every warning you ignore costs them.',
  'm30.brief.3':
    'Watch for the looters’ marked actions near a group, and for warned runoff and debris. Interrupt them, then guide the group to shelter.',
  'm30.brief.4':
    'Take the Rescue Hook Pole at the yard. The clinic case, the safety anchor and the tunnel brace can each win back a lost band.',
  'm30.brief.5':
    'Their leader is Mara Venn, the Storm Jackal, at the relief turnout. Protect the wagon and bring her in alive.',
  'm30.brief.objective':
    'Bring the three groups to shelter, protect the bridge anchor and the relief wagon, and capture Mara Venn alive.',

  // In play and results.
  'm30.resultsTitle': 'Curated Mission complete · Storm over Qinglan',
  'm30.sponsorHook':
    'Mara’s ledger names local black-market buyers, and nothing more. This storm was only a storm.',
  'm30.grade.rescue': 'Rescue condition',
  'm30.grade.route': 'Route and relief protection',
  'm30.grade.combat': 'Combat mastery',
  'm30.grade.efficiency': 'Resources and active time',
  'm30.anchorLine': 'Bridge anchor: {state}',
  'm30.anchor.documented': 'Stabilized',
  'm30.anchor.recovered': 'Stabilized after a slip',
  'm30.anchor.disturbed': 'Threatened',
  'm30.anchor.missing': 'Not fastened',
  'm30.brake.held': 'The wagon brake held: Mara was stopped',
  'm30.brake.released': 'Mara released the brake: one wagon panel damaged',
  'm30.brake.none': 'Mara never reached the brake',
  'm30.recoveries': 'Recoveries: {n} of 3',
  'm30.recovered': 'recovered',
  'm30.rewardsTitle': 'Emblems and titles',
  'm30.reward.emblem': 'Profile emblem',
  'm30.reward.title': 'Profile title',
  'm30.rewardEarned': 'Earned: {name}',
  'reward.emblem.qinglan-rescue-knot': 'Qinglan Rescue Knot',
  'reward.title.storm-responder': 'Storm Responder',

  'm25.unit.lu-ya': 'Dr. Lu Ya’s clinic team',
  'm25.unit.bao-shun': 'Bao Shun’s bridge crew',
  'm25.unit.teacher': 'The schoolteacher and the children',
  'm25.case.clinic-case': 'Emergency clinic case',
  'm25.case.bridge-anchor': 'Bridge anchor',
  'm25.case.safety-anchor': 'Secondary safety anchor',
  'm25.case.shelter-brace': 'Shelter brace',
  'm25.channel.shove': 'Shoving the group off the path',
  'm25.channel.door': 'Battering the shelter door',
  'm25.channel.anchor': 'Prying at the anchor',
  'm25.channel.prop': 'Kicking out the timber prop',

  'music.storm.1': 'Rain over Qinglan',
  'music.storm.2': 'Road beneath the Runoff',
  'music.storm.3': 'Guide Them Home',
  'music.storm.4': 'The Storm Jackal',
  'music.storm.5': 'Shelter Lights',

  'museum.picture.sq-w01.name': 'The Storm Crosses the Highlands',
  'museum.picture.sq-w02.name': 'The Clinic Van in the Runoff',
  'museum.picture.sq-w03.name': 'The Distress Call',
  'museum.picture.sq-a01.name': 'Under One Roof',
  'museum.picture.sq-a02.name': 'Medical Check and Custody',
  'museum.picture.sq-a03.name': 'The Bridge at Sunrise',
  'museum.picture.sq-brief.name': 'The Operation Map',
  'museum.picture.sq-mara-entrance.name': 'Mara Venn, the Storm Jackal',
  'museum.picture.keyart-sq-card.name': 'Storm over Qinglan',
  'museum.cinema.storm.warning.name': 'Storm over Qinglan: Storm Warning',
  'museum.cinema.storm.warning.desc':
    'The storm, the blocked road, the trapped clinic van, the damaged bridge and the distress call.',
  'museum.cinema.storm.after.name': 'Storm over Qinglan: After the Storm',
  'museum.cinema.storm.after.desc':
    'Shelter and relief, Mara’s medical check and custody, and the bridge repaired at sunrise.',
  'museum.collection.qinglan-community-rescue-archive.name': 'Qinglan Community Rescue Archive',
  'museum.collection.qinglan-community-rescue-archive.desc':
    'The village’s box of the storm: a folded blanket, the rescue line with its yellow band and the lantern that hung in the shelter all night.',
  'museum.collection.storm-relay-log.name': 'Storm Relay Log',
  'museum.collection.storm-relay-log.desc':
    'The restored warning post’s log: every runoff warning it carried to the clinic, the bridge and the turnout.',
  'museum.collection.storehouse-ledger.name': 'Storehouse Ledger',
  'museum.collection.storehouse-ledger.desc':
    'Every crate accounted for: blankets, repair materials, water filters and food, returned to the families they were meant for.',

  // Epilogue cards (storm.yaml `epilogue`).
  'epilogue.storm.capture.resolve':
    'Her Resolve broken, Mara Venn drops the hook handle and lets the heroes bind her arms.',
  'epilogue.storm.capture.forced':
    'Mara Venn makes one last lunge. The heroes stop her safely, disarm her and restrain her.',
  'epilogue.storm.rescue.lu-ya.secure':
    'Dr. Lu Ya’s team reaches shelter with every patient and every case.',
  'epilogue.storm.rescue.lu-ya.strained':
    'The clinic team arrives soaked and shaken, and sets up the ward before they rest.',
  'epilogue.storm.rescue.lu-ya.critical':
    'The clinic team is carried the last stretch. By morning they are treating patients again.',
  'epilogue.storm.rescue.bao-shun.secure': 'Bao Shun’s crew crosses the bridge without a scratch.',
  'epilogue.storm.rescue.bao-shun.strained':
    'The bridge crew is bruised and tired, and back at the anchor at first light.',
  'epilogue.storm.rescue.bao-shun.critical':
    'Two of the bridge crew need the clinic for a week. Every one of them recovers.',
  'epilogue.storm.rescue.teacher.secure':
    'The schoolteacher counts the children twice. Everyone is there, dry and safe.',
  'epilogue.storm.rescue.teacher.strained':
    'The children are frightened, but the teacher keeps them singing until the rain eases.',
  'epilogue.storm.rescue.teacher.critical':
    'The tunnel families need long care at the clinic. They recover, together.',
  'epilogue.storm.anchor.documented': 'The bridge anchor held through the whole storm.',
  'epilogue.storm.anchor.recovered':
    'The anchor slipped once, and the secondary safety anchor caught it.',
  'epilogue.storm.anchor.disturbed':
    'The anchor is threatened, but the bridge crew will rebuild it at sunrise.',
  'epilogue.storm.anchor.missing':
    'The anchor was never fastened. The bridge stays closed until the crew repairs it.',
  'epilogue.storm.branch.signal':
    'The warning relay works again: the clinic, the bridge and the turnout hear every runoff warning.',
  'epilogue.storm.branch.storehouse':
    'Every crate from the storehouse is back in the right hands, and the ledger proves it.',
  'epilogue.storm.handover':
    'At the turnout, the relief wagon rolls on. Qinglan hands out blankets and meals by name.',
} as const;

const ZH: Catalog = {
  'speaker.gaowen': '高文',
  'speaker.luya': '陆雅医生',
  'm30.debris': '滚落碎石',
  'm30.timber': '松脱木料',

  'm22.chapter.warning': '风暴预警',
  'm22.chapter.after': '风雨之后',
  'm22.chapter.moments': '岔道之上',

  'sq.line.w01a': '山中救援过去没几天，一场风暴横扫银雾高地。',
  'sq.line.w01b': '泥水冲断了山路，青岚上方的预警中继站也没了声音。',
  'sq.line.w02a': '木头横在路上，水还在涨。我的团队和病人都走不了。',
  'sq.line.w02b': '下游的索桥丢了一部分锚固，一些家庭躲在旧维修隧道旁避雨。',
  'sq.line.w03a': '有人在集结场抢标了记号的救援物资。我们需要帮助，马上。',
  'sq.line.w03b': '去吧。高文在现场协调。把每一组人带到避难处，把抢掠者活着带回来。',

  'sq.line.a01a': '天黑之前，每一组人都到了同一个屋檐下：诊所团队、护桥工人和那些家庭。',
  'sq.line.a01b': '先发毯子，再发水，然后是热饭。每一箱都要交到写着的名字手里。',
  'sq.line.asecure': '没有人需要比一条干毯子和一碗热饭更多的东西。',
  'sq.line.astrained': '有些人受了伤、累坏了。陆雅医生的团队陪了他们一整夜，每个人都康复了。',
  'sq.line.a02a': '别动。你的肩膀只是扭伤，没什么大碍。你会自己走到法官面前。',
  'sq.line.a02b': '玛拉·文接受检查、登记，并移交看管。她的账本上只有本地买家的名字。',
  'sq.line.a03a': '日出时，青岚村民和护桥工人一起装上了新的安全锚。',
  'sq.line.a03b': '风暴还会再来，我们也一样。一个村子就是这样站稳的。',

  'sq.line.maraa': '在岔道上，玛拉·文守在救援车旁，手握打捞钩。',
  'sq.line.marab': '她管这叫打捞。可那些箱子上写着名字。活捉她。',

  'm30.brief.1': '有三组人被困：径流路上的陆雅医生诊所团队、鲍顺的护桥工人，还有隧道边的家庭。',
  'm30.brief.2':
    '每一组都会显示状态：安稳、吃力或危急。没有人会丧命，但你忽视的每一次预警都会让他们付出代价。',
  'm30.brief.3':
    '留意抢掠者在人群附近的标记动作，以及有预警的泥流和落石。打断他们，再把人群护送到避难处。',
  'm30.brief.4': '在集结场拿上救援钩杆。诊所急救箱、备用安全锚和隧道支撑，各能挽回一档状态。',
  'm30.brief.5': '他们的头目是“暴雨豺狼”玛拉·文，就在救援岔道。护住救援车，活捉她。',
  'm30.brief.objective': '把三组人带到避难处，保护索桥锚固和救援车，活捉玛拉·文。',

  'm30.resultsTitle': '精选任务完成 · 青岚风暴',
  'm30.sponsorHook': '玛拉的账本上只有本地黑市买家，别无其他。这场风暴，只是一场风暴。',
  'm30.grade.rescue': '救援状态',
  'm30.grade.route': '路线与物资保护',
  'm30.grade.combat': '战斗技巧',
  'm30.grade.efficiency': '资源与有效时间',
  'm30.anchorLine': '索桥锚固：{state}',
  'm30.anchor.documented': '已稳固',
  'm30.anchor.recovered': '滑脱后重新稳固',
  'm30.anchor.disturbed': '受威胁',
  'm30.anchor.missing': '未固定',
  'm30.brake.held': '救援车刹车守住了：玛拉被拦下',
  'm30.brake.released': '玛拉松开了刹车：救援车一块外板受损',
  'm30.brake.none': '玛拉没能碰到刹车',
  'm30.recoveries': '挽回：{n} / 3',
  'm30.recovered': '已挽回',
  'm30.rewardsTitle': '徽记与称号',
  'm30.reward.emblem': '个人徽记',
  'm30.reward.title': '个人称号',
  'm30.rewardEarned': '获得：{name}',
  'reward.emblem.qinglan-rescue-knot': '青岚救援结',
  'reward.title.storm-responder': '风暴救援者',

  'm25.unit.lu-ya': '陆雅医生的诊所团队',
  'm25.unit.bao-shun': '鲍顺的护桥工人',
  'm25.unit.teacher': '老师和孩子们',
  'm25.case.clinic-case': '诊所急救箱',
  'm25.case.bridge-anchor': '索桥锚固',
  'm25.case.safety-anchor': '备用安全锚',
  'm25.case.shelter-brace': '避难处支撑',
  'm25.channel.shove': '把人群推离小路',
  'm25.channel.door': '撞击避难处的门',
  'm25.channel.anchor': '撬动锚固',
  'm25.channel.prop': '踢掉木支柱',

  'music.storm.1': '雨落青岚',
  'music.storm.2': '泥流下的路',
  'music.storm.3': '带他们回家',
  'music.storm.4': '暴雨豺狼',
  'music.storm.5': '避难处的灯火',

  'museum.picture.sq-w01.name': '风暴越过高地',
  'museum.picture.sq-w02.name': '泥流中的诊所车',
  'museum.picture.sq-w03.name': '求救信号',
  'museum.picture.sq-a01.name': '同一个屋檐下',
  'museum.picture.sq-a02.name': '体检与看管',
  'museum.picture.sq-a03.name': '日出时的索桥',
  'museum.picture.sq-brief.name': '行动地图',
  'museum.picture.sq-mara-entrance.name': '“暴雨豺狼”玛拉·文',
  'museum.picture.keyart-sq-card.name': '青岚风暴',
  'museum.cinema.storm.warning.name': '青岚风暴：风暴预警',
  'museum.cinema.storm.warning.desc': '风暴、被阻断的山路、被困的诊所车、受损的索桥和求救信号。',
  'museum.cinema.storm.after.name': '青岚风暴：风雨之后',
  'museum.cinema.storm.after.desc': '避难与发放物资、玛拉的体检与看管，以及日出时修好的索桥。',
  'museum.collection.qinglan-community-rescue-archive.name': '青岚社区救援档案',
  'museum.collection.qinglan-community-rescue-archive.desc':
    '村子为这场风暴留下的箱子：一条叠好的毯子、带黄色标记的救援绳，还有在避难处亮了一整夜的灯笼。',
  'museum.collection.storm-relay-log.name': '风暴中继日志',
  'museum.collection.storm-relay-log.desc':
    '修复后的预警站日志：它向诊所、索桥和岔道传出的每一次泥流预警。',
  'museum.collection.storehouse-ledger.name': '仓库账册',
  'museum.collection.storehouse-ledger.desc':
    '物资一件不少：毯子、修理材料、滤水器和食物，都回到了原本该收到它们的家庭手中。',

  'epilogue.storm.capture.resolve': '斗志被击垮，玛拉·文扔下钩柄，任由英雄们绑住她的双臂。',
  'epilogue.storm.capture.forced': '玛拉·文最后扑了一次。英雄们安全地拦住她，卸下武器并将她制服。',
  'epilogue.storm.rescue.lu-ya.secure': '陆雅医生的团队带着每一位病人和每一个箱子到达了避难处。',
  'epilogue.storm.rescue.lu-ya.strained': '诊所团队浑身湿透、惊魂未定，却先搭好病房才休息。',
  'epilogue.storm.rescue.lu-ya.critical':
    '诊所团队最后一段是被抬过来的。到了早上，他们又开始为病人治疗。',
  'epilogue.storm.rescue.bao-shun.secure': '鲍顺的工人们毫发无伤地过了桥。',
  'epilogue.storm.rescue.bao-shun.strained': '护桥工人们又伤又累，天一亮就又回到了锚固旁。',
  'epilogue.storm.rescue.bao-shun.critical': '两名护桥工人在诊所住了一周。每个人都康复了。',
  'epilogue.storm.rescue.teacher.secure': '老师把孩子们数了两遍。一个不少，又干爽又安全。',
  'epilogue.storm.rescue.teacher.strained': '孩子们吓坏了，老师带着他们一直唱歌，直到雨小下来。',
  'epilogue.storm.rescue.teacher.critical': '隧道边的家庭在诊所接受了长期照料。他们一起康复了。',
  'epilogue.storm.anchor.documented': '索桥锚固撑过了整场风暴。',
  'epilogue.storm.anchor.recovered': '锚固滑脱了一次，备用安全锚把它稳住了。',
  'epilogue.storm.anchor.disturbed': '锚固受到威胁，但护桥工人会在日出时把它重新装好。',
  'epilogue.storm.anchor.missing': '锚固一直没有固定好。索桥会关闭到工人修好为止。',
  'epilogue.storm.branch.signal': '预警中继站恢复工作：诊所、索桥和岔道都能听到每一次泥流预警。',
  'epilogue.storm.branch.storehouse': '仓库里的每一箱物资都回到了该去的人手中，账册就是证明。',
  'epilogue.storm.handover': '在岔道上，救援车继续前行。青岚按着名字发放毯子和饭菜。',

  // Names from the data files.
  'stage.storm.name': '青岚风暴',
  'stage.storm.beat.yard.name': '救援集结场',
  'stage.storm.beat.yard.objective': '拿起救援钩杆，清理集结场',
  'stage.storm.beat.runoff.name': '径流路',
  'stage.storm.beat.runoff.objective': '顶着滚落的杂物沿径流路前进',
  'stage.storm.beat.clinic.name': '被淹的诊所',
  'stage.storm.beat.clinic.objective': '把陆雅医生的病人送到避难处',
  'stage.storm.beat.signal.name': '雨中信号',
  'stage.storm.beat.signal.objective': '修复中继站，制止哨声',
  'stage.storm.beat.signal.clue': '中继站恢复工作了：诊所、索桥和岔道在风暴中又能彼此联络。',
  'stage.storm.branch.signal': '雨中信号',
  'stage.storm.branch.signal.artifact': '风暴中继日志',
  'stage.storm.beat.bridge-entrance.name': '桥头',
  'stage.storm.beat.bridge-entrance.objective': '前往索桥锚固处',
  'stage.storm.beat.anchor.name': '索桥锚固',
  'stage.storm.beat.anchor.objective': '固定锚固，护送鲍顺的工人过桥',
  'stage.storm.beat.lower-tunnel.name': '隧道下段',
  'stage.storm.beat.lower-tunnel.objective': '在松动的木料下清理隧道下段',
  'stage.storm.beat.stabilize.name': '隧道避难处',
  'stage.storm.beat.stabilize.objective': '把老师和孩子们送到避难处',
  'stage.storm.beat.storehouse.name': '物资一件不少',
  'stage.storm.beat.storehouse.objective': '找回仓库账册',
  'stage.storm.beat.storehouse.clue':
    '仓库账册，每一箱都有记录：玛拉打算转卖的救援物资，按车列得清清楚楚。',
  'stage.storm.branch.storehouse': '物资一件不少',
  'stage.storm.branch.storehouse.artifact': '仓库账册',
  'stage.storm.beat.wagon.name': '守护救援车',
  'stage.storm.beat.wagon.objective': '在岔道守住救援车',
  'stage.storm.beat.mara.name': '岔道上的玛拉',
  'stage.storm.beat.mara.objective': '活捉玛拉·文',
  'stage.storm.beat.mara.evidence':
    '玛拉的打捞清单：她标记要转卖的救援车，以及原本该收到物资的人的名字。',
  'arena.sq-yard.name': '救援集结场',
  'arena.sq-runoff.name': '径流路',
  'arena.sq-clinic.name': '被淹的诊所',
  'arena.sq-signal.name': '雨中信号',
  'arena.sq-bridge-entrance.name': '桥头',
  'arena.sq-anchor.name': '索桥锚固',
  'arena.sq-lower-tunnel.name': '隧道下段',
  'arena.sq-stabilize.name': '隧道避难处',
  'arena.sq-storehouse.name': '物资一件不少',
  'arena.sq-wagon.name': '守护救援车',
  'arena.sq-mara.name': '岔道上的玛拉',
  'enemy.brawler.name': '山口打手',
  'enemy.brawler.action.cudgel-overhead': '举棍下劈',
  'enemy.brawler.action.cudgel-side': '侧挥',
  'enemy.brawler.action.rain-shove': '肩撞',
  'enemy.brawler.action.shin-kick': '踢胫',
  'enemy.brawler-elite.name': '老练山口打手',
  'enemy.brawler-master.name': '山口打手头目',
  'enemy.breaker.name': '断木手',
  'enemy.breaker.action.maul-swing': '大锤横扫',
  'enemy.breaker.action.maul-drop': '大锤砸落',
  'enemy.breaker.action.maul-charge': '肩冲',
  'enemy.breaker-elite.name': '断木工头',
  'enemy.breaker-master.name': '劈木匠',
  'enemy.caller.name': '帮伙哨手',
  'enemy.caller.action.stick-jab': '短棍直戳',
  'enemy.caller.action.stick-swing': '短棍挥击',
  'enemy.caller.action.whistle-call': '哨声信号',
  'enemy.caller.action.signal-break': '哨子脱手',
  'enemy.hooklooter.name': '钩手抢掠者',
  'enemy.hooklooter.action.hook-reach': '探钩',
  'enemy.hooklooter.action.hook-swing': '下劈钩',
  'enemy.hooklooter.action.hook-backstep': '快速后撤',
  'enemy.hooklooter-elite.name': '老练钩手抢掠者',
  'enemy.hooklooter-master.name': '钩手老把式',
  'enemy.mara.name': '玛拉·文',
  'enemy.mara.action.clinch-entry': '缠抱切入',
  'enemy.mara.action.hip-throw': '短程过髋摔',
  'enemy.mara.action.collar-tie-in': '领口缠抱',
  'enemy.mara.action.handle-jab': '钩柄直戳',
  'enemy.mara.action.rising-handle': '钩柄上挑',
  'enemy.mara.action.cover-vault': '翻越掩体',
  'enemy.mara.action.elbow-drop': '肘击下砸',
  'enemy.mara.action.handle-counter': '钩柄反击',
  'enemy.mara.action.crew-signal': '召集手下',
  'enemy.mara.action.winch-crank': '松开刹车',
  'enemy.mara.phase.0': '打捞钩控场',
  'enemy.mara.phase.1': '撬棍缠斗',
  'enemy.mara.phase.2': '松开刹车',
  'enemy.rainfeinter.name': '雨步佯攻者',
  'enemy.rainfeinter.action.late-batons': '迟发双棍',
  'enemy.rainfeinter.action.rain-sweep': '低位扫棍',
  'enemy.rainfeinter.action.spin-away': '闪身回旋',
  'enemy.snatcher.name': '物资抢夺者',
  'enemy.snatcher.action.palm-shove': '快掌推',
  'enemy.snatcher.action.slide-in': '泥地滑铲',
  'enemy.snatcher.action.side-dodge': '侧闪',
  'enemy.snatcher-elite.name': '物资抢夺快腿',
  'enemy.snatcher-master.name': '物资抢夺老狐',
  'weapon.citrus-water.name': '矿物柑橘水',
  'weapon.mara-hook.name': '加固打捞钩',
  'weapon.rescue-hook-pole.name': '救援钩杆',
  'weapon.rescue-meal.name': '青岚救援餐盒',
  'weapon.rice-porridge.name': '热米粥',
  'weapon.sesame-bar.name': '芝麻坚果条',
  'weapon.utility-hook.name': '短柄工具钩',
  'weapon.wooden-cudgel.name': '木棍',
  'ach.storm.after-the-storm.name': '风雨之后',
  'ach.storm.signal-through-the-rain.name': '雨中信号',
  'ach.storm.every-crate-accounted-for.name': '物资一件不少',
  'ach.storm.qinglan-stands-together.name': '青岚同心',
  'ach.storm.everyone-sheltered.name': '人人安然',
  'ach.storm.hook-brace-rescue.name': '钩、固、救',
  'ach.storm.the-wagon-holds.name': '救援车屹立',
  'ach.storm.guardians-in-the-downpour.name': '暴雨守护者',
};

const DE: Catalog = {
  'speaker.gaowen': 'Gao Wen',
  'speaker.luya': 'Dr. Lu Ya',
  'm30.debris': 'Rollendes Geröll',
  'm30.timber': 'Loses Bauholz',

  'm22.chapter.warning': 'Sturmwarnung',
  'm22.chapter.after': 'Nach dem Sturm',
  'm22.chapter.moments': 'An der Ausweichstelle',

  'sq.line.w01a': 'Tage nach der Bergrettung zieht ein Sturm über das Silbernebel-Hochland.',
  'sq.line.w01b': 'Abfluss versperrt die Bergstraße, und das Warnrelais über Qinglan verstummt.',
  'sq.line.w02a':
    'Holz auf der Straße, das Wasser steigt. Mein Team und unsere Patienten kommen nicht weiter.',
  'sq.line.w02b':
    'Flussabwärts verliert die Seilbrücke einen Teil ihrer Verankerung, und Familien suchen Schutz am alten Versorgungstunnel.',
  'sq.line.w03a':
    'Plünderer nehmen die markierten Hilfskisten am Sammelplatz. Wir brauchen Hilfe, sofort.',
  'sq.line.w03b':
    'Geht. Gao Wen koordiniert vor Ort. Bringt jede Gruppe in Sicherheit und die Plünderer lebend zurück.',

  'sq.line.a01a':
    'Bei Einbruch der Nacht ist jede Gruppe unter einem Dach: das Klinikteam, die Brückenmannschaft, die Familien.',
  'sq.line.a01b':
    'Zuerst Decken, dann Wasser, dann das warme Essen. Jede Kiste geht an einen Namen.',
  'sq.line.asecure': 'Niemand braucht mehr als eine trockene Decke und eine warme Schale.',
  'sq.line.astrained':
    'Einige sind verletzt und erschöpft. Dr. Lu Yas Team bleibt die ganze Nacht bei ihnen, und alle erholen sich.',
  'sq.line.a02a':
    'Halt still. Die Schulter ist verstaucht, mehr nicht. Du gehst auf eigenen Füßen vor den Richter.',
  'sq.line.a02b':
    'Mara Venn wird untersucht, erfasst und in Gewahrsam übergeben. Ihr Kassenbuch nennt nur örtliche Käufer.',
  'sq.line.a03a':
    'Bei Sonnenaufgang setzen Qinglan und die Brückenmannschaft gemeinsam den neuen Sicherheitsanker.',
  'sq.line.a03b': 'Stürme kommen wieder. Wir auch. So hält ein Dorf zusammen.',

  'sq.line.maraa':
    'An der Ausweichstelle wartet Mara Venn neben dem Hilfswagen, den Bergungshaken in der Hand.',
  'sq.line.marab': 'Sie nennt es Bergung. Auf diesen Kisten stehen Namen. Fasst sie lebend.',

  'm30.brief.1':
    'Drei Gruppen sind abgeschnitten: Dr. Lu Yas Klinikteam an der Abflussstraße, Bao Shuns Brückenmannschaft und die Familien am Tunnel.',
  'm30.brief.2':
    'Jede Gruppe zeigt ihren Zustand: Sicher, Angeschlagen oder Kritisch. Niemand geht verloren, aber jede übersehene Warnung kostet sie.',
  'm30.brief.3':
    'Achtet auf die markierten Aktionen der Plünderer nahe einer Gruppe und auf angekündigten Abfluss und Schutt. Unterbrecht sie und führt die Gruppe in Sicherheit.',
  'm30.brief.4':
    'Nehmt am Sammelplatz die Rettungshakenstange. Der Klinikkoffer, der Sicherheitsanker und die Tunnelstütze holen je eine verlorene Stufe zurück.',
  'm30.brief.5':
    'Ihre Anführerin ist Mara Venn, der Sturmschakal, an der Ausweichstelle. Schützt den Wagen und fasst sie lebend.',
  'm30.brief.objective':
    'Bringt die drei Gruppen in Sicherheit, schützt den Brückenanker und den Hilfswagen und fasst Mara Venn lebend.',

  'm30.resultsTitle': 'Kuratierte Mission abgeschlossen · Sturm über Qinglan',
  'm30.sponsorHook':
    'Maras Kassenbuch nennt örtliche Schwarzmarktkäufer, sonst nichts. Dieser Sturm war nur ein Sturm.',
  'm30.grade.rescue': 'Rettungszustand',
  'm30.grade.route': 'Schutz von Route und Hilfsgütern',
  'm30.grade.combat': 'Kampfkönnen',
  'm30.grade.efficiency': 'Ressourcen und aktive Zeit',
  'm30.anchorLine': 'Brückenanker: {state}',
  'm30.anchor.documented': 'Stabilisiert',
  'm30.anchor.recovered': 'Nach einem Rutschen stabilisiert',
  'm30.anchor.disturbed': 'Gefährdet',
  'm30.anchor.missing': 'Nicht befestigt',
  'm30.brake.held': 'Die Wagenbremse hielt: Mara wurde gestoppt',
  'm30.brake.released': 'Mara löste die Bremse: eine Wagenplatte beschädigt',
  'm30.brake.none': 'Mara erreichte die Bremse nie',
  'm30.recoveries': 'Wiederherstellungen: {n} von 3',
  'm30.recovered': 'wiederhergestellt',
  'm30.rewardsTitle': 'Embleme und Titel',
  'm30.reward.emblem': 'Profilemblem',
  'm30.reward.title': 'Profiltitel',
  'm30.rewardEarned': 'Erhalten: {name}',
  'reward.emblem.qinglan-rescue-knot': 'Qinglaner Rettungsknoten',
  'reward.title.storm-responder': 'Sturmhelfer',

  'm25.unit.lu-ya': 'Dr. Lu Yas Klinikteam',
  'm25.unit.bao-shun': 'Bao Shuns Brückenmannschaft',
  'm25.unit.teacher': 'Die Lehrerin und die Kinder',
  'm25.case.clinic-case': 'Notfallkoffer der Klinik',
  'm25.case.bridge-anchor': 'Brückenanker',
  'm25.case.safety-anchor': 'Zweiter Sicherheitsanker',
  'm25.case.shelter-brace': 'Stütze des Schutzraums',
  'm25.channel.shove': 'Stößt die Gruppe vom Weg',
  'm25.channel.door': 'Rammt die Tür des Schutzraums',
  'm25.channel.anchor': 'Hebelt am Anker',
  'm25.channel.prop': 'Tritt die Holzstütze weg',

  'music.storm.1': 'Regen über Qinglan',
  'music.storm.2': 'Die Straße unter dem Abfluss',
  'music.storm.3': 'Bringt sie heim',
  'music.storm.4': 'Der Sturmschakal',
  'music.storm.5': 'Lichter im Schutzraum',

  'museum.picture.sq-w01.name': 'Der Sturm über dem Hochland',
  'museum.picture.sq-w02.name': 'Der Klinikwagen im Abfluss',
  'museum.picture.sq-w03.name': 'Der Notruf',
  'museum.picture.sq-a01.name': 'Unter einem Dach',
  'museum.picture.sq-a02.name': 'Untersuchung und Gewahrsam',
  'museum.picture.sq-a03.name': 'Die Brücke bei Sonnenaufgang',
  'museum.picture.sq-brief.name': 'Die Einsatzkarte',
  'museum.picture.sq-mara-entrance.name': 'Mara Venn, der Sturmschakal',
  'museum.picture.keyart-sq-card.name': 'Sturm über Qinglan',
  'museum.cinema.storm.warning.name': 'Sturm über Qinglan: Sturmwarnung',
  'museum.cinema.storm.warning.desc':
    'Der Sturm, die gesperrte Straße, der eingeschlossene Klinikwagen, die beschädigte Brücke und der Notruf.',
  'museum.cinema.storm.after.name': 'Sturm über Qinglan: Nach dem Sturm',
  'museum.cinema.storm.after.desc':
    'Schutz und Hilfsgüter, Maras Untersuchung und Gewahrsam und die bei Sonnenaufgang reparierte Brücke.',
  'museum.collection.qinglan-community-rescue-archive.name': 'Qinglaner Rettungsarchiv',
  'museum.collection.qinglan-community-rescue-archive.desc':
    'Die Kiste des Dorfes für diesen Sturm: eine gefaltete Decke, die Rettungsleine mit dem gelben Band und die Laterne, die die ganze Nacht im Schutzraum hing.',
  'museum.collection.storm-relay-log.name': 'Protokoll des Sturmrelais',
  'museum.collection.storm-relay-log.desc':
    'Das Protokoll des reparierten Warnpostens: jede Abflusswarnung, die es zur Klinik, zur Brücke und zur Ausweichstelle trug.',
  'museum.collection.storehouse-ledger.name': 'Lagerbuch',
  'museum.collection.storehouse-ledger.desc':
    'Jede Kiste zählt: Decken, Reparaturmaterial, Wasserfilter und Essen, zurück bei den Familien, für die sie bestimmt waren.',

  'epilogue.storm.capture.resolve':
    'Mit gebrochener Entschlossenheit lässt Mara Venn den Hakengriff fallen und sich die Arme binden.',
  'epilogue.storm.capture.forced':
    'Mara Venn macht einen letzten Ausfall. Die Helden stoppen sie sicher, entwaffnen und fixieren sie.',
  'epilogue.storm.rescue.lu-ya.secure':
    'Dr. Lu Yas Team erreicht den Schutzraum mit allen Patienten und allen Koffern.',
  'epilogue.storm.rescue.lu-ya.strained':
    'Das Klinikteam kommt durchnässt und erschüttert an und richtet die Station ein, bevor es ruht.',
  'epilogue.storm.rescue.lu-ya.critical':
    'Das Klinikteam wird das letzte Stück getragen. Am Morgen behandelt es schon wieder Patienten.',
  'epilogue.storm.rescue.bao-shun.secure':
    'Bao Shuns Mannschaft überquert die Brücke ohne einen Kratzer.',
  'epilogue.storm.rescue.bao-shun.strained':
    'Die Brückenmannschaft ist erschöpft und zerschrammt und beim ersten Licht wieder am Anker.',
  'epilogue.storm.rescue.bao-shun.critical':
    'Zwei aus der Brückenmannschaft brauchen eine Woche die Klinik. Alle erholen sich.',
  'epilogue.storm.rescue.teacher.secure':
    'Die Lehrerin zählt die Kinder zweimal. Alle sind da, trocken und in Sicherheit.',
  'epilogue.storm.rescue.teacher.strained':
    'Die Kinder haben Angst, aber die Lehrerin singt mit ihnen, bis der Regen nachlässt.',
  'epilogue.storm.rescue.teacher.critical':
    'Die Familien vom Tunnel brauchen lange Pflege in der Klinik. Sie erholen sich, gemeinsam.',
  'epilogue.storm.anchor.documented': 'Der Brückenanker hielt den ganzen Sturm über.',
  'epilogue.storm.anchor.recovered':
    'Der Anker rutschte einmal, und der zweite Sicherheitsanker fing ihn ab.',
  'epilogue.storm.anchor.disturbed':
    'Der Anker ist gefährdet, doch die Brückenmannschaft baut ihn bei Sonnenaufgang neu.',
  'epilogue.storm.anchor.missing':
    'Der Anker wurde nie befestigt. Die Brücke bleibt gesperrt, bis die Mannschaft sie repariert.',
  'epilogue.storm.branch.signal':
    'Das Warnrelais funktioniert wieder: Klinik, Brücke und Ausweichstelle hören jede Abflusswarnung.',
  'epilogue.storm.branch.storehouse':
    'Jede Kiste aus dem Lager ist wieder in den richtigen Händen, und das Lagerbuch beweist es.',
  'epilogue.storm.handover':
    'An der Ausweichstelle rollt der Hilfswagen weiter. Qinglan verteilt Decken und Essen nach Namen.',

  'stage.storm.name': 'Sturm über Qinglan',
  'stage.storm.beat.yard.name': 'Sammelplatz der Hilfsgüter',
  'stage.storm.beat.yard.objective': 'Nimm die Rettungshakenstange und räume den Sammelplatz',
  'stage.storm.beat.runoff.name': 'Die Abflussstraße',
  'stage.storm.beat.runoff.objective': 'Kämpf dich unter rollendem Schutt die Abflussstraße hinauf',
  'stage.storm.beat.clinic.name': 'Die überflutete Klinik',
  'stage.storm.beat.clinic.objective': 'Bring Dr. Lu Yas Patienten in Sicherheit',
  'stage.storm.beat.signal.name': 'Signal im Regen',
  'stage.storm.beat.signal.objective': 'Repariere das Relais und stoppe die Pfeife',
  'stage.storm.beat.signal.clue':
    'Das Relais funktioniert wieder: Klinik, Brücke und Ausweichstelle hören einander durch den Sturm.',
  'stage.storm.branch.signal': 'Signal im Regen',
  'stage.storm.branch.signal.artifact': 'Protokoll des Sturmrelais',
  'stage.storm.beat.bridge-entrance.name': 'Brückenkopf',
  'stage.storm.beat.bridge-entrance.objective': 'Erreiche den Brückenanker',
  'stage.storm.beat.anchor.name': 'Der Brückenanker',
  'stage.storm.beat.anchor.objective': 'Befestige den Anker und bring Bao Shuns Leute hinüber',
  'stage.storm.beat.lower-tunnel.name': 'Unterer Tunnel',
  'stage.storm.beat.lower-tunnel.objective': 'Räume den unteren Tunnel unter dem losen Holz',
  'stage.storm.beat.stabilize.name': 'Schutzraum im Tunnel',
  'stage.storm.beat.stabilize.objective': 'Bring die Lehrerin und die Kinder in Sicherheit',
  'stage.storm.beat.storehouse.name': 'Jede Kiste zählt',
  'stage.storm.beat.storehouse.objective': 'Hol das Lagerbuch zurück',
  'stage.storm.beat.storehouse.clue':
    'Das Lagerbuch, jede Kiste verzeichnet: die Hilfsgüter, die Mara verkaufen wollte, nach Wagen aufgelistet.',
  'stage.storm.branch.storehouse': 'Jede Kiste zählt',
  'stage.storm.branch.storehouse.artifact': 'Lagerbuch',
  'stage.storm.beat.wagon.name': 'Den Wagen verteidigen',
  'stage.storm.beat.wagon.objective': 'Verteidige den Hilfswagen an der Ausweichstelle',
  'stage.storm.beat.mara.name': 'Mara an der Ausweichstelle',
  'stage.storm.beat.mara.objective': 'Fasse Mara Venn lebend',
  'stage.storm.beat.mara.evidence':
    'Maras Bergungsliste: die Hilfswagen, die sie zum Weiterverkauf markierte, und die Namen der Menschen, für die sie bestimmt waren.',
  'arena.sq-yard.name': 'Sammelplatz der Hilfsgüter',
  'arena.sq-runoff.name': 'Die Abflussstraße',
  'arena.sq-clinic.name': 'Die überflutete Klinik',
  'arena.sq-signal.name': 'Signal im Regen',
  'arena.sq-bridge-entrance.name': 'Brückenkopf',
  'arena.sq-anchor.name': 'Der Brückenanker',
  'arena.sq-lower-tunnel.name': 'Unterer Tunnel',
  'arena.sq-stabilize.name': 'Schutzraum im Tunnel',
  'arena.sq-storehouse.name': 'Jede Kiste zählt',
  'arena.sq-wagon.name': 'Den Wagen verteidigen',
  'arena.sq-mara.name': 'Mara an der Ausweichstelle',
  'enemy.brawler.name': 'Passschläger',
  'enemy.brawler.action.cudgel-overhead': 'Knüppel von oben',
  'enemy.brawler.action.cudgel-side': 'Seitenschwung',
  'enemy.brawler.action.rain-shove': 'Schulterstoß',
  'enemy.brawler.action.shin-kick': 'Schienbeintritt',
  'enemy.brawler-elite.name': 'Erfahrener Passschläger',
  'enemy.brawler-master.name': 'Passschläger-Raufbold',
  'enemy.breaker.name': 'Holzbrecher',
  'enemy.breaker.action.maul-swing': 'Schlägelschwung',
  'enemy.breaker.action.maul-drop': 'Schlägelhieb',
  'enemy.breaker.action.maul-charge': 'Schulterangriff',
  'enemy.breaker-elite.name': 'Holzbrecher-Vorarbeiter',
  'enemy.breaker-master.name': 'Holzbrecher-Spalter',
  'enemy.caller.name': 'Truppenrufer',
  'enemy.caller.action.stick-jab': 'Stockstoß',
  'enemy.caller.action.stick-swing': 'Stockschwung',
  'enemy.caller.action.whistle-call': 'Pfeifsignal',
  'enemy.caller.action.signal-break': 'Pfeife verloren',
  'enemy.hooklooter.name': 'Hakenplünderer',
  'enemy.hooklooter.action.hook-reach': 'Hakengriff',
  'enemy.hooklooter.action.hook-swing': 'Haken von oben',
  'enemy.hooklooter.action.hook-backstep': 'Schneller Rückschritt',
  'enemy.hooklooter-elite.name': 'Erfahrener Hakenplünderer',
  'enemy.hooklooter-master.name': 'Alter Hakenplünderer',
  'enemy.mara.name': 'Mara Venn',
  'enemy.mara.action.clinch-entry': 'Klammereinstieg',
  'enemy.mara.action.hip-throw': 'Kurzer Hüftwurf',
  'enemy.mara.action.collar-tie-in': 'Kragengriff',
  'enemy.mara.action.handle-jab': 'Griffstoß',
  'enemy.mara.action.rising-handle': 'Aufsteigender Griff',
  'enemy.mara.action.cover-vault': 'Sprung über die Deckung',
  'enemy.mara.action.elbow-drop': 'Ellbogenhieb',
  'enemy.mara.action.handle-counter': 'Griffkonter',
  'enemy.mara.action.crew-signal': 'Ruf an die Bande',
  'enemy.mara.action.winch-crank': 'Bremse lösen',
  'enemy.mara.phase.0': 'Bergungshaken-Kontrolle',
  'enemy.mara.phase.1': 'Brecheisen-Klammer',
  'enemy.mara.phase.2': 'Bremse lösen',
  'enemy.rainfeinter.name': 'Regenschritt-Täuscher',
  'enemy.rainfeinter.action.late-batons': 'Später Doppelstock',
  'enemy.rainfeinter.action.rain-sweep': 'Tiefer Stockfeger',
  'enemy.rainfeinter.action.spin-away': 'Ausweichdrehung',
  'enemy.snatcher.name': 'Hilfsgüterdieb',
  'enemy.snatcher.action.palm-shove': 'Schneller Handstoß',
  'enemy.snatcher.action.slide-in': 'Schlammrutscher',
  'enemy.snatcher.action.side-dodge': 'Seitenausweichen',
  'enemy.snatcher-elite.name': 'Hilfsgüterdieb-Läufer',
  'enemy.snatcher-master.name': 'Hilfsgüterdieb-Fuchs',
  'weapon.citrus-water.name': 'Mineral-Zitruswasser',
  'weapon.mara-hook.name': 'Verstärkter Bergungshaken',
  'weapon.rescue-hook-pole.name': 'Rettungshakenstange',
  'weapon.rescue-meal.name': 'Qinglan-Rettungsmahlzeit',
  'weapon.rice-porridge.name': 'Warmer Reisbrei',
  'weapon.sesame-bar.name': 'Sesam-Nuss-Riegel',
  'weapon.utility-hook.name': 'Kurzer Werkzeughaken',
  'weapon.wooden-cudgel.name': 'Holzknüppel',
  'ach.storm.after-the-storm.name': 'Nach dem Sturm',
  'ach.storm.signal-through-the-rain.name': 'Signal im Regen',
  'ach.storm.every-crate-accounted-for.name': 'Jede Kiste zählt',
  'ach.storm.qinglan-stands-together.name': 'Qinglan hält zusammen',
  'ach.storm.everyone-sheltered.name': 'Alle in Sicherheit',
  'ach.storm.hook-brace-rescue.name': 'Haken, sichern, retten',
  'ach.storm.the-wagon-holds.name': 'Der Wagen hält',
  'ach.storm.guardians-in-the-downpour.name': 'Wächter im Wolkenbruch',
};

const KITS = ['brawler', 'breaker', 'hooklooter', 'snatcher'];

/** Difficulty variants share their base role's moves: each takes the base translation. */
function variantMoves(cat: Catalog): Catalog {
  const out: Record<string, string> = {};
  for (const k of ENEMIES) {
    const base = KITS.find((b) => k.id.startsWith(`${b}-`));
    if (!base) continue;
    for (const a of k.actions) {
      const text = cat[`enemy.${base}.action.${a.id}`];
      if (text) out[`enemy.${k.id}.action.${a.id}`] = text;
    }
  }
  return out;
}

export const M30_ZH: Catalog = { ...ZH, ...variantMoves(ZH) };
export const M30_DE: Catalog = { ...DE, ...variantMoves(DE) };
