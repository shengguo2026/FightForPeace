import type { Catalog } from '@ffp/platform';

/**
 * M32c Stage 5 Chronicle, Remix and media (*The Bell Before Dawn*): every narration and
 * dialogue line of the nine chapters and the Remix cards (stable ids `s5.line.*`), the new
 * speakers, the chapter and *Warning Remembered* cue titles, the two-layer briefing, the
 * Remix banner, Record Authenticated, the Answer the Bell Guide chapter (§18.2), the Museum
 * pictures, chapters, cues and collection, the road-cutter dossier page, the Campaign
 * Chronicle, Suspend Stage, Historical Role Reassignment, the Bell volume, the ledger strip,
 * the sound captions and the Chinese and German names of the Store outfits. Qiao Lan's death
 * and Liang Zhen's wound are never described; no line names the modern sponsor (§24.5).
 */
export const M32C_EN = {
  // Speakers.
  'speaker.young-sheng-guo': 'Sheng Guo',
  'speaker.liang-zhen': 'Liang Zhen',
  'speaker.oren': 'Oren Rell',
  'speaker.zhaoheng': 'Zhao Heng',
  'speaker.chenwei': 'Chen Wei',
  'speaker.rovan': 'Rovan Kest',
  'speaker.suyan': 'Su Yan',

  // Chapter titles.
  'm22.chapter.lamplight': 'Records under Lamplight',
  'm22.chapter.two-defenders': 'Two Defenders',
  'm22.chapter.weight': 'The Weight That Did Not Match',
  'm22.chapter.false-colours': 'False Colours',
  'm22.chapter.empty-post': 'The Empty Post',
  'm22.chapter.lifted-clear': 'Lifted Clear',
  'm22.chapter.custody': 'The Road-Cutter in Custody',
  'm22.chapter.reckoning': 'What Judgment Left Behind',
  'm22.chapter.both-truths': 'Both Truths',
  'm22.chapter.remix-opening': 'Non-canonical Remix',
  'm22.chapter.remix-ending': 'Non-canonical Remix',
  'm22.chapter.title-loop': 'The Warning Gate before Dawn',

  // Records under Lamplight.
  's5.line.o01a': 'This box was sealed forty years ago. Nobody has asked for it since.',
  's5.line.o01b': 'I asked for it once. They told me the matter was closed.',
  's5.line.recordsa':
    'A purchase order, a reserve ledger, a merchant seal, a wagon weight. None of them agree.',
  's5.line.recordsb': 'Then they were made to look right by someone who knew they were wrong.',
  // Two Defenders.
  's5.line.briefa':
    'What follows is a reconstruction from the sealed records, the testimony and the evidence.',
  's5.line.briefb':
    'It is not memory and it is not a second chance. What happened that night cannot be changed.',
  's5.line.t01a': 'A convoy at this hour, with an emergency order. Who signed it?',
  's5.line.t01b': 'Oren did. That is what bothers me. Come on, the weighing yard.',
  // The Weight That Did Not Match.
  's5.line.l01a': 'The ledger says grain. The scale says this wagon carries something heavier.',
  's5.line.l01b': 'Scales drift in the damp, young man. Sign it and let them through.',
  // False Colours.
  's5.line.evidencea': 'Cudgels and sabers in the side panel, and a route map under them.',
  's5.line.evidenceb': 'Keep all of it exactly as it lies. This is the proof.',
  // The Empty Post.
  's5.line.q01': 'Qiao Lan found the warning catch cut, and the torches already on the road.',
  's5.line.q02': 'The bell rang until the gate held. At first light, her post was empty.',
  's5.line.q03a': 'She gave them the time they needed. We keep the rest of it.',
  's5.line.q03b': 'The reserve. Everything she rang that bell for is still down there.',
  // Lifted Clear.
  's5.line.r01a': 'Arm over my shoulder. I have you. We are leaving together.',
  's5.line.r01b': 'The evacuees are through. Now finish it. Don’t let him take the road.',
  // The Road-Cutter in Custody.
  's5.line.c01a': 'You bind the hand of the man who came to burn your village?',
  's5.line.c01b': 'You will answer for what you did, alive and in front of everyone.',
  // What Judgment Left Behind.
  's5.line.i01': 'The annex ledgers came out of the smoke. The forged order cannot hide now.',
  's5.line.i02': 'Her mallet and the catch she held. They belong to the village now.',
  's5.line.m01': 'The injured were tended. The village mourned Qiao Lan, its one defender lost.',
  's5.line.m02': 'In the mountains, a hidden depot held the stolen grain and medicine.',
  's5.line.m03a':
    'My receipts, his testimony, the weapons and the route records. Oren’s order is proven.',
  's5.line.m03b': 'Nothing in the records touched his son, his wife or his kin.',
  's5.line.m04': 'Oren’s household waited under guard while the village decided.',
  's5.line.m05a': 'Judge Oren for what Oren did. Hear the others one by one.',
  's5.line.m05b': 'My wife died at that bell. I ask for the same.',
  's5.line.m06a': 'The whole household leaves the valley. That is the end of the matter.',
  's5.line.m06b': 'The village was afraid and grieving, and Zhao Heng would not look again.',
  's5.line.m07':
    'They left with provisions and safe passage, and no hearing for those who had done nothing.',
  // Both Truths.
  's5.line.p01a': 'Stopping Oren was right. Sending your father away with him was wrong.',
  's5.line.p01b': 'And you did not stop it.',
  's5.line.p02a': 'The record is complete. It is sealed with both truths in it.',
  's5.line.p02b': 'Not enough. But it should never have been less than this.',
  's5.line.p03': 'The bell at the rebuilt gate still rings for the warning, every year at dawn.',
  // Remix cards.
  's5.line.remix-opening':
    'A Non-canonical Remix of The Bell Before Dawn: the same night, any heroes, outside the record.',
  's5.line.remix-ending':
    'The Remix ends here. The canonical record of that night stays as it was.',

  // Warning Remembered (cue titles).
  'music.stage5.1': 'Records under Lamplight',
  'music.stage5.2': 'Before the Bell',
  'music.stage5.3': 'False Colours at the Gate',
  'music.stage5.4': 'The Bell Carries',
  'music.stage5.5': 'Timber and Duty',
  'music.stage5.6': 'Rovan · Cut the Road No More',
  'music.stage5.7': 'What Judgment Left Behind',

  // Hub, briefing, results.
  'm32c.remixBanner': 'Non-canonical Remix',
  'm32c.authenticated': 'Record Authenticated: The Bell Before Dawn',
  'm32c.remixOpened': 'Opened: {name}',
  'm32c.brief.present': 'The present · the sealed records',
  'm32c.brief.historical': 'The reconstruction · the night of the bell',
  'm32c.brief.responsibilities':
    'Historical circumstances may change active responsibilities during this stage.',
  'm32c.guideDetail': 'The reconstruction, ledgers, transport, warnings and branches',

  // Answer the Bell (§18.2).
  'guide.bell.title': 'Answer the Bell',
  'guide.bell.body':
    'Stage 5 is a corroborated reconstruction of one night about forty years ago. Its history is fixed: what happened cannot be prevented or undone, and the results show it as Fixed Historical Outcome.\nFour ledgers follow the night: the people in your care, the communal reserve, the warning and the evidence. Each is Steady, Under Threat or Secured, and only a visible hostile action changes it. Hold {action:Interact} to recover, signal and commit.\nHorses, the wagon and the relay ride carry you between the acts. Historical weapons and food lie where the village kept them; nothing carries between acts.\nA warning marks every attack on protected people or property: stop the enemy who makes it. Historical circumstances may change active responsibilities during this stage.\nTwo optional branches are marked on the way; skipping them never blocks the story or an S grade. Assisted aids and cheats keep a run’s records apart.',
  'm32c.guideAfter':
    'After your first clear: at the Storehouse Platforms Liang Zhen is hurt holding the runaway wagon, and Sheng Guo carries on alone. Solo, the hand-over opens a cache and continues with the hero you did not pick; in co-op, the Liang player becomes the Field Protector and supports from the side. Mission Remix lifts this: any heroes, nobody is hurt, and every hero fights Road-Cutter’s Last Stand.',

  // Museum.
  'm32c.ledgerScorched':
    'The scorched edition. Complete The Ledger Holds to show the preserved annex ledgers beside it.',
  'm32c.ledgerPreserved': 'The preserved edition: the annex ledgers Su Yan’s clerks carried out.',
  'm32c.memoryDefended':
    'Memory Defended: both optional branches were completed in one run, and every piece of the night is kept.',
  'museum.picture.keyart-s5.name': 'The Bell Before Dawn',
  'museum.picture.s5-o01.name': 'Records under Lamplight',
  'museum.picture.s5-records.name': 'The Four Contradictions',
  'museum.picture.s5-brief.name': 'The Old Village before Dawn',
  'museum.picture.s5-t01.name': 'Two Defenders',
  'museum.picture.s5-l01.name': 'The Weight That Did Not Match',
  'museum.picture.s5-evidence.name': 'The Concealed Weapons',
  'museum.picture.s5-q01.name': 'The Cut Catch',
  'museum.picture.s5-q03.name': 'Respect at the Gate',
  'museum.picture.s5-c01.name': 'The Road-Cutter in Custody',
  'museum.picture.s5-m01.name': 'Mourning Qiao Lan',
  'museum.picture.s5-m05.name': 'Individual Judgment',
  'museum.picture.s5-m07.name': 'The Departure',
  'museum.picture.s5-p03.name': 'The Bell Today',
  'museum.picture.portrait-young-sheng-guo.name': 'Sheng Guo, aged twenty-six',
  'museum.picture.portrait-liang-zhen.name': 'Liang Zhen, aged thirty-one',
  'museum.picture.portrait-rovan.name': 'Rovan Kest, the Road-Cutter',
  'museum.cinema.stage5.title-loop.name': 'The Warning Gate before Dawn',
  'museum.cinema.stage5.title-loop.desc':
    'The old warning gate in the hour before dawn, with its own sound: the Stage 5 title loop.',
  'museum.cinema.stage5.lamplight.name': 'Stage 5 opening: Records under Lamplight',
  'museum.cinema.stage5.lamplight.desc':
    'Wen Shuyi opens a box sealed forty years ago, and four records refuse to agree.',
  'museum.cinema.stage5.two-defenders.name': 'Stage 5: Two Defenders',
  'museum.cinema.stage5.two-defenders.desc':
    'The reconstruction begins: young Sheng Guo and Liang Zhen in a lane of the old village.',
  'museum.cinema.stage5.weight.name': 'Stage 5: The Weight That Did Not Match',
  'museum.cinema.stage5.weight.desc': 'The wagon scale disagrees with Oren Rell’s ledger.',
  'museum.cinema.stage5.false-colours.name': 'Stage 5: False Colours',
  'museum.cinema.stage5.false-colours.desc':
    'The false convoy’s side panel opens on weapons and a route map.',
  'museum.cinema.stage5.empty-post.name': 'Stage 5: The Empty Post',
  'museum.cinema.stage5.empty-post.desc':
    'Qiao Lan raises the warning; at first light her post is empty, and the defenders pay their respects.',
  'museum.cinema.stage5.lifted-clear.name': 'Stage 5: Lifted Clear',
  'museum.cinema.stage5.lifted-clear.desc':
    'At the Storehouse Platforms Sheng Guo lifts Liang Zhen clear and goes on.',
  'museum.cinema.stage5.custody.name': 'Stage 5: The Road-Cutter in Custody',
  'museum.cinema.stage5.custody.desc':
    'Rovan Kest, bound and treated, at the damaged warning gate at first light.',
  'museum.cinema.stage5.reckoning.name': 'Stage 5: What Judgment Left Behind',
  'museum.cinema.stage5.reckoning.desc':
    'The Month of Reckoning: mourning, the depot, the evidence, the proposal, the ruling and the departure.',
  'museum.cinema.stage5.both-truths.name': 'Stage 5 ending: Both Truths',
  'museum.cinema.stage5.both-truths.desc':
    'The elder says both truths aloud, the record is sealed, and the bell rings at the rebuilt gate.',
  'museum.collection.warning-bell.name': 'The First Warning Bell',
  'museum.collection.warning-bell.desc':
    'The bronze bell of the old secondary gate, rehung in its timber frame after the night it rang.',
  'museum.collection.trade-ledger.name': 'The Trade Ledger',
  'museum.collection.trade-ledger.desc':
    'The reserve ledger whose entries did not match the weight of Oren Rell’s wagon.',
  'museum.collection.qiao-mallet.name': 'Qiao Lan’s Mallet',
  'museum.collection.qiao-mallet.desc':
    'A worn wooden carpenter’s mallet with a brass band, carried out of her workshop.',
  'museum.collection.warning-catch.name': 'The Original Warning Catch',
  'museum.collection.warning-catch.desc':
    'The iron-and-oak catch of the warning gate, its cut rope replaced. It held when it mattered.',

  // Dossier.
  'dossier.page.road-cutter-routes.name': 'The Road-Cutter Routes',
  'dossier.page.road-cutter-routes':
    'Rovan Kest’s oiled-cloth map case, opened beside the concealed weapons. The routes run from the trade road to a timber depot in a mountain ravine, and on from there to buyers the map does not name.',
  'dossier.fact.road-cutter-routes':
    'Rovan Kest’s routes took stolen reserve goods from the valley to a mountain depot.',
  'dossier.fact.mountain-depot':
    'The mountain depot held the stolen grain and medicine; its stores matched Su Yan’s receipts.',
  'dossier.theory.old-pattern':
    'The road-cutters forty years ago moved goods the way the broker trail moves them today. The pattern is older than the people using it now.',

  // Campaign Chronicle.
  'm21.section.chronicle': 'Campaign Chronicle',
  'm21.sectionIntro.chronicle':
    'What the records prove, what they support and what is still open, across the campaign.',
  'm32c.chron.empty': 'Complete Stage 5 to open the Campaign Chronicle.',
  'm32c.chron.timeline.present': 'The present investigation',
  'm32c.chron.timeline.reconstructed': 'The reconstructed night, forty years ago',
  'm32c.chron.timeline.link': 'Across the campaign',
  'm32c.label.confirmed': 'Confirmed',
  'm32c.label.corroborated': 'Corroborated',
  'm32c.label.unresolved': 'Unresolved',
  'm32c.label.locked': 'Locked',
  'm32c.chron.records.name': 'The sealed records',
  'm32c.chron.records':
    'The box sealed forty years ago was opened at the Council’s evidence facility.',
  'm32c.chron.contradictions.name': 'Four contradictions',
  'm32c.chron.contradictions':
    'The purchase order, the reserve ledger, the merchant seal and the wagon weight disagree.',
  'm32c.chron.onward.name': 'Who bought the goods',
  'm32c.chron.onward':
    'The route records end at buyers who are not named. Who received the depot goods is open.',
  'm32c.chron.warning.name': 'The warning',
  'm32c.chron.warning':
    'Qiao Lan raised the warning and was the one defender killed. No civilian died.',
  'm32c.chron.oren.name': 'Oren Rell’s guilt',
  'm32c.chron.oren':
    'Receipts, weapons, testimony and routes prove Oren enabled the armed entry. His guilt is his own.',
  'm32c.chron.exile.name': 'The family’s exile',
  'm32c.chron.exile':
    'His household was exiled with him. Nothing in the records touched them: the blame they carried was inherited, not proven.',
  'm32c.chron.rovan.name': 'Rovan Kest',
  'm32c.chron.rovan':
    'Defeated and taken alive, then transferred to regional authority and sentenced to thirty years.',
  'm32c.chron.depot.name': 'The mountain depot',
  'm32c.chron.depot': 'Found with the stolen goods. Who financed it is not in the records.',
  'm32c.chron.stage4.name': 'The broker trail',
  'm32c.chron.stage4':
    'The way goods moved then matches the broker trail of Stage 4: the same kind of road, the same kind of silence.',
  'm32c.chron.stage6.name': 'What comes next',
  'm32c.chron.stage6': 'The record is complete. What remains is what to do with it.',

  // Suspend Stage.
  'm32c.suspend': 'Suspend Stage',
  'm32c.suspendHint':
    'Save this exact moment and return to the village. Resume it once from the village menu; it is used up when you resume.',
  'm32c.suspended': 'Stage suspended. Resume it from the village.',
  'm32c.suspendInvalid': 'The suspended stage could not be restored and was discarded.',
  'm32c.resume': 'Resume Stage',
  'm32c.resumeDetail': '{stage} · {difficulty} · exactly where you left it',

  // Historical Role Reassignment (§19.2).
  'm32c.takePlace': 'Take Sheng’s place',
  'm32c.takePlaceHint':
    'Your partner is away. Control young Sheng Guo until they return; Liang rests on the side.',
  'm32c.reassignPending': 'Taking Sheng’s place at the next safe moment…',
  'm32c.reassignActive': 'You are playing Sheng Guo until your partner returns.',

  // Accessibility.
  'm32c.volumeBell': 'Warning bells',
  'm32c.ledgerAnnounce': 'Reserve {reserve}. Warning {warning}. Evidence {evidence}.',
  'm32c.ledgerState.reserve.0': 'steady',
  'm32c.ledgerState.reserve.1': 'under threat',
  'm32c.ledgerState.reserve.2': 'recovered',
  'm32c.ledgerState.warning.0': 'not raised',
  'm32c.ledgerState.warning.1': 'raised, the gate strained',
  'm32c.ledgerState.warning.2': 'raised, the gate held',
  'm32c.ledgerState.evidence.0': 'identified',
  'm32c.ledgerState.evidence.1': 'authenticated',
  'm32c.ledgerState.evidence.2': 'committed',
  'm32c.ledgerName.reserve': 'Reserve',
  'm32c.ledgerShort.reserve.0': 'Steady',
  'm32c.ledgerShort.reserve.1': 'Threatened',
  'm32c.ledgerShort.reserve.2': 'Recovered',
  'm32c.ledgerName.warning': 'Warning',
  'm32c.ledgerShort.warning.0': 'Silent',
  'm32c.ledgerShort.warning.1': 'Raised',
  'm32c.ledgerShort.warning.2': 'Held',
  'm32c.ledgerName.evidence': 'Evidence',
  'm32c.ledgerShort.evidence.0': 'Found',
  'm32c.ledgerShort.evidence.1': 'Verified',
  'm32c.ledgerShort.evidence.2': 'Committed',
  'm32c.caption.checkpoint': 'checkpoint chime',
  'm32c.caption.warning': 'the warning bell rings',
  'm32c.caption.cleared': 'all clear',
  'm32c.caption.dismount': 'a rider is thrown',
  'm32c.caption.reserve': 'the reserve is secured',
  'm32c.caption.withdraws': 'Rovan withdraws',
  'm32c.caption.committed': 'evidence committed',
  'm32c.caption.branch': 'branch completed',
} as const satisfies Catalog;

