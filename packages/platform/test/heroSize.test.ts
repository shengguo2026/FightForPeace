import { describe, expect, it } from 'vitest';
import { heroDrawScale, opsMountDrawScale } from '../src/assets/heroSize';
import { AssetRegistry } from '../src/assets/registry';

/** Foot-to-top height of a hero's first idle figure, in drawn pixels. */
function idleHeight(hero: string): number {
  const key = `hero.${hero}.sheet.idle`;
  const s = new AssetRegistry().sheet(key)!.sheet!;
  const c = s.cells.find((x) => x !== null)!;
  return (s.ground - c.y0) * (s.scale ?? 1) * heroDrawScale(key);
}

describe('hero draw size (Wind, 2026-11-29)', () => {
  it('draws Wind smaller in her poses, walks and Stage 3 outfit', () => {
    expect(heroDrawScale('hero.wind.sheet.idle')).toBe(0.86);
    expect(heroDrawScale('hero.wind.s3.sheet.walk')).toBe(0.86);
    expect(heroDrawScale('hero.wind.pose.standing.windmark-jab')).toBe(0.86);
    // Guo 2026-12-01: her dash was drawn at her own size and grew her while dashing.
    expect(heroDrawScale('hero.wind.sheet.dash')).toBe(0.86);
    expect(heroDrawScale('hero.wind.s3.sheet.dash')).toBe(0.86);
  });

  it('keeps sheets already drawn at the shared size, and the other heroes', () => {
    expect(heroDrawScale('hero.wind.s3.sheet.jump')).toBe(1);
    expect(heroDrawScale('hero.wind.sheet.horse-gallop')).toBe(1);
    expect(heroDrawScale('hero.river.sheet.idle')).toBe(1);
    expect(heroDrawScale('enemy.bruiser.sheet.idle-walk')).toBe(1);
  });

  it('puts every hero idle within 12 % of the others', () => {
    const h = ['mountain', 'river', 'wind', 'fire'].map(idleHeight);
    expect(Math.max(...h) / Math.min(...h)).toBeLessThan(1.12);
  });
});

describe('opsMountDrawScale (Guo, 2026-12-30: the motorbike riders looked too big in operations)', () => {
  it('shrinks only the bike riders mounted sheets', () => {
    expect(opsMountDrawScale('enemy.bikeint.sheet.mount-ride')).toBe(0.78);
    expect(opsMountDrawScale('enemy.harrier.sheet.mount-attack')).toBe(0.88);
    expect(opsMountDrawScale('enemy.pursuer.sheet.mount-dismount')).toBe(0.75);
    expect(opsMountDrawScale('enemy.pursuer.sheet.foot')).toBe(1);
    expect(opsMountDrawScale('enemy.raidrider.sheet.mount-ride')).toBe(1);
    expect(opsMountDrawScale('enemy.rider3.sheet.mount-gallop')).toBe(1);
    expect(opsMountDrawScale('hero.mountain.sheet.mount-ride')).toBe(1);
  });
});
