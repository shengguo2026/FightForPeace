import {
  opsGuardGuide,
  opsGuardView,
  opsGuide,
  opsLabBand,
  opsLabEndAct,
  opsLabExtraction,
  opsView,
  caseEvidence,
  dealDamage,
  surveyTray,
  type Fighter,
  METER,
  equip,
  escapeOpen,
  hashWorld,
  heroOf,
  kitOf,
  routeAction,
  runReplay,
  WEAPONS,
  weaponIndex,
  claim,
  spawnItem,
  ARENAS,
  DIFFICULTIES,
  budgetOf,
  usage,
  MoveState,
  RunPhase,
  STAGES,
  beatOf,
  codesOf,
  CORRIDORS,
  Cheat,
  HEROES,
  responseRecord,
  GREENHOUSE,
  ROOMS,
  caseOutcome,
  objectiveGrade,
  unitCondition,
  ledgerGrade,
  damageAsset,
  lockCount,
  Result,
  dropHeld,
  s7Setup,
  s8Outcome,
  PK_ACCOUNTS,
  stageGuide,
} from '@ffp/sim';
import {
  authenticateStoryChronicle,
  completeStage,
  unlockGuest,
  type QualityGovernor,
} from '@ffp/platform';
import type { GameSession } from './game';
import type { LabState } from './ui/labState';
import type { Shell } from './shell/shell';
import { setFakePads, useFakePads } from './input/browserInput';
import { activeCinematic } from './media/Cinematic';
import { audio } from './media/audio';
import { narrationLog } from './media/narration';
import { EFFECT_STATS } from './scenes/effects';
import { fgShown } from './scenes/arenaView';
import { GuideView } from './scenes/guideView';
import { capabilities, perf } from './system/probe';
import { textDiagnostics } from './text/i18n';

