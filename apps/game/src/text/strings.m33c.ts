import type { Catalog } from '@ffp/platform';

/**
 * M33c *No Escape at Reedwater*, finished: the notice that Lin Lan's unlock opens her modes,
 * the score's titles (Museum Music Hall), the five stinger captions, and the Wi-Fi line for a
 * Curated Mission. Lin's mounted move names are M33a's (strings.m33.ts). German keeps the
 * Latin names of people (§34 RW-8).
 */
export const M33C_EN = {
  'm33c.heroModes':
    '{name} can now be picked in Academy Free Practice, every Curated Mission, every Mission Remix you have opened, and over local Wi-Fi in those missions. Story Mode keeps its own heroes.',
  // The score (§34.6).
  'music.reedwater.1': 'Reedwater Before the Bell',
  'music.reedwater.2': 'Close the Crossing',
  'music.reedwater.3': 'Cassian · The Tollmaster’s Last Run',
  'music.reedwater.4': 'Passage Restored',
  // Stinger captions (§23: every meaningful sound has a caption).
  'm33c.caption.disabled': 'Getaway route closed',
  'm33c.caption.used': 'Getaway route used',
  'm33c.caption.cleared': 'Civilians safe',
  'm33c.caption.custody': 'Custody documented',
  'm33c.caption.gate': 'Gate stopped',
  // Wi-Fi (§27).
  'm33c.net.mission':
    'Curated Mission: each player picks from the heroes their own profile has opened.',
} as const;

export const M33C_ZH: Catalog = {
  'm33c.heroModes':
    '{name}现在可以在学院自由练习、所有精选任务、你已开启的所有任务混编以及这些任务的本地 Wi-Fi 合作中选择。故事模式保持原有英雄。',
  'music.reedwater.1': '钟声之前的芦水',
  'music.reedwater.2': '封锁渡口',
  'music.reedwater.3': '卡西安 · 收费人的最后一程',
  'music.reedwater.4': '通行恢复',
  'm33c.caption.disabled': '逃跑路线已封锁',
  'm33c.caption.used': '逃跑路线被使用',
  'm33c.caption.cleared': '平民已安全',
  'm33c.caption.custody': '羁押已记录',
  'm33c.caption.gate': '闸门已阻止',
  'm33c.net.mission': '精选任务：每位玩家从自己存档已开启的英雄中选择。',
};

export const M33C_DE: Catalog = {
  'm33c.heroModes':
    '{name} ist jetzt wählbar im freien Training der Akademie, in jeder kuratierten Mission, in jedem geöffneten Missions-Remix und im lokalen WLAN in diesen Missionen. Der Story-Modus behält seine eigenen Helden.',
  'music.reedwater.1': 'Schilfwasser vor der Glocke',
  'music.reedwater.2': 'Die Überfahrt schließen',
  'music.reedwater.3': 'Cassian · Die letzte Fahrt des Zollmeisters',
  'music.reedwater.4': 'Überfahrt wiederhergestellt',
  'm33c.caption.disabled': 'Fluchtweg geschlossen',
  'm33c.caption.used': 'Fluchtweg benutzt',
  'm33c.caption.cleared': 'Zivilisten in Sicherheit',
  'm33c.caption.custody': 'Gewahrsam dokumentiert',
  'm33c.caption.gate': 'Tor gestoppt',
  'm33c.net.mission':
    'Kuratierte Mission: Jede Person wählt aus den Helden, die ihr eigenes Profil geöffnet hat.',
};
