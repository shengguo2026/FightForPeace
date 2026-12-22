# Profile fixtures (M35c)

- `profile-release1.ffpsave`: two profiles (Guo, Lan) exported by the **0.30.0** code (Release 1, commit
  `9154ef5`): Stages 1–3 and *Storm over Qinglan* cleared by the bots without cheats, Store purchases, an outfit,
  a badge, a technique, nine Academy lesson states and two My Combos; Lan cleared Stage 1 at Medium.
- `profile-0.33.2.ffpsave`: the same made by the **0.33.2** code (commit `672a947`) after Stages 1–5, Storm and
  *No Escape at Reedwater* (with the safety cheats, so Cheat-Assisted): Lin Lan unlocked, *The Bell Before Dawn*
  authenticated.

Both were written by `release-profile.gen.ts.txt`, run inside a git worktree of that commit:

```sh
git worktree add /tmp/r030 9154ef5 && cd /tmp/r030 && pnpm install
cp <repo>/tests/fixtures/release-profile.gen.ts.txt packages/platform/test/zz-release-profile.test.ts
GEN_OUT=/tmp/profile-release1.ffpsave GEN_VERSION=0.30.0 pnpm vitest run packages/platform/test/zz-release-profile.test.ts
# 0.33.2 (commit 672a947):
GEN_REEDWATER=1 GEN_STAGES=stage1,stage2,stage3,storm,stage4,stage5,reedwater \
  GEN_OUT=/tmp/profile-0.33.2.ffpsave GEN_VERSION=0.33.2 pnpm vitest run packages/platform/test/zz-release-profile.test.ts
```

`tests/release/m35c-migration.test.ts` loads both. They can also be imported by hand (Settings > Profile Data >
Import a backup).
