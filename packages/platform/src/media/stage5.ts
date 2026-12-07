/**
 * M32b Stage 5 media (plan decision 17): the area backdrop of every Stage 5 arena, the
 * Reserve Relay Ride and the M32 Lab rooms of the same places (environments/stage5, imported
 * by `tools/art/import_stage5_backdrops.py` as `bg.stage5.<area>.<layer>`). Stills, F01,
 * the *Warning Remembered* score and the ambience come with M32c; until then the Stage 4
 * cues stand in (`STAGE5_MUSIC_STANDIN`).
 *
 * Guardrail: the area ids are the importer's and never change.
 */
export const STAGE5_ROOM_AREA: Readonly<Record<string, string>> = {
  's5-ledger-annex': 'ledgerannex',
  's5-weight-mismatch': 'ledgerannex',
  's5-false-colours': 'tradeentrance',
  's5-old-gate': 'tradeentrance',
  's5-relay-ride': 'relayroad',
  's5-reserve': 'reserve',
  's5-ledger-holds': 'ledgerannex',
  's5-buckets': 'reserve',
  's5-wagon-passage': 'storehouse',
  's5-riders': 'storehouse',
  's5-storehouse-line': 'storehouse',
  's5-interception': 'storehouse',
  's5-warning-endures': 'workshop',
  's5-last-approach': 'warninggate',
  's5-road-cutter': 'warninggate',
  'relay-test-ride': 'relayroad',
  'lab-m32-merchant': 'tradeentrance',
  'lab-m32-torch': 'reserve',
  'lab-m32-guard': 'storehouse',
  'lab-m32-raidrider': 'relayroad',
  'lab-m32-veteran': 'storehouse',
  'lab-m32-fieldcaptain': 'tradeentrance',
  'lab-m32-two-defenders': 'ledgerannex',
  'lab-m32-tools': 'workshop',
  'lab-m32-buckets': 'reserve',
  'lab-m32-wagon': 'storehouse',
  'lab-m32-broken-wagon': 'storehouse',
  'lab-m32-support': 'warninggate',
  'lab-m32-rovan-mounted': 'relayroad',
  'lab-m32-rovan-weapons': 'storehouse',
  'lab-m32-rovan-last-stand': 'warninggate',
  'lab-m32-road-cutter': 'storehouse',
  'lab-m32-road-cutter-end': 'warninggate',
  'lab-m32-raiders': 'reserve',
};

/**
 * Until the *Warning Remembered* score arrives (M32c), each Stage 5 beat plays the Stage 4
 * beat cue of the closest mood (explore, combat and the low danger loop as in Stage 4).
 */
export const STAGE5_MUSIC_STANDIN: Readonly<Record<string, string>> = {
  'ledger-annex': 'seals-gate',
  'weight-mismatch': 'convoy-release',
  'false-colours': 'changling-barrier',
  'old-gate': 'travelers-shoulder',
  'relay-ride': 'broken-road-ride',
  reserve: 'shutters-down',
  'ledger-holds': 'annex',
  buckets: 'evacuation-corridor',
  'wagon-passage': 'broken-road-riders',
  riders: 'broken-road-riders',
  'storehouse-line': 'road-gives-way',
  interception: 'last-barrier',
  'warning-endures': 'record-survives',
  'last-approach': 'dividers-carts',
  'road-cutter': 'last-barrier',
};
