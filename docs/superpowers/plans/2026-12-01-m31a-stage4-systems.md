# M31a · Stage 4 systems in the Combat Lab (0.31.0)

Roadmap row M31a (review 13, item S4-16: roadmap M31 is built as M31a systems, M31b journey
and M31c media and hardening). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-4-specification.md` (1.1, with the
§24 production decisions of 2026-11-29). Builder review: `docs/review/15-stage4-builder-review.md`
(spec §23, done at the start of M31). Rules version `m31`, version 0.31.0. The golden replay
hashes are unchanged (everything new is appended; lesson G1).

M31a builds every Stage 4 system as data on the existing engine and proves it in the Combat
Lab. The five acts, encounters, branches, *Truth Under Seal*, results and the Stage 5 unlock
are M31b; stills, music, Guide, Museum and acceptance are M31c.

## Decisions (builder calls, recorded here)

1. **No new engine module.** Every Stage 4 request lands on a system that already exists
   (review 15, material mapping): M25 objectives for the chain of custody, M24 E7 rivals for
   Soren and Chen, the M19 three-phase boss with capture for Kael, M24 E6 riders for the Bike
   Pursuer in arenas, the M24 E10 mount catalogue for the Council bike, M24 E3 `opens` tags
   for the Tire Iron and M24 E13 carried provisions.
2. **One engine addition: a case can start in the convoy.** `cases[].start: collected`
   (default `present`) starts an M25 evidence case Collected, so the sealed originals are
   Secure from the first frame. The start state is the existing `Collected` value; no field
   is encoded, so every replay keeps its hash.
3. **Two data rows in `objectives.yaml`.** The `testimony` ladder (Protected at 0 completed
   actions, share 100; Disrupted at 1, share 60) for the archivist and the protected groups,
   and two outcome tables: `originals` (Secure 100, Recovered 75, Disturbed 25) and
   `recorder` (Intact 100, Damaged 50, Lost 0). Protected / Evacuating / Cleared are the M25
   unit phases in Stage 4's words (`m31.unit.phase.*`), not ladder states.
4. **Bounded breaches and disruptions are data.** The two fixed breaches are two M25 hostile
   channels against the originals, `kits: [cbreaker]` (only the Convoy Breaker works them;
   `Done` is final, so a third breach cannot happen). Each protected group has one marked
   disruption channel and `grace: 3600`, so one completed action closes every other action
   against that group. The recorder has one `kick` channel (Baton Interceptor).
5. **Rivals: the E7 floor at 35 %, withdrawal after 90 frames.** Soren Beck (savate) and Chen
   Yue (judo, a safe restraint with the Grab Escape window) are elite kits with `rival:
   { floor: 35, withdraw: 90 }` and no boss, capture or weapon. The HUD names the floor
   *Resolve held: withdrawing*. Their story events and the score exclusion of a withdrawal
   are M31b (review 15, check 4).
6. **Kael Rell: a three-phase boss with capture.** Health 2600, surrender at 30 %, phases
   *Measured Pursuit* (100 %), *Chain Control* (65 %), *Burdened Resolve* (30 %, Combo Breaker
   on). One counter (`catch-and-hook`) per kit; every chain entry is a grab with the
   universal escape and partner interrupt. Custody only through the M19 capture path.
7. **Six road-crew roles**, each with a stronger variant at a higher difficulty: Road Blocker
   (pressure; Foreman, hard), Baton Interceptor (flanker with a counter; Lead), Bike Pursuer
   (mounted lane passes, Stability, safe dismount; Outrider), Restraint Controller (warned
   strap hold; Veteran), Convoy Breaker (Extreme; the evidence pry; Lead at Ultimate) and
   Counter Grappler (Ultimate; Exact Block, counter, breaker). Kits carry their tools as part
   of the kit (`weapons: never`).
8. **Tools and provisions.** The Folding Road Baton (one hand, quick checks, a chain and a
   throw) and the Tire Iron (one hand, heavy overhead, `opens: [barrier]`) and the Roadside
   Provision Set: Waystation Noodle Box (Health 250), Citrus Electrolyte Drink (Defense 50),
   Roasted Nut Bar (meter 40) and the Convoy Lunchbox (150 / 25 / 20, the shared co-op meal).
9. **Council bike and the Broken-Road Test Track.** The `council-bike` mount (kind bike,
   Stability 110, `atZero: dismount`, plates RC-04 and RC-09) is the Stage 2 hero bike ridden
   in the Stage 3 outfit (spec §24.1); the track (14 400 units, two checkpoints, barriers,
   ramps and gates, no riders) proves the forced dismount and the on-foot recovery. Pursuers
   in the pursuit corridor come with the M31b act 4 encounter.
10. **Registry order.** Weapons, enemy kits, arenas and corridors are appended
    (`FROZEN_WEAPONS`, `FROZEN_ENEMIES`, new `FROZEN_LATE_STAGES`: the Stage 3 and Storm
    stage files load first, then `lab-m31.yaml`, then any later stage files).
11. **Art.** `tools/art/import_stage4.py` imports the approved Stage 4 gameplay sheets: the
    nine enemy kits (the Pursuer's RIDE, ATTACK and DISMOUNT as 2 x 2 mounted grids), each
    fitted once from its idle to its role's standing height; the baton and tire-iron sheets
    of all four heroes in the Stage 3 outfit and their base twins, fitted from the ready
    stance to the hero's idle; the four protected people (pose and walk); and the Stage 4
    props. Tools are carried with the plain walk and the tool drawn in hand.
12. **Sounds.** The Stage 3 recipes stand in (baton: staff, tire iron: hammer, strap: rope,
    Kael's entries: Garran's clinch, cast and trip); the Stage 4 palette is M31c.

## Lab rooms (`packages/data/encounters/lab-m31.yaml`)

All run at the five difficulties (Lab menu: *Arena*).

| Room | What it proves |
|---|---|
| M31 Trial: Road Blocker, Baton Interceptor, Bike Pursuer, Restraint Controller, Convoy Breaker, Counter Grappler | each role and its variant at its gate |
| M31 Lab: Soren's Line, Chen Yue's Hold | the Resolve floor and withdrawal |
| M31 Lab: Roadside Impact Network | barriers (the Tire Iron opens them), crates, a guardrail, a warned handcart run |
| M31 Lab: Chain of Custody | sealed originals, two Convoy Breaker breaches, the archivist and the travelers, the recorder, the 100-point grade (evidence 62, people 38) |
| M31 Lab: Changling Road Crew | every role the difficulty allows |
| M31 Lab: Kael, Measured Pursuit / Chain Control / Burdened Resolve | each phase on its own |
| M31 Lab: The Weight He Carries | the full fight to custody |

Pursuit menu: *Broken-Road Test Track*.

## Tests

- `packages/sim/test/m31.test.ts`: registry order; roles, rivals, Kael and the bike; the
  ladder and outcomes; the Tire Iron opens a barrier; provisions; solo and co-op dismount;
  the crew trials; the restraint; Soren and Chen stop at the floor and withdraw; Kael's
  phases, holds that end, both capture paths and a full co-op capture at medium and
  ultimate; the chain of custody (two breaches by the Convoy Breaker only, recover and seal,
  one disruption per group, the recorder, a restore keeps the seal, grade points,
  determinism).
- `packages/sim/test/m31-scenes.test.ts`: every room solo and co-op at medium and ultimate,
  and the track, deterministic.
- `packages/platform/test/m31.test.ts`: every Stage 4 kit draws from its own sheets in every
  state and action phase; walks, Kael's capture and Burdened Resolve, the rival floor and
  withdrawal, the Pursuer's mounted sheets; tools in both outfits; item, people and prop
  pictures; sounds.
- `apps/game/e2e/m31.spec.ts`: every room starts and draws; the track starts.
- Strings: `apps/game/src/text/strings.m31.ts` (EN, ZH, DE); catalogue and localization QA.

## Left for M31b and M31c

- M31b: the five acts, encounter and checkpoint plan, the act 4 pursuit with Pursuer riders,
  branches, story flags, *Truth Under Seal*, the results ledger, a withdrawal that never
  scores (review 15 check 4), Assisted rules.
- M31c: Stage 4 sound palette and music, stills, portraits, the Guide card *Protect the
  Chain*, the Museum token, the environment plates, acceptance (§22 A tests).