/** Installs window.__ffp for automated tests. Called in dev and e2e builds only. */
export function installDebugHook(
  session: GameSession,
  lab: LabState,
  quality: QualityGovernor,
  shell: Shell,
): void {
  window.__ffp = {
    system: {
      capabilities: () => ({
        blocking: [...capabilities.blocking],
        disabled: [...capabilities.disabled],
        renderer: capabilities.renderer,
        video: capabilities.video,
        results: capabilities.results.map((r) => ({ id: r.id, ok: r.ok, via: r.via })),
      }),
      perf: () => perf.snapshot(),
      resetPerf: () => perf.reset(),
    },
    media: {
      state: () => {
        const c = activeCinematic.value;
        const f = c?.player.frame();
        const now = audio.director.playing;
        return {
          cine:
            c && f
              ? {
                  id: c.id,
                  shot: f.shot.id,
                  index: f.index,
                  count: f.count,
                  time: f.time,
                  paused: f.paused,
                  video: c.video,
                }
              : null,
          music: now ? { cue: now.cue, state: now.state } : null,
          musicLog: [...audio.director.log],
          played: [...audio.played],
          audioRunning: audio.running,
          effects: { ...EFFECT_STATS },
          ambience: audio.ambienceId,
          narration: [...narrationLog],
        };
      },
      advanceCine: (ms) => activeCinematic.value?.player.advance(ms),
    },
    net: {
      state: () => {
        const n = shell.net;
        const lock = n.lock;
        return {
          status: n.status.value,
          role: n.role.value,
          error: n.error.value,
          room: n.room.value,
          lobby: n.lobby.value ? structuredClone(n.lobby.value) : null,
          phase: lock?.phase ?? null,
          hold: lock?.hold ? { kind: lock.hold.kind, by: lock.hold.by } : null,
          ready: lock ? [...lock.ready] : [],
          frame: session.world.frame,
          delay: lock?.delay ?? 0,
          matched: lock?.stats.matched ?? 0,
          resyncs: lock?.stats.resyncs ?? 0,
          ended: lock?.ended?.reason ?? null,
          hashes: lock?.hashes() ?? [],
          slot: n.localSlot,
          startDelay: n.startDelay,
          authority: lock?.authority ?? false,
          partnerAbsent: lock?.partnerAbsent ?? false,
          linkUp: lock?.linkUp ?? false,
          rollbacks: lock?.stats.rollbacks ?? 0,
          maxRollback: lock?.stats.maxRollback ?? 0,
          confirmed: lock?.confirmed ?? -1,
          standby: n.view.value?.standby ?? null,
          log: [...n.log],
          credited: shell.creditedThisSession,
        };
      },
      fakeVersion: (v) => (shell.net.versionOverride = v),
      quickSetup: (name) => shell.finishSetup({ name, locale: 'en', settings: {} }),
      loseFocus: () => shell.net.requestHold('focus'),
      corrupt: () => shell.net.corrupt(),
      cutFor: (ms) => shell.net.cutFor(ms),
      setCourtesy: (ms) => (shell.net.courtesyMs = ms),
    },
    shell: {
      screen: () => shell.screen.value,
      go: (s) => shell.go(s as Parameters<Shell['go']>[0]),
      profile: () => (shell.active.value ? structuredClone(shell.active.value) : null),
      storage: () => shell.storage.value,
      flush: () => shell.flushSave(),
      exportText: async () => {
        await shell.flushSave();
        return shell.store!.exportBackup();
      },
      // M11 test hooks.
      grantCredits: (n) =>
        shell.update((p) => {
          p.progress.credits += n;
        }),
      finishStage: () => {
        const r = session.world.run;
        if (!r) return;
        r.phase = RunPhase.Complete;
        r.phaseFrame = session.world.frame;
      },
      lesson: () => (shell.academy.lesson.value ? { ...shell.academy.lesson.value } : null),
      place: () => session.place,
      lastCombo: () =>
        shell.academy.lastCombo.value ? { ...shell.academy.lastCombo.value } : null,
      cheats: () => {
        const c = session.world.cheats;
        return {
          hero: c.hero.map((m) => codesOf(m)),
          session: codesOf(c.session),
          marked: c.marked,
        };
      },
      pilotActive: () => session.pilot !== null,
      // M14: text that fell back to English or is missing (localization QA).
      diagnostics: () => [...textDiagnostics()],
      // M21 test hooks.
      completeStage: (stage) => shell.update((p) => void completeStage(p, stage, null)),
      // M35b: a guest hero's unlock (opens her Academy package) and the technique autoplay.
      unlockGuest: (hero) => shell.update((p) => void unlockGuest(p, hero)),
      autoplayTechnique: () => shell.academy.autoplayTechnique(),
      // M32c: the Story clear's Chronicle authentication (opens the stage's Remix).
      authenticate: (stage) => shell.update((p) => void authenticateStoryChronicle(p, stage)),
      preview: () => {
        const v = shell.academy.preview.value;
        return v
          ? { mode: v.mode, landed: [...v.landed], current: v.current, plays: v.plays }
          : null;
      },
      endEncounter: (cleared) => {
        const e = session.world.encounter;
        if (e) e.result = cleared ? Result.Cleared : Result.Defeated;
      },
      stageId: () => {
        const r = session.world.run;
        return r ? (STAGES[r.stage]?.id ?? null) : null;
      },
    },
    frame: () => session.world.frame,
    body: (id) => {
      const b = session.world.bodies.find((x) => x.id === id);
      return b ? view(b) : undefined;
    },
    hero: (slot) => {
      const b = heroOf(session.world, slot);
      return b ? view(b) : undefined;
    },
    place: (slot, dx, dz) => {
      const h = heroOf(session.world, slot);
      const d = session.world.bodies.find((b) => b.team === 'enemy');
      if (!h || !d) return;
      h.x = d.x + dx * 256;
      h.z = d.z + dz * 256;
      h.facing = dx < 0 ? 1 : -1;
    },
    hash: () => hashWorld(session.world),
    onStep: (hook) => {
      session.stepHooks.push(hook);
    },
    pauseNow: () => {
      session.devices.userPaused = true;
    },
    runReplay: (log) => runReplay(log),
    fakePads: (pads) => {
      useFakePads(true);
      setFakePads(pads);
    },
    paused: () => lab.paused.value,
    slots: () => session.devices.slots.map((s) => ({ ...s })),
    setTrainer: (settings) => {
      lab.trainer.value = { ...lab.trainer.value, ...settings };
      session.setTrainer(lab.trainer.value);
    },
    setDefense: (slot, value) => {
      const h = heroOf(session.world, slot);
      if (h) h.defense = value;
    },
    setMeter: (slot, percent) => {
      const h = heroOf(session.world, slot);
      if (h) h.meter = percent * METER.unit;
    },
    equip: (slot, kind, dir, action) => equip(session.world, slot, kind, dir, action),
    escapeOpen: (slot) => {
      const h = heroOf(session.world, slot);
      return h ? escapeOpen(session.world, h) : false;
    },
    projectiles: () => session.world.projectiles.length,
    items: () =>
      session.world.items.map((i) => ({
        id: i.id,
        weapon: WEAPONS[i.def]?.id ?? '?',
        state: i.state,
        holder: i.holder,
        integrity: i.integrity,
        x: i.x / 256,
        z: i.z / 256,
        reserveFor: i.reserveFor,
        ammo: i.ammo,
      })),
    scenery: () => {
      const env = session.world.environment;
      const p = env.surfaces[0];
      const b = env.breakables[0];
      const c = env.hazards[0];
      return {
        pillar: { cracked: p?.cracked ?? false, impacts: p?.impacts ?? 0 },
        boards: { state: b?.state ?? 0, power: b?.power ?? 0 },
        cog: { phase: c?.phase ?? 0, phaseFrame: c?.phaseFrame ?? 0 },
        log: {
          kind: env.log.kind,
          frame: env.log.frame,
          damage: env.log.damage,
          detail: env.log.detail,
        },
      };
    },
    placeAt: (slot, x, z) => {
      const h = heroOf(session.world, slot);
      if (!h) return;
      h.x = x * 256;
      h.z = z * 256;
      h.facing = 1;
    },
    giveItem: (slot, weapon) => {
      const h = heroOf(session.world, slot);
      if (!h) return;
      // Swaps: whatever the hero holds is put down first (the Lab hands out a Workstaff).
      if (h.item !== 0) dropHeld(session.world, h);
      claim(session.world, h, spawnItem(session.world, weaponIndex(weapon), h.x, h.z));
    },
    armDummy: (weapon) => {
      const index = weapon === null ? -1 : weaponIndex(weapon);
      lab.trainer.value = { ...lab.trainer.value, arm: index };
      session.armDummy(index);
    },
    dummyToPillar: () => session.dummyToPillar(),
    startArena: (arena, difficulty = 'medium', beat = 0) => {
      if (arena) lab.arenaPick.value = { arena, difficulty, beat };
      session.startArena(arena, difficulty, beat);
    },
    startPursuit: (corridor, options = {}) => {
      const difficulty = options.difficulty ?? 'medium';
      lab.arenaPick.value = { arena: corridor, difficulty, beat: 0 };
      const steady = options.steady ? Cheat.STEADYRIDE : 0;
      session.startArena(corridor, difficulty, 0, {
        steeringAssist: options.assist ?? false,
        ...(steady ? { cheats: { hero: [steady, steady], session: 0 } } : {}),
      });
    },
    pursuit: () => {
      const p = session.world.pursuit;
      if (!p) return null;
      const rec = responseRecord(p);
      return {
        corridor: CORRIDORS[p.corridor]!.id,
        phase: p.phase,
        checkpoint: p.checkpoint,
        camX: p.camX / 256,
        riders: p.riders.map((r) => {
          const f = heroOf(session.world, r.slot);
          return {
            slot: r.slot,
            hero: f ? (HEROES[f.hero]?.id ?? '') : '',
            state: r.state,
            x: r.x / 256,
            z: r.z / 256,
            speed: r.speed / 256,
            stability: r.stability,
            critical: r.critical,
            health: f?.health ?? 0,
          };
        }),
        enemies: p.enemies.map((e) => ({
          id: e.id,
          state: e.state,
          x: e.x / 256,
          z: e.z / 256,
          stability: e.stability,
          target: e.target,
          boss: e.boss,
        })),
        marek: p.marek,
        equipment: [...p.equipment],
        record: { ...p.record },
        grades: rec.lines.map((l) => ({ ...l })),
        mastery: rec.mastery,
        cheatAssisted: session.world.cheats.marked,
      };
    },
    rideTo: (x) => {
      const p = session.world.pursuit;
      if (!p) return;
      const lead = Math.max(...p.riders.map((r) => r.x));
      for (const r of p.riders) r.x = x * 256 - (lead - r.x);
      p.camX = Math.max(0, x * 256 - 760 * 256);
    },
    setStability: (slot, value) => {
      const r = session.world.pursuit?.riders.find((x) => x.slot === slot);
      if (r) {
        r.stability = value;
        r.critical = value === 0;
      }
    },
    run: () => {
      const w = session.world;
      const r = w.run;
      const beat = beatOf(w);
      if (!r || !beat) return null;
      return {
        beat: r.beat,
        beatId: beat.id,
        phase: r.phase,
        locksDone: r.locksDone,
        locks: lockCount(beat),
        branches: [...r.branches],
        capture: r.capture ? { ...r.capture } : null,
        intercept: r.intercept,
        continues: r.continues,
        continuesUsed: r.continuesUsed,
        checkpointBeat: r.checkpoint?.beat ?? -1,
        workers: r.workers.map((k) => ({ x: k.x / 256, z: k.z / 256, state: k.state })),
        clue: r.clue,
        evidence: r.evidence,
        evidenceAt: beat.evidence ? { x: beat.evidence.x, z: beat.evidence.z } : null,
        clueAt: beat.clue ? { x: beat.clue.x, z: beat.clue.z } : null,
        stats: { ...r.stats },
        width: beat.width,
        bounds: { minX: w.bounds.minX / 256, maxX: w.bounds.maxX / 256 },
      };
    },
    startGreenhouse: (room, difficulty = 'medium') => {
      lab.arenaPick.value = { arena: room, difficulty, beat: 0 };
      session.startArena(room, difficulty, 0);
    },
    greenhouse: () => {
      const gh = session.world.greenhouse;
      if (!gh) return null;
      const G = GREENHOUSE!;
      const grade = ledgerGrade(gh);
      return {
        room: ROOMS[gh.room]!.id,
        grade: grade.grade,
        score: grade.score,
        assets: gh.assets.map((a) => ({
          name: a.name,
          kind: G.ledger[a.kind]!.id,
          x: a.x / 256,
          z: a.z / 256,
          condition: a.condition,
          max: G.ledger[a.kind]!.condition,
          state: a.state,
        })),
        containers: gh.containers.map((c) => ({
          kind: G.containers[c.kind]!.id,
          x: c.x / 256,
          z: c.z / 256,
          opened: c.opened,
        })),
        grenadePhase: gh.grenade?.phase ?? -1,
        record: { ...gh.record },
      };
    },
    damageAsset: (name, amount) => {
      const gh = session.world.greenhouse;
      const a = gh?.assets.find((x) => x.name === name);
      if (!a) return;
      a.guardUntil = 0;
      damageAsset(session.world, a, amount);
    },
    moveHeroes: (x, z = 860) => {
      for (const h of session.world.bodies)
        if (h.team === 'hero') {
          h.x = (x + h.slot * 60) * 256;
          h.z = z * 256;
        }
    },
    clearEnemies: () => {
      for (const e of session.world.bodies)
        if (e.team === 'enemy' && !e.ko) {
          e.health = 0;
          e.ko = true;
          e.state = MoveState.Down;
          e.stateFrame = 0;
          e.stun = 1;
        }
    },
    setHealth: (slot, health) => {
      const h = heroOf(session.world, slot);
      if (!h) return;
      h.health = health;
      if (health <= 0) {
        h.ko = true;
        h.state = MoveState.Down;
        h.stateFrame = 0;
        h.stun = 1;
      }
    },
    objectives: () => {
      const w = session.world;
      const o = w.objectives;
      if (!o) return null;
      const g = objectiveGrade(w);
      return {
        units: o.units.map((u, i) => ({
          phase: u.phase,
          count: u.count,
          locked: u.locked,
          condition: unitCondition(w, i),
        })),
        cases: o.cases.map((c) => ({ state: c.state, outcome: caseOutcome(c) })),
        channels: o.channels.map((c) => ({
          phase: c.phase,
          progress: c.progress,
          stops: c.stops,
          paused: c.paused,
        })),
        grade: g ? { points: g.points, overall: g.overall, capped: g.capped } : null,
      };
    },
    m25Action: (kind) => session.m25Action(kind),
    m34: () => {
      const s = session.world.m34;
      if (!s) return null;
      return {
        truck: s.truck
          ? { x: s.truck.x / 256, z: s.truck.z / 256, state: s.truck.state, anchor: s.truck.anchor }
          : null,
        bai: s.bai?.mode ?? null,
        vehicle: s.ledger.vehicle,
        cases: s.cases
          .filter((k) => k.ledger >= 0)
          .map((k) => ({
            custody: s.ledger.cases[k.ledger]!.custody,
            seal: s.ledger.cases[k.ledger]!.seal,
            racked: k.racked,
            carrier: k.carrier,
          })),
        targets: s.targets.map((t) => ({ kind: t.kind, progress: t.progress, state: t.state })),
        lights: s.lights,
        parcel: s.parcel,
        bikes: s.bikes.map((b) => ({ available: b.available, stability: b.stability })),
        form: s.form,
        fang: s.fang?.mode ?? null,
        log: { kind: s.log.kind, frame: s.log.frame },
      };
    },
    setHoldForm: (form) => void (session.labHoldForm = form),
    brandt: () => {
      const b = session.world.encounter?.boss;
      const r = b?.brandt;
      const f = r ? session.world.bodies.find((x) => x.id === b!.id) : undefined;
      if (!b || !r || !f || !session.inMarshal()) return null;
      const c = session.world.m33?.custody.find((k) => k.id === f.id);
      return {
        phase: b.phase,
        health: f.health,
        resolve: b.resolve,
        item: f.item,
        chain: r.chain,
        extract: r.extract,
        line: r.line,
        reveal: r.reveal,
        recovered: r.recovered,
        grenade: r.grenade,
        labArmed: r.labArmed,
        revealHold: session.revealHold,
        restarts: session.marshalRestarts,
        custody: c?.state ?? -1,
      };
    },
    brandtResolve: (percent) => {
      const b = session.world.encounter?.boss;
      if (b?.brandt) b.resolve = Math.trunc((b.resolveMax * percent) / 100);
    },
    revealNow: () => {
      session.revealHold = true;
      session.onReveal?.();
    },
    silasDamage: (amount, breakShield) => {
      const b = session.world.encounter?.boss;
      const f = b ? session.world.bodies.find((x) => x.id === b.id) : undefined;
      if (!f || !session.world.m39?.d) return;
      if (breakShield && f.ext?.gear) f.ext.gear[0] = 0;
      if (amount > 0) dealDamage(session.world, f, amount);
    },
    rheaDamage: (amount, breakGear) => {
      const b = session.world.encounter?.boss;
      const f = b ? session.world.bodies.find((x) => x.id === b.id) : undefined;
      if (!f || !session.world.m40?.e) return;
      if (breakGear && f.ext?.gear) f.ext.gear.fill(0);
      if (amount > 0) dealDamage(session.world, f, amount);
    },
    brandtDamage: (amount) => {
      const b = session.world.encounter?.boss;
      const f = b ? session.world.bodies.find((x) => x.id === b.id) : undefined;
      if (f && b?.brandt) dealDamage(session.world, f, amount);
    },
    m36: () => {
      const s = session.world.m36;
      if (!s) return null;
      return {
        corridors: s.corridors.map((c) => ({ phase: c.phase, x: c.x / 256 })),
        people: s.people.map((p) => p.mode),
        carts: s.carts.map((c) => ({ ...c })),
        jammer: s.jammer,
        team: s.team,
        result: s.result,
        shots: s.shots,
        completed: s.record.ledger.completed.map((l) => [...l]),
        cargo: s.record.cargo.map((c) => ({ ...c })),
        log: { kind: s.log.kind, frame: s.log.frame },
        crew: s.crew
          ? {
              reserves: s.crew.reserves.length,
              jobs: s.crew.jobs.map((j) => j.kind),
              loads: s.crew.loads.map((l) => ({ carrier: l.carrier !== 0 })),
              truck: s.crew.truck,
              recovered: s.crew.recovered,
              clamped: s.crew.clamped,
              bots: s.crew.bots.map((b) => b.mode),
              robots: s.crew.robots,
              stations: (session.world.shared?.stations ?? []).map((st) => st.state),
              lead: s.crew.lead,
              placed: s.crew.placed,
            }
          : null,
      };
    },
    m37: () => {
      const s = session.world.m37;
      if (!s) return null;
      return {
        cases: s.cases.map((c, i) => ({
          x: c.x / 256,
          z: c.z / 256,
          decoy: c.decoy,
          reference: c.reference,
          gone: c.gone,
          carried: c.carrier !== 0,
          evidence: caseEvidence(session.world, c).evidence,
          fields: surveyTray(session.world)[i]?.fields.length ?? 0,
        })),
        jobs: s.jobs.map((j) => ({ phase: j.phase, target: j.target })),
        hold: s.hold.map((h) => h.kind),
        log: { kind: s.log.kind, frame: s.log.frame },
      };
    },
    m38: () => {
      const s = session.world.m38;
      if (!s) return null;
      const r = s.record;
      return {
        truck: r.truck,
        crates: r.crates.map((c) => ({ ...c })),
        travellers: s.travellers.map((t) =>
          t ? { x: t.x / 256, z: t.z / 256, mode: t.mode } : null,
        ),
        stumbled: r.travellers.filter((g) => g.stumbled).length,
        custody: r.custody,
        disarm: r.disarm,
        captured: r.captured,
        delivered: r.delivered,
        jobs: s.jobs.map((j) => ({ kind: j.kind, working: j.working })),
        carried: (session.world.m34?.cases ?? []).filter((k) => k.carrier !== 0).length,
      };
    },
    fgAlpha: () => fgShown.alpha,
    fgLayers: () => fgShown.layers,
    ops: () => {
      const v = opsView(session.world);
      const g = opsGuide(session.world);
      return v
        ? {
            act: v.act,
            phase: v.phase,
            remaining: v.remaining,
            captain: v.captain,
            captainDown: v.captainDown,
            result: session.world.encounter?.result ?? 0,
            guide: g ? g.step : null,
          }
        : null;
    },
    opsEndAct: () => opsLabEndAct(session.world),
    guard: () => {
      const v = opsGuardView(session.world);
      const s = session.world.ops;
      if (!v || !s) return null;
      return {
        target: v.target,
        person: v.person,
        band: v.band,
        worst: v.worst,
        progress: v.progress,
        phase: s.phase,
        act: s.act,
        channels: v.channels.filter((c) => c.working).length,
        stabilized: v.stabilized,
        offered: v.offered,
        transfer: v.transfer,
        failed: v.failed,
        result: session.world.encounter?.result ?? 0,
      };
    },
    opsExtraction: () => opsLabExtraction(session.world),
    opsBand: () => opsLabBand(session.world),
    guide: () => {
      const g =
        stageGuide(session.world) ??
        (session.world.ops?.guard ? opsGuardGuide(session.world) : opsGuide(session.world));
      return g ? { step: g.step, left: g.left, x: g.x, text: GuideView.shown } : null;
    },
    m39: () => {
      const s = session.world.m39;
      if (!s) return null;
      const r = s.record;
      return {
        ledgers: r.ledgers.map((l) => ({ state: l.state, integrity: l.integrity })),
        groups: r.groups.map((g) => ({ state: g.state, actions: g.actions })),
        robot: r.robot.map((a) => ({ state: a.state, effect: a.effect, suppressed: a.suppressed })),
        property: [...r.property],
        custody: r.custody,
        fled: r.fled,
        hold: s.hold.map((h) => ({ kind: h.kind, target: h.target, progress: h.progress })),
        jobs: s.jobs.map((j) => ({ kind: j.kind, working: j.working, paused: j.paused })),
        witnesses: s.witnesses.map((w) => ({
          x: w.x / 256,
          z: w.z / 256,
          mode: w.mode,
          route: w.route,
        })),
        wenshou: s.wenshou
          ? { x: s.wenshou.x / 256, z: s.wenshou.z / 256, mode: s.wenshou.mode }
          : null,
        tomas: s.tomas ? { x: s.tomas.x / 256, step: s.tomas.step } : null,
        delayUntil: s.delayUntil,
        restores: s.restores,
        log: { kind: s.log.kind, frame: s.log.frame },
        frame: session.world.frame,
        c: s.c
          ? {
              reserves: [...s.c.reserves],
              ordered: s.c.ordered,
              guards: s.c.guards.map((g) => g.mode),
              lifts: s.c.lifts.map((l) => ({ mode: l.mode, paused: l.paused })),
              carts: s.c.carts.map((k) => ({
                x: k.x / 256,
                route: k.route,
                held: k.held,
                paused: k.paused,
              })),
              barriers: s.c.barriers.map((b) => b.up),
              index: s.c.index
                ? { progress: s.c.index.progress, manual: s.c.index.manual, done: s.c.index.done }
                : null,
            }
          : null,
        d: s.d
          ? {
              nodes: s.d.nodes.map((n) => ({ progress: n.progress, done: n.done })),
              incidents: r.nodeIncidents,
              revealAt: s.d.revealAt,
              phase: session.world.encounter?.boss?.phase ?? -1,
              purge: s.d.silas.purge,
              purgeSteps: r.purge,
              lanes: s.d.silas.lanes.length,
              suppress: s.d.silas.suppress,
              captured: s.d.silas.captured,
              isolated: s.d.silas.isolated,
              at: (() => {
                const f = session.world.bodies.find((b) => b.id === s.d!.silas.id);
                return f ? { x: f.x / 256, z: f.z / 256 } : null;
              })(),
              statement: s.d.statement
                ? { step: s.d.statement.step, line: s.d.statement.line }
                : null,
            }
          : null,
      };
    },
    m40: () => {
      const s = session.world.m40;
      if (!s) return null;
      const r = s.record;
      return {
        cohorts: r.cohorts.map((c) => ({ state: c.state, done: c.done })),
        robot: r.robot.map((a) => ({ state: a.state, effect: a.effect, suppressed: a.suppressed })),
        branch: { step: r.branches[0]!.step, skipped: r.branches[0]!.skipped },
        property: [...r.property],
        custody: r.custody,
        fled: r.fled,
        ordered: s.ordered,
        exits: [...s.exits],
        security: s.security.map((g) => g.mode),
        hold: s.hold.map((h) => ({ kind: h.kind, target: h.target, progress: h.progress })),
        jobs: s.jobs.map((j) => ({
          kind: j.kind,
          target: j.target,
          working: j.working,
          paused: j.paused,
        })),
        people: s.cohorts.map((c) => ({
          x: c.x / 256,
          z: c.z / 256,
          mode: c.mode,
          route: c.route,
          partitions: [...c.partitions],
          indicators: [...c.indicators],
        })),
        wenshou: s.wenshou
          ? { x: s.wenshou.x / 256, z: s.wenshou.z / 256, mode: s.wenshou.mode }
          : null,
        care: s.care ? { open: s.care.open, zones: [...s.care.zones], mode: s.care.mode } : null,
        log: { kind: s.log.kind, frame: s.log.frame },
        frame: session.world.frame,
        tokens: [...r.tokens],
        repeats: r.repeats,
        custodyEntries: [...r.custodyEntries],
        sealed: r.sealed,
        captured: [...r.captured],
        accounts: {
          step: r.branches[PK_ACCOUNTS]!.step,
          skipped: r.branches[PK_ACCOUNTS]!.skipped,
        },
        c: s.c
          ? {
              recoveries: s.c.recoveries,
              archive: s.c.archive
                ? {
                    secured: [...s.c.archive.secured],
                    hit: [...s.c.archive.hit],
                    transferred: s.c.archive.transferred,
                  }
                : null,
              spine: s.c.spine
                ? {
                    isolated: [...s.c.spine.isolated],
                    hit: [...s.c.spine.hit],
                    path: s.c.spine.path,
                    preserved: s.c.spine.preserved,
                    indexHit: s.c.spine.indexHit,
                  }
                : null,
              vault: s.c.accounts
                ? {
                    keys: [...s.c.accounts.keys],
                    index: s.c.accounts.index,
                    folios: [...s.c.accounts.folios],
                  }
                : null,
              damon: s.c.damon
                ? {
                    x: s.c.damon.x / 256,
                    z: s.c.damon.z / 256,
                    mode: s.c.damon.mode,
                    act: s.c.damon.act,
                    done: [...s.c.damon.done],
                    secured: [...s.c.damon.secured],
                  }
                : null,
            }
          : null,
        // M40d: the reserves, the command platforms, the link, the route and the Hub escort.
        d: s.d
          ? {
              reserves: s.d.reserves.length,
              platforms: s.d.platforms ? s.d.platforms.map((p) => p.phase) : null,
              links: s.d.links.map((l) => l.phase),
              route: s.d.route
                ? {
                    boxes: [...s.d.route.boxes],
                    override: s.d.route.override,
                    credentials: s.d.route.credentials,
                    arrived: s.d.route.arrived,
                  }
                : null,
              escort: s.d.escort
                ? { mode: s.d.escort.mode, guard: s.d.escort.guard, ammo: s.d.escort.ammo }
                : null,
            }
          : null,
        // M40e: Rhea's record facts, the command floor, the withdrawal, Han and her fight.
        answers: [...r.answers],
        wearables: [...r.wearables],
        batonRemoved: r.batonRemoved,
        disarmed: r.disarmed,
        e: s.e
          ? {
              command: s.e.command
                ? {
                    controls: [...s.e.command.controls],
                    exits: [...s.e.command.exits],
                    secured: s.e.command.secured,
                  }
                : null,
              transport: s.e.transport ? [...s.e.transport] : null,
              cleared: s.e.cleared,
              han: s.e.han
                ? {
                    x: s.e.han.x / 256,
                    z: s.e.han.z / 256,
                    mode: s.e.han.mode,
                    act: s.e.han.act,
                    done: [...s.e.han.done],
                    secured: [...s.e.han.secured],
                  }
                : null,
              rhea: {
                pieces: [...s.e.rhea.pieces],
                disconnected: s.e.rhea.disconnected,
                suppress: s.e.rhea.suppress,
                captured: s.e.rhea.captured,
              },
            }
          : null,
      };
    },
    s7ride: () => {
      const p = session.world.pursuit;
      const r = p?.s7;
      if (!p || !r) return null;
      return {
        courier: r.state,
        x: r.x / 256,
        gates: [...r.gates],
        control: [...r.control],
        setup: s7Setup(p),
        // M40d: the Hub ride's route state and the escort it leaves.
        hub: r.pk ? s8Outcome(p) : null,
      };
    },
    setYardDenied: (denied) => void (session.labYardDenied = denied),
    s6ride: () => {
      const r = session.world.pursuit?.s6;
      if (!r) return null;
      return {
        courier: r.state,
        pressure: r.pressure.count,
        gates: [...r.pressure.gates],
        escorts: r.escorts.map((e) => e.state),
        denied: r.pressure.yardDenied,
      };
    },
    startRoadmaster: (difficulty = 'medium') => session.startRoadmaster(difficulty),
    startBikeSections: (difficulty = 'medium') => session.startBikeSections(difficulty),
    encounter: () => {
      const w = session.world;
      const enc = w.encounter;
      if (!enc) return null;
      return {
        arena: ARENAS[enc.arena]?.id ?? '?',
        difficulty: DIFFICULTIES[enc.difficulty]?.id ?? '?',
        wave: enc.wave,
        result: enc.result,
        viewMin: enc.viewMin / 256,
        enemies: w.bodies
          .filter((b) => b.team === 'enemy')
          .map((b) => ({
            id: b.id,
            kit: kitOf(b)?.id ?? '?',
            state: b.state,
            health: b.health,
            threat: b.threat,
          })),
        boss: enc.boss
          ? {
              phase: enc.boss.phase,
              resolve: enc.boss.resolve,
              stagger: enc.boss.stagger,
              pending: enc.boss.pending,
              capture: enc.boss.capture,
              intercept: enc.boss.intercept,
              summoned: enc.boss.summoned,
              gunLost: enc.boss.gunLost,
            }
          : null,
        threat: usage(w).total,
        budget: budgetOf(w),
      };
    },
    coop: () => {
      const c = session.world.coop;
      return {
        invite: c.invite
          ? { from: c.invite.from, target: c.invite.target, until: c.invite.until }
          : null,
        log: { ...c.log },
        handoffs: c.handoffs,
        finishers: c.finishers,
        assists: c.assists,
        rescues: c.rescues,
        bundles: c.bundles,
        reciprocal: c.reciprocal,
      };
    },
    staggerDummy: (frames) => {
      const d = session.world.bodies.find((b) => b.team === 'enemy');
      if (!d) return;
      d.state = MoveState.Hitstun;
      d.stateFrame = 0;
      d.stun = frames;
      d.y = 0;
      d.ctx.open = true;
    },
    quality: () => ({ setting: quality.setting, level: quality.level }),
    setQuality: (setting) => quality.set(setting),
    focusPaused: () => session.devices.focusPaused,
    pauseOnFocusLoss: (on) => (session.devices.pauseOnFocusLoss = on),
  };
}