export const M32C_ZH = {
  'speaker.young-sheng-guo': '盛国',
  'speaker.liang-zhen': '梁震',
  'speaker.oren': '奥伦·雷尔',
  'speaker.zhaoheng': '赵衡',
  'speaker.chenwei': '陈伟',
  'speaker.rovan': '罗万·凯斯',
  'speaker.suyan': '苏妍',

  'm22.chapter.lamplight': '灯下的记录',
  'm22.chapter.two-defenders': '两位守护者',
  'm22.chapter.weight': '对不上的重量',
  'm22.chapter.false-colours': '伪装',
  'm22.chapter.empty-post': '空着的岗位',
  'm22.chapter.lifted-clear': '扶离险境',
  'm22.chapter.custody': '断路者落网',
  'm22.chapter.reckoning': '审判留下的',
  'm22.chapter.both-truths': '两个真相',
  'm22.chapter.remix-opening': '非正史改编',
  'm22.chapter.remix-ending': '非正史改编',
  'm22.chapter.title-loop': '黎明前的警门',

  's5.line.o01a': '这个箱子封存了四十年，此后再没人调阅过。',
  's5.line.o01b': '我调阅过一次。他们说，此事已经了结。',
  's5.line.recordsa': '一张采购单、一本储备账、一枚商印、一车货的重量。没有一样对得上。',
  's5.line.recordsb': '那就是有人明知是假，还把它们做得像真的。',
  's5.line.briefa': '以下内容依据封存的记录、证词和证物重现。',
  's5.line.briefb': '这不是回忆，也不是重来的机会。那一夜发生的事无法改变。',
  's5.line.t01a': '这个时辰来车队，还带着紧急采购单。谁签的？',
  's5.line.t01b': '奥伦签的，这才让我不安。走，去过磅场。',
  's5.line.l01a': '账上写的是粮食，秤上这车货却重得多。',
  's5.line.l01b': '受了潮，秤就不准了，年轻人。签了字，放他们过去吧。',
  's5.line.evidencea': '侧板里藏着棍棒和短刀，下面还有一张路线图。',
  's5.line.evidenceb': '原样保留，一样都别动。这就是证据。',
  's5.line.q01': '乔岚发现警报机括的绳子被割断，火把已经上了路。',
  's5.line.q02': '钟声一直响到大门守住。天亮时，她的岗位空了。',
  's5.line.q03a': '她为大家争来了时间。剩下的，由我们守住。',
  's5.line.q03b': '储备库。她敲钟要守护的一切，都还在那里。',
  's5.line.r01a': '胳膊搭在我肩上。我扶着你，我们一起走。',
  's5.line.r01b': '撤离的人都过去了。去把事了结，别让他夺了路。',
  's5.line.c01a': '来烧你村子的人，你还给他包手？',
  's5.line.c01b': '你要为你做的事负责，活着，当着所有人的面。',
  's5.line.i01': '附屋的账册从烟里抢了出来。伪造的采购单再也藏不住了。',
  's5.line.i02': '她的木槌，还有她守住的机括。如今属于全村。',
  's5.line.m01': '伤者得到了照料。全村哀悼乔岚，唯一牺牲的守护者。',
  's5.line.m02': '山里的一处隐秘货栈，藏着被抢走的粮食和药品。',
  's5.line.m03a': '我的收据、他的证词、那些兵器和路线记录。奥伦的命令得到了证实。',
  's5.line.m03b': '记录里没有一样牵涉他的儿子、妻子或亲族。',
  's5.line.m04': '村里商议期间，奥伦一家在看守下等待。',
  's5.line.m05a': '奥伦做的事，就审奥伦。其余的人，一个一个地听。',
  's5.line.m05b': '我妻子死在那口钟旁。我也这样请求。',
  's5.line.m06a': '全家离开山谷。此事到此为止。',
  's5.line.m06b': '村子在恐惧和悲痛之中，赵衡不肯再看一眼。',
  's5.line.m07': '他们带着口粮、得到平安通行，没做过任何事的人却没有一次申辩。',
  's5.line.p01a': '阻止奥伦是对的。让你父亲跟着他被放逐，是错的。',
  's5.line.p01b': '而你没有拦住。',
  's5.line.p02a': '记录已经完整，连同两个真相一起封存。',
  's5.line.p02b': '这还不够。但它本就不该比这更少。',
  's5.line.p03': '重建的门旁，那口钟每年黎明依旧为警报而鸣。',
  's5.line.remix-opening': '《黎明前的钟声》非正史改编：同一个夜晚，任选英雄，不入记录。',
  's5.line.remix-ending': '改编到此结束。那一夜的正史记录保持原样。',

  'music.stage5.1': '灯下的记录',
  'music.stage5.2': '钟响之前',
  'music.stage5.3': '门前的伪装',
  'music.stage5.4': '钟声远传',
  'music.stage5.5': '木与责',
  'music.stage5.6': '罗万·不再断路',
  'music.stage5.7': '审判留下的',

  'm32c.remixBanner': '非正史改编',
  'm32c.authenticated': '记录已认证：黎明前的钟声',
  'm32c.remixOpened': '已开启：{name}',
  'm32c.brief.present': '当下 · 封存的记录',
  'm32c.brief.historical': '重现 · 钟声之夜',
  'm32c.brief.responsibilities': '本关中，历史情况可能改变当前的职责。',
  'm32c.guideDetail': '重现、账目、运输、警报与支线',

  'guide.bell.title': '应钟而行',
  'guide.bell.body':
    '第五关是对约四十年前某一夜的有据重现。历史是固定的：发生过的事无法阻止或撤销，结算会把它列为固定的历史结果。\n四本账贯穿这一夜：你们照看的人、公共储备、警报和证据。每本账都是平稳、受威胁或已保全，只有看得见的敌对行动才会改变它。按住 {action:Interact} 可以收回、示意和确认。\n马匹、货车和接力骑行带你们穿过各幕。历史兵器和食物放在村里原来的地方，各幕之间不会带过去。\n每次对受保护的人或财物发动的攻击都有警示：阻止发动攻击的敌人。本关中，历史情况可能改变当前的职责。\n途中标出两条可选支线，跳过它们既不会阻断剧情，也不影响 S 评级。辅助选项和秘技会让该局记录单独存放。',
  'm32c.guideAfter':
    '首次通关之后：在仓库平台，梁震拦住失控货车时受了伤，盛国独自继续。单人时，交接会开启补给，并由你没选的英雄继续；合作时，操作梁震的玩家成为场外守护者，在一旁支援。任务改编取消这一切：任选英雄，无人受伤，每位英雄都参与断路者的最后一战。',

  'm32c.ledgerScorched': '烧焦版。完成「账册得存」，即可在旁边展出保存下来的附屋账册。',
  'm32c.ledgerPreserved': '保存版：苏妍的书吏带出来的附屋账册。',
  'm32c.memoryDefended': '守护记忆：一局内完成了两条可选支线，那一夜的每件物品都得以保存。',
  'museum.picture.keyart-s5.name': '黎明前的钟声',
  'museum.picture.s5-o01.name': '灯下的记录',
  'museum.picture.s5-records.name': '四处矛盾',
  'museum.picture.s5-brief.name': '黎明前的旧村',
  'museum.picture.s5-t01.name': '两位守护者',
  'museum.picture.s5-l01.name': '对不上的重量',
  'museum.picture.s5-evidence.name': '暗藏的兵器',
  'museum.picture.s5-q01.name': '被割断的机括',
  'museum.picture.s5-q03.name': '门前致敬',
  'museum.picture.s5-c01.name': '断路者落网',
  'museum.picture.s5-m01.name': '哀悼乔岚',
  'museum.picture.s5-m05.name': '逐人审判',
  'museum.picture.s5-m07.name': '离去',
  'museum.picture.s5-p03.name': '今日之钟',
  'museum.picture.portrait-young-sheng-guo.name': '盛国，二十六岁',
  'museum.picture.portrait-liang-zhen.name': '梁震，三十一岁',
  'museum.picture.portrait-rovan.name': '断路者罗万·凯斯',
  'museum.cinema.stage5.title-loop.name': '黎明前的警门',
  'museum.cinema.stage5.title-loop.desc': '黎明前一刻的旧警门，带着它自己的声音：第五关标题循环。',
  'museum.cinema.stage5.lamplight.name': '第五关开场：灯下的记录',
  'museum.cinema.stage5.lamplight.desc': '温书仪打开一个封存四十年的箱子，四份记录互不相符。',
  'museum.cinema.stage5.two-defenders.name': '第五关：两位守护者',
  'museum.cinema.stage5.two-defenders.desc': '重现开始：年轻的盛国和梁震站在旧村的小巷里。',
  'museum.cinema.stage5.weight.name': '第五关：对不上的重量',
  'museum.cinema.stage5.weight.desc': '过磅秤与奥伦·雷尔的账目对不上。',
  'museum.cinema.stage5.false-colours.name': '第五关：伪装',
  'museum.cinema.stage5.false-colours.desc': '假车队的侧板打开，露出兵器和路线图。',
  'museum.cinema.stage5.empty-post.name': '第五关：空着的岗位',
  'museum.cinema.stage5.empty-post.desc': '乔岚敲响警报；天亮时她的岗位空了，守护者们前来致敬。',
  'museum.cinema.stage5.lifted-clear.name': '第五关：扶离险境',
  'museum.cinema.stage5.lifted-clear.desc': '在仓库平台，盛国扶起梁震，继续前行。',
  'museum.cinema.stage5.custody.name': '第五关：断路者落网',
  'museum.cinema.stage5.custody.desc': '天刚亮，受损的警门前，罗万·凯斯被缚，已得到救治。',
  'museum.cinema.stage5.reckoning.name': '第五关：审判留下的',
  'museum.cinema.stage5.reckoning.desc': '清算之月：哀悼、货栈、证据、提议、裁决与离去。',
  'museum.cinema.stage5.both-truths.name': '第五关结局：两个真相',
  'museum.cinema.stage5.both-truths.desc': '长老说出两个真相，记录封存，重建的门旁钟声响起。',
  'museum.collection.warning-bell.name': '第一口警钟',
  'museum.collection.warning-bell.desc': '旧侧门的铜钟，在它鸣响的那一夜之后，重新挂回木架。',
  'museum.collection.trade-ledger.name': '商贸账册',
  'museum.collection.trade-ledger.desc': '那本储备账，账目与奥伦·雷尔货车的重量对不上。',
  'museum.collection.qiao-mallet.name': '乔岚的木槌',
  'museum.collection.qiao-mallet.desc': '一把磨旧的木工槌，箍着铜环，从她的作坊里带了出来。',
  'museum.collection.warning-catch.name': '原来的警报机括',
  'museum.collection.warning-catch.desc':
    '警门的铁木机括，割断的绳子已经换过。关键时刻，它守住了。',

  'dossier.page.road-cutter-routes.name': '断路者的路线',
  'dossier.page.road-cutter-routes':
    '罗万·凯斯的油布地图筒，在暗藏的兵器旁打开。路线从商路通向山沟里的木料货栈，再从那里通往地图上没有写明的买家。',
  'dossier.fact.road-cutter-routes': '罗万·凯斯的路线把被抢的储备物资从山谷运往山中货栈。',
  'dossier.fact.mountain-depot': '山中货栈藏着被抢的粮食和药品，与苏妍的收据一一对应。',
  'dossier.theory.old-pattern':
    '四十年前断路者运货的方式，和今天中间人线索里的方式一样。这个模式比如今利用它的人更古老。',

  'm21.section.chronicle': '战役编年',
  'm21.sectionIntro.chronicle': '整个战役中，记录证明了什么、支持了什么、还有什么悬而未决。',
  'm32c.chron.empty': '完成第五关即可开启战役编年。',
  'm32c.chron.timeline.present': '当下的调查',
  'm32c.chron.timeline.reconstructed': '重现的那一夜，四十年前',
  'm32c.chron.timeline.link': '贯穿战役',
  'm32c.label.confirmed': '已确认',
  'm32c.label.corroborated': '有佐证',
  'm32c.label.unresolved': '未解决',
  'm32c.label.locked': '未解锁',
  'm32c.chron.records.name': '封存的记录',
  'm32c.chron.records': '封存四十年的箱子在委员会证物设施里被打开。',
  'm32c.chron.contradictions.name': '四处矛盾',
  'm32c.chron.contradictions': '采购单、储备账、商印和货车重量互不相符。',
  'm32c.chron.onward.name': '谁买走了货物',
  'm32c.chron.onward': '路线记录止于没有署名的买家。货栈的货物最终给了谁，仍未查明。',
  'm32c.chron.warning.name': '警报',
  'm32c.chron.warning': '乔岚敲响了警报，是唯一牺牲的守护者。没有平民死亡。',
  'm32c.chron.oren.name': '奥伦·雷尔的罪责',
  'm32c.chron.oren': '收据、兵器、证词和路线证明奥伦为武装闯入开了门。罪责只属于他自己。',
  'm32c.chron.exile.name': '家族的放逐',
  'm32c.chron.exile':
    '他的家人随他一同被放逐。记录中没有任何一样牵涉他们：他们背负的罪名是继承来的，并未得到证明。',
  'm32c.chron.rovan.name': '罗万·凯斯',
  'm32c.chron.rovan': '被击败并活捉，随后移交地区当局，判刑三十年。',
  'm32c.chron.depot.name': '山中货栈',
  'm32c.chron.depot': '连同被抢的物资一起被找到。谁出钱建了它，记录里没有。',
  'm32c.chron.stage4.name': '中间人线索',
  'm32c.chron.stage4': '当年货物的流向，与第四关的中间人线索相吻合：同样的路，同样的沉默。',
  'm32c.chron.stage6.name': '接下来',
  'm32c.chron.stage6': '记录已经完整。剩下的是如何对待它。',

  'm32c.suspend': '暂停本关',
  'm32c.suspendHint': '保存此刻的确切状态并返回村庄。可在村庄菜单中继续一次；继续后即用完。',
  'm32c.suspended': '本关已暂停。可在村庄中继续。',
  'm32c.suspendInvalid': '暂停的关卡无法恢复，已被丢弃。',
  'm32c.resume': '继续本关',
  'm32c.resumeDetail': '{stage} · {difficulty} · 从离开的地方继续',

  'm32c.takePlace': '接替盛国',
  'm32c.takePlaceHint': '你的搭档暂时离开。在他回来之前由你操作年轻的盛国，梁震在一旁休息。',
  'm32c.reassignPending': '将在下一个安全时机接替盛国…',
  'm32c.reassignActive': '在搭档回来之前，你正在操作盛国。',

  'm32c.volumeBell': '警钟',
  'm32c.ledgerAnnounce': '储备：{reserve}。警报：{warning}。证据：{evidence}。',
  'm32c.ledgerState.reserve.0': '平稳',
  'm32c.ledgerState.reserve.1': '受威胁',
  'm32c.ledgerState.reserve.2': '已收回',
  'm32c.ledgerState.warning.0': '未响起',
  'm32c.ledgerState.warning.1': '已响起，大门吃紧',
  'm32c.ledgerState.warning.2': '已响起，大门守住',
  'm32c.ledgerState.evidence.0': '已发现',
  'm32c.ledgerState.evidence.1': '已认证',
  'm32c.ledgerState.evidence.2': '已确认',
  'm32c.ledgerName.reserve': '储备',
  'm32c.ledgerShort.reserve.0': '平稳',
  'm32c.ledgerShort.reserve.1': '受威胁',
  'm32c.ledgerShort.reserve.2': '已收回',
  'm32c.ledgerName.warning': '警报',
  'm32c.ledgerShort.warning.0': '未响',
  'm32c.ledgerShort.warning.1': '已响',
  'm32c.ledgerShort.warning.2': '门守住',
  'm32c.ledgerName.evidence': '证据',
  'm32c.ledgerShort.evidence.0': '已发现',
  'm32c.ledgerShort.evidence.1': '已认证',
  'm32c.ledgerShort.evidence.2': '已确认',
  'm32c.caption.checkpoint': '存档点提示音',
  'm32c.caption.warning': '警钟响起',
  'm32c.caption.cleared': '已肃清',
  'm32c.caption.dismount': '骑手落马',
  'm32c.caption.reserve': '储备已保全',
  'm32c.caption.withdraws': '罗万撤退',
  'm32c.caption.committed': '证据已确认',
  'm32c.caption.branch': '支线完成',

  'store.wardrobe.young-sheng-guo.civic-defender.name': '历史民防守护者装',
  'store.wardrobe.young-sheng-guo.archive-commemoration.name': '村档纪念装',
  'store.wardrobe.liang-zhen.civic-defender.name': '历史民防守护者装',
  'store.wardrobe.liang-zhen.archive-commemoration.name': '村档纪念装',
} as const satisfies Catalog;

