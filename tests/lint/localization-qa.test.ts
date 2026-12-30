import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M14 localization QA: text that is probably still untranslated. A Chinese string without
 * a single Chinese character, or a German string identical to a multi-word English one,
 * is reported unless it is a name or a code that stays the same in every language.
 */
const base = baseCatalog();

/** Keys whose text is the same in every language (names, codes, units, version strings). */
const SAME_EVERYWHERE = [
  /^hero\.\w+\.name$/, // German keeps the founders' English names (decision log)
  /^music\./, // cue titles stay English until the score is localized
  /^system\.via\./,
  /^cheat\.code\./,
  /^title\./,
  /^(enemy\.marek|m19\.tomas)\.name$/, // M19: people's names (Marek Vane, Tomas Rell)
  /^enemy\.garran\.name$/, // M27: Garran Voss
  /^speaker\.(wind|fire|tomas)$/, // M22: the same names as speakers
  /^museum\.picture\.portrait-tomas\.name$/,
  /^m22\.voice\.(en|zh-CN|de)$/, // M22: each voice language is named in its own language
  /^m26\.cast\./, // M26: the Chronicles' people's names (Liang Zhen, Chen Yue)
  /^speaker\.(garran|renxia|luofen|mountain|river)$/, // M28: people and hero names as speakers
  /^m25\.unit\.(gao-wen|tao-min|an-bo|ren-xia|wei-shan)$/, // M28: the rescued people's names
  /^m21\.whatsNew\.garran\.title$/, // M28: Garran Voss
  /^speaker\.(gaowen|luya)$/, // M30: Gao Wen and Dr. Lu Ya as speakers
  /^enemy\.mara\.name$/, // M30: Mara Venn
  /^enemy\.(soren|chenyue|kael)\.name$/, // M31a: Soren Beck, Chen Yue and Kael Rell
  /^speaker\.(kael|soren|chenyue|wenshuyi)$/, // M31c: the Stage 4 people as speakers
  /^museum\.picture\.portrait-(soren|chenyue)\.name$/, // M31c: Soren Beck, Chen Yue
  /^hero\.(young-sheng-guo|liang-zhen)\.name$/, // M32a: Sheng Guo and Liang Zhen (§19)
  /^enemy\.(rovan|qiao)\.name$/, // M32a: Rovan Kest and Qiao Lan
  /^speaker\.(young-sheng-guo|liang-zhen|oren|zhaoheng|chenwei|rovan|suyan)$/, // M32c: Stage 5 people
  /^m32c\.chron\.rovan\.name$/, // M32c: Rovan Kest
  // M33a: German keeps the Latin names of the Reedwater people (spec §34 RW-8).
  /^hero\.lin-lan\.name$/,
  /^enemy\.(cassian|relaylt|winchlt|bikecpt)\.name$/,
  /^enemy\.rw-(gufen|taoyu|makun|luqing|heping|peng|ada)\.name$/,
  /^arena\.lab-m33-(ivo|hu|nadia)\.name$/,
  // M33b: the same people as speakers and in the custody results line.
  /^speaker\.(lin-lan|ruanqiu|cassian|pengshou)$/,
  /^m33b\.target\.(relaylt|winchlt|bikecpt|cassian)$/,
  // M34a: German keeps the Chinese names of the Medicine Road people in pinyin (§32.4).
  /^speaker\.(suwanqing|baijing|shaomei|denghao|luojian|fangguangming)$/,
  /^enemy\.luo-jian\.name$/,
  /^enemy\.(luojian|mr-denghao)\.name$/, // M34c: the kits of the same people
  /^academy\.package\.lin-lan$/, // M35a: the Lin Lan package tag is her name
  // M36a: Hollis Brandt and the Stage 6 people in pinyin (§35.3).
  /^speaker\.(brandt|tangruoxi|yaobin)$/,
  /^enemy\.brandt\.name$/,
  // M37a: Ivo Serrin and the Vanishing Survey people in pinyin (§34.5).
  /^speaker\.(vs-wenshuyi|panyue|ivo)$/,
  /^vs\.(boss\.ivo|place\.cuiling)$/,
  // M37c: Ivo's kit and Pan Yue's label over her.
  /^enemy\.ivo\.name$/,
  /^m37c\.pan$/,
  // M38a: the founders and the Road Between people in pinyin (spec §14).
  /^speaker\.(chen-yue|malihua|yaoshun|renqiao)$/,
  /^hero\.chen-yue\.name$/,
  /^rb\.(boss\.renqiao|group\.wen-jia|group\.lu-family)$/,
  // M38c: Ren Qiao and Chen Yue at her check, in pinyin.
  /^enemy\.(renqiao|rb-chen)\.name$/,
  // M39a: the Stage 7 people in pinyin (spec §25.3).
  /^speaker\.(xulian|shengguo)$/,
  /^s7\.(person\.[a-z]+|boss\.silas)$/,
  /^m39c\.forum\.kong$/, // M39c: Kong Rui's name over him
  // M39d: Silas's kit and the steering circle's dossier names (German and English alike).
  /^enemy\.silas\.name$/,
  /^(arena\.s7-silas-kern|stage\.stage7\.beat\.silas-kern)\.name$/, // M39e: his room
  /^m39d\.dossier\.[a-z]+\.named$/,
  // M40a: the Stage 8 people in pinyin and Rhea Calder (spec §27.3).
  /^speaker\.(baishulan|rhea)$/,
  /^m40c\.damon\.name$/, // M40c: Damon Kess over him
  /^(m40e\.han\.name|enemy\.rhea\.name)$/, // M40e: Han Weiming over him, Rhea's kit
  // M40f: the three leaders on the Intervention Report and Rhea's room.
  /^m40f\.leader\.(damon|rhea|han)$/,
  /^(arena\.s8-rhea-calder|stage\.stage8\.beat\.rhea-calder)\.name$/,
];

/** Words that may stand alone in Chinese or German text (names of formats and products). */
const NEUTRAL =
  /^[\s\d%:·.,()+\-–/×]*(WebGL|WebM|MP4|Canvas 2D|Wi-Fi|LAN|Chrome|Edge|Firefox|Safari|Lab|OK|S|A|B|C|D)?[\s\d%:·.,()+\-–/×]*$/;

const exempt = (key: string) => SAME_EVERYWHERE.some((re) => re.test(key));
const tokenless = (s: string) => s.replace(/\{[^}]*\}/g, '').trim();
const words = (s: string) =>
  tokenless(s)
    .split(/\s+/)
    .filter((w) => /[A-Za-z]{2,}/.test(w)).length;

test('no Chinese text is left in English', () => {
  const zh = CATALOGS['zh-CN']!;
  const suspects = Object.entries(zh).filter(([key, s]) => {
    const en = base[key];
    if (!en || exempt(key)) return false;
    const t = tokenless(s);
    return t !== '' && !/[㐀-鿿]/.test(t) && !NEUTRAL.test(t) && words(en) >= 1;
  });
  expect(suspects.map(([k, s]) => `${k}: ${s}`)).toEqual([]);
});

test('no German text is a copy of a multi-word English text', () => {
  const de = CATALOGS.de!;
  const suspects = Object.entries(de).filter(([key, s]) => {
    const en = base[key];
    return !!en && !exempt(key) && s === en && words(en) >= 2 && !NEUTRAL.test(tokenless(s));
  });
  expect(suspects.map(([k, s]) => `${k}: ${s}`)).toEqual([]);
});
