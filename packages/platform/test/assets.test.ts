import { HEROES } from '@ffp/sim';
import { AssetRegistry, familyOf } from '../src/assets/registry';

test('every hero action resolves to its approved sheet or a placeholder of its own category', () => {
  const reg = new AssetRegistry();
  for (const hero of HEROES) {
    for (const a of hero.actions) {
      const r = reg.resolve(a.pose);
      if (r.kind === 'placeholder') expect(r.family).toBe(a.category);
      else expect(reg.sheet(a.pose)?.url).toMatch(/^art\/.+\.webp$/);
    }
  }
});

test('aerial actions, and only aerial actions, use the aerial placeholder', () => {
  // M38a: a planned hero (the founders until M38b) has no poses yet.
  const aerial = HEROES.filter((h) => !h.planned)
    .flatMap((h) => h.actions)
    .filter((a) => familyOf(a.pose) === 'aerial');
  expect(aerial.map((a) => a.id).sort()).toEqual(
    [
      'bank-switch-arc',
      'cornerstone-sweep',
      'courtyard-turn',
      'crossing-current',
      'crosswind-heel',
      'current-chase',
      'descending-measure',
      'eave-guard',
      'ebbturn-heel',
      'ember-knee',
      'falling-brand',
      'falling-buttress',
      'featherline-check',
      'flare-shift',
      'kingfisher-drop',
      'rafter-check',
      'rafter-palm',
      'reedwing-tap',
      'spinning-reed',
      'stonefall-knee',
      'tailwind-chase',
      'wading-heron',
      // M38b: the founders' air moves.
      'collar-drag',
      'dropping-grip',
      'dropping-hammer',
      'dropping-heel',
      'flying-shoulder',
      'gliding-sleeve',
      'hopping-chasse',
      'landing-pin',
      'scissor-step',
    ].sort(),
  );
});

test('a manifest entry replaces the placeholder; candidates do not', () => {
  const reg = new AssetRegistry({
    version: 1,
    assets: {
      'hero.mountain.pose.aerial.rafter-palm': { url: 'assets/rafter.png' },
      'hero.river.pose.low.undertow-slide': { url: 'assets/slide.png', status: 'candidate' },
    },
  });
  expect(reg.resolve('hero.mountain.pose.aerial.rafter-palm')).toEqual({
    kind: 'approved',
    id: 'hero.mountain.pose.aerial.rafter-palm',
    url: 'assets/rafter.png',
  });
  expect(reg.resolve('hero.river.pose.low.undertow-slide').kind).toBe('placeholder');
  expect(reg.resolve('sfx.hit.light.01')).toMatchObject({ kind: 'placeholder', family: 'sound' });
});
