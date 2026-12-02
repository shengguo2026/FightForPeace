import type { Catalog } from '@ffp/platform';

/**
 * M31c Stage 4 media and polish (*The Weight of Inheritance*): every narration and dialogue
 * line of the three chapters and the in-stage moment (stable ids `s4.line.*`), the new
 * speakers, the chapter and *Burden of Blood* cue titles, the Museum pictures, chapters,
 * cues and collection pieces, the broker-trail dossier page, the Protect the Chain Guide
 * chapter (§18.1), the Academy goals, the Wi-Fi aid consent (§18.2) and the Chinese and
 * German names of the Store outfits and Academy lessons. The English Store and Academy
 * names come from the data files. No line names the sponsor or the Compact (§24.5).
 */
export const M31C_EN = {
  'speaker.kael': 'Kael Rell',
  'speaker.soren': 'Soren Beck',
  'speaker.chenyue': 'Chen Yue',
  'speaker.wenshuyi': 'Wen Shuyi',
  'speaker.courier': 'Courier',

  'm22.chapter.opening': 'Three Who Stand Between',
  'm22.chapter.truth': 'Truth Under Seal',
  'm22.chapter.road': 'A Road Chosen Freely',
  'm22.chapter.final-approach': 'The Final Approach',

  // Chapter 1 · Three Who Stand Between (§5.1).
  's4.line.o01a':
    'On a lonely bend of the Changling road, three fighters stood between strangers and the clubs raised against them.',
  's4.line.o01b': 'Walk away. These people are not yours to take from.',
  's4.line.o02a': 'Hold still. It is a sprain, nothing worse. You will be on the road by dusk.',
  's4.line.o02b':
    'The bandits left a purse in the dust. Kael did not pick it up. They had come to protect, not to be paid.',
  's4.line.o03a':
    'From your father. The Council is moving forged papers against the Rell name. They must not reach the facility.',
  's4.line.o03b': 'Kael. Who is this man, and why does he only ever bring orders?',

  // Chapter 2 · Truth Under Seal (§5.3).
  's4.line.e01a':
    'Kael was restrained, not humiliated. A Council medic treated him before anyone asked a single question.',
  's4.line.e01b': 'You fought for something you believed. Now look at what you were told to stop.',
  's4.line.e02a':
    'Four groups, each under its own seal, each authenticated today. Nothing here was made for this transfer.',
  's4.line.e02b': 'This last group is the instruction you carried. Read who wrote it, and when.',
  's4.line.sealsa':
    'Ochre: Garran’s invoice and the procurement batch. Teal: Tomas’s formula dispute and the broker trail.',
  's4.line.sealsb':
    'Plum: Xu Lian’s sealed financial and legal records. Slate: Tomas’s instructions to you.',
  's4.line.b01':
    'Long ago, in a greenhouse outside Yunzhou, Tomas and Xu Lian built a life together, and then a family.',
  's4.line.b02':
    'Years later, Tomas took their son and left on an early train. Xu Lian was told a story she trusted.',
  's4.line.b03':
    'The boy grew up in other cities, training alone, carrying a story that was never true.',
  's4.line.e03a':
    'Your father was betrayed, truly. And your whole family was exiled for it, which was unjust.',
  's4.line.e03b':
    'That injustice explains his pain. It does not excuse the fraud, the lies he told you or the violence.',
  's4.line.e04a': 'Your mother kept every record. She never stopped writing to you.',
  's4.line.e04b':
    'Her name is Xu Lian. Whether he ever meets her is a choice that belongs to Kael alone.',

  // Chapter 3 · A Road Chosen Freely (§5.4); the two inserts follow the optional branches.
  's4.line.annex':
    'Ma Jun’s annex group came out with everyone else. In the annex lay a road-guardian training token, worn smooth by many hands.',
  's4.line.record':
    'The convoy recorder came back from the broken road. Its log matches the seals, hour by hour.',
  's4.line.e05a':
    'I will answer for the road. I will not serve my father’s war, and I will not join your village either.',
  's4.line.e05b':
    'Kael set his allegiance aside and chose to stand neutral. Below, Soren and Chen waited at the gate.',
  's4.line.e06a':
    'Before dawn, one more box from the archive: records older than the village’s own histories.',
  's4.line.e06b':
    'They do not agree with what we were taught. Then we begin again, from the records.',

  // The in-stage moment at the facility gate (§5.2).
  's4.line.standsa':
    'Kael, come away. There is nothing left on this road worth hurting anyone for.',
  's4.line.standsb': 'Take the civilians to safety. This confrontation is mine to answer for.',

  'music.stage4.1': 'Records in Transit',
  'music.stage4.2': 'Wheels under Pressure',
  'music.stage4.3': 'Three Who Stand Together',
  'music.stage4.4': 'Kael · Inherited Weight',
  'music.stage4.5': 'Truth under Seal',
  'music.stage4.6': 'A Road Chosen Freely',

  'museum.picture.keyart-s4.name': 'The Weight of Inheritance',
  'museum.picture.s4-o01.name': 'Three Who Stand Between',
  'museum.picture.s4-o03.name': 'The Courier',
  'museum.picture.s4-brief.name': 'The Council Transfer Room',
  'museum.picture.s4-kael-stands.name': 'Kael Stays',
  'museum.picture.s4-e01.name': 'In Custody, with Dignity',
  'museum.picture.s4-b02.name': 'The Separation',
  'museum.picture.s4-e05.name': 'A Road Chosen Freely',
  'museum.picture.s4-e06.name': 'The Record before Dawn',
  'museum.picture.portrait-kael.name': 'Kael Rell, the Independent Road Fighter',
  'museum.picture.portrait-soren.name': 'Soren Beck',
  'museum.picture.portrait-chenyue.name': 'Chen Yue',
  'museum.cinema.stage4.opening.name': 'Stage 4 opening: Three Who Stand Between',
  'museum.cinema.stage4.opening.desc':
    'Kael, Soren and Chen protect strangers on the Changling road, take nothing for it, and receive Tomas’s instructions.',
  'museum.cinema.stage4.truth.name': 'Stage 4: Truth Under Seal',
  'museum.cinema.stage4.truth.desc':
    'Kael in custody, the four authenticated seal groups, three memories, the elder’s distinction and Xu Lian’s records.',
  'museum.cinema.stage4.road.name': 'Stage 4 ending: A Road Chosen Freely',
  'museum.cinema.stage4.road.desc':
    'Kael chooses neutrality at dawn, and an older record opens the road to the reconstruction.',
  'museum.collection.four-seals.name': 'The Four Seals',
  'museum.collection.four-seals.desc':
    'Ochre square, teal circle, plum diamond, slate triangle: the four seals that kept the chain of custody unbroken from the yard to the facility.',
  'museum.collection.road-guardian-token.name': 'Road-Guardian Training Token',
  'museum.collection.road-guardian-token.desc':
    'A round wooden token with three carved paths, found in the service annex. Road guardians trained with it long before anyone remembers.',
  'museum.collection.convoy-recorder.name': 'Convoy Recorder',
  'museum.collection.convoy-recorder.desc':
    'The convoy’s recorder, carried back from the broken road. Its log confirms the route hour by hour.',
  'm31c.tokenComplete':
    'People and Proof Preserved: the token is shown with the recorder’s log that dates it.',
  'm31c.tokenPartial':
    'Complete both optional Stage 4 branches in one run to add the recorder’s log to this exhibit.',

  'dossier.page.broker-trail.name': 'The Broker Trail',
  'dossier.page.broker-trail':
    'Four authenticated seal groups, read side by side. The procurement batch on Garran’s invoice, the money behind Tomas’s formula dispute and the instructions sent to Kael all pass through the same broker. The broker answers to someone else, who is not named anywhere in the records.',
  'dossier.fact.broker-trail':
    'One broker connects Garran’s procurement batch with Tomas’s formula dispute.',
  'dossier.fact.altered-instructions':
    'The instructions Kael received were altered: the convoy carried authenticated originals, not forged papers.',
  'dossier.theory.brokered-histories':
    'Whoever pays the broker has been shaping more than this road: the old histories themselves may have been written to order.',

  // Protect the Chain (§18.1).
  'guide.chain.title': 'Protect the Chain',
  'guide.chain.body':
    'The sealed originals are Secure, Disturbed or Recovered. A marked enemy action can disturb them; hold {action:Interact} to recover and reseal them, and the exit waits until they are back. Wen Shuyi and each group are Protected, then Evacuating, then Cleared once you signal them. The convoy recorder ends Intact, Damaged or Lost.\nTwo branches are optional: No One Left at the Waystation and The Record Survives. Skipping them never blocks the story.\nSoren and Chen have a Resolve floor: they never fall, and they withdraw to protect civilians. A warning marks every attack on a protected group: stop the enemy who makes it. On the bike, Stability breaks on hard hits; block a Bike Pursuer’s charge first. Kael must be captured alive.\nAssisted aids and cheats keep a run’s records apart and make the achievements they name unavailable.',
  'm31c.guideDetail': 'Objective states, branches, rivals, warnings and live capture',
  'm31c.card.escape': 'Break free from a hold: one timed press',

  'm31c.goal.interrupt': 'Stop a marked enemy action before it disturbs the convoy',
  'm31c.goal.escape': 'Break free from a hold: one {action:Guard} inside the window',
  'm31c.goal.breaker': 'Break a combo: {action:Guard}+{action:Ultimate} while being hit',
  'm31c.kaelLabLocked': 'Opens after your first clear of Stage 4',

  'm31c.aid.hostConsent': 'Changing an aid clears both players’ readiness.',
  'm31c.aid.guestConsent': 'The host chooses the aids. Being ready means you agree to them.',
};