export const M32C_DE = {
  'speaker.young-sheng-guo': 'Sheng Guo',
  'speaker.liang-zhen': 'Liang Zhen',
  'speaker.oren': 'Oren Rell',
  'speaker.zhaoheng': 'Zhao Heng',
  'speaker.chenwei': 'Chen Wei',
  'speaker.rovan': 'Rovan Kest',
  'speaker.suyan': 'Su Yan',

  'm22.chapter.lamplight': 'Akten im Lampenlicht',
  'm22.chapter.two-defenders': 'Zwei Verteidiger',
  'm22.chapter.weight': 'Das Gewicht, das nicht stimmte',
  'm22.chapter.false-colours': 'Falsche Flagge',
  'm22.chapter.empty-post': 'Der leere Posten',
  'm22.chapter.lifted-clear': 'In Sicherheit gebracht',
  'm22.chapter.custody': 'Der Straßenschneider in Gewahrsam',
  'm22.chapter.reckoning': 'Was das Urteil hinterließ',
  'm22.chapter.both-truths': 'Beide Wahrheiten',
  'm22.chapter.remix-opening': 'Nicht-kanonischer Remix',
  'm22.chapter.remix-ending': 'Nicht-kanonischer Remix',
  'm22.chapter.title-loop': 'Das Warntor vor dem Morgengrauen',

  's5.line.o01a':
    'Diese Kiste wurde vor vierzig Jahren versiegelt. Seitdem hat niemand nach ihr gefragt.',
  's5.line.o01b': 'Ich habe einmal gefragt. Man sagte mir, die Sache sei erledigt.',
  's5.line.recordsa':
    'Ein Bestellschein, ein Vorratsbuch, ein Händlersiegel, ein Wagengewicht. Nichts davon passt zusammen.',
  's5.line.recordsb':
    'Dann hat jemand sie stimmig aussehen lassen, der wusste, dass sie falsch waren.',
  's5.line.briefa':
    'Was folgt, ist eine Rekonstruktion aus den versiegelten Akten, den Aussagen und den Beweisen.',
  's5.line.briefb':
    'Es ist keine Erinnerung und keine zweite Chance. Was in jener Nacht geschah, lässt sich nicht ändern.',
  's5.line.t01a': 'Ein Konvoi um diese Stunde, mit einer Eilbestellung. Wer hat unterschrieben?',
  's5.line.t01b': 'Oren. Genau das stört mich. Komm, zum Wiegeplatz.',
  's5.line.l01a': 'Im Buch steht Getreide. Die Waage sagt, dieser Wagen trägt etwas Schwereres.',
  's5.line.l01b':
    'Waagen gehen in der Feuchte falsch, junger Mann. Unterschreib und lass sie durch.',
  's5.line.evidencea': 'Knüppel und Säbel in der Seitenwand, und darunter eine Wegekarte.',
  's5.line.evidenceb': 'Lasst alles genau so liegen. Das ist der Beweis.',
  's5.line.q01': 'Qiao Lan fand die Warnsperre durchtrennt, und die Fackeln schon auf der Straße.',
  's5.line.q02': 'Die Glocke läutete, bis das Tor hielt. Im ersten Licht war ihr Posten leer.',
  's5.line.q03a': 'Sie hat uns die Zeit verschafft. Den Rest halten wir.',
  's5.line.q03b': 'Der Vorrat. Alles, wofür sie geläutet hat, ist noch dort unten.',
  's5.line.r01a': 'Arm über meine Schulter. Ich hab dich. Wir gehen zusammen.',
  's5.line.r01b': 'Die Geflüchteten sind durch. Bring es zu Ende. Lass ihn nicht auf die Straße.',
  's5.line.c01a': 'Du verbindest die Hand des Mannes, der dein Dorf anzünden wollte?',
  's5.line.c01b': 'Du wirst für das geradestehen, was du getan hast, lebend und vor allen.',
  's5.line.i01':
    'Die Bücher des Nebenhauses kamen aus dem Rauch. Die gefälschte Bestellung bleibt nicht verborgen.',
  's5.line.i02': 'Ihr Schlägel und die Sperre, die sie gehalten hat. Sie gehören jetzt dem Dorf.',
  's5.line.m01':
    'Die Verletzten wurden versorgt. Das Dorf trauerte um Qiao Lan, seine einzige gefallene Verteidigerin.',
  's5.line.m02': 'In den Bergen verbarg ein Lager das geraubte Getreide und die Medizin.',
  's5.line.m03a':
    'Meine Quittungen, seine Aussage, die Waffen und die Wegeakten. Orens Auftrag ist bewiesen.',
  's5.line.m03b': 'Nichts in den Akten betraf seinen Sohn, seine Frau oder seine Verwandten.',
  's5.line.m04': 'Orens Haushalt wartete unter Bewachung, während das Dorf entschied.',
  's5.line.m05a': 'Richtet Oren für das, was Oren getan hat. Hört die anderen einzeln an.',
  's5.line.m05b': 'Meine Frau starb an jener Glocke. Ich bitte um dasselbe.',
  's5.line.m06a': 'Der ganze Haushalt verlässt das Tal. Damit ist die Sache beendet.',
  's5.line.m06b':
    'Das Dorf hatte Angst und trauerte, und Zhao Heng wollte nicht noch einmal hinsehen.',
  's5.line.m07':
    'Sie gingen mit Vorräten und sicherem Geleit, und ohne Anhörung für die, die nichts getan hatten.',
  's5.line.p01a': 'Oren aufzuhalten war richtig. Deinen Vater mit ihm fortzuschicken war falsch.',
  's5.line.p01b': 'Und du hast es nicht verhindert.',
  's5.line.p02a': 'Die Akte ist vollständig. Sie ist mit beiden Wahrheiten versiegelt.',
  's5.line.p02b': 'Nicht genug. Aber weniger als das hätte es nie sein dürfen.',
  's5.line.p03':
    'Die Glocke am wiederaufgebauten Tor läutet noch immer zur Warnung, jedes Jahr im Morgengrauen.',
  's5.line.remix-opening':
    'Ein nicht-kanonischer Remix von Die Glocke vor dem Morgengrauen: dieselbe Nacht, beliebige Helden, außerhalb der Akte.',
  's5.line.remix-ending':
    'Der Remix endet hier. Die kanonische Akte jener Nacht bleibt, wie sie war.',

  'music.stage5.1': 'Records under Lamplight',
  'music.stage5.2': 'Before the Bell',
  'music.stage5.3': 'False Colours at the Gate',
  'music.stage5.4': 'The Bell Carries',
  'music.stage5.5': 'Timber and Duty',
  'music.stage5.6': 'Rovan · Cut the Road No More',
  'music.stage5.7': 'What Judgment Left Behind',

  'm32c.remixBanner': 'Nicht-kanonischer Remix',
  'm32c.authenticated': 'Akte beglaubigt: Die Glocke vor dem Morgengrauen',
  'm32c.remixOpened': 'Geöffnet: {name}',
  'm32c.brief.present': 'Die Gegenwart · die versiegelten Akten',
  'm32c.brief.historical': 'Die Rekonstruktion · die Nacht der Glocke',
  'm32c.brief.responsibilities':
    'Historische Umstände können in dieser Stage die aktiven Aufgaben verändern.',
  'm32c.guideDetail': 'Rekonstruktion, Bücher, Transport, Warnungen und Zweige',

  'guide.bell.title': 'Dem Ruf der Glocke folgen',
  'guide.bell.body':
    'Stage 5 ist eine belegte Rekonstruktion einer Nacht vor etwa vierzig Jahren. Ihre Geschichte steht fest: Was geschah, lässt sich weder verhindern noch ungeschehen machen, und die Ergebnisse zeigen es als feststehenden historischen Ausgang.\nVier Bücher begleiten die Nacht: die Menschen in eurer Obhut, der Gemeinschaftsvorrat, die Warnung und die Beweise. Jedes ist stabil, bedroht oder gesichert, und nur eine sichtbare feindliche Handlung ändert es. Haltet {action:Interact}, um zu bergen, Zeichen zu geben und festzuhalten.\nPferde, der Wagen und der Staffelritt tragen euch zwischen den Akten. Historische Waffen und Essen liegen, wo das Dorf sie aufbewahrte; nichts wird in den nächsten Akt mitgenommen.\nEine Warnung kündigt jeden Angriff auf geschützte Menschen oder Güter an: Haltet den Feind auf, der ihn ausführt. Historische Umstände können in dieser Stage die aktiven Aufgaben verändern.\nZwei optionale Zweige sind unterwegs markiert; wer sie auslässt, blockiert weder die Geschichte noch eine S-Wertung. Assistenzhilfen und Cheats halten die Rekorde eines Laufs getrennt.',
  'm32c.guideAfter':
    'Nach dem ersten Abschluss: Auf den Lagerplattformen wird Liang Zhen verletzt, als er den durchgehenden Wagen aufhält, und Sheng Guo kämpft allein weiter. Allein öffnet die Übergabe ein Versteck und es geht mit dem Helden weiter, den ihr nicht gewählt habt; im Koop wird der Liang-Spieler zum Feldschützer und unterstützt vom Rand. Der Missions-Remix hebt das auf: beliebige Helden, niemand wird verletzt, und jeder Held kämpft im letzten Gefecht des Straßenschneiders.',

  'm32c.ledgerScorched':
    'Die versengte Ausgabe. Schließt „Die Bücher halten“ ab, um daneben die geretteten Bücher des Nebenhauses zu zeigen.',
  'm32c.ledgerPreserved':
    'Die erhaltene Ausgabe: die Bücher des Nebenhauses, die Su Yans Schreiber hinaustrugen.',
  'm32c.memoryDefended':
    'Erinnerung verteidigt: Beide optionalen Zweige wurden in einem Lauf abgeschlossen, und jedes Stück jener Nacht ist bewahrt.',
  'museum.picture.keyart-s5.name': 'Die Glocke vor dem Morgengrauen',
  'museum.picture.s5-o01.name': 'Akten im Lampenlicht',
  'museum.picture.s5-records.name': 'Die vier Widersprüche',
  'museum.picture.s5-brief.name': 'Das alte Dorf vor dem Morgengrauen',
  'museum.picture.s5-t01.name': 'Zwei Verteidiger',
  'museum.picture.s5-l01.name': 'Das Gewicht, das nicht stimmte',
  'museum.picture.s5-evidence.name': 'Die versteckten Waffen',
  'museum.picture.s5-q01.name': 'Die durchtrennte Sperre',
  'museum.picture.s5-q03.name': 'Ehrerbietung am Tor',
  'museum.picture.s5-c01.name': 'Der Straßenschneider in Gewahrsam',
  'museum.picture.s5-m01.name': 'Trauer um Qiao Lan',
  'museum.picture.s5-m05.name': 'Einzelne Urteile',
  'museum.picture.s5-m07.name': 'Der Abschied',
  'museum.picture.s5-p03.name': 'Die Glocke heute',
  'museum.picture.portrait-young-sheng-guo.name': 'Sheng Guo mit sechsundzwanzig',
  'museum.picture.portrait-liang-zhen.name': 'Liang Zhen mit einunddreißig',
  'museum.picture.portrait-rovan.name': 'Rovan Kest, der Straßenschneider',
  'museum.cinema.stage5.title-loop.name': 'Das Warntor vor dem Morgengrauen',
  'museum.cinema.stage5.title-loop.desc':
    'Das alte Warntor in der Stunde vor dem Morgengrauen, mit eigenem Klang: die Titelschleife von Stage 5.',
  'museum.cinema.stage5.lamplight.name': 'Stage-5-Auftakt: Akten im Lampenlicht',
  'museum.cinema.stage5.lamplight.desc':
    'Wen Shuyi öffnet eine vor vierzig Jahren versiegelte Kiste, und vier Akten widersprechen einander.',
  'museum.cinema.stage5.two-defenders.name': 'Stage 5: Zwei Verteidiger',
  'museum.cinema.stage5.two-defenders.desc':
    'Die Rekonstruktion beginnt: der junge Sheng Guo und Liang Zhen in einer Gasse des alten Dorfes.',
  'museum.cinema.stage5.weight.name': 'Stage 5: Das Gewicht, das nicht stimmte',
  'museum.cinema.stage5.weight.desc': 'Die Wagenwaage widerspricht Oren Rells Buch.',
  'museum.cinema.stage5.false-colours.name': 'Stage 5: Falsche Flagge',
  'museum.cinema.stage5.false-colours.desc':
    'Die Seitenwand des falschen Konvois öffnet sich auf Waffen und eine Wegekarte.',
  'museum.cinema.stage5.empty-post.name': 'Stage 5: Der leere Posten',
  'museum.cinema.stage5.empty-post.desc':
    'Qiao Lan schlägt Alarm; im ersten Licht ist ihr Posten leer, und die Verteidiger erweisen ihr die Ehre.',
  'museum.cinema.stage5.lifted-clear.name': 'Stage 5: In Sicherheit gebracht',
  'museum.cinema.stage5.lifted-clear.desc':
    'Auf den Lagerplattformen hebt Sheng Guo Liang Zhen auf und kämpft weiter.',
  'museum.cinema.stage5.custody.name': 'Stage 5: Der Straßenschneider in Gewahrsam',
  'museum.cinema.stage5.custody.desc':
    'Rovan Kest, gefesselt und versorgt, am beschädigten Warntor im ersten Licht.',
  'museum.cinema.stage5.reckoning.name': 'Stage 5: Was das Urteil hinterließ',
  'museum.cinema.stage5.reckoning.desc':
    'Der Monat der Abrechnung: Trauer, das Lager, die Beweise, der Vorschlag, das Urteil und der Abschied.',
  'museum.cinema.stage5.both-truths.name': 'Stage-5-Ende: Beide Wahrheiten',
  'museum.cinema.stage5.both-truths.desc':
    'Der Älteste spricht beide Wahrheiten aus, die Akte wird versiegelt, und die Glocke läutet am wiederaufgebauten Tor.',
  'museum.collection.warning-bell.name': 'Die erste Warnglocke',
  'museum.collection.warning-bell.desc':
    'Die Bronzeglocke des alten Nebentors, nach der Nacht, in der sie läutete, wieder in ihren Holzrahmen gehängt.',
  'museum.collection.trade-ledger.name': 'Das Handelsbuch',
  'museum.collection.trade-ledger.desc':
    'Das Vorratsbuch, dessen Einträge nicht zum Gewicht von Oren Rells Wagen passten.',
  'museum.collection.qiao-mallet.name': 'Qiao Lans Schlägel',
  'museum.collection.qiao-mallet.desc':
    'Ein abgenutzter hölzerner Zimmermannsschlägel mit Messingring, aus ihrer Werkstatt getragen.',
  'museum.collection.warning-catch.name': 'Die ursprüngliche Warnsperre',
  'museum.collection.warning-catch.desc':
    'Die Sperre des Warntors aus Eisen und Eiche, das durchtrennte Seil ersetzt. Sie hielt, als es darauf ankam.',

  'dossier.page.road-cutter-routes.name': 'Die Wege des Straßenschneiders',
  'dossier.page.road-cutter-routes':
    'Rovan Kests Kartenrolle aus Öltuch, neben den versteckten Waffen geöffnet. Die Wege führen von der Handelsstraße zu einem Holzlager in einer Bergschlucht und von dort weiter zu Käufern, die die Karte nicht nennt.',
  'dossier.fact.road-cutter-routes':
    'Rovan Kests Wege brachten geraubte Vorratsgüter aus dem Tal in ein Lager in den Bergen.',
  'dossier.fact.mountain-depot':
    'Das Berglager enthielt das geraubte Getreide und die Medizin; seine Bestände passten zu Su Yans Quittungen.',
  'dossier.theory.old-pattern':
    'Die Straßenschneider vor vierzig Jahren bewegten Güter so, wie die Spur des Vermittlers sie heute bewegt. Das Muster ist älter als die Leute, die es jetzt nutzen.',

  'm21.section.chronicle': 'Kampagnenchronik',
  'm21.sectionIntro.chronicle':
    'Was die Akten beweisen, was sie stützen und was noch offen ist, über die ganze Kampagne.',
  'm32c.chron.empty': 'Schließt Stage 5 ab, um die Kampagnenchronik zu öffnen.',
  'm32c.chron.timeline.present': 'Die Ermittlung in der Gegenwart',
  'm32c.chron.timeline.reconstructed': 'Die rekonstruierte Nacht, vor vierzig Jahren',
  'm32c.chron.timeline.link': 'Über die Kampagne hinweg',
  'm32c.label.confirmed': 'Bestätigt',
  'm32c.label.corroborated': 'Belegt',
  'm32c.label.unresolved': 'Ungeklärt',
  'm32c.label.locked': 'Gesperrt',
  'm32c.chron.records.name': 'Die versiegelten Akten',
  'm32c.chron.records':
    'Die vor vierzig Jahren versiegelte Kiste wurde in der Beweisstelle des Rates geöffnet.',
  'm32c.chron.contradictions.name': 'Vier Widersprüche',
  'm32c.chron.contradictions':
    'Bestellschein, Vorratsbuch, Händlersiegel und Wagengewicht widersprechen einander.',
  'm32c.chron.onward.name': 'Wer die Güter kaufte',
  'm32c.chron.onward':
    'Die Wegeakten enden bei Käufern ohne Namen. Wer die Güter des Lagers erhielt, ist offen.',
  'm32c.chron.warning.name': 'Die Warnung',
  'm32c.chron.warning':
    'Qiao Lan schlug Alarm und war die einzige getötete Verteidigerin. Kein Zivilist starb.',
  'm32c.chron.oren.name': 'Oren Rells Schuld',
  'm32c.chron.oren':
    'Quittungen, Waffen, Aussage und Wege beweisen, dass Oren den bewaffneten Einlass ermöglichte. Die Schuld ist allein seine.',
  'm32c.chron.exile.name': 'Die Verbannung der Familie',
  'm32c.chron.exile':
    'Sein Haushalt wurde mit ihm verbannt. Nichts in den Akten betraf sie: Die Schuld, die sie trugen, war geerbt, nicht bewiesen.',
  'm32c.chron.rovan.name': 'Rovan Kest',
  'm32c.chron.rovan':
    'Besiegt und lebend gefasst, dann der regionalen Behörde übergeben und zu dreißig Jahren verurteilt.',
  'm32c.chron.depot.name': 'Das Berglager',
  'm32c.chron.depot':
    'Mit den geraubten Gütern gefunden. Wer es finanzierte, steht nicht in den Akten.',
  'm32c.chron.stage4.name': 'Die Spur des Vermittlers',
  'm32c.chron.stage4':
    'Wie die Güter damals wanderten, passt zur Spur des Vermittlers aus Stage 4: dieselbe Art Straße, dasselbe Schweigen.',
  'm32c.chron.stage6.name': 'Was als Nächstes kommt',
  'm32c.chron.stage6': 'Die Akte ist vollständig. Bleibt die Frage, was man mit ihr tut.',

  'm32c.suspend': 'Stage unterbrechen',
  'm32c.suspendHint':
    'Speichert genau diesen Moment und kehrt ins Dorf zurück. Ihr könnt ihn einmal im Dorfmenü fortsetzen; danach ist er verbraucht.',
  'm32c.suspended': 'Stage unterbrochen. Setzt sie im Dorf fort.',
  'm32c.suspendInvalid':
    'Die unterbrochene Stage konnte nicht wiederhergestellt werden und wurde verworfen.',
  'm32c.resume': 'Stage fortsetzen',
  'm32c.resumeDetail': '{stage} · {difficulty} · genau dort, wo ihr aufgehört habt',

  'm32c.takePlace': 'Shengs Platz einnehmen',
  'm32c.takePlaceHint':
    'Euer Partner ist weg. Steuert den jungen Sheng Guo, bis er zurückkommt; Liang ruht am Rand.',
  'm32c.reassignPending': 'Ihr übernehmt Shengs Platz im nächsten sicheren Moment …',
  'm32c.reassignActive': 'Ihr spielt Sheng Guo, bis euer Partner zurückkommt.',

  'm32c.volumeBell': 'Warnglocken',
  'm32c.ledgerAnnounce': 'Vorrat {reserve}. Warnung {warning}. Beweise {evidence}.',
  'm32c.ledgerState.reserve.0': 'stabil',
  'm32c.ledgerState.reserve.1': 'bedroht',
  'm32c.ledgerState.reserve.2': 'zurückgeholt',
  'm32c.ledgerState.warning.0': 'nicht ausgelöst',
  'm32c.ledgerState.warning.1': 'ausgelöst, das Tor unter Druck',
  'm32c.ledgerState.warning.2': 'ausgelöst, das Tor hielt',
  'm32c.ledgerState.evidence.0': 'erkannt',
  'm32c.ledgerState.evidence.1': 'beglaubigt',
  'm32c.ledgerState.evidence.2': 'festgehalten',
  'm32c.ledgerName.reserve': 'Vorrat',
  'm32c.ledgerShort.reserve.0': 'Ruhig',
  'm32c.ledgerShort.reserve.1': 'Bedroht',
  'm32c.ledgerShort.reserve.2': 'Geborgen',
  'm32c.ledgerName.warning': 'Warnung',
  'm32c.ledgerShort.warning.0': 'Still',
  'm32c.ledgerShort.warning.1': 'Geläutet',
  'm32c.ledgerShort.warning.2': 'Gehalten',
  'm32c.ledgerName.evidence': 'Beweise',
  'm32c.ledgerShort.evidence.0': 'Gefunden',
  'm32c.ledgerShort.evidence.1': 'Geprüft',
  'm32c.ledgerShort.evidence.2': 'Gesichert',
  'm32c.caption.checkpoint': 'Kontrollpunkt-Signal',
  'm32c.caption.warning': 'die Warnglocke läutet',
  'm32c.caption.cleared': 'alles frei',
  'm32c.caption.dismount': 'ein Reiter stürzt',
  'm32c.caption.reserve': 'der Vorrat ist gesichert',
  'm32c.caption.withdraws': 'Rovan zieht sich zurück',
  'm32c.caption.committed': 'Beweis festgehalten',
  'm32c.caption.branch': 'Zweig abgeschlossen',

  'store.wardrobe.young-sheng-guo.civic-defender.name': 'Historische Bürgerwehr-Interpretation',
  'store.wardrobe.young-sheng-guo.archive-commemoration.name': 'Gedenkkleidung des Dorfarchivs',
  'store.wardrobe.liang-zhen.civic-defender.name': 'Historische Bürgerwehr-Interpretation',
  'store.wardrobe.liang-zhen.archive-commemoration.name': 'Gedenkkleidung des Dorfarchivs',
} as const satisfies Catalog;