function view(b: Fighter) {
  return {
    x: b.x,
    z: b.z,
    y: b.y,
    state: b.state,
    facing: b.facing,
    attackKind: b.attackKind,
    action: b.action >= 0 ? (kitOf(b)?.actions[b.action]?.id ?? null) : null,
    category: b.action >= 0 ? (kitOf(b)?.actions[b.action]?.category ?? null) : null,
    stateFrame: b.stateFrame,
    hero: kitOf(b)?.id ?? null,
    meter: Math.trunc(b.meter / METER.unit),
    health: b.health,
    combo: { open: b.ctx.open, hits: b.ctx.hits, damage: b.ctx.damage, scale: b.ctx.scale },
    juggle: b.ctx.juggleBudget,
    groundWindow: b.groundWindow,
    protectedRecovery: b.protectedRecovery,
    route: b.ctx.route.map((c) => routeAction(c)?.id ?? '?'),
    wallBounceUsed: b.ctx.wallBounceUsed,
    groundBounceUsed: b.ctx.groundBounceUsed,
    contactAt: b.contactAt,
    defense: b.defense,
    defEvent: b.defEvent,
    defOffset: b.defOffset,
    defFrame: b.defFrame,
    aiStep: b.aiStep,
    grabbedBy: b.grabbedBy,
    grabId: b.grabId,
    grabEvent: b.grabEvent,
    grabOffset: b.grabOffset,
    loadout: [...b.loadout],
    loadoutIds: b.loadout.map((i) => (i >= 0 ? (kitOf(b)?.actions[i]?.id ?? null) : null)),
    weapon: b.item !== 0 ? (WEAPONS[b.wkit]?.id ?? null) : null,
    weaponEvent: b.weaponEvent,
  };
}