const ZH: Catalog = {
  'speaker.kael': '凯尔·雷尔',
  'speaker.soren': '索伦·贝克',
  'speaker.chenyue': '陈悦',
  'speaker.wenshuyi': '温书仪',
  'speaker.courier': '信使',

  'm22.chapter.opening': '挡在中间的三人',
  'm22.chapter.truth': '封存的真相',
  'm22.chapter.road': '自由选择的路',
  'm22.chapter.final-approach': '最后的通道',

  's4.line.o01a': '长岭路一处偏僻的弯道上，三名武者挡在陌生人和举起的棍棒之间。',
  's4.line.o01b': '走吧。这些人的东西，轮不到你们来拿。',
  's4.line.o02a': '别动。只是扭伤，没有更糟。天黑前你就能上路。',
  's4.line.o02b': '劫匪在尘土里丢下一只钱袋。凯尔没有捡。他们是来保护人的，不是来收钱的。',
  's4.line.o03a': '你父亲让我带来的。议会正在转运针对雷尔家的伪造文件，绝不能让它们送到设施。',
  's4.line.o03b': '凯尔，这人是谁？为什么他每次来都只带命令？',

  's4.line.e01a': '凯尔被制服，但没有受辱。在任何人发问之前，议会医护先为他做了治疗。',
  's4.line.e01b': '你为自己相信的东西而战。现在，看看你被要求拦下的是什么。',
  's4.line.e02a': '四组材料，各有封签，今天都已核验。这里没有一样是为这次转运而伪造的。',
  's4.line.e02b': '最后这一组，是你带着的那份指示。看看是谁写的，又是什么时候写的。',
  's4.line.sealsa': '赭色：加兰的发票与采购批次。青色：托马斯的药方纠纷与中间人线索。',
  's4.line.sealsb': '梅紫：许莲封存的财务与法律记录。石板灰：托马斯给你的指示。',
  's4.line.b01': '很久以前，在云州城外的温室里，托马斯和许莲一起建立了生活，后来有了一个家。',
  's4.line.b02': '多年后，托马斯带着儿子搭上一班早车离开。许莲听到的，是一个她信以为真的说法。',
  's4.line.b03': '男孩在别的城市长大，独自训练，背负着一个从来不是真相的故事。',
  's4.line.e03a': '你父亲确实遭到了背叛。而你们全家因此被流放，这是不公的。',
  's4.line.e03b': '那份不公解释了他的痛苦，却不能为欺诈、他对你说的谎和暴力开脱。',
  's4.line.e04a': '你母亲保存了每一份记录。她从未停止给你写信。',
  's4.line.e04b': '她的名字叫许莲。是否去见她，只由凯尔自己选择。',

  's4.line.annex': '马骏的附楼众人和大家一起撤了出来。附楼里有一枚护路训练牌，被许多双手磨得光滑。',
  's4.line.record': '车队记录仪从断路上被带了回来，它的日志与封签一小时一小时地对应。',
  's4.line.e05a': '这条路上的事，我来承担。我不会再为父亲的战争效力，也不会加入你们的村子。',
  's4.line.e05b': '凯尔放下了效忠，选择保持中立。楼下，索伦和陈悦在门口等着。',
  's4.line.e06a': '天亮之前，档案里又送来一只箱子：里面的记录比村子自己的史书还要古老。',
  's4.line.e06b': '它们与我们所学的不一致。那就从这些记录开始，重新来过。',

  's4.line.standsa': '凯尔，走吧。这条路上已经没有什么值得让人受伤了。',
  's4.line.standsb': '把平民送到安全的地方。这场对峙，由我来承担。',

  'music.stage4.1': '运送中的记录',
  'music.stage4.2': '压力下的车轮',
  'music.stage4.3': '三人并肩',
  'music.stage4.4': '凯尔·传承之重',
  'music.stage4.5': '封存的真相',
  'music.stage4.6': '自由选择的路',

  'museum.picture.keyart-s4.name': '传承之重',
  'museum.picture.s4-o01.name': '挡在中间的三人',
  'museum.picture.s4-o03.name': '信使',
  'museum.picture.s4-brief.name': '议会转运室',
  'museum.picture.s4-kael-stands.name': '凯尔留下',
  'museum.picture.s4-e01.name': '有尊严的羁押',
  'museum.picture.s4-b02.name': '分离',
  'museum.picture.s4-e05.name': '自由选择的路',
  'museum.picture.s4-e06.name': '黎明前的记录',
  'museum.picture.portrait-kael.name': '凯尔·雷尔，独行的路上武者',
  'museum.picture.portrait-soren.name': '索伦·贝克',
  'museum.picture.portrait-chenyue.name': '陈悦',
  'museum.cinema.stage4.opening.name': '第四关开场：挡在中间的三人',
  'museum.cinema.stage4.opening.desc':
    '凯尔、索伦和陈悦在长岭路上保护陌生人，分文不取，随后收到了托马斯的指示。',
  'museum.cinema.stage4.truth.name': '第四关：封存的真相',
  'museum.cinema.stage4.truth.desc':
    '被羁押的凯尔、四组经核验的封签材料、三段回忆、长老的区分，以及许莲的记录。',
  'museum.cinema.stage4.road.name': '第四关结局：自由选择的路',
  'museum.cinema.stage4.road.desc': '凯尔在黎明时选择中立，一份更古老的记录为重建打开了道路。',
  'museum.collection.four-seals.name': '四枚封签',
  'museum.collection.four-seals.desc':
    '赭色方形、青色圆形、梅紫菱形、石板灰三角：从转运场到证据设施，这四枚封签让证据链完整无损。',
  'museum.collection.road-guardian-token.name': '护路训练牌',
  'museum.collection.road-guardian-token.desc':
    '一枚刻着三条路的圆形木牌，在服务附楼里找到。早在人们记得之前，护路人就用它来训练。',
  'museum.collection.convoy-recorder.name': '车队记录仪',
  'museum.collection.convoy-recorder.desc':
    '从断路上带回的车队记录仪。它的日志一小时一小时地证实了路线。',
  'm31c.tokenComplete': '人证物证皆保全：训练牌与为它断代的记录仪日志一同展出。',
  'm31c.tokenPartial': '在同一局中完成第四关的两条可选支线，即可把记录仪日志加入这件展品。',

  'dossier.page.broker-trail.name': '中间人线索',
  'dossier.page.broker-trail':
    '四组经核验的封签材料并排阅读。加兰发票上的采购批次、托马斯药方纠纷背后的资金，以及发给凯尔的指示，都经过同一个中间人。这个中间人听命于另一个人，而记录中任何地方都没有写出此人的名字。',
  'dossier.fact.broker-trail': '同一个中间人把加兰的采购批次与托马斯的药方纠纷连在一起。',
  'dossier.fact.altered-instructions':
    '凯尔收到的指示被篡改过：车队运送的是经核验的原件，而不是伪造文件。',
  'dossier.theory.brokered-histories':
    '向中间人付钱的人，影响的不只是这条路：那些古老的史书本身，也可能是照着订单写成的。',

  'guide.chain.title': '守护证据链',
  'guide.chain.body':
    '封存原件的状态为安全、受扰或已追回。被标记的敌方行动会扰动原件；按住 {action:Interact} 把它追回并重新封存，出口会等到它回来。温书仪和每组人员在你发出信号后，会从受保护变为疏散中，再变为已撤离。车队记录仪最终为完好、受损或遗失。\n两条支线可自由选择：驿站不留一人、记录留存。跳过它们绝不会阻断故事。\n索伦和陈悦的意志有底线：他们不会倒下，并会为保护平民而撤离。每一次针对受保护人员的攻击都有预警：阻止发动它的敌人。骑摩托时，重击会打破稳定度；先防住摩托追骑的冲刺。凯尔必须被活捉。\n辅助选项和秘籍会让本局纪录单独保存，并使其对应的成就无法获得。',
  'm31c.guideDetail': '目标状态、支线、对手、预警与活捉',
  'm31c.card.escape': '挣脱擒抱：看准时机按一次',

  'm31c.goal.interrupt': '在被标记的敌方行动扰动车队之前阻止它',
  'm31c.goal.escape': '挣脱擒抱：在时间窗口内按一次 {action:Guard}',
  'm31c.goal.breaker': '连招破解：被击中时按 {action:Guard}+{action:Ultimate}',
  'm31c.kaelLabLocked': '首次通关第四关后开放',

  'm31c.aid.hostConsent': '更改辅助选项会清除双方的准备状态。',
  'm31c.aid.guestConsent': '辅助选项由主机选择。准备就绪即表示你同意这些选项。',

  'store.wardrobe.mountain.road-convoy-guardian.name': '护路护队装',
  'store.wardrobe.river.road-convoy-guardian.name': '护路护队装',
  'store.wardrobe.wind.road-convoy-guardian.name': '护路护队装',
  'store.wardrobe.fire.road-convoy-guardian.name': '护路护队装',
  'store.wardrobe.mountain.travelers-homecoming.name': '行人归乡装',
  'store.wardrobe.river.travelers-homecoming.name': '行人归乡装',
  'store.wardrobe.wind.travelers-homecoming.name': '行人归乡装',
  'store.wardrobe.fire.travelers-homecoming.name': '行人归乡装',
  'academy.stage4.name': '第四关学院',
  'academy.stage4.convoy-interruption.name': '拦截车队干扰',
  'academy.stage4.road-control.name': '道路操控',
  'academy.stage4.break-the-hold.name': '挣脱擒锁',
  'academy.kael-matchup.name': '凯尔对战实验室',
  'academy.kael-matchup.pursuit.name': '步步紧逼：先防，再反击',
  'academy.kael-matchup.chain.name': '连锁控制：擒抱防御',
  'academy.kael-matchup.resolve.name': '负重之志：精准格挡与连招破解',
};

