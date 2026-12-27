/**
 * Pictures for the M25 evidence cases that have their own art (Stage 5), kept apart from
 * the Phaser view so the tests can check them against the asset manifest.
 */
/**
 * A piece of one cell (cell pixels): `rect` is x, y, width, height; `foot` the ground line
 * from the rect's top. Some Stage 5 cells hold an object's two states side by side or one
 * above the other.
 */
export interface CasePiece {
  rect: readonly [number, number, number, number];
  foot: number;
}
export interface CaseArt {
  sheet: string;
  cell: number;
  piece?: CasePiece;
  /** Drawn scale (the cells are drawn at about a 400-pixel hero). */
  scale?: number;
}
const TOP = (split: number, foot: number): CasePiece => ({ rect: [0, 0, 384, split], foot });
const BOTTOM = (split: number, foot: number): CasePiece => ({
  rect: [0, split, 384, 384 - split],
  foot: foot - split,
});
/**
 * Guo 2026-12-27 (Stage 5 playtest): every Stage 5 evidence anchor and reserve item drew
 * as a grey box, though PROP-S5-EVIDENCE (0 receipts Identified, 1 receipts Authenticated,
 * 2 concealed weapons, 3 Brann's sealed paper, 4 route map case, 5 the ledgers intact and
 * scorched) and the reserve, storehouse, entrance, food and weapon sheets hold them. The
 * picture for the intact state, then the one for Disturbed (and Sealed, where drawn).
 */
export const S5_CASE_ART: Record<
  string,
  { intact: CaseArt; disturbed?: CaseArt; sealed?: CaseArt }
> = {
  'su-yan-receipts': {
    intact: { sheet: 'prop.s5-evidence', cell: 0 },
    sealed: { sheet: 'prop.s5-evidence', cell: 1 },
  },
  'concealed-weapons': { intact: { sheet: 'prop.s5-evidence', cell: 2, scale: 0.42 } },
  'brann-testimony': { intact: { sheet: 'prop.s5-evidence', cell: 3 } },
  'route-records': { intact: { sheet: 'prop.s5-evidence', cell: 4 } },
  'annex-ledgers': {
    intact: { sheet: 'prop.s5-evidence', cell: 5, piece: { rect: [0, 0, 188, 384], foot: 303 } },
    disturbed: {
      sheet: 'prop.s5-evidence',
      cell: 5,
      piece: { rect: [188, 0, 196, 384], foot: 303 },
    },
  },
  // PROP-S5-RESERVE 1: grain sacks stacked (top) and toppled (bottom).
  grain: {
    intact: { sheet: 'prop.s5-reserve', cell: 1, piece: TOP(212, 195) },
    disturbed: { sheet: 'prop.s5-reserve', cell: 1, piece: BOTTOM(212, 368) },
  },
  // PROP-S5-STOREHOUSE 1: the cargo stack of sacks and seed baskets, intact and collapsed.
  seed: {
    intact: { sheet: 'prop.s5-storehouse', cell: 1, piece: TOP(207, 200) },
    disturbed: { sheet: 'prop.s5-storehouse', cell: 1, piece: BOTTOM(207, 359) },
  },
  // PROP-S5-FOOD 5: the tagged provision crate.
  medicine: { intact: { sheet: 'prop.s5-food', cell: 5, scale: 0.42 } },
  // PROP-S5-WEAPONS 4: the village rack with a staff and an axe.
  tools: { intact: { sheet: 'prop.s5-weapons', cell: 4, scale: 0.6 } },
  // PROP-S5-GATE 2: the cargo bales with the iron-bound box.
  strongbox: { intact: { sheet: 'prop.s5-gate', cell: 2, scale: 0.45 } },
  // PROP-S3-WEAPONS 2: the wooden-hafted mallet (no Stage 5 picture of Qiao's own).
  'qiao-mallet': { intact: { sheet: 'prop.s3-weapons', cell: 2, scale: 0.4 } },
  // PROP-S5-ENTRANCE 3: the warning catch, intact (top) and with the cut rope (bottom).
  'warning-component': {
    intact: { sheet: 'prop.s5-entrance', cell: 3, piece: TOP(185, 181) },
    disturbed: { sheet: 'prop.s5-entrance', cell: 3, piece: BOTTOM(185, 358) },
  },
};
