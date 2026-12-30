/**
 * One hero drawn at a different figure size from the others (Guo, 2026-11-29: Wind stood
 * taller than the other three heroes and than strong enemies such as the Bruiser).
 *
 * Every hero's sheets are already kept at that hero's idle size (tools/art/size_fixes.py),
 * so a whole hero is corrected here, at draw time, with one factor on top of each sheet's
 * own scale. Wind's idle figure measured 346 px from foot to hair against 296-307 px for
 * Mountain, Fire and River; 0.86 puts her at 298 px, and her head beside River's.
 *
 * Sheets listed in `SAME_AS_OTHERS` were already drawn at the other heroes' size and keep
 * their scale: her jump (a crouch whose scale was set by height), and the horse and mount
 * sheets (rider and horse together, already matched across heroes). Her dash was listed
 * here too, but it was drawn at her own larger size, so she grew while dashing (Guo,
 * 2026-12-01); it now takes the factor like her walk.
 */
export const HERO_DRAW_SCALE: Readonly<Record<string, number>> = {
  wind: 0.86,
};

const SAME_AS_OTHERS = [/\.sheet\.jump$/, /\.sheet\.horse-/, /\.sheet\.mount-/];

/** The extra draw factor for a sheet (a manifest key such as `hero.wind.s3.sheet.walk`). */
export function heroDrawScale(sheet: string): number {
  const p = sheet.split('.');
  if (p[0] !== 'hero') return 1;
  const factor = HERO_DRAW_SCALE[p[1] ?? ''];
  if (factor === undefined) return 1;
  return SAME_AS_OTHERS.some((r) => r.test(sheet)) ? 1 : factor;
}

/**
 * Playtest M41b follow-up 2 (Guo, 2026-12-30): in a Random Operation the motorbike riders
 * looked too big. Their mounted sheets were drawn larger than their own on-foot figures
 * (the helmet measured about 1.3 times as wide on the bike as on foot), while the horse
 * riders' mounted sheets match their on-foot size. In an operation room the bikes are
 * brought to the rider's on-foot size; the home stages keep the look that was tested there.
 */
export const OPS_MOUNT_DRAW_SCALE: Readonly<Record<string, number>> = {
  bikeint: 0.78,
  harrier: 0.88,
  pursuer: 0.75,
};

/** The extra draw factor for a mounted sheet (`enemy.<art>.sheet.mount-*`) in an operation. */
export function opsMountDrawScale(sheet: string): number {
  const p = sheet.split('.');
  if (p[0] !== 'enemy' || !p[3]?.startsWith('mount-')) return 1;
  return OPS_MOUNT_DRAW_SCALE[p[1] ?? ''] ?? 1;
}