const DE: Catalog = {
  'speaker.kael': 'Kael Rell',
  'speaker.soren': 'Soren Beck',
  'speaker.chenyue': 'Chen Yue',
  'speaker.wenshuyi': 'Wen Shuyi',
  'speaker.courier': 'Bote',

  'm22.chapter.opening': 'Drei, die dazwischenstehen',
  'm22.chapter.truth': 'Die versiegelte Wahrheit',
  'm22.chapter.road': 'Ein frei gewählter Weg',
  'm22.chapter.final-approach': 'Die letzte Zufahrt',

  's4.line.o01a':
    'An einer einsamen Kurve der Changling-Straße stellten sich drei Kämpfer zwischen Fremde und die Knüppel, die gegen sie erhoben waren.',
  's4.line.o01b': 'Geht. Diesen Leuten nehmt ihr nichts.',
  's4.line.o02a':
    'Halt still. Nur verstaucht, nicht schlimmer. Bis zur Dämmerung bist du wieder unterwegs.',
  's4.line.o02b':
    'Die Banditen ließen einen Beutel im Staub liegen. Kael hob ihn nicht auf. Sie waren gekommen, um zu schützen, nicht um bezahlt zu werden.',
  's4.line.o03a':
    'Von deinem Vater. Der Rat bringt gefälschte Papiere gegen den Namen Rell auf den Weg. Sie dürfen die Beweisstelle nicht erreichen.',
  's4.line.o03b': 'Kael. Wer ist dieser Mann, und warum bringt er immer nur Befehle?',

  's4.line.e01a':
    'Kael wurde festgehalten, nicht gedemütigt. Ein Sanitäter des Rats versorgte ihn, bevor ihm jemand eine einzige Frage stellte.',
  's4.line.e01b':
    'Du hast für etwas gekämpft, woran du geglaubt hast. Sieh dir jetzt an, was du aufhalten solltest.',
  's4.line.e02a':
    'Vier Gruppen, jede unter ihrem eigenen Siegel, jede heute beglaubigt. Nichts davon wurde für diesen Transport angefertigt.',
  's4.line.e02b':
    'Diese letzte Gruppe ist die Anweisung, die du getragen hast. Lies, wer sie schrieb und wann.',
  's4.line.sealsa':
    'Ocker: Garrans Rechnung und die Beschaffungscharge. Petrol: Tomas’ Streit um die Formel und die Spur des Vermittlers.',
  's4.line.sealsb':
    'Pflaume: Xu Lians versiegelte Finanz- und Rechtsunterlagen. Schiefer: Tomas’ Anweisungen an dich.',
  's4.line.b01':
    'Vor langer Zeit, in einem Gewächshaus vor Yunzhou, bauten Tomas und Xu Lian sich ein gemeinsames Leben auf und dann eine Familie.',
  's4.line.b02':
    'Jahre später nahm Tomas ihren Sohn und fuhr mit einem frühen Zug davon. Xu Lian erzählte man eine Geschichte, der sie vertraute.',
  's4.line.b03':
    'Der Junge wuchs in anderen Städten auf, trainierte allein und trug eine Geschichte mit sich, die nie wahr war.',
  's4.line.e03a':
    'Dein Vater wurde verraten, wirklich. Und deine ganze Familie wurde dafür verbannt, und das war ungerecht.',
  's4.line.e03b':
    'Dieses Unrecht erklärt seinen Schmerz. Es entschuldigt nicht den Betrug, die Lügen, die er dir erzählt hat, und nicht die Gewalt.',
  's4.line.e04a':
    'Deine Mutter hat jede Unterlage aufbewahrt. Sie hat nie aufgehört, dir zu schreiben.',
  's4.line.e04b': 'Ihr Name ist Xu Lian. Ob er ihr je begegnet, entscheidet allein Kael.',

  's4.line.annex':
    'Ma Juns Gruppe aus dem Nebengebäude kam mit allen anderen heraus. Im Nebengebäude lag eine Trainingsmarke der Wegwächter, von vielen Händen glatt gerieben.',
  's4.line.record':
    'Die Geleitaufzeichnung kam von der zerbrochenen Straße zurück. Ihr Protokoll stimmt Stunde für Stunde mit den Siegeln überein.',
  's4.line.e05a':
    'Für die Straße stehe ich ein. Ich diene nicht dem Krieg meines Vaters, und ich schließe mich auch eurem Dorf nicht an.',
  's4.line.e05b':
    'Kael legte seine Treue ab und entschied sich für Neutralität. Unten warteten Soren und Chen am Tor.',
  's4.line.e06a':
    'Vor Tagesanbruch noch eine Kiste aus dem Archiv: Unterlagen, älter als die Chroniken des Dorfes selbst.',
  's4.line.e06b':
    'Sie stimmen nicht mit dem überein, was man uns gelehrt hat. Dann fangen wir neu an, bei den Unterlagen.',

  's4.line.standsa':
    'Kael, komm weg. Auf dieser Straße ist nichts mehr, wofür jemand verletzt werden sollte.',
  's4.line.standsb': 'Bringt die Zivilisten in Sicherheit. Für diese Konfrontation stehe ich ein.',

  'music.stage4.1': 'Unterlagen unterwegs',
  'music.stage4.2': 'Räder unter Druck',
  'music.stage4.3': 'Drei, die zusammenstehen',
  'music.stage4.4': 'Kael · Ererbte Last',
  'music.stage4.5': 'Die versiegelte Wahrheit',
  'music.stage4.6': 'Ein frei gewählter Weg',

  'museum.picture.keyart-s4.name': 'Die Last des Erbes',
  'museum.picture.s4-o01.name': 'Drei, die dazwischenstehen',
  'museum.picture.s4-o03.name': 'Der Bote',
  'museum.picture.s4-brief.name': 'Der Übergaberaum des Rats',
  'museum.picture.s4-kael-stands.name': 'Kael bleibt',
  'museum.picture.s4-e01.name': 'In Gewahrsam, mit Würde',
  'museum.picture.s4-b02.name': 'Die Trennung',
  'museum.picture.s4-e05.name': 'Ein frei gewählter Weg',
  'museum.picture.s4-e06.name': 'Die Aufzeichnung vor dem Morgengrauen',
  'museum.picture.portrait-kael.name': 'Kael Rell, der unabhängige Straßenkämpfer',
  'museum.picture.portrait-soren.name': 'Soren Beck',
  'museum.picture.portrait-chenyue.name': 'Chen Yue',
  'museum.cinema.stage4.opening.name': 'Eröffnung von Stufe 4: Drei, die dazwischenstehen',
  'museum.cinema.stage4.opening.desc':
    'Kael, Soren und Chen schützen Fremde auf der Changling-Straße, nehmen nichts dafür und erhalten Tomas’ Anweisungen.',
  'museum.cinema.stage4.truth.name': 'Stufe 4: Die versiegelte Wahrheit',
  'museum.cinema.stage4.truth.desc':
    'Kael in Gewahrsam, die vier beglaubigten Siegelgruppen, drei Erinnerungen, die Unterscheidung des Ältesten und Xu Lians Unterlagen.',
  'museum.cinema.stage4.road.name': 'Ende von Stufe 4: Ein frei gewählter Weg',
  'museum.cinema.stage4.road.desc':
    'Kael wählt im Morgengrauen die Neutralität, und eine ältere Aufzeichnung öffnet den Weg zur Rekonstruktion.',
  'museum.collection.four-seals.name': 'Die vier Siegel',
  'museum.collection.four-seals.desc':
    'Ockerfarbenes Quadrat, petrolfarbener Kreis, pflaumenfarbene Raute, schiefergraues Dreieck: die vier Siegel, die die Beweiskette vom Hof bis zur Beweisstelle lückenlos hielten.',
  'museum.collection.road-guardian-token.name': 'Trainingsmarke der Wegwächter',
  'museum.collection.road-guardian-token.desc':
    'Eine runde Holzmarke mit drei eingeschnitzten Wegen, gefunden im Nebengebäude. Wegwächter trainierten damit, lange bevor sich jemand erinnert.',
  'museum.collection.convoy-recorder.name': 'Geleitaufzeichnung',
  'museum.collection.convoy-recorder.desc':
    'Das Aufzeichnungsgerät des Geleits, von der zerbrochenen Straße zurückgebracht. Sein Protokoll bestätigt die Route Stunde für Stunde.',
  'm31c.tokenComplete':
    'Menschen und Beweise bewahrt: Die Marke wird mit dem Protokoll der Aufzeichnung gezeigt, das sie datiert.',
  'm31c.tokenPartial':
    'Schließt beide optionalen Abzweigungen von Stufe 4 in einem Durchgang ab, um dieser Ausstellung das Protokoll der Aufzeichnung hinzuzufügen.',

  'dossier.page.broker-trail.name': 'Die Spur des Vermittlers',
  'dossier.page.broker-trail':
    'Vier beglaubigte Siegelgruppen, nebeneinander gelesen. Die Beschaffungscharge auf Garrans Rechnung, das Geld hinter Tomas’ Streit um die Formel und die Anweisungen an Kael laufen alle über denselben Vermittler. Der Vermittler antwortet jemand anderem, dessen Name nirgends in den Unterlagen steht.',
  'dossier.fact.broker-trail':
    'Ein Vermittler verbindet Garrans Beschaffungscharge mit Tomas’ Streit um die Formel.',
  'dossier.fact.altered-instructions':
    'Kaels Anweisungen waren verfälscht: Das Geleit trug beglaubigte Originale, keine gefälschten Papiere.',
  'dossier.theory.brokered-histories':
    'Wer den Vermittler bezahlt, hat mehr als diese Straße geformt: Vielleicht wurden schon die alten Chroniken auf Bestellung geschrieben.',

  'guide.chain.title': 'Schützt die Beweiskette',
  'guide.chain.body':
    'Die versiegelten Originale sind Gesichert, Gestört oder Zurückgewonnen. Eine markierte feindliche Handlung kann sie stören; haltet {action:Interact}, um sie zurückzuholen und neu zu versiegeln, und der Ausgang wartet, bis sie zurück sind. Wen Shuyi und jede Gruppe sind Geschützt, dann In Evakuierung, dann In Sicherheit, sobald ihr ihnen ein Zeichen gebt. Die Geleitaufzeichnung endet Intakt, Beschädigt oder Verloren.\nZwei Abzweigungen sind optional: Niemand bleibt an der Raststation und Die Aufzeichnung bleibt erhalten. Wer sie auslässt, blockiert nie die Geschichte.\nSoren und Chen haben eine Untergrenze der Entschlossenheit: Sie fallen nie und ziehen sich zurück, um Zivilisten zu schützen. Eine Warnung kündigt jeden Angriff auf eine geschützte Gruppe an: haltet den Gegner auf, der ihn ausführt. Auf dem Motorrad bricht die Stabilität bei harten Treffern; blockt zuerst die Durchfahrt eines Motorradverfolgers. Kael muss lebend gefasst werden.\nHilfen und Geheimcodes halten die Rekorde eines Durchgangs getrennt und machen die genannten Erfolge unerreichbar.',
  'm31c.guideDetail': 'Zielzustände, Abzweigungen, Rivalen, Warnungen und lebende Festnahme',
  'm31c.card.escape': 'Griff lösen: ein gezielter Druck',

  'm31c.goal.interrupt':
    'Haltet eine markierte feindliche Handlung auf, bevor sie das Geleit stört',
  'm31c.goal.escape': 'Löst einen Griff: einmal {action:Guard} im Zeitfenster',
  'm31c.goal.breaker':
    'Combo-Brecher: {action:Guard}+{action:Ultimate}, während ihr getroffen werdet',
  'm31c.kaelLabLocked': 'Öffnet sich nach eurem ersten Abschluss von Stufe 4',

  'm31c.aid.hostConsent': 'Wer eine Hilfe ändert, setzt die Bereitschaft beider Spieler zurück.',
  'm31c.aid.guestConsent': 'Der Host wählt die Hilfen. Wer bereit ist, stimmt ihnen zu.',

  'store.wardrobe.mountain.road-convoy-guardian.name': 'Wächteroutfit für Straße und Geleit',
  'store.wardrobe.river.road-convoy-guardian.name': 'Wächteroutfit für Straße und Geleit',
  'store.wardrobe.wind.road-convoy-guardian.name': 'Wächteroutfit für Straße und Geleit',
  'store.wardrobe.fire.road-convoy-guardian.name': 'Wächteroutfit für Straße und Geleit',
  'store.wardrobe.mountain.travelers-homecoming.name': 'Heimkehrkleidung der Reisenden',
  'store.wardrobe.river.travelers-homecoming.name': 'Heimkehrkleidung der Reisenden',
  'store.wardrobe.wind.travelers-homecoming.name': 'Heimkehrkleidung der Reisenden',
  'store.wardrobe.fire.travelers-homecoming.name': 'Heimkehrkleidung der Reisenden',
  'academy.stage4.name': 'Akademie von Stufe 4',
  'academy.stage4.convoy-interruption.name': 'Störungen am Geleit',
  'academy.stage4.road-control.name': 'Kontrolle auf der Straße',
  'academy.stage4.break-the-hold.name': 'Den Griff lösen',
  'academy.kael-matchup.name': 'Kael-Duelllabor',
  'academy.kael-matchup.pursuit.name': 'Gemessene Verfolgung: blocken, dann bestrafen',
  'academy.kael-matchup.chain.name': 'Kettenkontrolle: Griffabwehr',
  'academy.kael-matchup.resolve.name':
    'Belastete Entschlossenheit: Exakter Block und Combo-Brecher',
};

export const M31C_ZH: Catalog = ZH;
export const M31C_DE: Catalog = DE;
