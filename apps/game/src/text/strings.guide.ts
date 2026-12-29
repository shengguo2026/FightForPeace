/**
 * Playtest M40d (Guo 2026-12-29: "add the guide to the previous stages"): the next-step guide
 * line of Stages 1 to 6, one text per `GuideStep` (packages/sim/src/stage/guide.ts), shown under
 * the room title like the Stage 7 and Stage 8 guides (lesson AZ5). `{n}` is how many are left.
 */
export const GUIDE_EN = {
  'guide.next.1': 'Next: hold Grab beside the bound worker to free them ({n} left)',
  'guide.next.2': 'Next: hold Grab beside the captive to free them ({n} left)',
  'guide.next.3': 'Next: hold Grab at the evidence case to collect it',
  'guide.next.4': 'Next: hold Grab at the disturbed case to recover it',
  'guide.next.5': 'Next: hold Grab at the evidence again to seal it',
  'guide.next.6': 'Next: use Grab beside the kneeling target to restrain them',
  'guide.next.7': 'Next: stop the courier until he gives up',
  'guide.next.8': 'Next: stop the attackers ({n} left)',
  'guide.next.9': 'Next: keep the corridors clear while the people cross ({n} left)',
  'guide.next.10': 'Next: protect the restrained target until the Council officer takes over',
  'guide.next.11': 'Next: wait while the loads are recovered',
  'guide.next.12': 'Next: move on',
  'guide.next.13': 'Next: hold Grab at the marked spot to secure the evidence',
  'guide.next.14': 'Next: hold Grab at the marked clue to inspect it (optional), or move on',
  'guide.next.15': 'Next: walk to the exit',
  'guide.next.16': 'Next: walk to the exit and stay there to leave the side task behind',
} as const;

export const GUIDE_ZH: Record<keyof typeof GUIDE_EN, string> = {
  'guide.next.1': '下一步：在被捆的工人身旁按住擒拿键，解救他们（还剩 {n} 人）',
  'guide.next.2': '下一步：在被扣押者身旁按住擒拿键，解救他们（还剩 {n} 人）',
  'guide.next.3': '下一步：在证物箱处按住擒拿键，收取证物',
  'guide.next.4': '下一步：在被动过的证物箱处按住擒拿键，将其找回',
  'guide.next.5': '下一步：再次在证物处按住擒拿键，将其封存',
  'guide.next.6': '下一步：在跪地的目标身旁按擒拿键，将其约束',
  'guide.next.7': '下一步：制止信使，直到他放弃抵抗',
  'guide.next.8': '下一步：制止来袭者（还剩 {n} 人）',
  'guide.next.9': '下一步：在人们通过时保持通道畅通（还剩 {n} 条）',
  'guide.next.10': '下一步：保护被约束的目标，直到议会官员接手',
  'guide.next.11': '下一步：等待货物被追回',
  'guide.next.12': '下一步：继续前进',
  'guide.next.13': '下一步：在标记处按住擒拿键，保全证据',
  'guide.next.14': '下一步：在标记的线索处按住擒拿键查看（可选），或继续前进',
  'guide.next.15': '下一步：走到出口',
  'guide.next.16': '下一步：走到出口并停留，放弃这项支线任务',
};

export const GUIDE_DE: Record<keyof typeof GUIDE_EN, string> = {
  'guide.next.1':
    'Weiter: neben dem gefesselten Arbeiter Packen halten, um ihn zu befreien (noch {n})',
  'guide.next.2':
    'Weiter: neben der gefangenen Person Packen halten, um sie zu befreien (noch {n})',
  'guide.next.3': 'Weiter: am Beweiskoffer Packen halten, um ihn einzusammeln',
  'guide.next.4': 'Weiter: am gestörten Koffer Packen halten, um ihn zurückzuholen',
  'guide.next.5': 'Weiter: noch einmal am Beweisstück Packen halten, um es zu versiegeln',
  'guide.next.6': 'Weiter: neben der knienden Zielperson Packen drücken, um sie zu sichern',
  'guide.next.7': 'Weiter: den Kurier stoppen, bis er aufgibt',
  'guide.next.8': 'Weiter: die Angreifer stoppen (noch {n})',
  'guide.next.9': 'Weiter: die Korridore freihalten, während die Menschen hinübergehen (noch {n})',
  'guide.next.10': 'Weiter: die gesicherte Zielperson schützen, bis der Ratsbeamte übernimmt',
  'guide.next.11': 'Weiter: warten, bis die Ladung zurückgeholt ist',
  'guide.next.12': 'Weiter: weitergehen',
  'guide.next.13': 'Weiter: an der markierten Stelle Packen halten, um den Beweis zu sichern',
  'guide.next.14':
    'Weiter: am markierten Hinweis Packen halten, um ihn anzusehen (freiwillig), oder weitergehen',
  'guide.next.15': 'Weiter: zum Ausgang gehen',
  'guide.next.16': 'Weiter: zum Ausgang gehen und dort bleiben, um die Nebenaufgabe zurückzulassen',
};
