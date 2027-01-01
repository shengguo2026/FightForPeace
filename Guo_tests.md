# Guo's manual tests

One section per milestone. Run the commands in PowerShell. When you find a problem, tell me the milestone number, the step number and what you saw.

## M7 · Enemies, the Sluice Commander and Stage 1 backgrounds

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173` in the browser (if Vite prints another port, use that one). Stop the server with `Ctrl+C`.

Optional, the portable build: `pnpm release`, then unzip `release\FightForPeace-0.7.0.zip` in another folder and double-click `start.bat`.

### Keys

Player 1 on a QWERTY keyboard: move W A S D, Attack T, Jump Y, Guard G, Grab and pick up J, Special U, Ultimate H, dash = tap a direction twice. On a German keyboard Jump is Z. In the arenas: Home restarts the arena, End goes back to the Lab, F1 shows or hides the Lab panels.

### Steps

1. Start the game. The Lab looks like in M6 (mill corner, dummies, staff and Handwheel). In the Lab panels there is a new **Arena** panel with Arena, Difficulty, Start.
2. Arena: **Trial: Pressed Recruits**, Difficulty: **Easy**, press **Start**, then press F1 to hide the panels. The dry-fields background appears (sky, village, floor, grass in front). At the top: "Trial: Pressed Recruits · Easy · Wave 1/1 · 2 left". The recruits walk in from the right with a red Health bar each.
3. Walk right: the camera follows you and the background layers move at different speeds (far sky slowest). Fight: only one or two recruits attack at the same time, the others circle. Their attack names appear above them.
4. Bring one recruit low while another still fights: it **flees** off the screen ("flees"). Bring the last one low: it **surrenders** and kneels ("surrenders"). When none are left: "ARENA CLEARED".
5. Press Home: the same arena starts again. F1, Difficulty: **Medium**, Restart: now three recruits. Then **Hard**: they attack more often and guard more.
6. **Trial: Bridge Shield** (bridge background), Medium: the shield blocks hits from the front ("guard"), sometimes perfectly; hit it from behind, or after its guard breaks. With F8 (Defense panel) you see your own defense; the shield's guard shows in its pose.
7. **Trial: Canal Runners** (canal), Medium: runners sidestep and backflip away, slide in low (jump or guard low) and try to get behind you.
8. **Trial: Rope Overseer** (mill, with the M6 weapons and scenery), Medium: the overseer throws a rope ("RESTRAINED", escape with the Grab escape) and drags and flings you. The Workstaff and Handwheel can be picked up as in M6.
9. **Trial: Sling Lookouts** (wide canal), Medium: lookouts keep their distance and sling stones. When a lookout is outside the screen, an orange arrow with "INCOMING" appears at the screen edge and you hear a short beep **before** the stone comes. Guard, Exact Block (G just before it hits) or move out of the lane.
10. **Trial: Black-Iron Enforcer** (courtyard), Easy, Medium and Hard: the Enforcer is slow and strong, its punch goes through light hits ("ARMOR"), Anvil Slam is unblockable (move away). At Hard a recruit joins; when both are near you, "TEAM ATTACK" appears over both and they attack together from two sides.
11. The mixed beats at Easy, Medium and Hard: **Beat 2: Occupied Bridge** (two waves: the second arrives when the first is almost done), **Beat 4: Working Mill**, **Beat 6: Canal Route**, **Beat 7: Gate Courtyard**. At Hard, one courtyard recruit is replaced by the Black-Iron Enforcer.
12. With F1 visible during any arena, the Arena panel shows: "threat x/68 · attackers · projectiles · hard CC", your pressure, and the last decision in words (for example "over the pressure cap" or "not visible (off screen)"). The threat number never goes above the budget.
13. **Beat 8: Sluice Commander**, Easy first: the Sluice plate background (the sluice gate). At the top his Health bar with two white ticks (phase changes) and a blue Resolve bar.
14. Hit him: while Resolve lasts, he only flinches briefly and cannot be launched or grabbed. Empty Resolve: "STAGGER BREAK" (the bar turns yellow and counts down); now full combos and launches work. When it ends he refills Resolve and recovers protected.
15. Bring his Health to the first tick: the bar stops at the tick (extra damage shows light red and is applied in the next phase); "phase change queued", then "phase change": he tears off his coat, you are pushed away, stones in the air vanish. Phase 2: an Iron Gate Handwheel appears on the floor, he picks it up and throws it; two recruits join.
16. Second tick: phase 3 "Open the Sluice". An orange ring appears under the winch on the right with three pips above it. When nobody hits him, he walks to the winch and cranks; each finished crank lights a pip. Hit him during a crank: the crank stops and the pip does not light. After three cranks the floor glows (warning) and a water surge hits everything on the floor.
17. Bring his Health to zero: he surrenders and kneels; "ARENA CLEARED". Let yourself be beaten once: "DEFEATED".
18. Repeat steps 13–17 at Medium and Hard (more pressure, faster decisions, more guarding).
19. Optional, two players: Player 2 joins with Num 4 in an arena and appears next to Player 1; the budget switches to the co-op numbers in the Arena panel.
20. End returns to the Lab, which works as in M6.

## M8 · Same-device co-op, focus pause and Auto Quality

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173` in the browser (if Vite prints another port, use that one). Stop the server with `Ctrl+C`.

Optional, the portable build: `pnpm release`, then unzip `release\FightForPeace-0.8.0.zip` in another folder and double-click `start.bat`.

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
```

### Keys

Player 1 (keyboard, QWERTY): move W A S D, Attack T, Jump Y, Guard G, Grab and Interact J, Special U, Ultimate H, **Team Attack B**, Pause Esc. On a German keyboard Jump is Z.

Player 2 (numpad): move with the arrow keys, Attack Num 4, Jump Num 5, Special Num 6, Guard Num 1, Ultimate Num 2, Grab and Interact Num 3, **Team Attack Num 0**. Player 2 on a gamepad: Attack X (West), Jump A (South), Interact B (East), **Team Attack LB**, Pause Start.

"Up + Attack" means: hold the up direction and press Attack.

### Steps

1. Start the game. In the Lab panels there is a new **Co-op** panel: "invitation: none", "handoff: none open", "last bundle: none yet", the counters, a **Quality** list (auto) and "focus pause off". The control hints at the bottom now end with "Team B".
2. Press Num 4: Player 2 joins next to Player 1 (orange). The P2 hint bar shows "Team Num 0". Walk both heroes into each other: they push each other a little but never hurt each other. Attack each other: no hit, no damage.
3. **Handoff, airborne:** P1 Up + T (High Bank Lift) on Dummy 1. An **orange** pulsing ring (P2's colour) appears under the dummy while it is in the air and shrinks as the window runs out. P2 jumps (Num 5) and attacks in the air (Num 4), or Up + Num 4: "HANDOFF" appears and the Co-op panel counts "handoffs 1". The other way round works too (P2 Up + Num 4 launches, the ring is **blue**, P1 takes over).
4. **Handoff, stagger and down:** P1 forward + T (Stone Shoulder): the ring appears for a short time; P2 Num 4 takes over. P1 Down + T (Low Bank Sweep) knocks the dummy down: the ring appears under the lying dummy; P2 hits it on the ground (Num 4 next to it).
5. **Combined hit:** both attack the dummy at the same moment (P1 T and P2 Num 4 together, several tries). In the Co-op panel "last bundle: 2 hits on Dummy …, dominant …" appears: both hits count (damage and meter), but the dummy reacts only once.
6. **Team Attack:** F2 settings, switch on **Infinite attack meter** (or fill both meters to at least 50 % by hitting). Stand on both sides of Dummy 1, P1 hits it (T), and during the stagger P1 presses **B**. A green ring with "TEAM? 30" appears over the dummy and counts down; in the middle of the screen "P2 Team Attack! Press Num 0 to join in" with the countdown, and "P1 Team Attack: waiting for your partner".
7. P2 presses **Num 0** within half a second: both heroes jump to both sides of the dummy and strike together: "CONFLUENCE STRIKE", the dummy falls. Without infinite meter, both meters dropped by 50 % at the same moment. Co-op panel: "team finishers 1".
8. Repeat step 6 but P2 does **not** press Num 0: the countdown runs out, the Co-op panel says "invitation ran out: nothing spent", both meters are unchanged.
9. Press B with no partner in range, or without meter, or with nothing hit: nothing happens and the Co-op panel says why (for example "not enough meter (both need it)" or "no target in a team state in range").
10. Both press Team Attack in the same moment (B and Num 0 together) during a stagger: one Team Attack starts at once (no invitation).
11. P2 can also invite (Num 0 first) and P1 confirms with B. With a gamepad for P2: LB invites or confirms.
12. **Grab assist:** P1 grabs Dummy 1 (J) and holds it. P2 hits the held dummy with Num 4: "ASSIST", the dummy takes damage but stays in P1's hold. Co-op panel: "assists 1".
13. **Rescue:** F1, Arena **Trial: Rope Overseer**, Medium, Start, with both players. When the overseer's rope catches a hero ("RESTRAINED"), the other walks next to them and presses Interact without a direction (P1 J, P2 Num 3): "RESCUE", the caught hero is free. When an enemy holds a hero in a grab, the partner hits the enemy: the grab breaks, "RESCUE". Co-op panel: "rescues" counts both.
14. **Boss in co-op:** **Beat 8: Sluice Commander**, Medium, both players. The Arena panel shows the co-op budget. While his Resolve lasts, a Team Attack is refused on him; during the **Stagger Break** handoffs and Team Attack work on him. Play the whole fight to "ARENA CLEARED".
15. **Focus pause:** during a fight, click into another window or press Alt+Tab. The game freezes at once with "Paused: the game window lost focus. Press Esc to continue." Come back: it stays paused (also when you click into the game). Press Esc: it continues, and no key you held before is stuck.
16. Switch to another browser tab and back: the same pause and message. A gamepad player resumes with Start.
17. **Controller unplug:** P2 on a gamepad (press Start to join). Unplug it: "Player 2 lost their controller" pauses the game. Plug it back in and press a button: the game continues (as in M1).
18. **Auto Quality:** in the Co-op panel the line "drawing high · frame 16.7 ms". Set Quality to **low** in an arena: the grass in front disappears and the far and middle backgrounds stop scrolling, but heroes, enemies, warnings and the HUD are unchanged. **medium**: only the front grass is gone. **auto** switches by itself when the frame time stays high (for example with the browser window very large on a slow PC) and goes back up when it is fast again.
19. The frame and hash in the Lab panel keep counting normally in every quality setting (the game logic is never slowed or skipped).

## M9 · Stage 1 greybox journey and portable build v1

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?stage=1` in the browser: Stage 1 starts at once on Medium (if Vite prints another port, use that one). `http://localhost:5173` without `?stage=1` opens the Lab as before. Stop the server with `Ctrl+C`.

Useful addresses: `?stage=1&difficulty=easy` (also `hard`, `extreme`, `ultimate`) and `?stage=1&beat=3` (a practice run from beat 3).

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-yisv4g
git checkout claude/project-thread-yisv4g
pnpm install
pnpm dev
```

The portable build:

```powershell
pnpm release
pnpm smoke:portable
```

`pnpm release` writes `release\FightForPeace-0.9.0.zip`; `pnpm smoke:portable` unzips it into a temp folder and starts it with `start.bat` the way you would (it prints "Portable smoke test passed"). Then unzip the zip yourself into a folder **with a space in its name** (for example `C:\Games\Fight For Peace`) and double-click `start.bat`. Every CI run on GitHub also has the zip under **Artifacts** ("FightForPeace-portable").

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
```

### Keys

As in M8. Player 1: move W A S D, Attack T, Jump Y, Guard G, **Grab and Interact J**, Special U, Ultimate H, Team Attack B, Pause Esc. Player 2 (numpad): arrows, Attack Num 4, Jump Num 5, **Interact Num 3**, joins with Num 4. "Hold J" means keep J pressed without a direction.

### Steps

1. Open `?stage=1`. Top left: "Stage 1 · Beat 1/8: Dry Fields · Medium · Continues 3" and the objective "Cross the dry fields toward the bridge". Bottom right a small "Fight For Peace v0.9.0".
2. **Camera lock:** walk right. After a few steps the camera stops and recruits come in from the right; you cannot leave the screen. Beat them: "CLEAR", the camera follows again. The second lock further on adds a shield. A green "GO →" points right when the way is open.
3. Walk over the food bundle while hurt: Health goes up and "Food" appears. At full Health it stays on the floor.
4. Walk off the right edge: the screen fades and **Beat 2: Occupied Bridge** starts (a lock with two waves: a runner comes in after the first wave).
5. **Beat 3, Worker Rescue (checkpoint):** "Checkpoint saved" appears. Clear the lock with the Rope Overseer. Two bound workers stand next to a rope pen. Stand next to one: at the bottom "P1 Hold J to free the worker" (the key comes from your bindings; rebind Interact in the Lab and it changes). Hold J: a bar fills, "Worker freed", the worker cheers and runs off to the left. Letting go early, or being hit, stops the bar.
6. The GO arrow does not appear until **both** workers are free. When both are free: "Recovery cache opened" and two food bundles appear at the basket on the right.
7. **Beat 4, Working Mill:** the fight starts at once among the mill pillars (shield, runner, overseer).
8. **Beat 5, Investigation (checkpoint):** no enemies. Near the water buckets in the middle: "Hold J to look closer". Hold J: a story text in the middle of the screen ("The canal is bone dry …").
9. **Beat 6, Canal Route** (a lookout, then an overseer as a second wave) and **Beat 7, Gate Courtyard** (five enemies). On **Hard** one of the recruits in the courtyard is an enforcer (start with `?stage=1&difficulty=hard&beat=7` to see it quickly).
10. **Beat 8, Sluice Commander (checkpoint):** the boss fight from M7. When he surrenders: "THE RIVER FLOWS AGAIN" and water flows on the plate; a gear crate appears. Stand next to it: "Hold J to secure the evidence". Hold J: the story text about the machined brass gears, then "STAGE COMPLETE".
11. **Results:** after a moment the results screen lists four grades (Rescue, Investigation, Continues used, Time, each S/A/B/C) and an Overall grade, the enemies beaten, surrendered and fled, the clear time, and the line about who is paying the faction. "Play again" restarts the stage; "Back to the Lab" opens the Lab.
12. **Continues and checkpoint:** start `?stage=1&beat=3`, let the enemies beat you. "DEFEATED", then "Continue from the checkpoint · 2 left": you are back at the start of beat 3 with full Health, the top line shows "Continues 2".
13. With `?stage=1&difficulty=ultimate&beat=3` (no continues) a defeat says "No continues left: the stage starts again" and Beat 1 starts again.
14. **Co-op down and revive:** press Num 4 to add Player 2 (appears next to Player 1). Let Player 2 be beaten: "P2 is down" and P2's prompt says they can be helped up. Player 1 stands next to P2: "Hold J to help your partner up". Hold J for about two seconds: "P2 is back up" with part of their Health. If nobody helps, P2 comes back when the current fight ends ("P2 rejoins"). The team only spends a continue when **both** are down.
15. In co-op, Player 2 can free workers and inspect the clue too (hold Num 3); the two heroes cannot walk out of the locked screen away from each other.
16. **Practice beats:** F1 opens the Lab. In the Arena panel "Stage 1: The Broken Water Pact (full journey)" is first, with a difficulty and **Start at beat** (1–8). Start at beat 5: the stage starts there; the results later say "practice run from beat 5". End returns to the Lab; the trials from M7 are still in the list.
17. **Portable:** start the unzipped `start.bat`. The browser opens on `http://localhost:6006`, the version tag shows v0.9.0, and `?stage=1` works there too. In the folder: `README.txt` (explains Stage 1 and the options) and `THIRD-PARTY-NOTICES.txt` (Phaser, Preact and Preact Signals with their MIT licence texts, and a note on Node.js).

## M10 · Village menu, play flow, settings, saves and three languages

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173` (if Vite prints another port, use that one). The game now opens on the **first-launch setup** instead of the Lab. `?lab` opens the Lab directly as before, `?stage=1` starts Stage 1 directly. Stop the server with `Ctrl+C`.

To start again as a brand-new player (first launch), open the browser's developer tools (F12) → Application → Storage → **Clear site data**, then reload. In the portable build, delete the `saves` folder instead.

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-shb2ul
git checkout claude/project-thread-shb2ul
pnpm install
pnpm dev
```

The portable build:

```powershell
pnpm release
pnpm smoke:portable
```

`pnpm release` writes `release\FightForPeace-0.10.0.zip`. Unzip it into a folder with a space in its name (for example `C:\Games\Fight For Peace`) and double-click `start.bat`.

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
```

### Keys

In the game as in M9 (Player 1: W A S D, Attack T, Jump Y, Guard G, Interact J, Special U, Ultimate H, Team Attack B, Pause Esc). In the **menus**: arrows or W A S D move, Enter / Space / T confirm, Esc / Backspace go back. A gamepad works too (D-pad or stick, A/Cross confirms, B/Circle goes back), and so does the mouse.

### Steps

1. **First launch:** "Welcome to Fight For Peace", step 1 of 4. Pick **简体中文**: the whole setup switches to Chinese at once. (You can switch back later in Settings → Language.)
2. Step 2: subtitle size and background, reduced flashing, reduced camera shake, high contrast, HUD size. Change one with the arrow keys left/right. Next.
3. Step 3: keyboard layout (QWERTY, QWERTZ, AZERTY). Pick yours.
4. Step 4: "Press any key or button". Press a key (or a gamepad button): it shows Keyboard (or Gamepad). Type a profile name and finish.
5. **Village:** the illustrated village with the title (和平之战 in Chinese, "Fight For Peace" in English and German), the menu Play, Academy, Village Store, Collection and Records, Guide, Settings with painted icons, and a detail panel on the right. Bottom right: your profile name, where saves are kept ("this browser", or "game folder" in the portable build) and Version 0.10.0. Move through the menu with the arrows only; Enter opens.
6. **Store and Guide** say they open in a later update; Esc returns. **Records** shows Stage 1 "Not cleared yet".
7. **Play → Solo:** the players screen shows Player 1 with your profile and Keyboard. Press T: ready, and it moves on by itself.
8. **Stage and difficulty:** Stage 1 · The Broken Water Pact; change the difficulty with left/right (the continues change: Easy 5 … Ultimate 0). Next.
9. **Heroes:** the two heroes with their art (in Chinese 山神 and 河神). A/D switch, T confirms.
10. **Intro:** six painted story pictures with subtitles (Narrator). T goes to the next one, Esc skips. **Briefing:** the elder speaks line by line (his pose changes); Esc jumps to the summary with the objective, your loadout with your own keys, and the full transcript. Next.
11. **Ready?** Press T: Stage 1 starts with the hero you picked.
12. **HUD:** top left your portrait, name, Health, Defense and Attack bars and "Continues". The objective stays in the top banner. In co-op Player 2's cluster appears top right.
13. **Pause menu:** press Esc. Left: Resume, Move List, How to Play, Controls, Accessibility and Audio, Current Objective, Restart from Checkpoint, Return to Village. Moving down shows each one's details on the right (How to Play uses your own keys). Controls and Accessibility open the settings and come back to the pause menu with Esc. Esc resumes.
14. **Checkpoint and Continue:** play to Beat 3 ("Checkpoint saved"), Esc → Return to Village → Yes. The village now shows **Continue** at the top with "Stage 1 · beat 3 · …" in the detail panel. Continue starts at Beat 3.
15. **Results:** finish the stage (the Continue from step 14 is the quickest way). The results show "Play again" and "Return to Village"; after a Continue the line says "continued from beat 3". Back in the village, Records shows the clear, best grade, time and highest difficulty, and the run under Recent runs.
16. **Co-op:** Play → Same-device co-op. Player 2 joins by pressing Num 4 (or a gamepad button), picks a profile or Guest with left/right, and both press Attack to be ready. On the hero screen each player picks their own hero (the same hero cannot be taken twice). In the pause menu, Restart and Return to Village need both players to confirm.
17. **Settings:** the category rail on the left, each setting shows its scope (Profile or Device). Language switches everything at once, including stage names, objectives, results, banners and move names; after a reload the language stays. Display → Interface size asks "Keep this size?" and changes back after 10 seconds unless you press Keep. Accessibility → Reduced flashing: hits no longer flash the figure white. Audio → Sound effects at 0 % silences the warning beeps.
18. **Remap:** Settings → Controls → Remap controls. Pick Attack, press Y (Jump's key): "Y is already used for Jump" with Replace / Swap / Cancel. Swap, Apply ("Saved."). Turn on the Live tester and hold Y: it shows "Attack". In the game Y now attacks and T jumps. Reset everything restores the defaults. The Player 2 keyboard tab has the numpad and laptop presets.
19. **Profile Data:** rename the profile, create a second profile, switch between them. **Export** downloads a `.ffpsave` file; **Import a backup** with that file first shows what it holds, then "Add them" adds a copy (nothing is overwritten). Daily backups can be restored.
20. **Two tabs:** open the game in a second tab: the village says this profile is open in another tab and changes there are not saved.
21. **Portable:** in the unzipped portable game, finish the setup, then look in the game folder: a `saves` folder with `profile.….json`, `device.json` and a daily backup. Close the console, start again: the village opens with your profile.

## M11 · Progression, Academy, Guide and Elder's Secrets

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. M11 moves saves to version 2: an M10 profile is upgraded automatically on first load and starts with 0 Credits.

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-1k7hdh
git checkout claude/project-thread-1k7hdh
pnpm install
pnpm dev
```

The portable build:

```powershell
pnpm release
pnpm smoke:portable
```

`pnpm release` writes `release\FightForPeace-0.11.0.zip`.

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
```

### Keys

As in M10 (Player 1: W A S D, Attack T, Jump Y, Guard G, Interact J, Special U, Ultimate H, Team Attack B, Pause Esc). Menus: arrows, Enter, Esc, or a gamepad.

### Steps

1. **Village:** bottom right now shows **Credits: 0** next to your profile name. The menu detail panel describes the Store and the Guide (they are no longer "later").
2. **Earn Credits:** Play → Solo → Stage 1 (any difficulty) → finish the stage. The results now show **Grade points … / 100**, **Score …** and **Standard Loadout**, then a payout block: "Credits earned", one line each for Stage completed (300), the difficulty bonus, the rank bonus, **First clear (1000)** and achievements such as "The River Flows Again" (150), your Hero Mastery points, and "New best score for this category!".
3. Return to Village: the Credits at the bottom right match the payout. Play the stage again: the first-clear bonus is **not** paid a second time.
4. **Records:** Collection and Records now also lists best scores by category (Standard/Open · Solo/Co-op · difficulty), Hero Mastery levels, all achievements (✓ earned, ○ open with progress) and the Credits history.
5. **Village Store → Techniques:** Mountain's **Skybreak Column** and River's **Waterspout Rise** for 800 each, with their input in your own keys on the right and "Also granted free at … Mastery level 3". After your first clear the two **Ultimates** (Still Mountain, Floodline Passage, 1500) appear too. Buy one (Enter), press Enter again to **equip** it: the status changes Owned → Equipped.
6. **Wardrobe:** buy and equip Millwright's Coat (Mountain) or Reed Courier (River): in the stage the hero is drawn in a different colour (placeholder for the outfit art). **Training Hall** says "No combat styles yet". **Collection:** buy the Village Lantern badge and equip it: the village shows it after your name. Open Sluice stays **Locked** until you have earned "The River Flows Again". With too few Credits the store says how many you still need; "Mark as goal" puts a ★ on an item.
7. **Briefing with owned moves:** Play the stage with the hero whose technique you equipped. The briefing summary shows **Open Loadout** and the bought move in its slot with your key. The results then say **Open Loadout**, and Records keeps it apart from Standard.
8. **Academy:** Village → Academy now opens the Academy (the old Combat Lab is the last item). Pick the hero with left/right. Route **First Steps** has four lessons, each marked New / Practised / Certified / Mastered.
9. **Lesson "Your first chain":** the demonstration plays by itself (your hero performs the chain on the dummy). The panel at the top lists the three moves with **your current keys**. Press T (Attack) to start the guided practice; perform the chain to tick it off, then the independent trial (3 times), then the optional mastery goal (3 times within 15 seconds). "Certified! +100 Credits" and "Mastered! +150 Credits" appear as toasts, once only.
10. **Rebind and see the lesson change:** Esc → Leave lesson. Settings → Controls → Remap controls → Attack → press R → Apply. Back to Academy → "Your first chain": the panel now shows **R** everywhere instead of T.
11. **Gamepad prompts:** during a lesson, press any button on a gamepad: the lesson panel switches to the gamepad's buttons at once; press a key again and it switches back to the keyboard.
12. **Other lessons:** "Move, jump and dash" (walk back from the dummy, jump, dash with a double tap); "Guard and Exact Block" (the trainer attacks: guard once, then two Exact Blocks, mastery: a Counter); "Special and Ultimate" (the attack bar is kept full). The first certificate also earns the achievement "First Lesson" (+100).
13. **Free Practice and My Combos:** Academy → Free Practice → Start practice. Hit the dummy with a chain of 2 or more moves: the panel top left shows the recorded moves with your keys, hits and damage. Esc → **Save last combo** → Leave practice. Academy → My Combos: the combo is there as "Combo 1". Rename it, then **Watch and practise**: your hero plays it back, then "Your turn" and a ✓ when you perform it yourself. Delete removes it.
14. **Technique trials and Cheat Practice:** Free Practice set-up lists the hero's store techniques; tick one you don't own and try it in practice (nothing is paid). Tick Elder's Secrets cards under Cheat Practice: the practice panel says "Cheat Practice".
15. **Guide:** Village → Guide. Sixteen chapters on the left; type in the search box (e.g. "counter") to filter them. Each chapter has text and control cards drawn with your current keys (change a binding and they change).
16. **Elder's Secrets:** Guide → chapter "Elder's Secrets" lists the 4 presets and all 12 cards (Steady Ride and Safe Passage say they have no effect yet). Choose Elder's Secrets: type `safe hart` → "That is not a code the elder knows" (no guessing). Type ` strong-hands ` → Strong Hands gets a ✓ (case, spaces and hyphens do not matter). Click the preset **Calm Battle**: its codes are selected. Done → "Every player has to accept…"; press "Player 1: I understand", then Done.
17. **A Cheat-Assisted run:** play Stage 1. The HUD shows **Cheat-Assisted** under your portrait, the readiness screen and the pause menu show it too. Finish the stage: the results show the Cheat-Assisted line, the payout lines are struck through and **Credits earned: 0**; Records shows "Highest Cheat-Assisted clear" separately.
18. **Cheats from the pause menu:** start a normal run, Esc → **Elder's Secrets** → pick Safe Heart → Player 1: I understand → Done. The pause menu now says Cheat-Assisted, and the hero takes no damage. Return to Village: the next run starts without cheats again (session cheats are chosen per run; hero cheats are remembered as "Use my saved choices for this hero").
19. **Co-op:** with two players, the Elder's Secrets screen shows a column per player; both players have to press their "I understand" before Done works.
20. **Languages:** switch to 简体中文 and Deutsch: the store, Academy, lessons, Guide, Elder's Secrets and results texts are translated.
21. **Not enough Credits:** with fewer than 800 Credits, pick Skybreak Column in the store: a message says how many Credits are missing, nothing is bought. "Mark as goal" puts a ★ next to the price, and it is still there after a reload.
22. **Guide follows your keys:** Guide → "Attacks and chains": the control cards show T for Attack. Rebind Attack (Settings → Controls) and open the chapter again: the cards show the new key. Switch the language to 简体中文: the chapter title is 攻击与连招 and the Elder's Secrets cards are in Chinese.
23. **Technique trial without buying:** Free Practice set-up → tick Skybreak Column ("Not owned: trial only") → Start practice → Up + Special fires it. Leave practice: the store still shows it as not owned, and your Credits are unchanged.
24. **Hero Mastery grant:** keep playing Stage 1 with one hero. When that hero reaches Mastery level 3 (Records → Hero Mastery), the results say "Hero Mastery unlocked: …" and the store shows the Special as Owned without spending Credits.
25. **Continue keeps the mark:** start a Cheat-Assisted run, play to Beat 3 (checkpoint), Return to Village, then Continue. The HUD still shows Cheat-Assisted, and finishing pays 0 Credits.
26. **Guest:** play as Guest (co-op Player 2, or a Guest profile): the results show what the run would pay, but the Guest keeps nothing, and the store says Guests cannot buy items.

## M12 · LAN co-op (lockstep) over your home Wi-Fi

You need two computers on the same home network (not a guest network). PC 1 is your development PC with the repository; PC 2 only needs the portable zip.

### Get and start the build

On PC 1:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm release
```

`pnpm release` writes `release\FightForPeace-0.12.0.zip`. Copy that zip to PC 2 (USB stick or a shared folder), unzip it anywhere there, and double-click `start.bat`.

On PC 1 either start the same zip (unzip `release\FightForPeace-0.12.0.zip` and double-click `start.bat`) or run the development server:

```powershell
pnpm dev
```

and open `http://localhost:5173`. Both ways host rooms. Both computers must run the same version (0.12.0), otherwise the lobby refuses to join (that is test step 10).

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-aaru51
git checkout claude/project-thread-aaru51
pnpm install
pnpm release
```

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
pnpm smoke:portable
```

### Keys

As in M10 on each computer (W A S D, Attack T, Jump Y, Guard G, Interact J, Special U, Ultimate H, Team Attack B, Pause Esc). Each computer's player uses that computer's keyboard or gamepad. Menus: arrows, Enter, Esc, or the mouse.

### Steps

1. **Host:** on PC 1, Village → Play → **Wi-Fi co-op** (it is no longer greyed out) → **Host a game**. The screen shows **Address** (for example 192.168.1.23), **Port** (7350) and a four-letter **Room code**, plus the Windows Firewall hint. If the computer has more than one network address, the others are listed underneath.
2. **Firewall:** the first time, Windows shows "Windows Defender Firewall has blocked some features of Node.js". Tick **Private networks** and press **Allow access**. (If you pressed Cancel by mistake: Windows Security → Firewall → Allow an app → Node.js → tick Private.)
3. **Join:** on PC 2, Play → Wi-Fi co-op → **Join a game**. Type PC 1's address, the port and the code (lower case and spaces are fine) → **Join**. Both computers now show the **Wi-Fi lobby**: Player 1 · Host and Player 2 · Guest with both names.
4. **Lobby:** each player changes only their own hero (click the Hero line or use left/right). You cannot pick the hero the other player has. Only the host can change the difficulty; when the host changes it, both "Ready" marks are cleared. The guest sees the difficulty and "The host chooses the difficulty."
5. **Start:** both press **Ready**. Stage 1 starts on both computers at the same moment. Both heroes appear on both screens, both HUD clusters (Player 1 left, Player 2 right) show, and under the stage title a small line says **Wi-Fi · input delay 2 frames · … ms** (2 or 3 frames on a normal home network).
6. **Play together:** walk, fight and free a worker together through Beat 1 and Beat 2. Each player controls only their own hero. Both screens should show the same thing (same enemy positions, same health bars). The game should feel like same-device play with a tiny delay.
7. **Courtesy hold:** on PC 2 click another window (or Alt+Tab). Both games stop at once. PC 1 shows "Player 2 left the game window.", "✓ Player 1: ready", "Player 2: not ready yet" and after 3 seconds "Waiting for Player 2 to come back: 60 s, then the session ends." Coming back to the game window on PC 2 does **not** start play by itself: PC 2 shows "You left the game window." and **Ready to continue**. Press it (or Esc): both show "Play resumes in 3, 2, 1", then play continues on both from the same moment.
8. **Pause:** press Esc on PC 1. Both games pause: "Player 1 paused the game." Open **Settings (this computer only)**, change the volume or the HUD size, go back. Press **Ready to continue** on PC 1: PC 1 now shows "✓ Player 1: ready" and waits; press it on PC 2 too, then the countdown starts.
9. **End session:** pause again, then **End session** on PC 2. PC 2 returns to the village; PC 1 shows "Session ended · Player 2 left the session." and "Wi-Fi games keep no checkpoint…". Back to the village: **Continue** is not offered for this run.
10. **Wrong code / other version:** host again on PC 1; on PC 2 type a wrong code → "That room code is not right…". Type a wrong address (for example 192.168.1.250) → after a few seconds "No game answered at that address and port…". (If you still have the 0.11.0 zip, a 0.11.0 game cannot join at all; the version check itself is covered by the automated test.)
11. **Firewall blocked (optional):** if PC 2 cannot reach PC 1 at all, check step 2 and that both are on the same Wi-Fi. "AP isolation" or a guest network blocks computers from seeing each other.
12. **Finish the stage together:** play all of Stage 1 to the results. Each computer shows the results; each computer's player gets their Credits and records on their own profile (look at the Credits in each village). Back to the village on one computer ends the session on the other ("Player 1 returned to the village.").
13. **Lost connection:** start a new Wi-Fi game, then close the black server window on PC 1 (or turn off PC 1's Wi-Fi). Within about 10 seconds PC 2 shows "Session ended · The connection to the other computer was lost."
14. **Languages:** switch PC 2 to 简体中文 or Deutsch: the Wi-Fi screens, lobby and hold panels are translated.
15. **Solo and same-device co-op still work:** Play → Solo and Play → Same-device co-op behave exactly as in M11.

## M13 · Media integration and cinematics

Stage 1 now plays with the delivered media: the six Flow clips as the intro cinematic (with subtitles), the ending cinematic before the results, the seamless title loop behind the village menu, the Stage 1 music "Water Held Back" (only the victory stinger is a real recording; the other states are quiet placeholder loops in each cue's tempo), placeholder sounds for hits, blocks and Ultimates through the priority mix, and the delivered effect sheets (hit sparks, guard flashes, dust, Ultimate auras, breaker and team bursts). Use headphones or speakers.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173`. For the portable build instead: `pnpm release`, unzip `release\FightForPeace-0.13.0.zip` and double-click `start.bat` (the zip is about 20 MB bigger: the clips).

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-pw6v3u
git checkout claude/project-thread-pw6v3u
pnpm install
pnpm dev
```

Optional, the automated checks (they also run on GitHub):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
pnpm smoke:portable
```

### Keys

As in M10 (W A S D, Attack T, Jump Y, Guard G, Interact J, Special U, Ultimate H, Team Attack B, Pause Esc). In a cinematic: Attack (T or Enter) next shot, S (Down) pause and resume, Esc skip; or the Pause, Skip and Next buttons top right.

### Steps

1. **Title loop and menu music:** start the game. Behind the village menu the title clip moves (river, mill, bridge) and loops without a jump. After your first click or key press a quiet music loop starts (placeholder for "River Before Silence"). Settings → Audio shows "Now playing: River Before Silence · title".
2. **Intro cinematic:** Play → Solo → Stage 1 → a hero. The intro plays the six clips, each with its English subtitle at the bottom ("Narrator: …"), and the clips' own sound (Flow ambience, at the Music volume). The counter top right shows "Next (1/6)". The menu music is silent while the clips play.
3. **Pause, next, skip:** press S: the clip and the subtitle freeze, the button says Resume; press S again. Press T: the next shot starts at once. Press Esc: the elder's briefing opens.
4. **Still pictures:** Settings → Accessibility → **Cinematics → Still pictures with subtitles**. Go back: the title clip is replaced by the still menu picture. Start Stage 1 again: the intro shows the same six shots as pictures with "Still pictures" top right, the same subtitles at the same pace, and now the intro music plays underneath. Set it back to **Video clips** afterwards.
5. **Languages:** set Settings → Language → 简体中文 or Deutsch and start Stage 1 again: the intro subtitles, speaker labels, buttons and the new settings are translated. (A language change in the middle of a cinematic applies from the next subtitle line, never inside one; the automated tests cover this.)
6. **Stage music:** in Beat 1 (dry fields) a new loop plays ("Fields Without Water"). When enemies lock the camera it changes to a busier combat loop on the next bar, and back after the wave. Bridge, mill and canal each have their own loop; Settings → Audio (from the pause menu) shows the cue and state. The pause menu makes the music quieter, not silent.
7. **Effects and sounds:** fight. Ordinary hits show a small gold spark and a short tap; heavy hits, wall bounces and weapon hits a bigger spark with a few flecks and a slight shake; an Exact Block or Counter a pale-blue ring or chevron with a distinct chime; an Ultimate a tall ochre (Mountain) or teal (River) aura, a brief white flash and a rising sweep; dashes and knockdowns a dust puff. In a crowded fight the screen should not turn into a wall of sparks: the hit marks always show, the extra flecks are limited.
8. **Effect settings:** Settings → Accessibility → **Sparks and particles: Reduced / Off**: the flecks shrink or disappear but every hit mark stays. **Reduced flashing: On** removes the white flash; **Reduced camera shake: On** removes the shake.
9. **Boss music:** at the Sluice Commander a faster loop plays; at each phase change you hear a short rising sting before the next phase's loop, and when he surrenders a closing sting.
10. **Ending and victory:** secure the evidence. Before the results the ending plays: the gate opening, the village by the water (if you freed every worker: "Every worker came home…"; otherwise: "…still waiting for those not yet home."), and the sponsor's seal (with a second line if you found every clue). Skip or let it finish: the results open and the real victory music (MUS-STINGER-VICTORY) plays once.
11. **Volumes:** Settings → Audio has Master, Music, Sound effects, Voices, **Ambience** and **Interface sounds**. Music at 0 silences the loops and the clips' sound; Sound effects at 0 silences hits and warnings.
12. **Portable zip:** `pnpm release`, start the zip with `start.bat`: the intro clips and title loop play there too (also when you press Next quickly).
13. **Wi-Fi co-op** (if you have PC 2 at hand): a Wi-Fi game ends straight on the results (no ending cinematic), everything else as in M12.

## M14 · Slice hardening (final Stage 1 acceptance)

M14 checks the whole slice: the game tests your browser and says what it can do (Settings → **System check**), a new lowest Auto Quality step keeps slow laptops in real time, every button prompt follows language, layout, gamepad and rebinding (and is read out in your language by screen readers), Player 2 on the keyboard now has a Back/Pause key (**Num +**, or **Backspace** with the laptop set), and the gate courtyard's five enemies now arrive in two groups (it was harder than the boss on Medium). The evidence for every line of spec §19 is in `docs/review/08-slice-acceptance.md`.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173`. For the portable build: `pnpm release`, unzip `release\FightForPeace-0.14.0.zip` and double-click `start.bat`.

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-qcmrgs
git checkout claude/project-thread-qcmrgs
pnpm install
pnpm dev
```

Optional, the automated checks (they also run on GitHub; `pnpm e2e` now includes the accessibility audit, the German/Chinese layout sweep and a throttled performance test):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
pnpm release
$env:FFP_SMOKE_BROWSER = "msedge"; pnpm smoke:portable; Remove-Item Env:FFP_SMOKE_BROWSER
```

The last line unzips the release, starts it with `start.bat` and plays the first launch in Microsoft Edge; it writes `release\system-check-msedge.json` and a screenshot.

### Keys

As in M10 (W A S D, Attack T, Jump Y, Guard G, Interact J, Special U, Ultimate H, Team Attack B, Pause Esc). Player 2 on the numpad: arrows, Num 4/5/6, Num 1/2/3, Num 0, **Pause Num +** (new).

### Steps

1. **System check in each browser:** in Chrome, Edge and Firefox (and Safari on a Mac if you have one), open the game, Settings → **System check**. Every line should say *Available*; Drawing says *WebGL*, Video *WebM* (Safari: *MP4*), Saving *in this browser* (portable zip: *in the game folder*). Note any *Missing* line and the browser.
2. **Full Stage 1 on Medium, solo:** play the whole stage from the intro to the results with either founder. Nothing should stop you from progressing. At the **gate courtyard** (beat 7) two Recruits and a Shield come first; a Runner and a Lookout join when one of them is left. Tell me if the courtyard or the Sluice Commander feels too hard or too easy on Medium.
3. **Low-end laptop (if you have one):** play the courtyard on the slowest PC. Then Settings → System check → *Performance*: the simulation line should say about **60 steps per second**. On a slow PC the drawing level goes down by itself, at worst to *Lowest (lower resolution)*: the picture gets a little softer, the fight stays the same speed. Settings → Display → Presentation quality now also offers *Medium* and *Lowest*; *Full screen* switches full screen on and off.
4. **Measure again:** in System check press *Measure again*, play a minute, come back: the numbers are from that minute.
5. **Player 2 on the keyboard:** Play → Same-device co-op, Player 2 joins with Num 4. In hero selection both confirm, then Player 2 presses **Num +**: Player 2's hero is unconfirmed again and the hint shows the Num + key (before M14 it said "Not assigned"). In the stage Num + pauses for both.
6. **German and Chinese:** Settings → Language → Deutsch, then 简体中文: walk through the village, Settings (all categories, including System check), Play → stage and hero selection. No label should be cut off or run out of its box, and nothing should be in English except names. With Deutsch, a key such as Space now shows as **Leertaste**.
7. **Reduce motion:** in Windows Settings → Accessibility → Visual effects, switch **Animation effects** off, then start the game with a new profile (Settings → Profile → New profile, or a private browser window): the first-launch page already has *Reduced flashing* on. Switch Animation effects back afterwards.
8. **Screen reader (optional):** with Windows Narrator (Ctrl + Win + Enter) on the Guide page, the key prompts are read as "T key" in English and "Taste T" in German.

## M14 follow-up · Hard and above are harder than Medium (0.14.1)

Before this fix, Hard, Extreme and Ultimate played no harder than Medium for the test bot (sometimes easier). Now, from Hard up, enemies attack sooner after each attack, answer straight after blocking one of your hits instead of hiding behind their guard, stop guarding when their Defense bar is almost empty, food restores less, and each fight gets one more enemy per step (Hard, Extreme, Ultimate; co-op gets extra ones). On Hard the Sluice Commander's helpers are a Runner and a Shield instead of two Recruits. Easy and Medium are unchanged. Numbers: `docs/review/08-slice-acceptance.md`, section 5.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173`. To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-qcmrgs
git checkout claude/project-thread-qcmrgs
pnpm install
pnpm dev
```

Optional, the automated checks (the balance check now plays every beat on all five difficulties and takes about 40 seconds):

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
```

### Steps

1. **Medium is unchanged:** play the gate courtyard on Medium as in M14 step 2: two Recruits and a Shield, then a Runner and a Lookout. It should feel the same as before.
2. **Hard, solo:** Play → Solo → Stage 1 on **Hard**, either founder, and play from the start to at least the bridge. The first fight has one enemy more (a Runner); after you block or hit into an enemy's guard, it hits back quickly instead of standing in its guard. It should feel clearly harder than Medium, but still fair.
3. **Hard courtyard and boss:** press **F1** for the Lab panel, pick *Stage 1* with difficulty **Hard** and the courtyard beat, start. The second group now brings a Shield as well as the Runner and Lookout, and one Recruit is the Black-Iron Enforcer. Then pick the **sluice** beat: when the Commander picks up the Handwheel (phase 2), a **Runner and a Shield** come in, not two Recruits.
4. **Extreme and Ultimate (F1 panel, they are still locked in the normal menu):** same panel, difficulty **Extreme**, then **Ultimate**, the dry fields beat: each step has one more enemy (a Lookout in the second fight on Extreme, a Shield on Ultimate) and enemies come back faster. Ultimate should feel very hard.
5. **Food:** on Hard, get hurt in the dry fields, then walk over the food at the end of the beat: it restores less Health than on Medium (85 %; Extreme 70 %, Ultimate 60 %).
6. **Co-op on Hard (optional):** Same-device co-op on Hard: each fight has one extra enemy compared to solo Hard. Tell me if the Commander still feels too easy in co-op on Extreme (the test bots still beat him as often as on Medium).

## M14 follow-up 2 · Co-op boss on Extreme and Ultimate (0.14.2)

Before this fix, two players beat the Sluice Commander on Extreme about as often as on Medium. He kept raising his guard toward one player while the other hit him in the back, and in the first phase he fought both players alone. Now, from Hard up, an enemy standing between the two players no longer guards (it attacks or moves instead). In co-op on **Extreme** and **Ultimate**, a Runner and a Recruit come in with the Commander at the start, and on Ultimate another Runner joins when he goes to the winch (phase 3). Solo play and Easy/Medium are unchanged. The test bots now beat the co-op boss 11 / 10 / 7 / 6 times out of 12 on Medium / Hard / Extreme / Ultimate (before: 11 / 9 / 12 / 11).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173`. To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-qcmrgs
git checkout claude/project-thread-qcmrgs
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
```

### Steps

You need two players on one keyboard (Player 2 on the numpad, joins with **Num 4**) or a gamepad for Player 2.

1. **Co-op boss on Medium (unchanged):** open the Combat Lab (Village → Academy → Combat Lab, the last item), Player 2 joins with **Num 4**. Press **F1** for the Lab panel, pick *Stage 1*, difficulty **Medium**, **Start at beat 8** (the sluice), Start; both players should be in the fight. The Commander starts alone; two Recruits join in phase 2.
2. **Co-op boss on Extreme:** same F1 panel, difficulty **Extreme**, sluice beat, with both players in. A **Runner and a Recruit** come in with the Commander right at the start; in phase 2 a Runner and a Shield join. It should be clearly harder than on Medium.
3. **Stand on both sides of him:** on Extreme, one player in front of the Commander and one behind. He should not just stand and block one of you; he turns and attacks, or steps away.
4. **Co-op boss on Ultimate:** same panel, **Ultimate**, sluice beat. As on Extreme, and when he goes to the winch (phase 3) another Runner joins.
5. **Solo check:** with only Player 1 on Extreme, the sluice beat: the Commander starts alone (the extra start supports are co-op only).

## M15 · Network phase 2: no input delay, recovery, host takeover and rejoin (0.15.0)

Wi-Fi co-op now shows your own moves at once (no input delay); the other player's moves that arrive late are corrected by a short rollback. A pulled cable, a closed window or a player who stays away no longer ends the session: the missing player's hero first holds its guard, then a restricted "survival proxy" keeps it safe (it follows the other hero, blocks and uses basic attacks; it never uses meter, items, weapons or makes choices) until the player is back. If the host drops out, the guest's computer takes over and the host rejoins through it. You need two computers on the same home network, as in M12.

### Get and start the build

On PC 1:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm release
```

`pnpm release` writes `release\FightForPeace-0.15.0.zip`. Copy it to PC 2, unzip it there and double-click `start.bat`. On PC 1 either start the same zip or run `pnpm dev` and open `http://localhost:5173`. Both computers must run 0.15.0 (a 0.14 copy is refused in the lobby).

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-6rrgxj
git checkout claude/project-thread-6rrgxj
pnpm install
pnpm release
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
pnpm smoke:portable
```

### Steps

1. **Start as in M12:** PC 1 Play → Wi-Fi co-op → Host a game; PC 2 Join a game with PC 1's address, port and code; both pick a hero and press Ready.
2. **No input delay:** the line under the stage title now reads **Wi-Fi · input delay 0 · rollbacks … · … ms**. Walk and attack on both computers: your own hero answers at once, like solo play. The other hero may very rarely jump a few pixels when its moves arrive late (that is the rollback). The rollbacks number grows; the delay should stay 0 on a home network (it can rise to 1–3 only if one computer keeps waiting).
3. **Same game on both screens:** fight through Beat 1 together. Enemy positions and health bars must match on both screens.
4. **Pull the cable on PC 2** (or switch off PC 2's Wi-Fi) for about 5 seconds, then plug it back in. PC 1 keeps playing without waiting; after about 1.5 s it shows "Player 2 is disconnected. Their hero holds its guard." and after 3 more seconds "…follows you, guards and uses basic attacks until they return." PC 2 shows "The connection to Player 1 was lost. Reconnecting…" with a countdown. After the cable is back, PC 2 jumps to PC 1's game and Player 2 controls their hero again within a second or two. Both screens show the same thing again.
5. **Long cable pull on PC 2 (optional):** as step 4 but for about 15 seconds. After 6 seconds PC 2 continues on its own ("this computer leads") with Player 1's hero on the proxy. When the cable is back, PC 1's game wins: PC 2 jumps back to PC 1's game and both play on together.
6. **Stay away (courtesy hold):** on PC 2 click another window and stay there. Both games stop; PC 1 shows "Player 2 left the game window." and "If Player 2 is not back in 3 s, play continues…". After 3 s PC 1 counts down and plays on with Player 2's hero guarding, then on the proxy. Go back to PC 2: it shows **You are out of the game** with **Rejoin**. Press it: PC 2 jumps to the current game and Player 2 takes the hero over at the next safe moment (not in the middle of a proxy attack).
7. **Close the guest's window:** close the browser tab (or the whole zip) on PC 2. PC 1 plays on, Player 2's hero on guard and then on the proxy. Start the game again on PC 2, Wi-Fi co-op → Join a game with the **same** address, port and code: PC 2 goes straight into the running game as Player 2 (no lobby).
8. **Close the host's window:** close the browser tab on PC 1 (leave the black server window open, or close it too). PC 2 takes over at once and keeps playing; the line under the title reads "Wi-Fi · this computer leads …", and a note shows "They can rejoin with Wi-Fi co-op → Join: address … · port … · code …". (The first time, Windows Firewall on PC 2 may ask about Node.js: allow private networks.) On PC 1 open the game again, Wi-Fi co-op → Join a game, and type PC 2's address, port and code from that note: PC 1 goes into the running game as Player 1, and PC 2 stays the leading computer.
9. **Pause and End session still work:** Esc on either computer pauses both, both confirm, countdown, play on. End session on one computer still ends it on the other ("Player N left the session.").
10. **Results once:** play a session to the Stage 1 results (it can include a reconnect from step 4). Each computer's player gets the Credits and records once (check the Credits in each village before and after). Rejoining or a takeover never gives them twice.
11. **Languages:** switch PC 2 to 简体中文 or Deutsch and repeat step 4 or 6: the new notices, the away panel and the badge are translated.
12. **Solo and same-device co-op:** Play → Solo and Same-device co-op behave exactly as in M14.

## M16 · Four heroes: Wind Sentinel and Fire Warden (0.16.0)

The twins join the roster. **Wind Sentinel** is a fast, mobile guard: quick jabs, a whiff-punish follow-up, wide sweeps and launchers. **Fire Warden** is a planted bruiser: some of his moves turn into a takedown when they connect ("contact-confirmed"), and big enemies (the Black-Iron Enforcer and the Commander) resist those takedowns unless they are staggered or guard-crushed. Every hero can now pair with every other one (six pairs, never the same hero twice). The twins together get two extra handoffs, **Crosswind Temper** (Wind → Fire) and **Rising Ember Relay** (Fire → Wind), and their own team finisher, **Twin Guardians' Accord**. Any pair that includes a founder (Mountain or River) uses Confluence Strike, as before.

Two readings I chose (tell me if you want them different): mixed pairs (a founder with a twin) use Confluence Strike, and Wind's Clear-Sky Return only follows Slipstream Backfist when the backfist hits an enemy in the recovery of its own attack (a whiff punish), or when the Lab's "Counter-hit dummies" option is on.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Combat Lab (or Village → Academy → Combat Lab). If Vite prints another port, use that one. Stop the server with `Ctrl+C`.

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-8zvpuk
git checkout claude/project-thread-8zvpuk
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
```

Keys as before. Player 1: move W A S D, Attack T, Jump Y, Guard G, Grab J, Special U, Ultimate H, Team Attack B. Player 2 joins with Num 4 (Attack Num 4, Jump Num 5, Special Num 6, Ultimate Num 2, Team Attack Num 0). F2 opens the Lab settings, F5 the move list. Player 1 starts on the left facing right, so "forward" is D and "backward" is A.

### Steps

1. **Pick the twins in the Lab:** open the Lab, press **F2**, set *Player 1 hero* to **wind**. The panel says "hero Wind Sentinel", F5 lists Windmark Jab, Crossline Reverse, Horizon Heel and the rest. In F2 also tick **Infinite attack meter**. Close F2.
2. **Wind Sentinel basics:** next to Dummy 1: T T T (three-hit string), W + T (Northwind Rise launches), then Y and T in the air. The low attack (D D, then T + G together) is Grass-Cutter Sweep and knocks the dummy down; T on the downed dummy is Skimming Palm. Each hit shows the Wind sprite, not a placeholder.
3. **Wind Specials and Ultimate:** U (Windbreak Combination), D + U (Gale Passage, she slides through), A + U (Skyward Sentinel, a rising guard that launches), H (Four-Wind Vigil, with its own effect burst). Grab with J, then T for strikes and J to throw.
4. **Whiff punish:** A + T (Slipstream Backfist) then D + T right after the hit. With the default settings the second press does **not** become Clear-Sky Return (the Lab may show the reason "needs a whiff punish"). Now press F2 and tick **Counter-hit dummies**. Repeat: A + T, D + T now gives **Clear-Sky Return**. Untick the option again.
5. **Fire Warden basics:** F2, set *Player 1 hero* to **fire**. T T T (Spark Jab, Hammer Cross, Furnace Heel), W + T (Rising Brand launches), the low attack (D D, then T + G: Ashline Reap) knocks the dummy down, and D + T on the downed dummy is **Rising Cast**: it lifts the dummy back onto its feet in a short stagger.
6. **Contact-confirmed takedowns:** D + U (Flashpoint Clinch) next to the dummy: when it connects, it turns by itself into **Flashpoint Takedown** (the dummy goes down). From too far away it whiffs and nothing follows. H (Warden's Crucible) next to the dummy: on contact it becomes **Crucible Takedown**.
7. **Large enemies resist:** press **F1** for the Arena panel, pick *Stage 1* on **Hard**, start at the **courtyard** beat, as Fire Warden. Against the Black-Iron Enforcer, Flashpoint Clinch hits but does **not** turn into the takedown, and Warden's Crucible becomes the shorter **Crucible Braced Strike** instead. In the boss fight (start at beat 8, the sluice) the Commander resists the same way until its resolve breaks ("STAGGER"); then Warden's Crucible becomes the full takedown again. End returns to the Lab.
8. **Hero selection:** open `http://localhost:5173`, Play → Solo → ready → pick a stage → on the hero screen press D (or A) to cycle: Mountain Guardian, River Scout, Wind Sentinel, Fire Warden, and back. Each has its own portrait. In same-device co-op the second player cannot pick the hero the first player already has (the four heroes give six possible pairs).
9. **Every pair, ordinary handoff and Confluence Strike:** in the Lab with Player 2 joined (Num 4), try for example Mountain + Wind, River + Fire. P1 W + T launches the dummy, P2 W + Num 4 (or jump and attack) takes over: "HANDOFF", the Co-op panel counts handoffs. Then P1 T to stagger the dummy, B to invite and P2 Num 0 to confirm: **Confluence Strike** lands.
10. **Twin handoffs:** set P1 to **wind** and P2 to **fire** in F2. P1 W + T launches the dummy: the Co-op panel line reads "handoff on Dummy 1: airborne (Crosswind Temper) …". P2 W + Num 4 (Rising Brand) takes it: "handoffs 1 (reciprocal 1)". Then P2's backward Special (Player 2 faces left, so right arrow + Num 6: Furnace Rising) launches the dummy: the line names **Rising Ember Relay**; P1 jumps in with Y and D + T: "reciprocal 2".
11. **Twin Guardians' Accord:** still Wind + Fire, both meters full. P1 T to stagger, B to invite, P2 Num 0: the finisher is **Twin Guardians' Accord** (its own effect burst, not Confluence Strike). The Accord is also allowed against the resisting Commander in the boss fight, where Confluence Strike is refused.
12. **Languages:** switch to 简体中文 in Settings: the twins are 风神 and 火神, and their moves, the Accord and the two handoff routes are translated. Deutsch keeps the English hero names with German move names.
13. **Founders unchanged:** Mountain Guardian and River Scout play exactly as in M15 (the old golden replays were re-recorded only because the save state now carries the new fields; their results did not change).

## M17 · Mounted system: the greybox pursuit corridor (0.17.0)

The heroes can now ride. Each player gets a **civil-protection bike** (same bike, different plate: P1 **CP-07**, P2 **CP-12**) on a guided pursuit road: the bike always rolls forward at a safe speed, you steer freely across the road (soft lanes pull you back gently when you let go), and you can ride a bit faster or slower. Each hero has **Health** and a visible **Stability** bar. Hits from **Road Riders** and riding into barriers cost Stability; at 0 the bar flashes (**critical, warned**) and the next hit is a **safe crash**: the hero slides off and comes back at the last recovery gate (solo), or, in co-op, waits for a **rescue** (the partner rides alongside and presses Team Attack). Stability slowly refills when you are not hit. A mounted hit never takes the last Health point.

Every hero has six mounted moves: Attack (alongside), Up/Down + Attack (a kick into the next lane), Jump (hop over barriers; on a ramp it is a long ramp hop), Guard (lean: dodges an attack at the right moment and gives a little Stability back), Special (free) and Ultimate (needs a full Attack Bar). Road Riders come in warned (they ride beside you for a moment first), never more than one attack at a time on Medium (two on Hard and above, never both on one hero), and some go after the **equipment** by the road (valve, irrigation pump, signal mast): hit them during their wind-up to save it. At the gate you get the **Civil-Protection Response Record** (Response, Protection, Control, Stability, Assistance, each S/A/B/C, plus Mounted Mastery). The new cheat **STEADYRIDE** keeps Stability full (hits still shake you; the run is marked Cheat-Assisted).

Readings I chose (tell me if you want them different): the pursuit is in the **Lab only** for now (it comes into the stage flow later); a Road Rider knocked off its bike stays at the road edge (fighting on foot comes in M19); the rescue button is **Team Attack** (B / Num 0) next to the downed partner.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?pursuit=perimeter-pursuit` to start the pursuit directly (add `&difficulty=hard`, for example, for another difficulty), or `http://localhost:5173/?lab` and pick it in the Arena panel. If Vite prints another port, use that one. Stop the server with `Ctrl+C`.

To test the branch before it is merged instead of `main`:

```powershell
git fetch origin claude/project-thread-hli672
git checkout claude/project-thread-hli672
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

Keys on the bike: **P1** W / S steer, D faster, A slower, T attack (W/S + T kick), Y hop, G lean, U Special, H Ultimate, B rescue. **P2** ↑ / ↓ steer, → faster, ← slower, Num 4 attack, Num 5 hop, Num 1 lean, Num 6 Special, Num 2 Ultimate, Num 0 rescue. The hint bar at the bottom shows each hero's move names.

### Test steps

1. **Start the pursuit:** open `http://localhost:5173/?lab`, press **F1**, pick **Perimeter Pursuit (mounted pursuit, greybox)** on **Medium**, and start it. You ride Mountain Guardian on the CP-07 bike. The top shows the goal, a progress bar with the recovery gates, and "…% to the gate".
2. **Riding:** let go of every key: the bike keeps rolling and settles into a lane. Hold W or S: it steers smoothly and stops at the road edge (also where the road narrows and bends). Hold D: faster; hold A: slower, but never stopped.
3. **Obstacles:** ride into an orange barrier: the bike shakes and Stability drops (Health does not). Next time press **Y** just before it: you hop over it with no loss. Hop on a ramp: a longer, higher hop.
4. **Road Riders:** the first one appears after the first obstacles and rides beside you before it attacks (its wind-up is shown). Hit it with **T** when it is right beside you, or **W/S + T** when it is one lane away (a missed kick makes your steering sluggish for a moment). Hit it until its bar is empty (critical): the next hit knocks it off its bike and it stays at the road edge.
5. **Lean:** when a Road Rider winds up, press **G** at the right moment: "EVADED" and a little Stability back.
6. **Crash and recovery (solo):** let Road Riders hit you until Stability is 0: the bar flashes and "CRITICAL" appears. The next hit is a safe crash: you slide off and restart at the last recovery gate with full Stability and a short protection. Nothing else is lost.
7. **Equipment:** near the valve (top of the road) a Road Rider heads for it. Hit it while it winds up: "INTERCEPT", and the valve stays whole. If you let it kick, the valve is shown damaged and Protection in the record goes down.
8. **Special and Ultimate:** U uses Rampart Escort (no bar needed). Fill the Attack Bar by hitting riders, then H: Open Gate Convoy clears the riders around you and empties the bar.
9. **Response Record:** ride to the greenhouse gate. The Civil-Protection Response Record shows the five lines with S/A/B/C. Home rides again, End goes back to the Lab.
10. **All four heroes:** repeat a short ride with River Scout, Wind Sentinel and Fire Warden (F2, *Player 1 hero*). Each has its own six mounted moves (the hint bar names them). Fire Warden's lean is shorter and his missed kick costs more than Wind Sentinel's.
11. **Co-op:** press **Num 4** to join Player 2 on the CP-12 bike. The camera follows both; if one rides far ahead, that bike slows down and the other gets a little boost, so nobody leaves the screen. The bikes can overlap and never hit each other.
12. **Co-op rescue:** let P2 crash (Stability 0, then one more hit). "RESCUE!" appears over P2 with a short countdown. Ride P1 next to it and press **B**: "RESCUED", P2 rides on with a little Stability. Try again and do not rescue: P2 waits and rejoins at the next recovery gate. If both crash, both restart at the last recovery gate.
13. **Difficulties:** try Easy (fewer riders, softer hits, slower wind-ups) and Hard (two riders can attack at once, but never both the same hero). The warnings and the rescue time stay the same on every difficulty.
14. **STEADYRIDE:** in the Arena panel tick **STEADYRIDE** and start again (or tick *Steering assistance* for a stronger lane pull). Hits still shake the bike but Stability stays full. At the gate the Response Record says "Cheat-Assisted: story progress only, no records".
15. **Languages:** switch to 简体中文 and Deutsch in Settings: the HUD, the move names, the Road Rider moves, the equipment and the Response Record are translated.

## M18 · Advanced weapons, containers and the Preservation Ledger (0.18.0)

There's a new **Greenhouse Test Room**. It is greybox (simple shapes, no final art) and is where all the new Stage 2 systems come together.

**Preservation Ledger.** This is the panel at the top right. It tracks crop beds, a medicinal bed, seedlings on a rack, fish and shrimp tanks, an aeration line, a circulation pump, filtration, glazing and the loading shutter. Each one shows:

- a condition bar
- its state in words: sound, damaged, critical, safe fallback or lost

Above the list is a grade: Flourishing, Sustained, Strained or Damaged.

**Damage.** Enemy strikes, bodies knocked into things, a falling rack and a grenade blast all cost condition. Damage is bounded: each hit takes at most a fixed amount, and a short pause follows before the next one counts. Essential systems never drop below **safe fallback**. Hold **Interact** (J) next to anything damaged to repair it.

**Containers.**

- *Protected* containers (tote, meal carrier, cabinets, locker) open with **Interact** and never take damage.
- *Breakable* ones (Raider Case, Stolen Cargo Crate, Damaged Irrigation Housing) open only when you hit them.

They hold greenhouse food and weapons.

**Pantry.** You eat food by walking over it:

- Wrap and Rice Bowl restore Health.
- Broth restores Defense.
- Rice Cake fills the Attack Bar.
- The rare Harvest Stew gives a bit of all three.

A hero who is already full leaves the food for the partner.

**New weapons.**

- **Service Lance:** two-handed, long reach. Its hook pulls enemies. Press Interact next to a fallen rack while holding it to right the rack at once.
- **Six-Round Sidearm:** exactly 6 shots. Each shot shows a red warning line first, locks you in place and costs Defense. When it's empty, the same button does a pistol-whip.
- **Support Gun:** 24 rounds, shoots 3-round bursts with recoil. When it's empty you strike with the stock.
- **Breaching Grenade:** see the drill below.

**Room pieces.**

- **Seedling rack:** hits make it loose, then it topples onto enemies and drops a support rail you can use as a weapon.
- **Purge-jet valve:** a warned water jet along a marked lane. It pushes everyone and hurts only enemies.
- **Redirect wheel:** hold Interact to swing the jet to the other lane and stabilise the tanks. It's faster with two players.
- **Cargo strap:** ties up the enemy nearest to it inside the marked cargo bay.
- **Grenade drill:** a thrower on the right visibly removes, arms, aims and throws a grenade. Each step has a caption and a sound.

**Choices I made (tell me if you want them different):**

- Heroes' own strikes never damage crops or systems. Only enemies, knocked bodies, the rack and blasts do.
- The purge jet pushes heroes but never hurts them.
- If you interrupt the thrower before it arms the grenade, the grenade drops unarmed and is made safe as soon as you pick it up.
- The grade thresholds are candidates: 90 / 70 / 45.
- Until M19 adds the Stage 2 enemies, the room's enemies are Recruits and Runners standing in for the Claim-Hands.
- The room lives only in the Lab for now.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?greenhouse=greenhouse-test-room` to go straight into the room. Add `&difficulty=hard` for another difficulty. You can also open `http://localhost:5173/?lab`, press F1 and pick **Greenhouse Test Room (Preservation Ledger, greybox)** in the Arena panel. If Vite prints another port, use that one. Stop the server with `Ctrl+C`.

To test the branch before it is merged, instead of `main`:

```powershell
git fetch origin claude/project-thread-mh263l
git checkout claude/project-thread-mh263l
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

**Interact** is **J** for P1 and **Num 3** for P2 (the same key as Grab).

### Test steps

1. **Open the room:** go to `http://localhost:5173/?greenhouse=greenhouse-test-room`. You see the greybox greenhouse with every object labelled. The Ledger panel at the top right shows **Flourishing · 100%**, circulation running, and every asset as *sound*.
2. **Protected container:** walk to the **Clinic Cabinet** (back left). The prompt says "Interact: open". Press **J**: the cabinet opens and the Community Harvest Stew appears. Walk over the stew to eat it once you've taken some damage.
3. **Maintenance Locker:** open it the same way. Pick up the **Service Lance** with J and try its moves: Attack, the long Forward Attack, the hook (Back Attack), and air, dash, low and throw.
4. **Breakable containers:** hit the **Raider Case** (middle) until it breaks open. It holds the **Six-Round Sidearm** and a Rice Cake. Try to hit a protected container: nothing happens to it.
5. **Sidearm:** pick it up and attack. A red line flashes first, then the shot fires, and Defense goes down a little. Fire all 6 shots: the weapon tag counts down to 0/6. After that the same button does a pistol-whip. With too little Defense, the shot is refused ("not enough Defense to fire").
6. **Pantry:** take some hits, then walk over the **Fresh Greenhouse Wrap** (left): Health goes up and the wrap is gone. With full Health you walk over food without eating it.
7. **Ledger damage and repair:** let the enemies fight near the crop beds or tanks. When a strike reaches an asset, its bar drops and its state word changes (damaged, critical). The grade in the panel follows. Stand next to the damaged asset and **hold J**: "Hold Interact: repair", and the bar refills step by step. If you let go, the repair stops.
8. **Safe fallback:** keep letting enemies hit the **Circulation Pump** (right). It stops at *safe fallback*, never *lost*. While it's down, the panel says "Circulation: DOWN: tanks draining" and the fish and shrimp tanks slowly lose condition (never below a floor).
9. **Redirect wheel:** hold J at the wheel (middle back) until the bar fills. "FLOW REDIRECTED": the jet lane switches and the tanks are stabilised for a while. In co-op (Num 4 to join P2), with both heroes holding, it fills about three times faster.
10. **Purge jet:** press J at the **Purge valve**. The current lane flashes (warning) and then the jet fires along it. Enemies in the lane are pushed and hurt; heroes are only pushed.
11. **Seedling rack:** knock enemies into the rack (left) or let them hit it. It shows **LOOSE**, then **TOPPLED**: enemies under it are knocked down, the seedlings take damage, and a **Support Rail** drops (pick it up as a weapon). Hold J next to the fallen rack to right it, or press J once while holding the Service Lance ("Interact: fit the coupling hook").
12. **Cargo strap:** pull an enemy into the orange cargo bay (bottom right) and press J at the strap anchor. "STRAPPED": the enemy is held for a few seconds.
13. **Grenade drill:** after a few seconds the thrower on the right starts. Each step gets a warning caption near the bottom of the screen: the grenade is drawn, then armed ("Interrupt now!"), then aimed at you, then thrown. The aim line and blast circle are drawn, and once it's armed a fuse ring and "fuse 2.1 s" count down.
    - Hit the thrower **before it arms**: the grenade drops unarmed; pick it up to make it safe ("GRENADE SECURED").
    - Let it land and **pick the live grenade up with J and throw it back**: the fuse doesn't reset.
    - Or just get clear: the blast pushes everyone in the circle and does limited damage to nearby assets.
14. **Support Gun:** in the Lab (`?lab`), F2, set *Dummy 1 weapon* to **Finite Burst-Command Support Gun**. Its bursts fire 3 rounds with recoil. Disarm it and pick it up: you get exactly the rounds that were left. When it's empty, the button does a stock strike.
15. **Arena panel:** press **F1** in the room. The Arena panel lists the Ledger (every asset with its condition and state) and the record: containers opened or broken, food eaten, repairs, asset hits, rack, jet, redirects, lashes and grenades.
16. **Languages:** switch to 简体中文 and Deutsch in Settings. The Ledger panel, asset and container names, prompts, captions and callouts are translated.

## M19 · Stage 2 enemies and Marek Vane (0.19.0)

What's new: eight Stage 2 enemy roles with Elite and Master versions per difficulty, one trial room per role, two Stage 2 beats (Loading Yard, Filtration Control), the River Road mounted intercept, and Marek Vane's fight in the Dispatch Yard with Tomas Rell as a story character.

Choices you may want changed (all candidates):

- **Difficulty:** Elite versions from Hard, Master versions at Ultimate. The Escort Enforcer appears from Hard, the Signalman from Extreme. At most one firearm aim at a time up to Hard, two from Extreme.
- **Intercept opening:** if you crash Marek's bike, he starts the yard knocked down with half his Resolve. If he is still riding at the finish, he only starts knocked down.
- **Marek's summon:** a hit does not cancel Command Pressure. His supports arrive once per phase.
- **Scorched Claim** starts below about 30% Health in his unarmed phase. Interrupting it costs him Resolve; if he finishes it, the research cargo is left Critical, never lost.
- **Capture:** breaking his Resolve at 30% Health or less is the clean surrender. Taking his Health to 0 while he still has Resolve is the forced capture.
- Tomas's lines are short placeholder story text.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

To test the branch before it is merged, instead of `main`:

```powershell
git fetch origin claude/project-thread-lbfhn9
git checkout claude/project-thread-lbfhn9
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

Every room below also opens from the Lab: `http://localhost:5173/?lab`, press **F1**, and pick it in the Arena panel. Add `&difficulty=easy|medium|hard|extreme|ultimate` to any room URL.

### Test steps

1. **Claim Hand:** open `http://localhost:5173/?greenhouse=trial-claimhand`. They walk in with the Claim-Hand art. When their quick jab connects, it chains into a heavier cross.
2. **Glasshouse Runner:** `?greenhouse=trial-glassrunner`. Fast runners that dart in and out between the crop beds.
3. **Cargo Reaver:** `?greenhouse=trial-reaver`. Let one grab you: the Aisle Turn swings you round to its other side before the hit.
4. **Revolver Marauder:** `?greenhouse=trial-marauder`. Each one starts with a revolver (3 rounds on Easy up to 6 on Extreme). A red line flashes before each shot. On Medium only one Marauder aims at a time. When the gun is empty, they throw it away (Empty Cast) and fight by hand. Knock the gun out of their hands: they never pick up another firearm.
5. **Systems Saboteur:** `?greenhouse=trial-saboteur`. The Saboteur walks to a control and works on it in three steps (Access, Tamper, Commit), each with a caption. Hit it during a step: the step is lost and it backs away (Exit Route). Leave it alone: the control goes to *safe fallback* (repairable with J, never lost). Two Saboteurs never sabotage at the same time.
6. **Filtration beat:** `?greenhouse=beat-filtration`. Here the Saboteur is the grenade thrower. Hit it before it arms the grenade: it drops it and is shaken.
7. **Road Rider on foot:** `?greenhouse=trial-rider`. They arrive knocked down off their bikes and get up protected.
8. **Stage 2 Enforcer:** `?greenhouse=trial-enforcer2&difficulty=hard`. It walks in front of a Marauder as a shield (Lockstep Escort). Hit the Enforcer to break the escort.
9. **Jackal Signalman:** `?greenhouse=trial-signalman&difficulty=extreme`. It calls orders with a caption. **Crossfang**: two allies come at you from above and below in depth. Hit the Signalman during its call: "Signal break" and it has to wait before calling again. With `&difficulty=ultimate`, it can also pull a wounded ally out: an arrow warns at the edge where the replacement will enter.
10. **Loading Yard beat:** `?greenhouse=beat-loading-yard`. Mixed Stage 2 group in one room.
11. **Mounted intercept:** `?pursuit=marek-intercept`. Ride right with **D**. Marek appears on his own dark bike with the orange name tag and never rides away. Break his Stability (attacks when it is critical) to crash him: the result says so, and after a moment the Dispatch Yard opens with Marek knocked down and only half his Resolve. If you reach the gate while he is still riding, he starts knocked down with full Resolve.
12. **Marek, phase 1 (Armed Command):** `?greenhouse=boss-marek` (or `&intercept=1` for the crashed opening). Tomas stands at the left with a subtitle line. The boss bar shows "Phase 1: Armed Command", his Resolve and "24 rounds". He fires three-round Jackal Bursts after a red warning line, and once in the phase calls his supports (Claim Hands on Easy and Medium, Elite Claim Hand and Elite Marauder on Hard).
13. **Disarm transition:** break his Resolve. He drops the support gun. Pick it up with **J**: "Disarmed" and the fight changes to phase 2. If he empties the gun first, he throws it aside and the phase changes too.
14. **Predator Unbound and Scorched Claim:** in phase 2 he fights unarmed and faster. When his Health is low, he runs to the **Research Cargo**: the asset shows THREATENED. Hit him during it to stop it (his Resolve drops). If he finishes, the cargo goes to Critical.
15. **Capture:** break his Resolve when he is at 30% Health or less: he kneels and surrenders, and the supports lose their nerve. In another run, take his Health to 0 while his Resolve still has some left: he is pinned for the forced capture. Each ending has its own caption and art.
16. **Every difficulty:** repeat steps 12 to 15 with `&difficulty=easy` and `&difficulty=ultimate`. Ultimate has Master supports and stronger numbers.
17. **Languages:** switch to 简体中文 and Deutsch in Settings. Enemy names, room names, captions, Tomas's lines and the intercept text are translated.

## M20 · Stage 2 greybox journey (0.20.0)

What's new: Stage 2 "Prosperity Under Siege" plays as one journey of 14 beats, from the Perimeter Pursuit through the greenhouse rooms to Marek's Dispatch Yard. Three rooms are optional branches, the Preservation Ledger now counts across the whole stage, and the stage ends with epilogue cards and a results screen with Preservation, Response, the branches, Marek's capture and the Ledger.

Choices you may want changed (all candidates):

- **Preservation grades** use the approved names: Flourishing, Secure, Strained, Recovered.
- **Branches by lane:** at a two-way exit, leave on the upper half of the floor for the optional branch, on the lower half for the main route. Signs at the exit name both.
- **Branch goals:** Aeration Annex = free the worker and keep the backup aeration at least damaged; Seed Reserve Bay = keep both seed reserves at least damaged; Medicinal Preparation Room = free the researcher and read the provenance ledger.
- **Weapons carry** from beat to beat with their exact durability and rounds (never a grenade).
- **Results weights:** Preservation 35, Response 20, Continues 20, Time 25. Time targets on Medium: 25, 35 and 45 minutes for S, A and B.
- **The epilogue** is text cards for now (Next, or Skip to the results).
- Stage 2 opens only from the Lab or the URL until the shell's stage select in M21.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

To test the branch before it is merged, instead of `main`:

```powershell
git fetch origin claude/project-thread-jyfped
git checkout claude/project-thread-jyfped
pnpm install
pnpm dev
```

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

Stage 2 also opens from the Lab: `http://localhost:5173/?lab`, press **F1**, and pick "Stage 2: Prosperity Under Siege (full journey)" in the Arena panel (with a start beat). Add `&difficulty=easy|medium|hard|extreme|ultimate` to any URL below.

### Test steps

1. **Full journey:** open `http://localhost:5173/?stage=2&difficulty=easy`. The top line reads "Stage 2 · Beat 1/14: Perimeter Pursuit". Ride right with **D** and stop the raiders. When the pursuit completes, the stage moves on by itself to the Loading Yard (Checkpoint 1).
2. **Room beats:** in the Loading Yard, the Preservation Ledger panel is at the top right. Clear the raiders, then walk right past "GO →" into the Aquaculture Hall.
3. **Branch choice:** after clearing the Aquaculture Hall, two signs appear at the right edge. Leave on the **upper** lane: you enter the Emergency Aeration Annex (Beat 4). Free the maintenance worker (hold **J**) and stop the Saboteur, then leave: the banner says "BRANCH COMPLETE". The results later list it as completed with its museum artifact (Early Aerator Impeller).
4. **Skip a branch:** start again with `?stage=2&beat=6&difficulty=easy` (Crop Channels). Leave on the **lower** lane: you go straight to the Medicinal Wing and the Seed Reserve Bay counts as skipped.
5. **Fail a branch:** `?stage=2&beat=7&difficulty=easy` (Seed Reserve Bay). Let the raiders break both seed reserves, then leave: the banner says "BRANCH GOAL MISSED", and the stage still goes on.
6. **Weapon carry:** pick up a weapon in one room and walk into the next: the hero still holds it with the same durability.
7. **Checkpoints and continues:** get knocked out after the Hygiene Vestibule (Checkpoint 2). A continue puts you back at the vestibule with the Ledger and branch results as they were there.
8. **Intercept:** `?stage=2&beat=13&difficulty=easy`. Ride the dispatch bikes and crash Marek's bike. The Dispatch Yard then opens with Marek knocked down and half his Resolve.
9. **Capture and evidence:** in the Dispatch Yard, capture Marek (break his Resolve at low Health, or take his Health to 0). The banner says "MAREK CAPTURED · SECURE THE CRATE"; hold **J** at the weapon crate.
10. **Epilogue:** the epilogue cards come one by one: the capture, the Ledger lines per system, one card per completed branch, the community recovery by Preservation grade, and the empty depot. Use **Next**, or **Skip to the results**.
11. **Results:** the Stage 2 results show Preservation, Civil-Protection Response, Continues and Time with grades, the Preservation and Response lines, Marek's capture line, "Optional branches" with each outcome, and the itemised Preservation Ledger.
12. **Co-op:** repeat step 1 with two players (P2 joins as usual). Both ride in the pursuit and both carry weapons between rooms.
13. **Every difficulty:** play a few beats with `&difficulty=hard` and `&difficulty=ultimate`.
14. **Languages:** switch to 简体中文 and Deutsch in Settings. Beat names, lane signs, branch names, artifacts, the epilogue and the results are translated.

## Fix · Hero size with weapons and armed walking (after M20)

Findings from the M7 tests: a hero holding a weapon was drawn smaller than without it, and walking heroes slid without visible steps.

- **Size:** some hero sheets were drawn at another figure size than the hero's idle sheet (Mountain's staff sheets about 12 % smaller, several of his other sheets and River's walk larger). Each such sheet now carries a draw scale, so a hero keeps one size across poses.
- **Walking:** the delivered walk sheets repeated half a walk cycle, so the arms and legs never swapped. All four heroes now have redrawn walk sheets (Mountain, Wind, Fire v2; River v3) with a full two-step cycle.
- **Walking with a weapon:** Mountain and River have new staff and handwheel walk sheets. Wind and Fire have no weapon sheets yet (as before).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

1. Open `http://localhost:5173/?lab` and press **F1** to hide the panels. Mountain stands next to the workstaff on the floor.
2. **Mountain's walk:** without a weapon, walk left and right (**A**, **D**). His arms and legs swap every step (left arm forward with the right leg, then the other way round), and he is the same size walking and standing.
3. **Staff size and walk:** note Mountain's head height against the barricade, then pick up the staff (**J**). He stays the same size. Walk: a real walk cycle with the staff held steady across the body, legs swapping every step. Drop or throw the staff (as in your M7 test): still the same size.
4. **Handwheel:** pick up the handwheel. Same size as without it; walking is a real walk cycle with the wheel held in front of the chest.
5. **Other poses:** without a weapon, guard (**G**), dash (**D D**), grab the dummy (**J**) and get hit: Mountain keeps one size in every pose.
6. **River:** press **Num 4** so Player 2 (River) joins. Walk her with the arrow keys: arms and legs swap every step, same size walking and standing. She picks up the staff, then the handwheel (**Num 3**), and walks with each: same size, a real walk cycle with the weapon held steady.
7. **Wind and Fire:** in the Lab press **F2**, set *Player 1 hero* to **wind**, close F2 and walk: arms and legs swap every step, same size walking and standing. Repeat with **fire**.

## Fix · Weapon size on the floor and Wind and Fire holding weapons (after the M10 tests)

Findings from the M10 tests:

- **Handwheel size:** the handwheel on the floor was drawn about twice as wide as the one in a hero's hands. Loose and flying weapons are now drawn at the size the hero sheets show them in hand: the handwheel is much smaller on the floor, and the workstaff on the floor is now about as long as a hero is tall (it was shorter than in the hands).
- **Wind and Fire with a weapon:** they have no Stage 1 weapon sheets yet, so their hands looked empty. Until those sheets are drawn (prompts in `art/prompts/codex_m10_findings.md` in the project files), they hold the weapon's prop picture in front of the chest. When the sheets are imported, the real poses replace it automatically.
- **River's walk:** a new walk sheet (v4) with relaxed arms is requested in the same prompt file; the game keeps v3 until it is delivered.
- **Move Preview for complex moves:** added to the roadmap under M21.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

1. Open `http://localhost:5173/?lab` and press **F1** to hide the panels. The handwheel on the floor is now small (about the size Mountain holds it in his hands); the workstaff on the floor is long.
2. Pick up the handwheel with Mountain (**J**): it looks the same size in his hands as on the floor. Throw it (**J** next to nothing) and watch it spin and land: same size all the way.
3. Drop it and pick up the staff: about as long on the floor as in his hands.
4. **Wind:** press **F2**, set *Player 1 hero* to **wind**, close F2 and F1. Pick up the handwheel: she holds it in front of her chest, and it follows her when she walks and turns. Pick up the staff: she holds it slanted in front of her.
5. **Fire:** repeat step 4 with **fire**.
6. **Academy:** Village → Academy → Free Practice with Wind or Fire; pick up the weapons there: the same as in step 4.

## Fix · River's walk with relaxed arms (v4) and Wind's and Fire's weapon sheets

River's walk sheet v4 replaces v3: her arms now hang and swing loosely at hip height instead of one forearm staying raised. Same size and stride as v3.

Wind now has her own Stage 1 weapon sheets (staff A and B, handwheel, staff walk, handwheel walk), so she holds and swings the weapons in her own poses instead of the placeholder. Fire has the same five sheets. The placeholder prop from the previous fix is no longer used by any hero.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. Open `http://localhost:5173/?lab`, press **Num 4** so Player 2 (River) joins, and press **F1** to hide the panels.
2. Walk River left and right with the arrow keys: both arms swing low and relaxed, no forearm raised in front of the chest; legs and arms still swap every step.
3. She is the same size walking as standing, and next to Mountain looks as before.
4. **Wind:** press **F2**, set *Player 1 hero* to **wind**, close F2 and F1. Pick up the handwheel (**J**): she holds it in both hands at chest height; walk: a real walk cycle with the wheel held steady. Throw it (**J**): wind-up and release poses.
5. Pick up the staff: she holds it across her body; walk with it; attack (**T**, forward + **T**, up + **T**, in the air): her own staff poses. Wind keeps one size with and without a weapon.
6. Repeat steps 4 and 5 with **fire**: his own weapon poses, one size with and without a weapon.

## Fix · M11 visual findings (chest marker, co-op hints, water, hero size, P2 hero, hit flash)

Six fixes from the M11 tests:

1. Beat 8: after the boss gives up, the orange winch ring and its three pips disappear, so the only floor marker left is the glow on the evidence chest.
2. The hold prompts (chest, door, winch) sit above the controls bar at the bottom, also in co-op where both players' bars are shown.
3. The blue water triangle on the left side of Stage 1 is removed.
4. Heroes no longer grow when they attack: about 40 action poses that were drawn larger (or smaller) than the idle sheet are now scaled to the idle size, mostly Mountain and River, and a few of Wind and Fire.
5. One hero per player: in a solo start, Player 2 joining later gets a different hero from Player 1 (the first one in the roster Player 1 is not playing).
6. The white hit flash shows at most once every 12 frames per enemy, so an enemy hit by both heroes in a row no longer stays white (it looked like a grey ghost under the dimmed view).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. Open `http://localhost:5173/`, start Stage 1 solo with **River**. On the left of the start area there is no blue triangle of water any more.
2. Press **Num 4** so Player 2 joins: Player 2 is **not** River (it is Mountain). Start again solo with **Mountain**: Player 2 joins as River.
3. With both players on the field, walk to an item or door with a hold prompt: the prompt sits above both control bars and is fully readable.
4. Attack with every hero (jabs, specials, dashes, grabs): the hero keeps the same size as when standing. River and Mountain were the most visible before.
5. In co-op, both heroes hit the same enemy at once: the enemy flashes white briefly, but never stays white or grey for a second.
6. Play to beat 8 and beat the boss: after the surrender, the winch ring and its pips are gone, and the evidence chest has the only glow. Walk to it: the hold prompt is visible, also in co-op.

## Fix · Kneeling ghosts, leftover names, localized labels and title music (after the M11 fix tests)

Five fixes from the second round of M11 tests:

1. Kneeling ghosts in co-op: a new camera lock started its enemy numbering again, so a new enemy could get the same number as a recruit still kneeling from the lock before. The two then shared one picture, which flickered between the kneeling recruit and the new enemy. New enemies now skip numbers that are still in use.
2. The controls bar at the bottom and the pause line use the chosen language.
3. Names of enemies who fled or were cleared are removed, and an enemy who flees, kneels or is defeated no longer carries its name.
4. The words over the fighters use the chosen language: "P1 · River" (P1 · 河神), enemy names, enemy move names and their defense words, "Ultimate ready", ESCAPE / GRABBED / RESTRAINED and the weapon names with their condition.
5. Title music: browsers allow sound only after the first key press or click. The title music was asked for before that and was lost; it now starts with your first key press or click.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. Open `http://localhost:5173/` in a fresh tab and press any key or click: the title music starts right away.
2. In Settings choose **中文**. Start Stage 1 solo and let Player 2 join with **Num 4**: the controls bar at the bottom is in Chinese for both players, and the names over the heroes read "P1 · 河神" and "P2 · 山神". Click outside the game window: the pause line is in Chinese.
3. Fill the Ultimate bar: "奥义就绪" shows under the hero. Enemy names over their heads are Chinese.
4. Play beat 1 in co-op on Easy. In the first fight one recruit kneels. In the second fight (shield enemy) no grey figure flickers over the enemies.
5. After each fight, no enemy names stay floating where the enemies were.

## M21 · Campaign, Museum, Store and research (0.21.0)

What's new: Stage 2 now opens from the normal Play flow once Stage 1 has been completed on the profile, with its own What's New cards and briefing. The village has a Museum (pictures, cinema, music, sounds, collection, and an Investigation page with the Sponsor Dossier and formula research). The Store has two Stage 2 outfits per hero and three bought moves each for Wind Sentinel and Fire Warden, every technique with its tactical purpose and a Preview. The Academy has a Move List with a Move Preview (watch a route, pause, step, half speed, then Try it) and a Stage 2 route of twelve lessons. Twelve Stage 2 achievements count from Stage 2 runs. Saves move to version 3: an existing profile that cleared Stage 1 opens Stage 2 automatically.

Choices you may want changed (all candidates):

- **Twins' move names:** Wind Sentinel: Crosswind Arc (Up + Special), Low Gust Sweep (Down + Special), Eye of the Storm (Backward + Ultimate). Fire Warden: Kindling Uppercut (Up + Special), Hearth Sweep (Down + Special), Banked Coals (Backward + Ultimate). Crosswind Arc and Kindling Uppercut are visible from the start; the others appear after a Stage 1 clear. Prices and Hero Mastery levels follow the slice moves.
- **Stage 2 unlock:** any full Stage 1 run that reaches the end opens Stage 2, Cheat-Assisted included (story progress is narrative). A Lab run from a later beat does not.
- **What's New** shows once per profile before the first Stage 2 run; the Academy has a button to read it again.
- **The Stage 1 intro and ending** stay Stage 1 only. Stage 2 has a five-line briefing; its chapters and cinematics are M22.
- **Museum:** pages of a stage that is not open are hidden; locked entries of an open stage show as "Undiscovered". Collection objects use a colour card until their art exists. Music plays the existing Stage 1 cues.
- **Seize the Moment** (achievement) counts as "support gun disarmed with at least one round left"; whether the hero then used or secured the gun is not tracked yet.
- **Stage 2 outfits** use the same placeholder colour treatment as the slice outfits.
- **My Combos** keeps its existing Watch playback; the Preview buttons are in the Move List and the Store.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-2c2k3w
git checkout claude/project-thread-2c2k3w
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

### Test steps

Open `http://localhost:5173/` (the shell). Your saved profile is migrated to save version 3 when it loads.

1. **Migration:** with your existing profile (which cleared Stage 1), open **Play → Solo**. On the stage screen, the Stage choice now offers "Prosperity Under Siege" as well as Stage 1. Your Credits, outfits, techniques, Hero Mastery and records are unchanged (check **Records**).
2. **Locked stage on a new profile:** create a new profile (Settings → Profiles), go to **Play → Solo**. Only Stage 1 can be picked; a line under it reads "🔒 Prosperity Under Siege · opens after you complete The Broken Water Pact once".
3. **Unlock:** with that new profile, play Stage 1 to the end (or with Elder's Secrets to make it quicker). On the results, a green line says "New stage open: Prosperity Under Siege" and how many Museum entries are new.
4. **Stage 2 from the shell:** **Play → Solo**, change the Stage choice to "Prosperity Under Siege", pick a hero. The What's New cards appear (six: twins, mounted pursuit, Ledger, weapons, containers, enemy roles); use **Next** or **Skip**. Then the elder's Stage 2 briefing and the objective, then readiness and the stage starts on the Perimeter Pursuit. Play it a second time: What's New does not show again.
5. **Co-op and Wi-Fi:** repeat step 4 in same-device co-op. Over Wi-Fi, the host now has a Stage choice in the network lobby (only stages open on the host's profile).
6. **Museum:** from the village choose **Museum** (it shows "· n new" when there is something unseen). Try each section: a picture opens large; Cinema → Play shows the Stage 1 intro or ending (Esc or Skip returns); Music → Listen plays the cue (Stop ends it, leaving the Museum stops it); Sounds → Play; Collection shows the brass gears with its text. Undiscovered entries are greyed out with no name.
7. **Investigation:** Museum → Investigation shows the Sponsor Dossier (confirmed facts and the current theory) and Formula research with four milestones. After you finish Stage 2, Quarantine and Provenance is complete, the theory changes to one supplier, and the sealed weapon crate appears in the Collection. Completed branches add their artifacts (for example the Early Aerator Impeller).
8. **Stage 2 outfits:** **Store → Wardrobe** lists two new outfits per hero (Greenhouse Builder, Harvest Heritage, Channel Patrol, Lantern Festival, Greenhouse Response, Prosperity Festival, Pump-House Response, Ember Heritage). Buy one, wear it, and start a stage: the hero has its colour.
9. **Technique Library:** **Store → Techniques**: focus a move to see its input, slot and tactical purpose. Press **Preview**: the move plays on a training dummy; **Back** returns to the Store.
10. **Move List and Preview:** **Academy → Move List and Preview**. Pick a hero, then a showcase route (for Fire Warden, "Furnace to Crucible"). The route plays on a dummy and loops; the steps are listed in your keys and the current step is highlighted in yellow, landed steps get a ✓.
11. **Preview controls:** click **Pause**, **Step** (plays to the next step and pauses), **Half speed**. With the keyboard, press **Esc** for the same controls in the pause menu.
12. **Try it:** press **Try it** (or your Attack key while watching). Now you play: perform the steps and watch them tick off; "Route complete!" shows at the end. **Watch again** returns to the demonstration.
13. **Pair route:** Wind Sentinel → "Crosswind Temper (with Fire Warden)": Fire Warden joins as the demonstration partner and answers your hit. Try it and land the Reciprocal Handoff with the partner.
14. **Stage 2 Academy:** in the Academy, the "Stage 2 Academy" route lists twelve lessons (locked with a note on a profile without Stage 2). Try "Reciprocal Handoffs" (demonstration with the partner, then practise) and "Return the breaching grenade" (opens the filtration room on Easy). The lesson's goal shows at the top.
15. **Achievements:** **Records** lists the twelve Stage 2 achievements once Stage 2 is open. "Peace in the Glasshouse" is earned by finishing Stage 2 (also Cheat-Assisted, without Credits); branch achievements by completing that branch.
16. **Languages:** switch to 简体中文 and Deutsch in Settings. Stage select, What's New, the Museum, the Dossier, research, the Move List, Preview controls, the new moves, outfits, achievements and lessons are translated.

### Fix · M21 findings (Guo, 13 Nov)

1. **Fleeing enemies:** play Stage 2 and defeat the claimhands, glassrunners and reavers. When they flee, each one faces the way it runs (left when running left). The same check holds in Stage 1.
2. **Museum icon:** in the village menu, **Museum** now has its own icon (a small museum building).
3. **Museum menu:** **Museum** opens a list of sections (Picture, Cinema, Music, Sounds, Collection, Investigation), each with "· n new" when something is unseen. Pick one: the title reads "Museum · Picture" and only that section's entries are listed; focusing an entry shows it on the right. **All sections** (or Esc) goes back to the section list; Esc again returns to the village.
4. **Store previews:** **Store → Wardrobe**: focus an outfit; the right panel shows the hero in the standard colours and in this outfit, side by side. **Store → Collection**: focusing a badge shows how it appears in the village footer next to your name.
5. **Next lesson:** start any Academy lesson, press **Esc**: the pause menu has **Next lesson**, which starts the following lesson of the route at once. When a lesson is mastered, the lesson panel also names the next lesson.
6. **Lab panels:** open the Training Lab (the panels with "F1 hide · F2 settings" show), go back and start an Academy lesson: the Lab panels no longer show over the lesson. The F keys belong to the Lab and work there as before.

### Fix · rescued workers run the way they move (Guo, 13 Nov)

1. Play Stage 2 to the Emergency Aeration Annex (or Stage 1's fields) and free a worker. After cheering, the worker runs home to the left: the body and legs now run left (the head looks back over the shoulder, as drawn).

## M22 · Stage 2 media and localization (0.22.0)

What's new: all approved Stage 2 art, clips and music are in the game. Stage 2 now opens with four story chapters (Prosperity Interlude, Roadside Deception, Guest Under Observation, The Night Signal) and ends with two (Community Recovery, Justice and Mystery), all subtitled in English, Chinese and German. The score Prosperity Under Siege plays through the stage, including Marek's four states with short transition stingers. The twelve Stage 2 areas have their backgrounds; the pursuit shows the riders on their bikes; the heroes hold the lance, sidearm and support gun in their own poses; the greenhouse objectives, containers, food, villagers and loose weapons use their art. Settings has a voice language and an optional system voice. The Museum has Stage 2 pictures, the six chapters and the seven cues.

Choices you may want changed (all candidates):

- **Narration text:** I wrote the subtitle lines for all 33 clips from the spec and the clip descriptions (the elder narrates the Interlude; the twins, Tomas and a narrator speak in the other chapters). Change any wording and I will update all three languages.
- **Clip audio:** every clip plays silent with the chapter's music under it (the Flow soundtrack is removed).
- **Voice:** there are no recorded voice files yet, so lines are subtitles only. "System voice for narration" (off by default) reads the line with the Windows voice as a prototype; it is never saved as a file and is not for the commercial release.
- **Ambience and sound effects:** no recordings were delivered, so the area beds (night road, night yard, aeration, ventilation, irrigation, pumps) and the new weapon, warning and pursuit sounds are synthesized placeholders. A raised firearm plays a priority warning and shows a caption ("[a firearm is raised]").
- **Stage 2 ending order:** the in-game epilogue cards (capture, Ledger, branches) come first, then the two chapters, then the results. Community Recovery shows the "flourishing" inserts for Flourishing and Secure and the "damaged but recoverable" inserts for Strained and Recovered, and its last line names the grade.
- **Outfits:** the Store shows the delivered outfit pictures; in the stage the outfit is still a colour tint of the standard sheets.
- **Visual effects sheets** (wind, fire, gunfire, grenade, water, mount, warnings) are imported but the effects still use the M13 effect art.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-phmsb9
git checkout claude/project-thread-phmsb9
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

Optional, the automated checks:

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

### Test steps

Open `http://localhost:5173/` (the shell), with your profile that has Stage 2 open.

1. **Title loop:** the village plays the Stage 2 title loop over the Stage 2 menu picture.
2. **Intro chapters:** **Play → Solo**, choose "Prosperity Under Siege", pick a hero (skip What's New if it shows). The chapter name "Prosperity Interlude" shows at the top; the twelve Interlude clips play with the elder's subtitles and the music "Water Became a Future". No Flow soundtrack plays.
3. **Skip:** **Skip** ends the current chapter and starts the next (Roadside Deception, then Guest Under Observation, then The Night Signal). **Skip all chapters** goes straight to the briefing. Esc pauses.
4. **Still pictures:** Settings → Accessibility → Cinematics: **Still pictures**. Start Stage 2 again: the same chapters play as still pictures at the same pace with the same subtitles.
5. **Speakers:** with Speaker labels on, the lines name Wind Sentinel, Fire Warden, Tomas Rell, the Elder or the Narrator.
6. **Pursuit:** on the Perimeter Pursuit, the road background shows (night road, glasshouses). Your hero rides the bike from the art: steering up or down tilts the bike, attacks, the hop and the lean have their own poses, a crash and a downed rider too. The raiders and, in the Intercept, Marek ride their own bikes. Music: "Roadside Vigil", then Marek's "Gilded Jackal" mounted state.
7. **Rooms:** every Stage 2 room has its background (yard, aquaculture hall, annex, vestibule, crop channels, seed bay, medicinal wing, prep room, filtration, production hall, dispatch yard). Objectives (aeration line, filtration, pump, medicinal beds, seed reserve, dispatch control), containers, the shutter and the seedling rack use their pictures and change when damaged, opened or broken; labels and bars still show the state in words.
8. **Music in the rooms:** exploring plays "Glass and Green", a fight switches to "Alarm Through the Channels", and when a Ledger asset turns Critical "Protect the Living System" takes over. Each area has its ambience bed under the music (quiet placeholder sounds).
9. **Villagers:** the maintenance worker in the Aeration Annex and the researcher in the Prep Room are drawn with the Stage 2 villager art (trapped or hiding, helped up, walking to safety).
10. **Weapons:** pick up the lance, the sidearm and the support gun: the hero holds each in its own stance and attacks with the weapon's poses (Wind and Fire use both lance sheets; Mountain and River the shared one). Weapons on the floor use their pictures (a bent lance when it is worn, an open cylinder when the sidearm is empty).
11. **Firearm warning:** when Marek or a hero raises a firearm, a warning sound plays and a caption "[a firearm is raised]" shows at the bottom; the shot or burst follows with its own caption.
12. **Marek's music:** in the Dispatch Yard the armed phase plays "Gilded Jackal" armed, Predator Unbound switches with a stinger, Scorched Claim and the surrender each have their own state.
13. **Ending:** finish Stage 2. The epilogue cards come first, then "Community Recovery" (its inserts and last line follow your Preservation grade), then "Justice and Mystery", then the results with "What We Protected".
14. **Voice settings:** Settings → Accessibility: **Voice language** (Same as text, English, 简体中文, Deutsch, Off) and **System voice for narration**. Turn the system voice on and play a chapter: the lines are read aloud by Windows in the chosen language (if Windows has that voice installed); turn it off: subtitles only.
15. **Museum:** Picture has the Stage 2 key art, story pictures and the portraits of Tomas and Marek; Cinema plays the six chapters (the intro chapters after a Stage 2 start, the ending chapters after a clear); Music lists the seven cues and plays them.
16. **Store:** **Store → Wardrobe**: the Stage 2 outfits show their delivered picture above the colour preview.
17. **Languages:** switch to 简体中文 and Deutsch: chapter names, every subtitle, the voice settings, the captions and the Museum entries are translated.

### Fixes after the first test

Pull the branch again (`git pull`), then `pnpm install` and `pnpm dev` as above.

1. **Walking with a weapon:** in Stage 2, pick up the lance, the sidearm and the support gun in turn and walk. The legs step through the walk cycle and the weapon is drawn in the hero's hand; standing still shows the weapon's ready stance as before. (Dedicated armed walk sheets were never delivered; see the reply in the thread.)
2. **Museum collection:** **Museum → Collection**: each unlocked piece shows its picture above the description: the brass gears (after Stage 1), the aerator impeller, the seed tin and the field card (by branch) and the sealed weapon crate (after Stage 2).
3. **Riding move list in your language:** switch to 简体中文 (or Deutsch) and start the Perimeter Pursuit. The control list at the bottom names each riding move in that language (for Wind: 掠身掌, 横风踢, 风道跃, 横风侧倾, 守护切入, 通途守望).

### Walk and flee sheets (AW01–AW25)

Pull the branch again (`git pull`), then `pnpm install` and `pnpm dev` as above.

1. **Armed walks:** in Stage 2, pick up the lance, the sidearm and the support gun in turn and walk, with each of the four heroes. The hero walks with the weapon in hand, drawn on the walk sheet (no floating weapon), and keeps the same size as when standing.
2. **Enemy flee runs:** beat a Claim Hand, Reaver, Marauder, Saboteur, Glasshouse Runner, Signalman or Enforcer until it flees (or let the Road Rider lose its bike): it runs away on a six-pose run.
3. **Extra walks:** the Road Rider on foot, the Revolver Marauder after losing its revolver and Marek in Scorched Claim step through a walk instead of sliding.
4. **Villagers:** free the worker in the Aeration Annex and the botanist in the Prep Room: each walks out on a walk cycle.
5. **Stage 1 runs (S1W01–S1W03):** in Stage 1, beat a Pressed Recruit until it flees: it runs away on a six-pose run instead of the old two poses. Free the workers: both kinds run home on a six-pose run, facing the way they go.

### Fixes after the M22 test on main (14 Nov)

1. **Title screen follows the latest beaten stage:** with a profile that has Stage 2 open but not yet completed, the village shows the Stage 1 title loop and the Stage 1 menu picture. Complete Stage 2 once (any difficulty; Cheat-Assisted counts) and go back to the village: it now shows the Stage 2 dawn loop (glasshouses on the terraces, no fence or boat in front) over the Stage 2 menu picture, and the music changes from River Before Silence to What We Protected. A new profile shows Stage 1.
2. **Stage 2 enemy walk (EW01–EW08):** in Stage 2, let a Claim Hand, Reaver, Revolver Marauder, Saboteur, Enforcer and Signalman walk toward your hero, and Marek in the Dispatch Yard (before and in Predator Unbound). Each one steps with the legs swapping on every step, keeps the same size as when standing, and still flees on its run.
3. **Continue from a checkpoint counts:** start Stage 2, reach a checkpoint, quit to the village and pick **Continue**, then finish the stage. **Collection and Records → Profile data** now lists Stage 2 as completed and the village shows the Stage 2 title screen. (Before this fix a continued run did not complete the stage.)
4. **Profile data:** **Collection and Records → Profile data** shows the loaded profile: name, dates, language, Credits, each stage's state (locked, open, started, completed), which title screen the village uses, the saved checkpoint, the stage records, unlock counts and the last heroes. **Show raw data** shows the whole save as text. Check it in 简体中文 and Deutsch too.
5. **Joining midway (no change, for reference):** in a solo Stage 2 run, Player 2 joins with Numpad 4 (or Start on a free pad). More enemies attack at once right away; the extra co-op enemies come from the next wave. Finishing the run completes Stage 2 on your profile.


## M23 · Stage 2 hardening and acceptance (0.23.0)

What's new: the automated Stage 2 acceptance (every hero and pair, every difficulty, every beat and branch, checkpoints, Wi-Fi for all six pairs, controls, German and Chinese screens, performance) and the fixes it found. The record with all numbers is `docs/review/09-stage2-acceptance.md`.

What changed in play:

- **Enemies no longer freeze at the room's end wall.** An enemy knocked into the strip at the edge (where enemies may not attack) used to stand there for good; it now walks back in. This applies to Stage 1 too, so Stage 1 fights can feel slightly busier.
- **Difficulty:** Ultimate now adds one enemy in six Stage 2 rooms (two more in co-op), so it is harder than Extreme again. On Hard the Enforcer is in the Loading Yard, Filtration and Production Hall only (the Aquaculture Hall and Medicinal Wing get it from Extreme). On Easy and Medium, Marek calls one Claim Hand instead of two.
- **German and Chinese:** room names in the top bar of a Stage 2 room (and Stage 1 locks) are now translated.
- **Keyboard and gamepad:** the Museum Investigation panel can be reached and scrolled with Tab and the arrow keys; in Elder's Secrets, D-pad down from the last cheat now reaches the "I understand" button.
- **Release zip** contains `manifest.json` (versions, hashes, golden replays and the source of every approved file).

Decisions (Guo, 2026-11-14: keep all three as they are):

- **After the last continue the whole stage starts again from the pursuit** (rule D8). Stage 2 is long, so on Medium this can mean 20 minutes again. If after your Easy run you would rather go back to the last checkpoint, say so.
- **Hard Loading Yard** (Enforcer plus a Marauder) is the hardest early room on Hard solo. Kept as is unless it feels unfair.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-gmw83a
git checkout claude/project-thread-gmw83a
git pull origin claude/project-thread-gmw83a
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

For the Wi-Fi steps, build the zip on this PC and copy it to the second PC:

```powershell
pnpm release
explorer release
```

Optional, the automated checks (the browser tests take about an hour):

```powershell
pnpm typecheck
pnpm test
pnpm e2e
```

### Test steps

Open `http://localhost:5173/` (the shell), with your profile that has Stage 2 open.

1. **Version and zip:** the corner of the village shows 0.23.0. Unzip `release\FightForPeace-0.23.0.zip`: it has `manifest.json` next to `VERSION`, and its `"game"` is `0.23.0`.
2. **Stage 1 feel:** play the Stage 1 courtyard and the sluice on Medium. Knock an enemy hard into the right-hand wall: it gets up and walks back into the fight instead of standing at the wall. Say if Stage 1 now feels too hard.
3. **Wi-Fi with three pairs (two PCs):** start the zip on both PCs (`start.bat`); host on one, join on the other. Play Stage 2 on Medium as Mountain + River, then Wind + Fire, then River + Wind, each at least to the Aquaculture Hall. Then, in a room, **pull the network cable or switch Wi-Fi off** on the host for about 10 seconds and back on: the guest takes over, then the host rejoins with the code shown; nothing is duplicated (no second weapon, no extra enemy).
4. **Checkpoints:** start Stage 2 on Medium, reach the Loading Yard checkpoint and a later room, quit to the village, pick **Continue**: you are back at the checkpoint with the same Ledger and continues. Lose all continues once: the stage starts again at the Perimeter Pursuit.
5. **Gamepad only:** with a real controller, start Stage 2 solo, press **A** once (the pad becomes Player 1), then **Start** → **Elder's Secrets**, choose **Steady Ride** with the D-pad and A, go down to **I understand** (it is reached now) and **Done**. The pause menu shows the Cheat-Assisted mark.
6. **A human run on Easy:** play Stage 2 on Easy from the pursuit to the crate without cheats. Note how long it took, how many continues you used and whether anything felt stuck or unfair.
7. **Medium, Hard and Ultimate look:** play the Loading Yard, Filtration Control and the Dispatch Yard on each (`http://localhost:5173/?stage=2&beat=2&difficulty=hard`, `beat=10`, `beat=14`; change `difficulty=` to `medium` or `ultimate`). Ultimate should feel harder than Hard; attacks stay readable. Watch the enemies walk in: the legs swap on every step (EW01–EW08).
8. **German keyboard and languages:** switch to Deutsch with the QWERTZ layout: the riding move list in the pursuit names the right keys (Y and Z swapped). In Deutsch and 简体中文, the room name in the top bar of the Aquaculture Hall is translated, and the Museum Investigation panel can be scrolled after pressing Tab.
9. **Low-end laptop:** start the zip on the oldest laptop you have and play Filtration Control on Ultimate in co-op (`?stage=2&beat=10&difficulty=ultimate`, join Player 2 with Numpad 4). The game stays at normal speed (Auto Quality may lower the picture); **Settings → System check** shows the measured frame time.

## M24 · Combat Constitution audit and shared engine features (0.24.0)

What's new: M24 checked every mechanic in the Stage 3 to Stage 8 specs, the four Curated Missions and the expanded modes against the engine (`docs/review/10-combat-constitution-audit.md`) and built the 17 that were missing, as general features that later stages fill with their own data. It also contains the Stage 3 builder review (`docs/review/11-stage3-builder-review.md`). Stages 1 and 2 play exactly as before (all saved test replays give the same result).

Everything new is in **test scenes with placeholder art** (existing enemies and props, names marked "(test)"). Final Stage 3 art comes with the Stage 3 content milestones.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-wjh5dy
git checkout claude/project-thread-wjh5dy
git pull origin claude/project-thread-wjh5dy
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Every scene opens from the Lab: `http://localhost:5173/?lab`, press **F1**, pick the scene in the Arena panel (all start with "M24 Lab:") and start it. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, pick up / use **J**.

1. **Version:** the corner of the village shows 0.24.0.
2. **Moving Hazards and Tools:** a mine cart rolls along its rail with a "Warning" label before each run; holding **G** in its path blocks it, and you are never knocked off the floor. Hit the cart during its warning: it shows "Redirected" and turns back. The hanging cargo on the right can only be redirected with the **Hook Pole (test)** (pick it up with **J**). Pick up the **Pry Bar (test)** and hit the crate: it opens at once. Hit the two stalls at the front: the property counter goes up by one only (they are one cluster).
3. **Moving Platform:** step onto the moving wagon bed: it carries you along; you can fight and jump off it.
4. **Finite Gear:** the **Shield Escort (test)** blocks hits from the front and its Gear bar goes down. When it breaks, the escort staggers once and the shield does not come back.
5. **Mounted Shield Boss:** the **Marshal (test)** starts mounted. Its first phase does not end on Health alone: it ends when it is dismounted. The second phase ends only when its gear breaks. Then it fights on foot.
6. **Mounted Raiders:** a rider shows "Lane pass" and a warning, then crosses the arena. Dodge or guard. Hit it to lower its Stability: at zero it dismounts safely, lies down briefly, then fights on foot.
7. **Rivals, Feints and Disguises:** the **Rival (test)** cannot be defeated: when its Resolve runs low it shows "Withdraws" and leaves. The **Feinter (test)** sometimes starts an attack and stops it (the tell is still shown). The **False Merchant (test)** cannot be hit until you walk close; then it reveals itself and fights. The **Noncombatant (test)** never fights and cannot be hit.
8. **Heavy Weapons and Provisions:** pick up the **Restricted Heavy Gun (test)**: you walk slower and cannot jump. Fire it until it shows "Overheated", then wait for it to cool. Throw a **Concussion Device (test)** at enemies: its area is shown, then they are pushed back and stunned; your partner is not hurt. Pick up a **Field Ration (test)** with **J**, take some damage, then press **W + J** to eat it.
9. **Hand-over and Support:** pick up the workstaff, take some damage, then press **Hand over to the other hero** in the Lab panel (F1). Control switches to another hero with the same (not higher) Health share and empty hands. Press **Claim the cache**: the workstaff comes back, once only. With Player 2 joined (**Num 4**), press **Player 2 becomes supporter**: P2 stands still, and each **Num 4** uses one of four actions (heal, guard, delay the next wave, stagger nearby enemies).
10. **Support Robot:** step onto a marked station: it shows "approaching", then "active" (cover appears, or the next wave is delayed), then "consumed". If an enemy stands on the station during the approach, it shows "disrupted", cools down and can be used one more time.
11. **Mount Catalogue (pursuit):** in the Arena panel pick **M24 Lab: Mount Catalogue** on **Easy**. You ride a horse placeholder. Let it crash until Stability is 0: you dismount safely and finish on foot instead of losing.
12. **Stage 1 and 2 still the same:** play the Stage 1 courtyard and the Stage 2 Loading Yard on Medium (`?stage=2&beat=2`). Nothing should feel different from 0.23.0.
13. **Languages:** switch to Deutsch and 简体中文 and open two of the scenes above: the labels (Warning, Gear, Heat, Stability, robot states) and the "(test)" names are translated.

## M25 · Objective and grade framework (0.25.0)

What's new: M25 builds the three shared modules every later stage uses for its objectives (campaign review G13): **protected units** (a person or group with a condition ladder that only changes when an enemy completes a visible, interruptible hostile action, and that locks when they reach safety), **evidence cases** (collected, sealed, disturbed, recovered, never lost) and **one 100-point grade** with caps. The Stage 1 and Stage 2 results screens now use the same grade module and give exactly the same numbers as before.

Everything new is in **one Lab test room with placeholder art**: the captive and the evidence case are labelled boxes; every state is written out in text.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-rub661
git checkout claude/project-thread-rub661
git pull origin claude/project-thread-rub661
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Open the Lab: `http://localhost:5173/?lab`, press **F1**, pick **M25 Lab: Captive and Evidence** in the Arena panel and start it on **Medium**. Press **F1** again to hide the Lab panels. Keys: move **W A S D**, attack **T**, guard **G**, interact **J** (hold it to free, collect, seal or recover). The grade panel is at the top left.

1. **Version:** the corner of the village shows 0.25.0.
2. **Start state:** walk left. The **Lab captive** is bound inside a dashed **Protected zone** and shows "Secure" with a diamond icon and "Hostile actions: 0". The grade panel shows Rescue condition 70/70, Research record 0/30 (the case is not collected yet), total 70/100, rank B.
3. **Enemies act, condition worsens:** do nothing. An enemy walks to a marked **Hostile action spot** and works it: a red bar fills under the spot with the action written out ("Pulling the rope line taut", "Kicking over the lantern"). When the bar is full: "Hostile action completed", the captive shows **Strained** and "Hostile actions: 1", and Rescue condition drops to 35/70. After the second action: **Critical**, "Hostile actions: 2", Rescue condition 0/70. Nothing changes from waiting alone; only completed actions count.
4. **Interrupt an action:** restart the room. When an enemy starts working a spot, hit it once. The bar empties, "Hostile action stopped" shows and the count does not go up. After a pause another enemy (or the same one) tries again.
5. **Robot pauses an action:** restart. When an enemy is working a spot, stand on the **Robot: interference** circle at the bottom. After it becomes "active", the working bar turns blue and shows "Paused by the robot" until the robot is consumed.
6. **Free the captive, the count locks:** restart. Walk to the captive and hold **J** ("Hold Interact: free" shows above you). It shows "Freed", then walks to the **Hand-off point**. If an enemy is inside its zone there, it shows "Waiting for a safe hand-off" until the enemy leaves or is beaten. At the **Shelter** it shows "Safe" and the count is marked "locked"; the hostile action spots by the captive show "Closed" and the count never changes again.
7. **Evidence case:** walk to the **Evidence case** in the middle and hold **J**: "Collected" (Research record 30/30, Documented). Hold **J** again: "Sealed"; the crate spot next to it closes.
8. **Disturbed and recovered:** restart. Collect the case but do not seal it, and let an enemy finish "Dragging a crate against the case": the case shows **Disturbed** with scattered papers and Research record 9/30 (one third). Hold **J** on it: "Recovered (seal it)", then **J** again: sealed, Research record 19/30 (two thirds).
9. **Checkpoint:** restart. Press **F1**, then **Take checkpoint**. Free the captive and let it reach safety; let the case be disturbed. Press **Restore checkpoint**: the captive stays **Safe** with its locked count, the case goes back to "Not collected". Then restart, take a checkpoint, let one hostile action complete (Strained) and restore: the captive is **Secure** again.
10. **Cheat-Assisted:** this room gives a Cheat-Assisted run no grade (as Stage 3 will): with any cheat active the panel shows "No grade (Cheat-Assisted)" instead of the rank. (The Stage 1 and 2 results still grade Cheat-Assisted runs as before.)
11. **Stage 1 and 2 results unchanged:** play Stage 1 from the menu on Easy to its results screen (and Stage 2 if you have time): the results screen shows the same categories, points and rank rules as in 0.24.0. (An automatic test also compares both stages' grades with the 0.24.0 formulas on hundreds of runs.)
12. **Languages:** switch to Deutsch and 简体中文 and open the room: the condition names (Sicher / Angespannt / Kritisch, 安稳 / 吃力 / 危急), the case states and the grade panel are translated.

## M26 · Mission Hub, packaging and Run Archive (0.26.0)

What's new: the village has a **Mission Hub** with the four Mission Mode destinations: **Character Chronicles**, **Mission Remix**, **Curated Missions** and **Random Operations**, each with its own frame. Every entry is a content package with a stable ID and a version (`packages/data/missions/missions.yaml`). An entry stays **locked** (sealed title plus a spoiler-safe clue) until its story stage is completed; then it is **open**, or **Not installed** when its content is not built yet (the real Curated Missions come from M30, the Chronicles with Stages 5 and 6, the operation generator with M41). **Collection and Records** now has the full **Run Archive** (every finished run with its labels, pin, and **Replay** with the same difficulty and heroes) and **Personal Paths** (the story choice record).

Because no real mission content exists yet, the **M26 Lab profiles** open the Hub on a temporary profile (nothing is saved, your own profiles are not touched) with story progress already set and four **Lab test packages** that replay the M25 test room.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-b4zqy4
git checkout claude/project-thread-b4zqy4
git pull origin claude/project-thread-b4zqy4
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Lab profiles: `http://localhost:5173/?hublab=stage2` (Stages 1–2 completed), `?hublab=fresh`, `?hublab=stage3`, `?hublab=stage6`, `?hublab=all`. The same links are in the Lab: `http://localhost:5173/?lab`, press **F1**, panel **M26 Mission Hub Lab**. Menu keys: arrows or **W A S D** move, **Enter** or **T** confirms, **Esc** goes back.

1. **Version and village entry:** open `http://localhost:5173/` with your own profile. The corner shows 0.26.0 and the village menu has **Mission Hub** under Play. Open it: Chronicles and Curated entries are locked with clues (your profile has no Stage 3 yet); Random Operations shows Defeat and Safeguard as **Not installed** if you have completed Stage 1, else locked. Back with **Esc**.
2. **Four destinations:** open `?hublab=stage2`. The Hub opens with "M26 Lab profile: nothing is saved". Move through the four destination buttons on the left: each has its own frame (gold Archive record, dashed violet reconstruction, double teal case file, orange board) and the list on the right changes.
3. **Locked entries with clues:** in Character Chronicles, *The Bell Before Dawn* and *The Road Between* show "Sealed Archive record", 🔒 Locked and a clue ("… Complete Stage 5." / "Complete Stage 6."). Open one: the card shows only the sealed title, its canon label, "After …" and the clue; Play solo is disabled and says why.
4. **Open and Legacy entries:** in Curated Missions, *Lab Case: Captive Drill* shows ▶ Open and **Legacy record** (the sample archive has a run on its older version 1); *Storm over Qinglan* and *No Escape at Reedwater* are locked with their clues. Open the Lab case: canon label "Canon-compatible Side Story", era, objective "Rescue and Evacuation", players Solo · Co-op, heroes, difficulties Easy/Medium/Hard, record "Not played yet".
5. **Story gate beyond the built stages:** open `?hublab=stage3`. Storm over Qinglan and No Escape at Reedwater are now ○ **Not installed** (their content comes with M30/M33); *Lab Case: Sealed Case* is open; The Medicine Road and The Vanishing Survey stay locked. Open `?hublab=stage6`: The Medicine Road and The Vanishing Survey and *The Bell Before Dawn* are Not installed too. Open `?hublab=fresh`: everything is locked, including the operations board.
6. **Play a Chronicle, Record Authenticated:** back on `?hublab=stage2`, Mission Remix shows *Lab Remix: Founders' Record* locked ("Authenticate the Lab Chronicle first"). In Chronicles open *Lab Chronicle: Founders' Record* → **Play solo** → ready up in the lobby (**T**) → the set-up shows the mission and its difficulty → **Next** → the hero screen offers only **Mountain Guardian** (left/right does not change it: fixed participant) → confirm (**T**) → **Start**. The M25 test room starts; beat the three waves (W A S D, T). About a second and a half after the last enemy falls, **Mission results** show Cleared, the points and rank, **✓ Record Authenticated** and "Now open: Lab Remix: Founders' Record".
7. **Remix opens, separate records:** press **Mission Hub**. Mission Remix now shows the Lab Remix ▶ Open; Chronicles shows the Lab Chronicle with "Clears 1 · best rank …". Play the Remix solo: the hero screen now lets you pick any of the four heroes. After the results its own record shows; the Chronicle's record is unchanged.
8. **Failed run:** play the Lab case and let the heroes be beaten (or leave through the pause menu, which records nothing). A beaten run shows "Not cleared", "No grade", and appears in the Run Archive as Not cleared.
9. **Run Archive:** in the Hub press **Run Archive** (also in Collection and Records). Every run shows its content, mode chip (Story, Chronicle, Remix, Curated), canon label, date, difficulty, heroes, points and rank, time, and labels: the sample Stage 1 Hard run says **Cheat-Assisted**, the Stage 2 co-op run says **Continued** and **📌 Pinned**, the Lab case run says "Legacy: played on package version 1". The **Show** choice filters by mode.
10. **Pin:** press **Pin** on a run: it shows 📌 Pinned; **Unpin** removes it (the archive keeps the newest 100 runs and every pinned one).
11. **Replay a stage from the Archive:** on the Cheat-Assisted *The Broken Water Pact* run (Hard, River Scout) press **Replay**: the lobby opens; ready up and the stage screen shows *The Broken Water Pact* on **Hard**; **Next** puts **River Scout** on the hero screen. You can play it (a new run under the current version) or press **Esc** to leave. Replay on the Legacy Lab case run opens that mission on the current version.
12. **Random Operations board:** in Random Operations open Defeat: the board shows Defeat and Safeguard, the content pool (cleared stages, combat spaces, enemy families without Story bosses, heroes) and the flow; **Generate operation** is disabled ("arrives in a later update").
13. **Personal Paths:** open `?hublab=all`, go back to the village (**Esc**) and open **Records**: **Personal Paths** shows "Fight for Peace · Kael's reunion with his mother: **Reply and Meet Later**" and "Personal choices never change the campaign." On your own profile it says "No personal choices recorded yet."
14. **Your own runs are archived:** with your own profile play Stage 1 on Easy to its results, then open Records → **Run Archive**: the run is the newest entry, mode Story, Canonical, with its points and rank. A Cheat-Assisted run is labelled Cheat-Assisted. (Older archive entries from before 0.26.0 are kept as clean Story runs.)
15. **Languages:** in Settings switch to Deutsch and 简体中文 and open the Hub, a card, the Run Archive and the board: everything is translated (Missionszentrale / 任务中心).

## Stage 3 sound effects made in code (before M27)

What's new: all **89 Stage 3 sound effects** are made in code (`packages/platform/src/media/stage3sfx.ts`), in seven groups: **horse** (mount, trot, gallop on trail and on quarry stone, whinny, snort, mounted strike, stumble, low-Stability warning, safe disengage, replacement horse), **weapons** (Hiking Staff, Wood Axe, Quarry Hammer, five-round revolver: aim warning, shot with mountain echo, empty click, ricochet; pick up and drop), **enemies** (Trail Ambusher, Quarry Bruiser, Rope Trapper, Mounted Raider, Ridge Stalker, Pack Captain), **garran** (Hookstaff sweep, thrust, hooked pull, clash, disarm, break; clinch, shoulder throw, trip, roar, Resolve break, restraint, radio), **environment** (scaffold creak, crack, collapse, hit; winch warning, crank, release, redirect; cargo, cart, loose stone, timber, wall), **rescue** (hostage warning, interrupt, freed, condition drop; research documented, disturbed, recovered; Qinglan Rescue Bell; Signal Hut static and restored; invoice; objective alert and done) and **food** (pickup, trail rice parcel, warm broth, seed cake, camp meal). Each sound has a stable id (`sfx.horse.gallop` …); a delivered sound file with the same id would replace it later. The game does not trigger them yet (that comes with the Stage 3 systems in M27); until then the Lab plays them.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-o9zr9m
git checkout claude/project-thread-o9zr9m
git pull origin claude/project-thread-o9zr9m
pnpm install
pnpm dev
```

To write every sound as a WAV file you can open in any player (in a second PowerShell window, same folder):

```powershell
cd C:\AI\Claude\FightForPeace
node tools/audio/render_stage3_sfx.mjs
explorer out\stage3-sfx
```

### Test steps

1. **Lab panel:** open `http://localhost:5173/?lab` (if Vite prints another port, use that one). The Lab shows a panel **Stage 3 sounds (89)** with a **group** list (horse is selected).
2. **Horse:** press each button. Listen for: hooves (trot two-beat, gallop three-beat; *gallop-stone* clackier with a short echo), a whinny, a snort, the low-Stability warning (two falling tones then a snort), and *disengage* (whinny, then hooves running away).
3. **Weapons:** choose **weapons**. The three swings get heavier from staff to axe to hammer; hits sound like wood (staff), a blunt axe with a short ring, and a heavy hammer. *revolver.aim* is two cock clicks plus a short two-note warning; *revolver.shot* is a bang with a mountain echo; *revolver.empty* a dry click.
4. **Enemies:** choose **enemies**. The ambusher's flank whistle, the bruiser's grunt before the slam, the trapper's three lasso twirls, the raider's shout and charge, and the Pack Captain's two-note order whistle should each be easy to tell apart.
5. **Garran:** choose **garran**. *hookstaff.disarm* is the staff clattering away plus two rising chime notes; *garran.roar* is a deep voice with echo; *garran.cast* a grunt, a swing and a body fall.
6. **Environment:** choose **environment**. *scaffold.creak* creaks slowly, *scaffold.collapse* is timber falling with an echo, *winch.warn* ratchet clicks speeding up then two bell strikes, *cart.roll* rolls with rail clacks.
7. **Rescue and food:** choose **rescue**, then **food**. Warnings (*hostage.warn*, *objective.alert*) are short high beeps; confirmations are soft chimes in the village-motif scale; *bell.rescue* is a long bronze bell. Each food sounds different (paper and chewing, broth bubbles, crunch, bowl clink).
8. **Hover:** hover a button: the tooltip says where the game will use the sound and its mix category.
9. **WAV files (optional):** run the `render_stage3_sfx.mjs` command above. `out\stage3-sfx` has one folder per group with the 89 WAV files and `index.csv` (id, group, category, length, use).
10. **Nothing else changed:** Stage 1 and 2 sound as before (their sounds are untouched).

Write down any sound that is wrong, too loud, too quiet or unclear, with its name (for example `horse.whinny: too robotic`); each one is a small recipe that is quick to retune.

## Stage 1 and 2 sound effects made in code

What's new: the 56 sound effects of Stages 1 and 2 and the fight sounds all stages share are now made in code too, under the same names, so the game plays them wherever it played the old beeps. **Shared fights:** light, medium and heavy hits, guard, armor, Exact Block, Counter, Combo Breaker, Guard Crush, grab, throw, escape or rescue, dash, landing, knockdown, Ultimate, Team Attack, boss phase. **Stage 1:** checkpoint, worker freed, cache, food, clue, evidence, river restored, downed, revived. **Stage 2:** firearm warning, shot and burst; the motorbike chase (engine, crash, impact, hit, ramp, brace, critical warning); the greenhouse (containers, breaking glass cases, repair, fallback, lost asset, toppling rack, purge jet warning, firing and redirect, straps, and the grenade drill: draw, arm, aim, throw, drop, live drop, secured, returned, blast). The Lab panel is now **Sound effects (145)** with every stage, and the WAV tool is `tools/audio/render_sfx.mjs` (it replaces `render_stage3_sfx.mjs`). From now on every sound effect is coded (lessons learned J1).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-o9zr9m
git checkout claude/project-thread-o9zr9m
git pull origin claude/project-thread-o9zr9m
pnpm install
pnpm dev
```

WAV files (second PowerShell window, same folder):

```powershell
node tools/audio/render_sfx.mjs
explorer out\sfx
```

### Test steps

1. **Lab panel:** open `http://localhost:5173/?lab`. The panel **Sound effects (145)** opens on *all stages · combat*. The group list has all stages · combat, Stage 1 · stage1, Stage 2 · stage2, pursuit, greenhouse, and the seven Stage 3 groups.
2. **Fight sounds:** press each button in *combat*. The three hits get heavier, guard is a short muffled block, Exact Block a bright ring, Counter a swish, thump and two notes, Combo Breaker a burst outward, Ultimate a rising swell with drums, boss phase a drum roll and a gong.
3. **Stage 1:** choose *Stage 1 · stage1*. Checkpoint, clue, evidence, cache and food each sound different now; *river-restored* is rushing water with bubbles and a rising melody; *downed* falls, *revived* rises.
4. **Stage 2:** choose *stage2*, *pursuit* and *greenhouse*. The firearm warning is two metal clicks and three short beeps; the bike engine revs; the crash skids and clatters; the grenade drill steps are each distinct; the blast is a deep boom with breaking glass.
5. **In play, Stage 1:** start Stage 1 on Easy from the menu and fight the first enemies: hits, guard, dash, landing and knockdown use the new sounds; reach a checkpoint and eat food.
6. **In play, Stage 2:** play the motorbike chase (`?pursuit`) for a minute: engine, hits and impacts use the new sounds. Open a greenhouse room (`?greenhouse`) and break a case, run the grenade drill and fire the purge jet.
7. **Stage 3 unchanged:** the Stage 3 groups still play the same 89 sounds as in the last PR.
8. **WAV files (optional):** run the `render_sfx.mjs` command above: `out\sfx` has one folder per group with all 145 WAV files and `index.csv`.

Write down any sound that is wrong, too loud, too quiet or unclear, with its name (for example `hit.heavy: too soft`).

## M27 · Stage 3 systems: horse, weapons, bandits and Garran Voss (0.27.0)

What's new: everything Stage 3 fights with, playable in the Lab (the Stage 3 journey, story and areas come with M28). **Weapons:** Hiking Staff (quick thrusts and sweeps), Wood Axe (slow chops, strong disarm, opens timber barriers at once), Quarry Hammer (slowest, wall bounce, breaks scaffolds fastest, you walk slower while carrying it), Bandit Revolver (exactly 5 rounds, never reloaded, then a pistol whip and a throw) and Garran's Quarry Hookstaff (loose only after he is disarmed). **Food:** Trail Rice Parcel (Health), Warm Vegetable Broth (Defense), Spiced Seed Cake (Attack Bar), Mountain Camp Meal (some of all three): pick up with **J**, eat with **W + J**. **Bandits:** Trail Ambusher, Quarry Bruiser, Rope Trapper, Mounted Raider (on a horse, then on foot), Ridge Stalker (feints) and Pack Captain (Flank Order). **Garran Voss** in three phases: *Hookstaff Control*, *Clinch and Cast* (from 65 %) and *Winch Pressure* (from 30 %), then capture. **Quarry scenery:** scaffolds with four states, mine carts on rails, timber barriers, loose stone, a retaining wall and the winch's swinging cargo. **Horse Test Track:** the mountain horse in a pursuit, solo or co-op; at zero Stability you get off safely and go on foot. The Stage 3 art (enemy, Garran, horse, weapon and prop sheets) and the Stage 3 sounds are now used in play.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-ki456e
git checkout claude/project-thread-ki456e
git pull origin claude/project-thread-ki456e
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Every room opens from the Lab: `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list (all start with "M27") and press **Restart**. The M27 rooms offer all five difficulties. **F1** hides the panels again. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, pick up / grab / throw **J**, Special **U**. Player 2 joins with **Num 4**.

1. **Trail Ambusher** (*M27 Trial: Trail Ambusher*): they sprint in, dash to your side and lunge low; when hurt they flee on a run cycle with a look back. Their sprint and flank have their own whistle sounds.
2. **Quarry Bruiser** (*M27 Trial: Quarry Bruiser*): slow, heavy swings with a grunt before each one, a charge that knocks you into the wall on the right, and long tired recoveries. A Quarry Hammer lies in the room: they may pick it up. Pick it up yourself (**J**): you walk slower; hit the scaffold: it creaks, cracks and collapses (labels *Scaffold: damaged / critical / broken*).
3. **Rope Trapper** (*M27 Trial: Rope Trapper*): a lasso twirl (tell) before the throw. When the rope catches you, press **G** when *ESCAPE* shows to break free, or let Player 2 hit the Trapper to free you; you are never held for long.
4. **Mounted Raider** (*M27 Trial: Mounted Raider*): a bandit on a black horse warns its lane (amber band, *Lane pass*) and rides through. Hitting it only lowers its **Stability** bar; at zero it slides off safely and fights on foot (ochre coat, baton).
5. **Ridge Stalker** (*M27 Trial: Ridge Stalker*, try **Extreme**): it sometimes starts a strike and stops (the feint): the tell always shows, the real strike follows.
6. **Pack Captain** (*M27 Trial: Pack Captain*, try **Ultimate**): it whistles **Flank Order**: two Ambushers take opposite sides of you. Hit the Captain while it whistles: *Whistle Dropped* and the order breaks.
7. **Weapons and food** (*M27 Lab: Cart Rails* and *M27 Lab: Outer Fence*): pick up the **Bandit Revolver**: five shots with a red warning line, then the attack becomes a pistol whip (empty click); it can still be thrown. Pick up the **Wood Axe** and hit a **Timber barrier**: it opens with one strike. Take some damage, pick up each food and eat it with **W + J**: rice raises Health, broth Defense, the seed cake the Attack Bar, the camp meal a little of each. Each has its own sound.
8. **Mine carts** (*Cart Rails*): a cart warns its rail before each run (amber band, *Mine cart*). Hit it during the warning: *Redirected*, and it then only hits bandits.
9. **Loose Scaffold** and **Hammer Line**: mixed rooms with scaffolds, loose stone and the retaining wall on the right (wall bounces); the second wave arrives when the first is down.
10. **Garran: Hookstaff Control** (*M27 Lab: Garran, Hookstaff Control*): he fights with the long hookstaff (sweep, thrust, hooked pull that drags you in, low line, descending strike). The boss bar names the Quarry Hookstaff. Disarm him (Wood Axe or the Hiking Staff's hook, or a Stagger Break): the staff lies loose (boss bar: *loose, any hero may take it*) and Phase 2 starts; he never gets it back. Pick it up yourself and use it.
11. **Garran: Clinch and Cast** (starts at 65 %, unarmed): collar tie, shoulder throw, ridge trip, body blows, shove and charge; his grabs always let you escape (**G** when *ESCAPE* shows) and Player 2 can interrupt them. He blocks and counters.
12. **Garran: Winch Pressure** (starts at 30 %): he cranks the terrace winch on the right (crank sound, progress pips); each completed crank releases one **Winch cargo** or **Sliding cover** along its path with a warning first. Hit it during the warning: it turns against him and costs him Resolve (the Resolve bar drops). Interrupt his cranking by hitting him.
13. **Chief of the Broken Ridge** (*M27 Lab: Chief of the Broken Ridge*): the whole fight. A Resolve break at or below 30 % Health is the clean surrender (he kneels, raises his hands, is restrained); Health 0 with Resolve left is the forced capture. Try it in co-op too.
14. **Horse Test Track** (Arena list: *Horse Test Track (mounted pursuit, greybox)*): each hero rides their own horse (Stage 3 riding art: walk, turn, halt, kicks and hops). The bandit riders are on black horses. Let the Stability bar run out: the horse stops, you get off safely and finish on foot (Health is not lost). Try it with Player 2 too.
15. **Sounds:** in the rooms above you hear the Stage 3 sounds in play: staff, axe and hammer swings and hits, the revolver's cock, shot and empty click, the Ambusher whistle, Bruiser grunt, rope twirl and bind, Raider charge, Stalker feint, Captain whistle, Garran's clinch, throw, roar and winch, the winch warning and release, carts rolling, scaffolds creaking and collapsing, food, and on the horse track hooves, whinny and the safe dismount.
16. **Languages:** switch to Deutsch and 简体中文: the enemy, weapon, food and room names are translated; Garran's phases read 钩杖制敌 / 缠抱摔投 / 绞盘压迫 and *Hakenstab-Kontrolle / Klammern und Werfen / Seilwinden-Druck*.
17. **Stage 1 and 2 unchanged:** play the Stage 1 courtyard and the Stage 2 Loading Yard (`?stage=2&beat=2`) on Medium: nothing should feel different from 0.26.0, and Marek's fight still has Tomas's lines.
18. **Stage 3 outfit (fix after the first test):** in every M27 room and on the Horse Test Track the heroes wear their Stage 3 outfit (dark weatherproof jacket, trail boots). Pick up and drop the axe, the hammer, the hiking staff and the revolver with each hero: the clothes must stay the same. Walking with the revolver shows the Stage 3 walk with the revolver in hand. Stage 1 and 2 rooms keep the old outfit.
19. **Horse legs (interim):** the black raider horse in *M27 Trial: Mounted Raider* and the hero horses on the Horse Test Track now step between two poses while riding. A proper four-frame gallop comes with the GALLOP sheets (prompts in `codex_prompts_stage3_gallop.md` in the pictures repository).

Write down anything that looks too big or too small (the Stage 3 sheets use the scales recorded at approval), any pose that looks wrong, and any sound that is wrong or too loud.

## Dash and run patch (after M27)

What's new: the **dash sound** is now a gust of wind with a thin whistle (no more grit or clash). The **dash** goes further, about 197 px across or 127 px in depth (was 126 and 84): fast at the start, then easing out. A dash **away from the nearest enemy is a backstep**: the hero keeps facing the enemy. Backsteps and up/down **sidesteps** cannot be hit on dash frames 3 to 8; a forward dash can always be hit. After a dash the next dash waits 8 frames. **Double tap and hold** a direction: the hero dashes, then keeps running at twice the walking speed until you release that direction. Attack while running is the dash attack, a jump keeps the running speed, Guard stops the run. Heavy weapons (that slow your walk) do not run. Until the run sheets arrive (`codex_prompts_hero_run.md` in the pictures repository), the run plays the walk cycle faster.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-je7yle
git checkout claude/project-thread-je7yle
git pull origin claude/project-thread-je7yle
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Use the Lab: `http://localhost:5173/?lab`, press **F1**, pick a room in the **Arena** list and press **Restart**. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**. Player 2 joins with **Num 4**.

1. **Sound:** double-tap **D**. The dash sounds like rushing wind with a soft whistle, not like two things clashing. It should not drown out hits nearby.
2. **Distance:** in an empty room, double-tap **D** and let go: the hero slides clearly further than before (about one and a half times), quickly at first, then slowing down. Double-tap **W** or **S**: the depth dash is longer too.
3. **Backstep:** in *M27 Trial: Quarry Bruiser* (or any trial room), stand in front of the enemy facing it and double-tap the direction away from it. The hero slides back **still facing the enemy**. Do it when the enemy starts a swing: the swing misses (the evade window is short, so time it as the swing starts).
4. **Sidestep:** when an enemy swings, double-tap **W** or **S**: the hero steps out of the lane and is not hit.
5. **Forward dash is still hittable:** dash into an enemy that is swinging: you get hit.
6. **No spam:** double-tap repeatedly: there is a short pause after each dash before the next one starts.
7. **Run:** double-tap **D** and keep holding **D**: the hero dashes, then runs (faster legs, about twice the walking speed) until you let go. While running, hold **W** or **S** too to steer. Let go of **D**: back to walking or standing.
8. **Run attack and jump:** while running, press **T**: the hero does the dash attack. While running, press **Y**: the jump carries the running speed.
9. **Run back:** with no enemy near, double-tap **A** and hold: the hero turns and runs left. Near an enemy on the right, the same input backsteps first and then turns and runs left.
10. **Gamepad:** double-tap the stick or D-pad and hold, or hold a direction and press **LT** (Dash): the same dash, backstep and run.
11. **Co-op:** Player 2 (Num 4 to join) can dash, backstep and run independently of Player 1.
12. **Heavy weapon:** pick up the Quarry Hammer (**J**) and double-tap and hold: the hero dashes but walks afterwards (no run).
13. **Stage 3 outfit:** in the M27 rooms the run uses the Stage 3 clothes (the walk cycle played faster), never the old outfit.

Write down if the dash still feels too short or now too long, if the evade window feels too small or too generous, and if the run speed feels right.

## Run and gallop art, guard picture (after the dash and run patch)

What's new: the **8 run sheets** (both outfits) are in the game as an interim version: their second half repeats the legs of the first, so the run may look a little like a skip; the `_v2` redo prompts are in `codex_prompts_hero_run.md`. The **5 gallop sheets** replace the two-pose horse stepping with a four-frame canter (hero horses and the bandit horse). **G + W / G + S** now shows the normal guard pose instead of the crouch (the guard blocks by direction; plain **G** already blocks enemy low attacks).

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-je7yle
git checkout claude/project-thread-je7yle
git pull origin claude/project-thread-je7yle
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

Use the Lab: `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list and press **Restart**.

1. **Run, Stage 1 and 2 outfit:** in an empty Stage 1 or 2 room, double-tap **D** and hold: after the dash the hero runs with the new run cycle (forward lean, both feet off the ground in the air frames). Try all four heroes. Note how much the repeated legs bother you.
2. **Run, Stage 3 outfit:** in any M27 room, the same run in the Stage 3 clothes. The size should match the walk.
3. **Run with a weapon:** pick up a light weapon (Hiking Staff) and run: the weapon walk plays faster (no run sheet with weapons).
4. **Gallop:** *Horse Test Track*: each hero's horse canters with four leg poses; steering and halting keep their own poses.
5. **Bandit horse:** *M27 Trial: Mounted Raider*: the black horse canters with four leg poses while it crosses the arena (after the warning marks the lane).
6. **Guard pictures:** hold **G** with **W** or **S**: the normal high guard pose, not the crouch. **G** with the direction away from your facing still shows the turned guard.

## Hero sizes in fights, keys in the pause Move List (2026-11-18)

What's new: **hero sizes.** About 25 hero sheets drew 6–15 % larger or smaller than the idle pose, so the heroes grew or shrank between moves (for example River's guard, Fire's guard and Exact Counter, Fire's side hook, Wind's Stage 3 weapon walks). Their draw scales are now measured by head size and corrected. **Move List keys.** The pause menu's Move List now shows every move of the hero (before: only the first 24 names) with how to enter it, drawn from your own key bindings or gamepad buttons.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git pull origin claude/project-thread-uc3buf
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. **River's guard:** play Stage 1 as River (or the Lab, `http://localhost:5173/?lab`). Stand still, then hold **G**: River keeps the same size when she raises her guard (before, she grew about 8 %).
2. **Fire:** as Fire, hold **G**, then use Forge Side Hook and Rising Brand (their keys are in the new Move List, step 6). Fire keeps one size in every move.
3. **Exact Counter:** with Fire, press **G** just before an enemy hit: the counter pose is the same size as the idle pose.
4. **Sluice Commander fight:** Stage 1, beat 8, any hero: during the whole fight the hero stays the size of the idle pose; compare with your screenshot.
5. **Stage 3 weapons (Wind):** in the M27 rooms (Lab, F1, Arena list), pick up the Hiking Staff, Wood Axe or Quarry Hammer and walk with Wind: she is no longer smaller while walking than when she stops.
6. **Move List, keyboard:** in a stage press **Esc** and move to **Move List**: every move shows its name and, below it, the keys (for example **T**, **D + T**, "in the air: **T**"). Wind and Fire now also show their last specials and ultimate.
7. **Your own bindings:** in **Controls**, change Attack to another key, go back to the Move List: the list shows the new key.
8. **Gamepad:** play with a gamepad and open the Move List: the list shows the gamepad buttons instead of keys.
9. **Co-op:** with two players, the Move List shows both heroes, each with that player's own keys or buttons.
10. **Languages:** switch to Chinese and German: the hints ("空中：", "in der Luft:") are translated.

Known limit: Fire's and Wind's lance-a sheets draw some cells smaller than others; one scale cannot fix that, so they would need a redraw.

## Sluice Commander's jump and the winch spot (2026-11-18)

What's new: **the jump.** The Stage 1 boss no longer looks smaller when he jumps. His drawings were all one size (his head is the same size in every sheet), but his Flying Knee held a deep crouch for over half a second before the leap and again after landing, and the leap itself showed for only a tenth of a second. The move now plays all six drawings: he points, crouches, takes off, flies with the knee, lands and stands back up. **The winch spot.** In phase 3 the yellow ring on the floor now has a handwheel standing on it and a label "Sluice winch 0/3" above the three crank circles, so it is clear what he is cranking and how far he is.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git pull origin claude/project-thread-uc3buf
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. **Flying Knee:** play Stage 1 to beat 8 (the Sluice Commander). Wait for his Flying Knee (he points, crouches and leaps at you): he passes through a standing point, a crouch, the take-off, the knee in the air, the landing and back up, and never looks smaller than when he stands.
2. **Phase 2:** take him into phase 2 (coat off) and watch the Flying Knee again: the same six steps.
3. **His other moves:** Palm Strike, Roundhouse, Spin Back Kick and the Rising Knee look as before.
4. **Walking:** he walks toward and away from the camera without changing size.
5. **Winch spot:** in phase 3 ("Open the Sluice") the yellow ring at the right has a handwheel on it and the label "Sluice winch 0/3" above the three circles. Each crank he finishes fills a circle and the label counts up (1/3, 2/3); hit him while he cranks to interrupt it.
6. **Languages:** in German the label reads "Schleusenwinde", in Chinese "水闸绞盘".
7. **After the surrender:** the ring, the handwheel and the label are all gone.

## Mountain's run with the legs and arms swapping (2026-11-19)

What's new: Mountain's run uses the redrawn sheet `HERO-MTN-RUN_v2.png` (R9). In the second half of the run the other leg and the other arm come forward, so the run alternates instead of looking like a skip. Mountain's Stage 3 run scale moved from 0.875 to 0.885 to match the new base run (it is measured against it). The other seven runs are unchanged until their `_v2` sheets arrive.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git reset --hard origin/claude/project-thread-uc3buf
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. **Run:** play Stage 1 as Mountain, double-tap and hold **D** (or **A**) to run. The legs and the arms alternate: left leg and right arm forward, then right leg and left arm.
2. **Size:** run, then stop: Mountain keeps the same size when switching between run, walk and idle.
3. **Stage 3 outfit:** in a Stage 3 room (Lab, F1, Arena list), run as Mountain: same size as the Stage 3 walk and idle.

## Redrawn runs for all heroes, and Wind's and Fire's lance (2026-11-19)

What's new: **runs.** Seven more run sheets are in the game (R10–R16): River, Wind and Fire in their Stage 1 and 2 outfits, all four heroes in the Stage 3 outfit. In each, the second half of the run brings the other leg and the other arm forward. Wind's Stage 3 run uses the clean redo (v3), moved slightly so her flight poses stay inside their cells. **Lance.** Wind's and Fire's lance-a sheets (RD01, RD02) are drawn at one figure size in every cell. The widest poses (the thrust and the throw) reached past their cells, so `tools/art/repack_cells.py` fits them back in: Wind's at 92 % (which also brings her to the idle size), Fire's at 96 %.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git reset --hard origin/claude/project-thread-uc3buf
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git checkout main
git pull origin main
pnpm install
pnpm dev
```

### Test steps

1. **Runs, Stage 1 and 2 outfit:** run (double-tap and hold **D**) as River, Wind and Fire. The legs and arms alternate, and the size stays the same as walking and standing.
2. **Runs, Stage 3 outfit:** in a Stage 3 room (Lab, F1, Arena list), run as all four heroes: the same alternation.
3. **Wind's lance:** in Stage 2, pick up the Service Lance as Wind and use its moves (pickup, sweep, thrust, block, pull, throw). Wind stays the size of her idle pose in every move, and no stray foot or lance end shows next to her.
4. **Fire's lance:** the same with Fire.

## River's run without the stray foot, and the lance stance (2026-11-19)

**What changed:** In River's run, River's Stage 3 run and Fire's Stage 3 run, the back foot of the flight poses reached into the next cell, so a small piece of the next pose showed in front of the hero. The poses are now shifted into their cells (`_v2_fit`). The lance stance: Wind and Fire already use the redrawn lance sheets (RD01/RD02) on this branch and stay at idle size. Mountain's and River's lance sheets draw the stance about 20 % smaller than idle; that needs the redraws RD03/RD04 (Pictures `picture_redraw_prompts.md`) and is not fixed yet.

### Test steps

Use the commands of the section above (this branch).

1. **River's run:** run as River (double-tap and hold **D**), in the Stage 1/2 outfit and in a Stage 3 room. No piece of a foot or leg shows in front of or behind her.
2. **Fire's Stage 3 run:** the same as Fire in a Stage 3 room.
3. **Wind's and Fire's lance:** Lab, Stage 2 Systems Saboteur, pick up the lance as Wind and as Fire: holding it, they stay the size of their idle pose.
4. **Mountain and River:** still smaller while holding the lance (known, waits for RD03/RD04).

## Mountain's and River's lance redraws (RD03, RD04, 2026-11-22)

**What changed:** Mountain's lance sheet is the redraw RD03: all six poses at one size, as tall as idle (the old sheet drew the stance about 20 % smaller). The thrust's back foot touched the next cell, so the sheet is fitted into its cells at 97 % (`HERO-MTN-LANCE_v2_fit.png`) and drawn at scale 1.0 (was 0.9). River's lance sheet is the redraw RD04, used as drawn (every pose inside its cell) at scale 0.96 (was 0.92).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git reset --hard origin/claude/project-thread-uc3buf
pnpm install
pnpm dev
```

### Test steps

1. **Holding the lance:** Lab, Stage 2 Systems Saboteur, pick up the lance as Mountain, then as River. Standing with it, each is the same size as without it.
2. **Lance moves:** use the pickup, thrust, sweep, hook and throw with both. Each keeps one size in every move, and no stray foot or lance end shows next to them.
3. **Walking with the lance:** walk with it; the size stays the same as standing with it.

### Mountain's dash before a run (2026-11-22)

**What changed:** a double tap first plays the short dash, then the run. Mountain's dash sheet was drawn about 10 % smaller than his run, so he shrank for a moment before running. The dash is now drawn at his run size (scale 0.91, Stage 3 outfit 0.94).

1. **Run start:** as Mountain, double-tap and hold **D**: he keeps one size from the dash into the run.
2. **Stage 3 outfit:** the same in a Stage 3 room.
3. **Dash alone:** double-tap **D** without holding: the dash is the size of his walk.

### A thrown weapon is no longer drawn twice (2026-11-22)

**What changed:** a weapon throw lets go of the weapon on its first active frame, and from then on the weapon flies as its own picture. The hero's throw pose still drew the weapon in hand until the throw ended, so two weapons showed. Now the throw pose shows only the wind-up; from the release on, the hero's hands are empty. A new test checks this for every hero with the lance, workstaff, sidearm and axe.

1. **Lance:** Lab, Stage 2 Systems Saboteur, pick up the lance and throw it (Interact while holding) with each hero: one lance only, leaving the hands.
2. **Other weapons:** the same with the workstaff (Stage 1) and the axe or hammer (Stage 3).
3. **Dropping:** press Down with Interact while holding a weapon: it falls at the feet, one weapon only.

## The game loads only the art it needs (2026-11-22)

**What changed:** the game used to load all of its art (about 730 sprite sheets) before anything could start, so every mode waited about 19 s and each new picture made it slower. Now it loads the props, effects and villagers at start, and each hero, outfit and enemy the first time it appears; an arena's enemies load as soon as the arena starts. If someone appears before their art has arrived, the game waits a moment instead of showing a grey box. Measured here: the Perimeter Pursuit starts in about 9 s (was 19 s), a Stage 1 story fight in about 6 s (was 20 s).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-uc3buf
git checkout claude/project-thread-uc3buf
git reset --hard origin/claude/project-thread-uc3buf
pnpm install
pnpm dev
```

### Test steps

1. **Start time:** open the game and start any stage: it is playable noticeably sooner than before.
2. **No grey boxes:** play Stage 1 to the first fight: every hero and enemy appears with its art, never as a grey box. A short pause the first time a new enemy type walks in is expected.
3. **Hero switch:** in the Lab, switch through all four heroes and their Stage 3 outfits: each shows its art (a brief pause the first time is fine).
4. **Later waves and bosses:** play a stage to its boss: later waves and the boss appear with their art.
5. **Pursuit:** open the Perimeter Pursuit: the bike and rider are drawn and moving after a few seconds.
6. **Player 2:** press Num 4 to join Player 2: a short pause, then they appear with their art and can move.
7. **Online (if you can run two games):** on the Wi-Fi screen, Host and Connect show "Loading art…" for several seconds, then become usable. The match then plays in step, with every fighter drawn.

## M28 · Stage 3 journey: Shadows over the Herb Mountain (0.28.0)

What's new: **Stage 3 is playable from Play.** Seventeen beats over six areas (Lower Switchback, Qinglan Hamlet, Moonbell Basin, Echo Quarry, Broken Ridge Camp, High Winch Terrace) and two optional branches (Signal Hut: *The Silent Antenna*; Herbalist Shelter: *Baskets Left Behind*), five checkpoints, two horse rides. Free **Gao Wen, Tao Min, An Bo and Ren Xia** (and **Wei Shan** in the Signal Hut): bandits near a captive start visible hostile actions; interrupt them, and each group ends **Secure, Strained or Critical**. Collect and seal the **research record** case at Mist over the Beds. **Tomas** is heard on the radio (Moonbell Basin), seen in the cabin and leaves by the quarry while you free Ren Xia (a small picture over the fight; there is no chase). Capture **Garran Voss**, open his private case: the **damaged invoice**. Then the epilogue, *Paths through the Mist* and the results (grade: rescues 35, research record 15, Garran 20, combat 20, branches 10; a Critical group caps at A; cheats give no grade). The story chapters are still pictures with a slow zoom and a cross-fade; the title loop is a short silent clip; the *Mist and Resolve* score plays throughout. **Progression:** Silvermist Ecology Folio and three artifacts in the Museum, the invoice as a Sponsor Dossier page (open it for *Paper Trail*), eight achievements, the Stage 3 outfits as **Coming soon** in the Store, What's New and the Stage 3 Academy. Everything in English, 简体中文 and Deutsch.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-vwjw61
git checkout claude/project-thread-vwjw61
git pull origin claude/project-thread-vwjw61
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Stage 3 opens once Stage 2 is completed. If your profile has not cleared Stage 2, use a temporary profile: `http://localhost:5173/?hublab=stage2` (Stages 1 and 2 completed, nothing is saved), go back to the village and press **Play**. Single beats also start directly: `http://localhost:5173/?stage=3&beat=N` (N from 1 to 17, e.g. 8 for Two Voices in the Mist, 17 for Garran). Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, grab / pick up / hold to free or seal **J**. Player 2 joins with **Num 4**.

1. **Start:** Play → Solo → Stage 3 *Shadows over the Herb Mountain* on Medium. The six What's New cards (Mountain horses, Rescue condition, The research record, Highland weapons and food, Highland bandits, Garran Voss) show once.
2. **Silvermist:** five scenes, each a picture that slowly zooms and cross-fades to its end picture, with subtitles (narrator, Ren Xia, the elder, Luo Fen) and the opening music. Skip and Skip all work. Then the elder's briefing (five lines over the expedition map and the hamlet) and the loadout.
3. **Lower Switchback:** the mountain horse ride; then *Hoofprints in the Mud* (the clue: a dropped basket and hoofprints) and *Rope across the Trail*. Each arena has its area backdrop.
4. **Qinglan Hamlet:** *Empty Drying Racks* (checkpoint). At its exit, the **upper half** leads to the Signal Hut (*The Silent Antenna*): free Wei Shan (hold **J** beside her; the villager sprite sits tied, stands up when freed, walks to shelter) and read the radio clue. The lower half skips the branch.
5. **Moonbell Basin:** *Mist over the Beds*: a small picture appears top right (Tomas on the radio) while you fight. Pick up the **research record case** and hold **J** to seal it; a bandit may try to knock it over (watch its tell and interrupt). *Two Voices in the Mist*: free Gao Wen and Tao Min; let one bandit finish an action near them once to see the condition change from Secure to Strained (text and icon).
6. **Echo Quarry:** *Loose Scaffold* (checkpoint), upper half to the Herbalist Shelter (*Baskets Left Behind*: the gathering equipment clue, the camp meal), *Hammer Line*, *Cart Rails* (An Bo).
7. **Broken Ridge Camp:** the ridge ride, *Outer Fence*, *Lantern Row*, *Ren Xia's Enclosure*: the small picture shows Tomas in the cabin; when Ren is free, a second one shows him leaving by the quarry. Nothing asks you to chase him.
8. **High Winch Terrace:** *Chief of the Broken Ridge*. The music follows his phases. Capture him; then examine his **private case**: the stage ends.
9. **Ending:** the epilogue cards (Garran's capture, each rescue with its condition, the research record, each branch you walked, the invoice, Tomas in the lowlands), then *Paths through the Mist* (the reunion at Qinglan shows the Secure picture, or the Critical one if any group ended Critical), then the results: rescue conditions, the research record, horse Stability breaks, Garran's capture, hookstaff and winch redirects, the branches and the grade.
10. **Continue and checkpoints:** lose all Health once at a later beat and continue: the rescues you already made stay as they were.
11. **Co-op:** play a few beats with Player 2 (Num 4): both can free captives and seal the case.
12. **Museum:** Collection and Records → Museum: the Stage 3 pictures, the three chapters in Cinema (*Silvermist*, *The Prepared Route*, *Paths through the Mist*), seven Stage 3 music entries, the **Silvermist Ecology Folio** (first edition; complete edition after both branches in one run), the **Qinglan Rescue Bell**, **Gao Wen's Trail Ledger** and **The Broken Hookstaff**.
13. **Sponsor Dossier:** Investigation shows **The Damaged Invoice** as a page: open it (the invoice picture and its text). The achievement *Paper Trail* is earned with a message.
14. **Achievements:** Collection and Records lists the eight Stage 3 achievements (*Mist Lifts*, *Every Voice Home*, *Signal Restored*, *Shelter Remembered*, *Both Paths Walked*, *Steady on the Switchback*, *Hook Unhooked*, *Paper Trail*).
15. **Store:** Wardrobe shows each hero's *Mountain Rescue Outfit* and *Highland Gathering Festival Attire* as **Coming soon** (preview picture, no price, cannot be bought) and a note about the free default evolution the heroes already wear in Stage 3.
16. **Academy:** the Stage 3 What's New cards any time, and five Stage 3 lessons (the mountain horse, freeing captives, the Ridge Stalker, taking the hookstaff, turning the winch).
17. **Title screen:** after clearing Stage 3, the title shows the Silvermist loop and the Stage 3 menu background.
18. **Languages:** switch to 简体中文 and Deutsch: the encounter names (泥中蹄印 … 断脊之首; *Hufspuren im Schlamm* … *Der Anführer vom Gebrochenen Grat*), achievements (雾散山明 …; *Der Nebel lichtet sich* …), outfits, folio and artifacts follow the agreed names; the chapters, briefing and epilogue are translated.
19. **Stage 1 and 2 unchanged:** play the Stage 1 courtyard and the Stage 2 Loading Yard (`?stage=2&beat=2`) on Medium: nothing should feel different from 0.27.0.

Write down any beat that feels too long or too hard, any villager sprite that looks too big or too small, any subtitle that does not fit its picture, and any music change that feels abrupt.

## M28 playtest fixes (0.28.0)

Fixes for the four findings from the first Stage 3 playtest.

### Commands (Windows PowerShell)

Before it is merged, from branch `claude/project-thread-vwjw61`:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-vwjw61
git pull origin claude/project-thread-vwjw61
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (or the port Vite prints). Stop the server with `Ctrl+C`.

### Test steps

1. **Narration:** in Settings, turn the system voice on. Start Stage 3 (or open *Silvermist* from the Museum's Cinema). Each picture now stays on screen, with its subtitle, until the narrator has finished the line; only then does the next line or picture come. Enter still skips ahead at once.
2. **Carried food:** on `http://localhost:5173/?stage=3&beat=7&difficulty=easy` (Mist over the Beds), pick up the green parcel (seed cake) and the broth pot with **J**. The hero keeps the normal stance and walk with the food in hand; no handwheel. Throw it away and pick it up again: same. Try the trail rice and the camp meal in later beats too.
3. **HUD:** the dark strip that stuck out to the right of the Attack bar is gone. Objective messages such as *Evidence collected* now show below the player HUD.
4. **Research record:** in Mist over the Beds, defeat or make the bandits surrender, walk to the **research record case** and stand still beside it. A prompt at the bottom says **Hold J to collect the record**. Keep **J** pressed (about one second, a progress bar fills): the label above the case changes to *Collected*. Walk right through the exit: the next beat (*Two Voices in the Mist*) starts. A short tap of J does nothing; it has to be held.
5. **Captives:** in *Two Voices in the Mist* (`?stage=3&beat=8`), the prompt beside Gao Wen and Tao Min says **Hold J to free them**, with a progress bar.
6. **Languages:** in 简体中文 the prompt reads 长按 J 收集记录, in Deutsch *J halten, um die Aufzeichnung zu sichern*.

### Round 2 (second playtest)

7. **Horse ride:** on the switchback ride (`?stage=3&beat=1`), steer up and down while riding. The horse keeps galloping while it changes lanes; it no longer stands still in the turn picture.
8. **Narration pictures:** with the system voice on, each scene shows only its start picture while the first line is spoken; the end picture fades in quickly when the second line starts. Two pictures should never stay blended on screen, also in *Paths through the Mist*.
9. **Food:** see step 13 (food is now eaten on pickup).
10. **Story pictures during the fight:** the small picture at the top right (Tomas on the radio, Tomas in the cabin, Tomas leaving) is intended: it plays over the fight without stopping it.
11. **Results:** after Garran, the results title reads *Stage 3 complete · Shadows over the Herb Mountain* (第三章完成 · 药山阴影), with the grade names *Rescue (captives freed)*, *Research record*, *Capture (Garran Voss)*, *Combat*, *Side paths*, and the record value translated.
12. **Garran's hookstaff:** when Garran drops the Quarry Hookstaff and you pick it up, the hero holds the hookstaff (with its hook), not a plain hiking staff, while standing, walking and attacking.

### Round 3 (third playtest)

13. **Food:** in Stage 3, walk to a food item and press **J**: it is eaten at once, like the Stage 1 and 2 food. Trail rice and the camp meal restore Health, the vegetable broth restores Defense, the seed cake fills the Attack bar.
14. **Garran:** when Garran surrenders (his Resolve breaks), his Health bar empties.
15. **Hiking staff:** a hiking staff thrown at a bandit lies on the ground as a staff only (no axe beside it).
16. **Hookstaff:** Garran's hookstaff is now held upright at the hero's side. It still has no fighting poses of its own (see the reply in the thread about new art).

## Hookstaff art and Stage 3 outfit walks (0.28.0)

Imports the 16 Quarry Hookstaff sheets (Pictures `codex_prompts_stage3_art_fixes.md`, SF01 to SF16) and the
Stage 3 outfit twins that were missing from the game: the revolver, lance, support gun, handwheel and workstaff
walks and poses. The `-BASE-` Hookstaff sheets stay in Pictures: the game always dresses the heroes in the Stage 3
outfit in Stage 3 rooms, where the Hookstaff appears.

### Commands (Windows, PowerShell)

Before the merge:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-vwjw61
git pull origin claude/project-thread-vwjw61
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (or the port Vite prints). Stop the server with `Ctrl+C`.

### Test steps

1. **Hookstaff stance and walk:** fight Garran (`?stage=3&beat=16&difficulty=easy` or play to him), make him drop the Quarry Hookstaff and pick it up with **J**. The hero holds it diagonally in both hands (hook up and forward) while standing, and walks with it in both hands. Nothing floats beside the body.
2. **Hookstaff attacks:** attack with **T** and the other attack inputs: the hero sweeps low, thrusts with the iron end, pulls with the hook and raises it overhead. The hiking staff is never shown.
3. **Hookstaff throw:** throw it (hold the throw input): the hero raises it overhead, then it flies as its own item.
4. **All four heroes:** repeat steps 1 and 2 with Wind Sentinel, Fire Warden, Mountain Guardian and River Scout. Each is the same size with the Hookstaff as without it.
5. **Revolver walk in Stage 3:** pick up a bandit revolver in a Stage 3 encounter (for example `?stage=3&beat=7&difficulty=easy` after a bandit drops one) and walk: the hero walks with the gun in the hands, in the Stage 3 outfit. The revolver no longer floats beside the body.
6. **Other Stage 3 outfit walks:** in a Stage 3 room, a lance or support gun walk also shows the Stage 3 outfit with the weapon in hand (when one is available there).
7. **Fire Warden's size:** with the Fire Warden, pick up the quarry hammer (or the axe, the hiking staff, the Hookstaff), stand still, then walk: he keeps the same size; he no longer grows while standing with the hammer and shrinks when he walks. His plain walk matches his idle size too.
8. **Garran's Hookstaff:** in the Garran fight, take his Hookstaff from him in the first phase (Hookstaff Control). Through the phase change and the rest of the fight he never shows a second Hookstaff: he changes phase with empty hands, and his parry uses his forearms. There is only one Hookstaff in the fight, and he never picks it up again.
9. **Stage 3 food by walking over it:** in Stage 3, take some damage (or spend Defense or the Attack meter), then walk over a bowl of broth, trail rice or seed cake without pressing J: the hero eats it on the spot, keeps walking, and the eat sound plays. At full Health, Defense and meter the food stays on the ground for later, exactly like the Stage 1 and 2 food.

## Wind's size (before M29)

Wind Sentinel was drawn about 14 % larger than the other three heroes (her idle figure 346 px from foot to hair,
against 296 to 307 px for Mountain, Fire and River), taller even than the Bruiser. She is now drawn at 0.86 of her
former size in every pose, walk, weapon sheet and the Stage 3 outfit. Her dash and jump were already drawn at the
other heroes' size and keep it, as do the mounted (horse and bike) sheets. Only the drawing changes: her hit boxes,
reach and speed are unchanged.

The Quarry Hookstaff sheets of all four heroes are re-imported with wider cells: their sweep, thrust and throw poses
were drawn wider than a square cell, so the stance cell showed a boot of the next pose in front of the hero (Guo saw
it with Wind against Garran), and the widest poses were cut at the side.

### Commands (Windows, PowerShell)

Before the merge:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-3aa37y
git pull origin claude/project-thread-3aa37y
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (or the port Vite prints). Stop the server with `Ctrl+C`.

### Test steps

1. **Wind beside another hero:** start a two-player game (or co-op) with Wind Sentinel and River Scout, and stand them side by side. Wind is about River's height, not a head taller.
2. **Wind beside Fire and Mountain:** repeat with the Fire Warden and the Mountain Guardian. Wind is no taller than either of them.
3. **Against strong enemies:** in a Stage 1 or Stage 2 fight with a Bruiser or an Enforcer, Wind is clearly smaller than them.
4. **One size in every move:** with Wind, stand, walk, run (double tap), dash, jump, guard, and use a few attacks and specials: she keeps one size and does not grow or shrink between moves, including going into and out of the dash and the jump.
5. **Weapons:** pick up a staff, the hammer or the axe and walk and attack with it: same size as without the weapon, and the weapon stays in her hands.
6. **Stage 3 outfit:** in a Stage 3 room (for example `?stage=3&beat=7&difficulty=easy`), Wind in the Stage 3 outfit is the same size as the other heroes there.
7. **Mounted:** in a pursuit on the bike or horse, Wind and her mount are the same size as the other heroes' (unchanged from before).
8. **No stray boot with the Hookstaff:** fight Garran (`?stage=3&beat=16&difficulty=easy`), take his Quarry Hookstaff and pick it up with **J**. Stand still with it, then use the sweep, thrust, hook pull, overhead guard and throw. No boot, leg or staff end of another pose shows beside or in front of Wind, and no pose is cut off at the side. Repeat with River Scout, Fire Warden and Mountain Guardian: their Hookstaff sheets had the same fault and were fixed the same way.

## M29 · Stage 3 hardening and acceptance (0.29.0)

What's new: the automated Stage 3 acceptance (the whole stage cleared by the bot without cheats, every beat at every difficulty for every hero and pair, checkpoints, rescues, the research record and the invoice across continues, Wi-Fi for all six pairs, German and Chinese screens, performance) and the fixes it found. The record with all numbers is `docs/review/12-stage3-acceptance.md`.

What changed in play:

- **Fewer enemies on Easy and Medium in Stage 3.** Medium had 35 ordinary enemies and Easy 27; the spec asks for about 30 and 22. Seven Medium enemies now start on Hard (Rope across the Trail, Drying Racks, Two Voices, Loose Scaffold, Hammer Line, the Outer Fence's second wave, Ren Xia's Enclosure) and four Easy enemies start on Medium. Now Medium 28, Easy 23. Hard and above are unchanged.
- **Mounted raiders no longer freeze against scenery.** A rider whose lane crossed the Outer Fence's timber or the Watch Path's post rode into it and stood there for good, so the room never cleared. The ride now ends in front of it.
- **Garran can't be held forever.** Two heroes hitting him from both sides at the end of his Stagger window could keep him in hitstun for good. The window now ends at the latest one window length later. Solo fights feel the same.
- **The terrace post stands at the right edge.** It used to leave a narrow pocket behind it; Garran knocked in there walked into the post on his way to the winch and could not be reached.
- **The Mounted Raider on Hard and above has its art.** From Hard the raider is the *Outrider* variant, which pointed at the wrong art and showed only a brown box with *Lane pass*; it now rides the horse like the Medium raider (Guo's playtest, 2026-11-29).
- **A continue keeps the research record and Tomas's moments.** A record left disturbed or not yet sealed, and the cabin sighting, used to be gone after a continue.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-6x1ylm
git checkout claude/project-thread-6x1ylm
git pull origin claude/project-thread-6x1ylm
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

For the Wi-Fi steps, build the zip on this PC and copy it to the second PC:

```powershell
pnpm release
explorer release
```

### Test steps

Open `http://localhost:5173/` with your profile that has Stage 3 open.

1. **Version and zip:** the corner of the village shows 0.29.0. Unzip `release\FightForPeace-0.29.0.zip`: its `manifest.json` has `"game": "0.29.0"` and lists `12-stage3-acceptance.md`.
2. **A human run on Easy:** play Stage 3 on Easy from the switchback ride to the invoice without cheats. Note how long it took, how many continues you used and whether anything felt stuck or unfair.
3. **Wi-Fi with three pairs (two PCs):** start the zip on both PCs (`start.bat`); host on one, join on the other. Play Stage 3 on Medium as Mountain + River, then Wind + Fire, then River + Wind, each at least past the switchback ride and into Qinglan Hamlet. In *Two Voices in the Mist*, while freeing Gao Wen and Tao Min, **pull the network cable or switch Wi-Fi off** on the host for about 10 seconds and back on: the guest takes over, then the host rejoins with the code shown; nothing is duplicated (no second captive, no extra enemy, the rescue counts once).
4. **Wind Sentinel alone on Medium:** play Stage 3 on Medium with Wind only. The bot reaches Garran but never finishes with Wind alone (known issue K1). Say whether it is too hard for you, and how often you had to start again.
5. **Continue keeps the record:** on Medium, collect the research record in *Mist over the Beds* and free Gao Wen and Tao Min, then lose all Health in *Loose Scaffold*. After **Continue** you are back at the Loose Scaffold checkpoint, and the pause menu or results still count the record and both rescues. Lose all continues once: the stage starts again at the switchback ride with an empty record.
6. **Fewer enemies:** on Medium, *Rope across the Trail*, *Two Voices* and *Loose Scaffold* (`?stage=3&beat=3&difficulty=medium`, `beat=8`, `beat=9`) have one bandit fewer than before. Say if Medium now feels too light.
7. **Gamepad and German keyboard:** with a real controller, start Stage 3 solo, press **A** once, then **Start** → **Elder's Secrets**, choose **Steady Ride** with the D-pad and A, go down to **I understand** and **Done**. Ride the switchback: the horse never crashes, and the results show Cheat-Assisted without a grade. Then switch to Deutsch with the QWERTZ layout: the riding move list names the right keys (Y and Z swapped).
8. **Hard and Ultimate look:** play the Watch Path (`?stage=3&beat=6&difficulty=hard`, then `difficulty=ultimate`), the Outer Fence (`beat=14`) and Garran (`beat=17`). On Hard there is no Ridge Stalker or Pack Captain on the Watch Path; on Ultimate both are there and their attacks can be read before they hit. A mounted raider on the Outer Fence stops at the fence instead of standing in it. In co-op (join Player 2 with Numpad 4), hit Garran from both sides during his Stagger: he always gets up again.
9. **Chinese and German screens:** in 简体中文 and Deutsch, open the Museum, the Store wardrobe, the stage select (Stage 3) and What's New, then play the switchback ride and the terrace to the results. No text runs out of its box and nothing shows in English.
10. **Low-end laptop:** start the zip on the oldest laptop you have and play the Outer Fence on Ultimate in co-op (`?stage=3&beat=14&difficulty=ultimate`). The game stays at normal speed; **Settings → System check** shows the measured frame time.

## M30 · Storm over Qinglan and Release 1 (0.30.0)

What's new: the first Curated Mission, *Storm over Qinglan*, on the Mission Hub once Stage 3 is complete. A storm hits Qinglan: bring Dr. Lu Ya's clinic team, Bao Shun's bridge crew and the schoolteacher with the children to shelter, keep the bridge anchor and the relief wagon safe, and capture Mara Venn, the Storm Jackal, alive. Eleven beats in five segments, two optional branches (*Signal Through the Rain* on the upper lane after the clinic, *Every Crate Accounted For* on the upper lane after the tunnel shelter), the Rescue Hook Pole (Interact holds take half as long with it in hand), the *Storm Warning* and *After the Storm* chapters, the *Hands through the Rain* score with its stingers, the Qinglan Community Rescue Archive in the Museum, the Qinglan Rescue Knot emblem (first A) and the Storm Responder title (first S) in Records, eight achievements. Also: every hero sheet now has its twin in the other outfit (Stage 3 weapons and horses in the base clothes, Stage 2 bikes in the Stage 3 clothes). 0.30.0 is Release 1.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-dneonk
git checkout claude/project-thread-dneonk
git pull origin claude/project-thread-dneonk
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. For the release zip:

```powershell
pnpm release
explorer release
```

### Test steps

Open `http://localhost:5173/` with your profile that has Stage 3 complete.

1. **Version and zip:** the corner of the village shows 0.30.0. Unzip `release\FightForPeace-0.30.0.zip`: its `manifest.json` has `"game": "0.30.0"` and `"release": "Release 1: Stages 1-3 and Storm over Qinglan"`, and `README.txt` names Release 1.
2. **Hub card:** **Play → Missions → Curated → Storm over Qinglan**. The card shows the storm key art, *Side Story*, and Play solo / co-op. With a fresh profile that has not finished Stage 3 the card is locked.
3. **Opening and briefing:** play solo on Easy. *Storm Warning* plays (three scenes, subtitles, skippable), then the elder's five briefing lines over the operation map, then readiness. **Esc** on readiness goes back to the briefing.
4. **A full run on Easy:** play to Mara without cheats. In the clinic, pick up the Rescue Hook Pole in the yard first and notice that freeing and collecting are faster with it. Near a group, a looter's marked action (shove, door, anchor, prop) shows a warning: hit him before it finishes. Take the upper lane after the clinic and after the tunnel shelter for the two branches. At the turnout, Mara's picture-in-picture plays; in her last phase she runs for the wagon brake once: stop her. Note the time, continues and anything that felt unfair.
5. **Results and After the Storm:** the results show *Curated Mission complete · Storm over Qinglan* with four grades (Rescue condition, Route and relief protection, Combat mastery, Resources and active time), the anchor, brake and recoveries lines, then the epilogue cards and *After the Storm*. If any group ended Strained or Critical the rank is at most A or B, and *After the Storm* shows the strained insert.
6. **Rewards:** after an A or S, **Records** shows *Emblems and titles* with the Qinglan Rescue Knot (and Storm Responder after an S). **Museum → Picture / Cinema / Music / Collection** shows the Storm pictures, both chapters, the five cues and the Qinglan Community Rescue Archive; the Storm Relay Log and the Storehouse Ledger only after their branch was completed. A Cheat-Assisted clear opens the Museum but gives no emblem or title.
7. **Co-op:** play with two heroes (Player 2 joins with Numpad 4). One holds Interact on a group while the other fights; *Guardians in the Downpour* is earned on the clear.
8. **Direct beats:** `?stage=storm&difficulty=medium&beat=6` (the bridge anchor) and `beat=11` (Mara) open those beats directly; the heroes wear the Stage 3 outfit there.
9. **Chinese and German:** in 简体中文 and Deutsch, open the Storm card, the briefing, play the clinic beat and look at the results and the Museum entries. No text runs out of its box and nothing shows in English.

## M31a · Stage 4 systems in the Combat Lab (0.31.0)

What's new: the first of the three Stage 4 milestones (M31a systems, M31b journey, M31c media and hardening; review 13 item S4-16). Everything Stage 4 needs is playable in the **Combat Lab** with the approved Stage 4 art: Kael's road crew (Road Blocker, Baton Interceptor, Bike Pursuer, Restraint Controller, Convoy Breaker, Counter Grappler, each with a stronger variant), the rivals **Soren Beck** and **Chen Yue** (they stop at their Resolve floor and withdraw), **Kael Rell** in three phases with a capture, the **Folding Road Baton** and the **Tire Iron**, the Roadside Provision Set, the **chain of custody** (sealed originals, the archivist and the travelers, the convoy recorder) and the **Council bike** on the Broken-Road Test Track. No Stage 4 journey yet (M31b). Also: the builder review `docs/review/15-stage4-builder-review.md`, spec 1.1 §24 (the decisions of 2026-11-29) and the plan `docs/superpowers/plans/2026-12-01-m31a-stage4-systems.md`.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-9x0fi6
git checkout claude/project-thread-9x0fi6
git pull origin claude/project-thread-9x0fi6
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Every room opens from the Lab: `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list (all start with "M31") and press **Restart**. The M31 rooms offer all five difficulties. **F1** hides the panels again. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, pick up / grab / throw / interact **J** (hold it to free, collect, seal or recover), Special **U**. Player 2 joins with **Num 4** (Interact **Num 3**). In every M31 room and on the track the heroes wear the Stage 3 outfit.

1. **Version:** the corner shows 0.31.0.
2. **Road Blocker** (*M31 Trial: Road Blocker*): broad forearm sweeps, a two-handed shove, a low shoulder charge and a slow overhead hammer-fist with a clear wind-up; after it he stands open. On **Hard** the Foreman appears.
3. **Baton Interceptor** (*M31 Trial: Baton Interceptor*): quick baton checks, a backhand, a low strike, a hop-in thrust and a crossed-baton counter if you attack into her guard; each string ends overextended.
4. **Bike Pursuer** (*M31 Trial: Bike Pursuer*): it warns its lane (amber band) and rides through on its tan bike. Hits lower only its **Stability**; at zero it lays the bike down gently, steps clear and fights on foot (jab, cross, front kick).
5. **Restraint Controller** (*M31 Trial: Restraint Controller*): the strap whirls overhead before the throw; hit it during the whirl to stop it. Caught: press **G** when *ESCAPE* shows, or let Player 2 free you with **Num 3**; the hold always ends by itself.
6. **Convoy Breaker** (*M31 Trial: Convoy Breaker*, **Extreme** or higher): heavy, telegraphed Tire Iron swings. On **Ultimate** the Lead appears.
7. **Counter Grappler** (*M31 Trial: Counter Grappler*, **Ultimate**): it parries, catches kicks, arm-drags and lifts; every grab lets you escape with **G**.
8. **Soren** (*M31 Lab: Soren's Line*): long savate kicks and a long backstep. Bring his Health down: at about a third it stops falling, the label reads *Resolve held: withdrawing*, he stands guard-down, then plays his withdrawal and leaves. He is never knocked out or captured.
9. **Chen Yue** (*M31 Lab: Chen Yue's Hold*): grips, a hip throw, a foot sweep, a redirect and an arm-wrap hold (escape with **G**). Same Resolve floor and withdrawal as Soren.
10. **Tools and food** (*M31 Lab: Roadside Impact Network*): pick up the **Folding Road Baton** (fast checks, a low strike, a jumping strike, a throw) and the **Tire Iron** (slow heavy overhead, wide swing; one hit opens an orange-and-white **barrier**). Walking with a tool shows the plain walk with the tool in hand. Drop each tool (they show worn pictures when damaged). The handcart warns its run first: hit it during the warning and it turns against the crew. Take some damage and eat the Noodle Box (Health) and the Nut Bar (Attack Bar) with **W + J**; the Electrolyte Drink (Defense) lies in the Interceptor trial and the Crew room, the Convoy Lunchbox (a little of each, shared in co-op) in *Chain of Custody* and *The Weight He Carries*.
11. **Chain of Custody** (*M31 Lab: Chain of Custody*, **Medium**): the **Sealed originals** start *Secure* by the convoy. The Convoy Breaker raises her Tire Iron at the van door ("Prying at the van door", a warning bar): hit her before the bar fills. If she finishes, the originals turn **Disturbed** (tilted case): hold **J** to recover (*Recovered*) and **J** again to seal. She can breach at most twice in the whole room. **Wen Shuyi** (archivist) and **Pei Lan with the travelers** stand *Protected*; each can be disrupted at most once (*Disrupted once*, then their remaining hostile spots close). Hold **J** beside them: *Evacuating*, they walk to the hand-off point and on to safety: *Cleared*. The **Convoy recorder** lies on the road: collect and seal it (*Intact*); if the Interceptor kicks it first it is *Damaged*; never collected it reads *Lost*. The grade panel shows Evidence (out of 62) and Protected people (out of 38).
12. **Changling Road Crew** (*M31 Lab: Changling Road Crew*): try Medium, Extreme and Ultimate: more roles appear with the difficulty.
13. **Kael, three phases** (*M31 Lab: Kael, Measured Pursuit*, *Chain Control*, *Burdened Resolve*): boxing, low kicks, a teep and a jumping knee; then clinch, double-leg, body lock, hip throw and joint control (every hold lets you escape with **G**, Player 2 can interrupt it); then tight defence, exact blocks and one Combo Breaker, his jacket tied round his waist. The boss bar names the phase.
14. **The Weight He Carries** (*M31 Lab: The Weight He Carries*): the whole fight. A Resolve break at or below 30 % Health is the clean surrender (he kneels, raises his open hands, stands, is restrained, a blanket); Health 0 with Resolve left is the forced capture. Try it in co-op too.
15. **Broken-Road Test Track** (Arena list: *Broken-Road Test Track (mounted pursuit, greybox)*): each hero rides the bike in the Stage 3 outfit. Hit barriers until **Stability** runs out: you get off safely and finish on foot. Try it with Player 2 too.
16. **Sounds:** baton and tire-iron swings and hits, the strap twirl and bind, the Breaker's wind-up and Kael's clinch, throw and trip use the Stage 3 sounds for now (the Stage 4 sound palette comes with M31c).
17. **Languages:** in Deutsch and 简体中文 the enemy, tool, food, room and state names are translated; Kael's phases read 步步紧逼 / 连锁控制 / 负重之志 and *Gemessene Verfolgung / Kettenkontrolle / Belastete Entschlossenheit*; the states read 安全 / 受扰 / 已追回, 受保护 / 疏散中 / 已撤离, 完好 / 受损 / 遗失.
18. **Earlier stages unchanged:** play a Stage 3 room (`?stage=3&difficulty=medium&beat=2`) and an M27 Lab room: nothing should feel different from 0.30.0.

Write down anything that looks too big or too small (each Stage 4 kit was fitted once from its idle to its role's height), any pose that looks wrong, and any sound that is wrong or too loud.

## M31a playtest fixes (0.31.0, Guo's findings of 2026-12-01)

What's fixed:

- **Tools while walking:** every hero now has drawn walk sheets with the Folding Road Baton and the Tire Iron in the hand (Google Flow, in the Stage 3 outfit and the Stage 1 and 2 outfit), like the staff and axe walks of the earlier stages. Carried food sits in the lead fist when standing and swings in the back hand while walking (before it floated in front of the chest). This applies to the Stage 3 and Storm food too.
- **Food as in the stages (second round):** the M31 Lab rooms use the stage food rules: food is eaten by walking over it when it would help, and food picked up with **J** is eaten at once (the M24 Lab rooms keep carried provisions).
- **Thrown weapons hit again:** every weapon from Stage 3 onwards (Wood Axe, Quarry Hammer, Hookstaff, cudgel, Folding Road Baton, Tire Iron, …) was thrown with the wrong weapon's numbers, so the throw passed through enemies, while food did damage it should not do. Throws now hit; food is handed over and never hurts.
- **Counter Grappler no longer vanishes:** its Combo Breaker had no pose; it now shoves with open palms. Kael's Combo Breaker steps out of the exchange. Every Stage 4 kit now has a pose in every state.
- **Soren's walk:** his WALK sheet was drawn in a lighter, washed-out denim; it is colour-matched to his other sheets, so the outfit no longer changes between walking and fighting.
- **Handcart:** the red "Moving hazard" box is gone; the handcart picture is drawn with an outline and the label *Handcart*.
- **Chain of Custody:** a disturbed case no longer reads "Disturbed" twice; its second line says *Hold Interact: recover*.
- **A protected hero in the next beat:** a hero still recovering in the air when a beat changed started the next beat untouchable, so enemies stood and waited (found by the test bot at Mara). Every beat now starts with the heroes actionable.
- **Wind's dash:** she no longer grows while dashing (her dash sheet was drawn at her own larger size and missed the size correction of 2026-11-29).
- The Chinese and German provision names now match the spec (驿站面餐盒, 护送餐盒, *Gerösteter Nussriegel*, *Proviantbox des Geleits*).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-9x0fi6` instead of `main` in the checkout and pull lines.)

### Test steps

Open `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list and press **Restart**.

1. **Tools in hand** (*M31 Lab: Roadside Impact Network*): pick up the Folding Road Baton with **J** and walk left and right: the hero walks with the baton held in the hand (a drawn walk, not a separate picture next to the hand). Drop it (**S + J**) and do the same with the Tire Iron. Try all four heroes.
2. **Food as in Stage 3** (*M31 Lab: Changling Road Crew*): with full Health, walk over the Noodle Box: it stays. Take some damage and walk over it: it is eaten at once. Pick up the Electrolyte Drink with **J**: it is drunk at once (no **W + J**). All M31 rooms now follow these stage food rules.
3. **Throws hit** (*M31 Trial: Bike Pursuer* and *M31 Trial: Road Blocker*): pick up a tool, stand a few steps away and throw it with **J**: it hits and knocks the enemy down. Throw the Noodle Box at an enemy: it does no damage. In a Stage 3 room (`?stage=3&difficulty=medium&beat=2`), a thrown Wood Axe or Quarry Hammer hits too.
4. **Counter Grappler** (*M31 Trial: Counter Grappler*, **Ultimate**): hit it with long combos until it uses its Combo Breaker: it shoves with both palms and never disappears.
5. **Soren** (*M31 Lab: Soren's Line*): watch him walk, then kick: same dark navy track jacket and jeans in both.
6. **Handcart** (*M31 Lab: Roadside Impact Network*): the handcart is drawn as a cart with the label *Handcart*; no red box.
7. **Chain of Custody** (*Medium*): let the Convoy Breaker finish a breach: the case reads *Hold Interact: recover* above *Disturbed*. Hold **J** to recover, then **J** again to seal. Also collect and seal the **Convoy recorder** on the road (hold **J**). Both groups *Cleared* without a disruption give 38/38; recovered and sealed originals plus a sealed recorder give about 54/62 (only originals that were never disturbed give the full 62).
8. **Wind's dash** (any room, e.g. *M31 Lab: Roadside Impact Network*, with Wind): walk, then dash (double-tap a direction): she stays the same size as when walking, in both outfits (also try `?stage=1`).
9. **Storm and Stage 3 unchanged otherwise:** play the Storm to Mara (`?stage=storm&difficulty=medium&beat=10`): she fights as before.

## M31b · Stage 4 journey (0.31.1)

Stage 4 · *The Weight of Inheritance* is playable after Stage 3: five acts and fourteen beats from Seals at the Gate to Kael Rell, two optional branches, the *Truth Under Seal* epilogue and the Chain-of-Custody Result Ledger.

- **Withdrawals never score:** Soren (Travelers on the Shoulder) and Chen Yue (The Evacuation Corridor) withdraw; the ledger records each withdrawal and no points are given for it.
- **Assisted aids** on the stage screen: Extended Protection Window, Guided Road Control and Extended Grapple Response. An aided run is marked Assisted, its records are kept apart, and each aid makes the achievement it names unavailable. A Continue keeps the aids the run started with.
- **Rewards:** rank A gives the emblem *Verified Passage*; rank S gives the title *Keeper of the Chain*.
- **Fixes:** a motorbike pass can no longer pin two heroes at the screen edge (co-op on Medium could get stuck); a second player who joins mid-fight gets the co-op lunchbox; the top bar says *Stage 4* (it would have said Stage 5, because Storm over Qinglan sits in the stage list).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-66myot` instead of `main` in the checkout and pull lines.)

### Test steps

Open `http://localhost:5173/`. Every title shows **v0.31.1** in the corner.

1. **Unlock:** with Stage 3 not yet complete, **Play → Solo → Stage**: *The Weight of Inheritance* is shown locked. Complete Stage 3 (or use a save that has it): Stage 4 can be picked.
2. **Aids:** pick Stage 4, Easy. Three aid rows appear under Continues with the note *Assisted run: its records are kept apart…*. Turn *Extended Protection Window* on, then **Next**.
3. **What's New and the briefing:** the What's New cards start with *The chain of custody* and include *Kael Rell's three phases*. The briefing names the Regional Council, and its objective names Kael Rell.
4. **Seals at the Gate:** the run starts at beat 1/14, *Seals at the Gate*. The top bar reads **Stage 4 · Beat 1/14**. The transfer caption shows over the start.
5. **Soren withdraws** (beat 4, *Travelers on the Shoulder*): fight Soren until he withdraws. He leaves the road, and the score does not go up for him. For a direct start, open `http://localhost:5173/?stage=4&difficulty=medium&beat=3`.
6. **Branch 1:** after *Shutters Down*, leave by the upper half of the exit to reach *No One Left at the Waystation*. Leave by the lower half on another run: the branch is skipped.
7. **Chen Yue withdraws** (beat 7, *The Evacuation Corridor*, `?stage=4&difficulty=medium&beat=6`): Chen withdraws, again with no points.
8. **The Broken Road** (beats 8–9): ride the corridor, then fight the riders. Guard or step out of the lane when a bike warns. In co-op (two players on one keyboard or with a pad), on Medium, the bikes pass and never keep both heroes pinned at the edge.
9. **Branch 2:** *The Record Survives* after the riders, through the upper half of the exit.
10. **Kael Rell** (beat 14, `?stage=4&difficulty=medium&beat=13`): he fights in three phases. His Combo Breaker steps out of the exchange.
11. **Truth Under Seal:** after Kael, the epilogue cards play (Skip works). The results title is *The Weight of Inheritance: Truth Under Seal*, with four grades and five ledger sections: Evidence Integrity, People Protected, Combat and Restraint, Road Performance, and Recognition and Records. Soren and Chen are listed as withdrawals marked *(never scored)*.
12. **Assisted records:** with an aid on, the results say *Assisted (…): kept in the Assisted records* with the aid's name, and the record of an aided run does not replace the unaided best. Play once with no aids: the unaided record is saved normally.
13. **Rewards:** a rank-A clear unlocks *Verified Passage*, and a rank-S clear unlocks the title *Keeper of the Chain* (check the Locker or Profile).
14. **Continue:** quit after *Shutters Down* (checkpoint 2), then use **Continue**: the run resumes there with the same aids, and Soren's withdrawal is still in the ledger.
15. **Languages:** switch to 中文 and Deutsch: the stage screen, What's New, the briefing and the results have no English left over and no cut-off text.
16. **Earlier stages unchanged:** Stage 3 and Storm over Qinglan play as before (the Lab's *Arena* list shows them as *Stage 3: …* and *Storm over Qinglan (full journey)*).

## M31c · Stage 4 media, translation and polish (0.31.2)

Stage 4 is complete with its own pictures, backdrops, music, Guide chapter, Academy lessons, Museum entries and Store previews, in English, 中文 and Deutsch.

- **Chapters:** *Three Who Stand Between* plays before the briefing; *Truth Under Seal* and *A Road Chosen Freely* play after the epilogue cards. The two branch pictures appear only when that branch was completed in the run. Kael alone at the facility gate appears as a small picture at the start of his fight.
- **Backdrops and music:** six Stage 4 places have their own backdrops; the *Burden of Blood* score replaces the Stage 3 stand-ins. Kael's music follows his three phases, and short stingers mark a checkpoint, the convoy release, a cleared arena, the recorder, a rider set down, a rival withdrawing, the originals authenticated and a branch.
- **Guide, Academy, Museum, Store:** the Guide chapter *Protect the Chain*; Academy *Stage 4 Academy* (three lessons) and, after a clear, *Kael Matchup Lab*; the Museum's Stage 4 pictures, chapters, music and three pieces; the broker-trail dossier page; eight Stage 4 outfits as Coming soon.
- **Wi-Fi aids:** the host chooses the Assisted aids in the lobby; any change clears both players' Ready, so the guest agrees by pressing Ready. Both PCs need 0.31.2 (older builds will not connect).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-tvh1ky` instead of `main` in the checkout and pull lines.)

### Test steps

Open `http://localhost:5173/`. Every title shows **v0.31.2** in the corner.

1. **Opening chapter:** with Stage 3 complete, **Play → Solo → Stage → Stage 4**, Next, page through What's New. *Three Who Stand Between* plays: three still scenes (the road bend, the travelers being treated, the courier at night) with subtitles and music. **Skip all chapters** leads to the briefing.
2. **Briefing and Guide:** the briefing shows the Council transfer room, then the four seals. On the summary (Esc skips to it), press **Protect the Chain**: the Guide opens on that chapter (states, branches, rivals, warnings, Stability, live capture, Assisted). Back returns to the briefing.
3. **Backdrops:** *Seals at the Gate* stands in the Council Transfer Yard (gate, white-and-green van). Check the trade road (`?stage=4&difficulty=medium&beat=2`), the waystation (`beat=4`), the broken road (`beat=7`) and the facility (`beat=12`): each has its own place.
4. **Music:** the yard plays *Records in Transit*, fights switch to *Wheels under Pressure*, Soren's and Chen's fights to *Three Who Stand Together*. A checkpoint and a cleared arena play a short stinger.
5. **Kael** (`?stage=4&difficulty=medium&beat=13`): a small picture of Kael alone at the gate appears with Soren's and Kael's lines; his music changes as his phases change.
6. **Ending chapters:** after Kael and the epilogue cards, *Truth Under Seal* plays (custody, the four seals, three faded memories, the elder, Xu Lian's records), then *A Road Chosen Freely* (Kael at the window, then the archive box before dawn: a short moving clip if video is on in Settings, otherwise its stills). Complete *No One Left at the Waystation* in a run: the token picture appears at the start of the last chapter; complete *The Record Survives*: the recorder picture appears.
7. **Title screen:** after a Stage 4 clear, the title screen shows the Changling road at dusk with *Records in Transit*.
8. **Museum:** Pictures (key art, scenes, Kael's, Soren's and Chen Yue's portraits), Cinema (the three chapters play), Music (six cues), Collection (*The Four Seals* after a clear; the token and the recorder only after their branches; with both branches in one run the token's note says *People and Proof Preserved*). Investigation shows *The Broker Trail* page; nobody is named behind the broker.
9. **Academy:** *Stage 4 Academy* has Convoy Interruption, Road Control and Break the Hold. *Kael Matchup Lab* is locked with *Opens after your first clear of Stage 4* until a clear, then has three lessons (block then punish, break free from a hold with one timed Guard, Exact Block and Combo Breaker).
10. **Store:** Wardrobe shows the *Road and Convoy Guardian Outfit* and *Traveler's Homecoming Attire* for each hero as Coming soon.
11. **Records:** after a rank-A clear, the Verified Passage emblem shows its own picture.
12. **Wi-Fi aids (two PCs, both on 0.31.2):** host a lobby, pick Stage 4. The host sees three aid rows; the guest sees them read-only with *Being ready means you agree to them*. Both press Ready, then the host turns an aid on: both Ready marks clear. Ready again: the run starts with the aid (the results say Assisted on both PCs).
13. **Last line:** with narration on (Settings), the last line of *A Road Chosen Freely* is spoken to the end before the results appear, with video on and with video off.
14. **Languages:** switch to 中文 and Deutsch and repeat steps 1, 2, 6 and 8: subtitles, the Guide chapter, Museum names and descriptions are translated, with no cut-off text.

## M31c playtest fix: retreating enemies walk with their legs (0.31.2, Guo's finding of 2026-12-06)

What's fixed:

- **Chen Yue's and Soren's withdrawal (a code bug, not a missing picture):** their walk pictures were there, but while they withdrew the game played their withdrawal sheet (turn, kneel, bandage, help someone up) and then held its last pose while they slid away. Now they turn for a moment and then walk off on their walk cycle with the legs alternating.
- **Storm looters fleeing:** the Pass Brawler, Hook Looter and Timber Breaker slid off on one held pose; they now walk off on their walk cycle. The Relief Snatcher now runs off on its run cycle (before it had no flee picture). The Rainstep Feinter and Crew Caller step through their two walk poses until their new walk sheets arrive.
- **Pictures still missing** (prompts in `FightForPeace/codex_prompts_missing_walking.md` in the Pictures repo): Kael's walk in Burdened Resolve (MW01), Garran's walk without the Hookstaff (MW02), the Rainstep Feinter's and Crew Caller's walks (MW03, MW04) and the Glasshouse Runner's run (MW05); flee runs for the Storm looters and the Stage 4 road crew are optional (MW06–MW14). Kael's and Garran's new walks are used automatically once they are imported.
- New lesson T1 in `lessons_learned.md`.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-r50vca` instead of `main` in the checkout and pull lines.)

### Test steps

Open `http://localhost:5173/`. The title shows **v0.31.2**.

1. **Chen Yue** (`http://localhost:5173/?stage=4&difficulty=medium&beat=6`): fight Chen Yue until she stops at her Resolve floor and withdraws. She turns for a moment, then walks off with her legs alternating step by step (no kneeling or bandaging pose while she slides).
2. **Soren** (`http://localhost:5173/?stage=4&difficulty=medium&beat=3`): the same for Soren Beck: a short turn, then a real walk off the screen.
3. **Lab check** (`http://localhost:5173/?lab`, **F1**, Arena list): *M31 Lab: Chen Yue's Hold* and *M31 Lab: Soren's Line*, **Restart**: same as steps 1 and 2.
4. **Storm looters flee** (`http://localhost:5173/?stage=storm&difficulty=medium&beat=10`): capture Mara while looters are still standing (or bring a looter to low Health so its nerve breaks). Every looter that runs away moves its legs: Brawler, Hook Looter and Breaker walk off, the Snatcher runs off, the Feinter and Caller step through two poses. None slides on one frozen pose, and none disappears.
5. **Stage 4 road crew flee** (`http://localhost:5173/?stage=4&difficulty=medium&beat=13`): capture Kael while some of his crew are still up: they walk off with their legs alternating, as before.
6. **Nothing else changed:** walk around with a few enemies in Stage 3 (`?stage=3&difficulty=medium&beat=2`) and Stage 2: their walks and flee runs look as before.

## Missing walking pictures MW01–MW04 imported (0.31.2, 2026-12-06)

What's new: Kael walks with his jacket tied round the waist in Burdened Resolve (MW01), Garran walks in his wrestler's guard after a hero takes the Hookstaff (MW02), and the Rainstep Feinter and the Crew Caller have real six-pose walks, also used when they flee (MW03, MW04). The Glasshouse Runner runs toward the hero on her new run cycle (MW05 v2; v1 repeated one stride).

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/missing-walks-1796541008` instead of `main` in the checkout and pull lines.)

### Test steps

1. **Kael** (`http://localhost:5173/?stage=4&difficulty=medium&beat=13`): bring Kael into his last phase (Burdened Resolve, jacket tied round his waist). When he walks, the jacket stays tied round the waist (it never jumps back onto his shoulders) and his legs alternate.
2. **Garran** (`http://localhost:5173/?stage=3&difficulty=medium`, play to Garran): take his Hookstaff (hit him until he drops it, then pick it up with **J**). He walks toward you in a guard with empty hands, legs alternating, no gliding.
3. **Feinter and Caller** (`http://localhost:5173/?stage=storm&difficulty=medium`): the Rainstep Feinter (two batons) and the Crew Caller (walking stick) walk in with six-step walks, legs alternating. Capture Mara while they are still up: they walk off the same way.
4. **Glasshouse Runner** (`http://localhost:5173/?stage=2&difficulty=medium`, the glasshouse rooms): she runs toward you with her legs alternating (no gliding), the same size as when she stands.

## Saves in your user folder, safe across releases (0.31.2, 2026-12-06)

What's new: the portable release no longer keeps its saves inside the game folder. The local game server now saves profiles, settings, controls and progress to **`%LOCALAPPDATA%\FightForPeace\saves`** (for example `C:\Users\ABC\AppData\Local\FightForPeace\saves`), so a new release unzipped into a new `FightForPeace-<version>` folder finds your progress. On the first start, the game copies the saves of the most recently played older `FightForPeace-*` folder next to it (or of its own `saves` folder) into the new place, once; the old files stay as a backup and a `MIGRATED-FROM.txt` note says where they came from. The console window and `logs\server.log` print the save folder at every start; the environment variable `FFP_SAVES_DIR` picks another folder. `pnpm dev` is unchanged (it saves in the browser).

### Get and build the release

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm release
explorer release
```

(Before the merge, use `claude/project-thread-cpjhy6` instead of `main` in the checkout and pull lines.)

### Test steps

Use a test folder, for example `C:\Games`, and an older release zip you already have (for example `FightForPeace-0.31.2.zip` from an earlier `pnpm release`, or the GitHub release) that has a played profile in its `saves` folder. If you have no older zip, step 1 can be done with the new zip: start it once, then move the folder `%LOCALAPPDATA%\FightForPeace\saves` into the game folder as `saves`, delete `%LOCALAPPDATA%\FightForPeace`, and rename the game folder to `FightForPeace-0.31.1`.

1. **Old saves exist:** unzip the old release to `C:\Games\FightForPeace-<old version>`, start it with `start.bat`, play until Continue appears in the village, close the console window. Check that `C:\Games\FightForPeace-<old version>\saves` has `.json` files.
2. **First start of the new version:** unzip `release\FightForPeace-0.31.2.zip` (the one you just built) into `C:\Games` next to the old folder and double-click its `start.bat`. The console shows *Copied the saves from C:\Games\FightForPeace-<old version>\saves to C:\Users\<you>\AppData\Local\FightForPeace\saves* and *Saves: C:\Users\<you>\AppData\Local\FightForPeace\saves*.
3. **Progress kept:** in the browser your profile is there and Continue works. The village corner says *Saves: your user folder*; Settings > Profile Data says *your user folder on this computer (Windows: %LOCALAPPDATA%\FightForPeace\saves)*.
4. **New place on disk:** press **Win+R**, type `%LOCALAPPDATA%\FightForPeace\saves`, Enter: the profile `.json` files and `MIGRATED-FROM.txt` are there. The old folder's `saves` is still there, untouched.
5. **Saving goes to the new place:** play a little further (reach a new checkpoint), close the console. The files in `%LOCALAPPDATA%\FightForPeace\saves` have a new time; the new game folder has no `saves` folder.
6. **Next release:** delete the new game folder entirely, unzip the same zip again (as if it were the next release) and start it. No *Copied the saves* line this time; your profile and Continue are still there.
7. **Only once:** in Settings > Profile Data delete your profiles, close and start again: they do not come back from the old folder.
8. **Languages:** switch to 中文 and Deutsch: the village corner and Settings > Profile Data show the new save place without cut-off text.

## M32a · Stage 5 systems in the Combat Lab (0.32.0)

What's new: the first of the three Stage 5 milestones (M32a systems, M32b journey, M32c Chronicle, Remix and media). Everything *The Bell Before Dawn* needs is playable in the **Combat Lab** with the approved Stage 5 art: the two historical heroes **Sheng Guo** (young) and **Liang Zhen** with their full kits, horse moves and the *Two Defenders* team attack; Rovan's six raiders (**False Merchant**, **Torch Saboteur**, **Wagon Guard**, **Mounted Raider**, **Route-Cutter Veteran**, **Field Captain**, each with a stronger variant); **Rovan Kest** in three phases with a withdrawal and a capture; the **Village Gate Staff**, **Carpenter's Work Axe**, **Raider Short Saber** and **Wagon Hook Pole**; the **Fire Bucket** against torch fires; the historical food; the **Reserve Wagon Passage**; the **Broken Wagon** with Liang's injury and the protected hand-over to Sheng; **Field Protector Support** in co-op; Qiao Lan running to the bell; and the **Relay Test Ride** on the village horses. No Stage 5 journey yet (M32b). The two historical heroes appear only in the Lab and (later) in Stage 5: the normal hero pickers still offer the four founders only.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-e8u0n2
git checkout claude/project-thread-e8u0n2
git pull origin claude/project-thread-e8u0n2
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched (`pnpm dev` saves in the browser; the portable release keeps using `%LOCALAPPDATA%\FightForPeace\saves`).

### Test steps

Every room opens from the Lab: `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list (all start with "M32") and press **Restart**. The M32 rooms offer all five difficulties. Pick the hero with **F2** (Lab settings): *Player 1 hero* `young-sheng-guo` or `liang-zhen` (any founder works too), **F2** again to close, then **Restart**. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, grab / pick up / interact **J**, Special **U** (with **D** forward, **A** backward), Ultimate **H**, Team Attack **B**. Player 2 joins with **Num 4** (arrows, Attack Num 4, Guard Num 1, Interact Num 3, Team Attack Num 0).

1. **Version:** the corner shows 0.32.0.
2. **Sheng Guo** (*M32 Lab: Two Defenders*, hero `young-sheng-guo`): light, precise open-hand strikes, short evasive steps, low sweeps. **Backward + U** (*Measured Reversal*) catches an attack and disarms; **U** is *Civic Arc*, **H** *Dawn Bell Accord*. He looks like the elder, but young: indigo work jacket, no beard. Every move has its own picture (nothing jumps back to the idle pose mid-move).
3. **Liang Zhen** (same room, hero `liang-zhen`): heavier, rooted forearms and shoulder; **Backward + U** (*Returning Anchor*) turns into a throw. Height: Liang a little broader, both as tall as the founders.
4. **Two Defenders:** Player 1 Sheng, Player 2 Liang (F2 *Player 2 hero* `liang-zhen`, join with Num 4). Stagger a raider, press **B**, then Player 2 **Num 0**: the team attack *Two Defenders* plays.
5. **False Merchant** (*M32 Trial: False Merchant*): he walks in disguised (straw hat, bundle on the back) and cannot be hit; at combat start he throws off the hat and fights with a cudgel (overhead, side swing, low poke). On **Hard** the Ringleader appears.
6. **Torch Saboteur** (*M32 Trial: Torch Saboteur*): quick jab, low kick, shove; he walks to a timber structure and holds the torch to it (warning bar). Hit him before the bar fills.
7. **Wagon Guard** (*M32 Trial: Wagon Guard*): shield up, slow pole sweeps and thrusts, a shield bash; he covers another raider's action.
8. **Mounted Raider** (*M32 Trial: Mounted Raider*, **Medium** or higher): he warns his lane and rides through on a chestnut horse (legs galloping). Hits lower only the horse's **Stability**; at zero he gets off safely and fights on foot with his pole. The horse is never hurt.
9. **Route-Cutter Veteran** (*M32 Trial: Route-Cutter Veteran*): feints (a shoulder fake, a step-in fake), then the real angled cut; a low pole sweep.
10. **Field Captain** (*M32 Trial: Field Captain*): staff strikes; he raises the whistle (*Formation Signal*, a whistle sound): any hit during it cancels the signal.
11. **Historical tools** (*M32 Lab: Historical Tool Set*): pick up each weapon with **J**: the **staff** (thrusts and sweeps), the **axe** (slower; one hit opens the stacked timber, it cannot hurt the protected crate), the **saber** (one hand, fast) and the **hook pole** (long reach; hit the rolling log during its warning to send it back). Each weapon has its own stance, attacks and a walk with the weapon in hand (Sheng and Liang). Then repeat with a founder (`mountain`): the staff, axe and hook pole use the Hiking Staff, Wood Axe and Hookstaff pictures, the saber its own saber pictures, in both outfits.
12. **Buckets against torches** (*M32 Lab: Buckets against Torches*): let a Torch Saboteur finish his torch: the storehouse catches fire and loses a state every few seconds. Pick up a **Fire Bucket** (**J**) and hit the burning structure with **T**: the fire goes out (splash sound).
13. **Reserve wagon** (*M32 Lab: Reserve Wagon Passage*): the supply wagon rolls along the road; raiders try to damage it. It can be damaged but never destroyed. Fight on the wagon bed and beside it.
14. **The Broken Wagon, solo Liang** (*M32 Lab: The Broken Wagon*, hero `liang-zhen`): bring Rovan below about half his Health: he goes to the wagon and pulls the pin (*Pull the Wagon Pin*, warning). Hit him during it to stop him; if he finishes, the wagon rolls down (warned, it hits nobody). When it has run, Liang is hurt and **Sheng takes over** (a short protected pause: nobody attacks, warning bars stop). Sheng's bars are the same share as Liang's were (never higher); a weapon Liang held is kept for later, food he held is set down. Qiao Lan runs along the back of the room.
15. **The Broken Wagon, solo Sheng and co-op:** the same room with Sheng: he plays on, only the protected pause runs. In co-op (Player 1 Sheng, Player 2 Liang) Liang sits down on a crate and becomes the **supporter** (Liang's seated support picture).
16. **Field Protector Support** (*M32 Lab: Field Protector Support*, co-op, Player 2 `liang-zhen`): at the start Liang becomes the supporter. Player 2 uses each action once with a direction plus **Num 4**: **Up** *Warn the Lane* (the next rider or log warning lasts twice as long), **Right** (forward) *Brace the Gate* (the gate takes no damage for a while), **Down** *Redirect the Debris* (the next rolling log turns back), **Left** (back) *Hand Over a Provision* (the Grain Bun is placed beside Sheng). **Num 1** cycles, **Num 4** alone uses the selected one. Each works only once; pressing too fast is refused.
17. **Rovan, Mounted Road-Cutter** (*M32 Lab: Rovan, Mounted Road-Cutter*): he rides warned lane passes with the long hooked pole (dark horse, galloping legs). When the horse's Stability runs out, or at 70 % Health, he gets off safely and the boss bar shows *Convoy Weapon Control*.
18. **Rovan, Convoy Weapon Control** (*M32 Lab: Rovan, Convoy Weapon Control*): saber lane cuts, a backhand, a thrust feint; below 55 % he goes for the wagon pin. At 35 % he **withdraws**: he runs off with the records under his arm (legs running, not sliding).
19. **Rovan, Last Stand** (*M32 Lab: Rovan, Road-Cutter's Last Stand*): coat off, empty hands: rough jabs, hooks, elbows, a leg trip, a shoulder shove, rough clinches (escape with **G**), exact blocks and one Combo Breaker.
20. **The whole fight** (*The Road-Cutter Stopped (I)*, then *(II)*): room I ends with his withdrawal at 35 %; room II starts him in the Last Stand. A Resolve break at or below 25 % is the clean surrender (one knee, drops the saber, hands raised, bound, seated); Health 0 is the forced capture. His saber and pole stay on the ground as evidence (each its own picture, labelled *Evidence: nobody may take it*), never as pickups.
21. **Old Village Raiders** (*M32 Lab: Old Village Raiders*): try Easy, Medium, Extreme and Ultimate: more roles appear with the difficulty. Capture some raiders: those who flee run off with their legs moving; captured ones sit with bound wrists.
22. **Relay Test Ride** (Arena list: *Relay Test Ride (mounted pursuit, greybox)*): Sheng or Liang on the village horse (gallop, lanes, carts, a gate, two checkpoints). Mounted Raiders come from behind and ahead on their horses. Run the Stability out on purpose: the hero gets off safely and finishes on foot. Try co-op too.
23. **Food:** Steamed Grain Bun (Health), Warm Tea (Defense), Sesame Cake (Attack Bar), Communal Stew (a little of all three): walk over them when hurt; they stay on the ground when you are full.
24. **Sounds:** in the Lab sound panel pick the group **Stage 5 · stage5** and listen to the 30 new sounds (staff, axe, saber and hook, flint and fire, bucket, whistle, bell, wagon, support, food). In play the weapon swings, hits, whistle, food and weapon breaks use them.
25. **Languages:** in Deutsch and 简体中文 the hero, move, raider, weapon, food and room names are translated; the heroes read 盛国 and 梁震, Rovan's phases 马上截路者 / 夺械控车 / 截路者的最后一搏 and *Der berittene Straßenräuber / Herr der Konvoiwaffen / Das letzte Gefecht des Straßenräubers*.
26. **Hero pickers:** Play, the Academy, Records, Preview and Wi-Fi still offer only the four founders; Sheng and Liang appear only in the Lab settings.
27. **Earlier stages unchanged:** play a Stage 4 room (`?stage=4&difficulty=medium&beat=2`) and an M31 Lab room: nothing should feel different from 0.31.2.

Write down anything that looks too big or too small, any pose that looks wrong (Stage 5 kits were fitted once from their idles), any sound that is wrong or too loud, and any room that is too hard or too easy.

### M32a retest after Guo's findings (2026-12-06)

Same commands as above (`git pull` on the branch first if you already have it). Answers to the questions: Sheng and Liang do have an Ultimate (**H** with a full bar: Sheng's *Dawn Bell Accord*, Liang's *Stone Guides the Current*); Rovan's dropped saber and pole are evidence by design (Stage 5 spec §11.2), never pickups; Qiao Lan is a noncombatant who only runs to the bell when the wagon breaks, so she cannot be hit or rescued in this room.

1. **Sizes** (*M32 Trial: False Merchant*, hero `young-sheng-guo`, then `liang-zhen`): walk, run, attack, guard, get hit and pick up each weapon in *Historical Tool Set*: the hero keeps one size throughout (with and without a weapon). The merchant keeps his size when he reveals, attacks, is hit and sits bound. The Grain Bun is a small bun, not head-sized.
2. **Attacks:** press **T** several times with Sheng and with Liang: each hit now shows the wind-up, the full strike with the arm extended, and the return (not only a wave of the hand).
3. **Reserve wagon** (*M32 Lab: Reserve Wagon Passage*): the moving platform is the covered wagon with its two horses (named *Reserve wagon (ride along)*); the horses face the way it travels.
4. **Broken Wagon** (*M32 Lab: The Broken Wagon*, also *Convoy Weapon Control* and *Road-Cutter Stopped (I)*): the covered wagon stands at the right (*Covered wagon (pinned)*); no empty ring and no dark dot. When Rovan pulls the pin it rolls (*Runaway wagon*, red outline while it runs) and stays there wrecked.
5. **Rovan's horse** (*Rovan, Mounted Road-Cutter*): knock him off the horse: the horse does not come back; he stands up and points before the saber phase.
6. **Evidence:** when Rovan drops his weapons, the saber and the hooked pole lie on the ground once each, labelled *Evidence: nobody may take it*; the boss bar says *dropped as evidence, nobody may take it*.
7. **Known art limit:** in *Convoy Weapon Control* Rovan's idle and walk pictures still show the hooked pole in his hand although he fights with the saber (every delivered idle and walk picture includes it); a redraw is listed for the M33 picture review.
8. **Second retest** (after Guo's second findings): in *Reserve Wagon Passage* the two horses step while the wagon rolls (two frames, a walk at the wagon's slow pace) and stand still while it waits; Liang keeps his size when hit; Qiao Lan stands a little shorter than Sheng.

### M32a follow-up: Rovan without the pole in Convoy Weapon Control (2026-12-06)

```
cd C:\AI\Claude\FightForPeace
git checkout main
git pull
pnpm install
pnpm dev
```

1. *M32 Lab: Rovan, Convoy Weapon Control* (or *Rovan, Mounted Road-Cutter* until he is off the horse): in the saber phase Rovan stands and walks with the saber only, his left hand empty, no hooked pole; he keeps the same size as in his other poses. In the mounted phase and the Last Stand nothing changed.


## M32b · Stage 5 journey (0.32.1)

Stage 5 · *The Bell Before Dawn* is playable after Stage 4: fifteen beats from the Ledger Annex to the warning gate, the Reserve Relay Ride, two optional branches (*The Ledger Holds*, *The Warning Endures*), five checkpoints and Rovan Kest, taken into custody alive. Solo you pick young **Sheng Guo** or **Liang Zhen** on the hero screen; co-op plays both (Player 1 Sheng, Player 2 Liang).

- **Four ledgers:** people (Du Shan's porters, Fang Ru's reserve staff, Tan Xiu's evacuees), the communal reserve (grain, seed, medicine, tools, strongbox), the warning (Qiao Lan, the old gate) and the evidence (four anchors). Only a hostile action you can see changes one.
- **The Broken Wagon** (beat 12, *Storehouse Interception*) injures Liang exactly once: solo Liang hands the fight to Sheng, solo Sheng fights on, in co-op Liang's player becomes the **Field Protector** (four support actions, each once).
- **Results in three parts:** Fixed historical outcome, Player performance (six grades), Run integrity. The branch bonus adds leaderboard points but never changes the rank.
- **Achievements** all need an unbroken run (no continue). Rank A gives the emblem *Warning Bell*, rank S the title *Keeper of the First Warning*.
- **Not built yet:** the stills, the *Warning Remembered* music and the Stage 5 title screen (M32c; until then Stage 5 plays the Stage 4 cues and title), and *Suspend Stage* (moved to M32c).
- **Scale check (lesson W2):** not needed for M32b. It imports only the seven Stage 5 backdrops (environment layers, no characters, no pickups) and the two HUD portraits of Sheng and Liang; no new character sheet or pickup gets a draw size.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-v6zobz` instead of `main` in the checkout and pull lines.)

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Open `http://localhost:5173/`. Every title shows **v0.32.1** in the corner. For a direct start of one beat, open `http://localhost:5173/?stage=5&difficulty=medium&beat=N` (N from 1 to 15; to play Liang, press **F2**, set *Player 1 hero* to `liang-zhen`, **F2** again, then **Restart**).

1. **Unlock:** with Stage 4 not complete, **Play → Solo → Stage**: *The Bell Before Dawn* is shown locked. Complete Stage 4 (or use a save that has it): Stage 5 can be picked.
2. **Hero pick:** Solo offers only young Sheng Guo and Liang Zhen for Stage 5. The HUD shows his portrait (not an empty box).
3. **What's New and the briefing:** six cards, starting with *Two defenders* and ending with *Rovan Kest, the Road-Cutter*. The briefing starts with the emergency purchase order over the Ledger Annex picture; its objective names Rovan Kest.
4. **The Ledger Annex** (beat 1): no fight. The opening caption shows, the top bar reads **Stage 5 · Beat 1/15**. Pick up *Su Yan's receipts* with **J** and seal them; the exit opens only then.
5. **Old Gate** (beat 4, `beat=4`): Wagon Guards try to work the gate (a warning bar). When the fight is over, Qiao Lan runs to the bell platform whatever you did (caption *Qiao Lan runs for the bell platform*). Bring Du Shan's porters home.
6. **Reserve Relay Ride** (beat 5): ride the village horse to the reserve; mounted raiders come at you. If the horse's Stability runs out, the hero gets off safely and finishes on foot.
7. **Grain, Seed and Medicine** (beat 6) and **branch 1:** leave by the upper half of the exit to reach *The Ledger Holds* (Su Yan's clerks, the annex fire: put it out with a Fire Bucket). Leave by the lower half on another run: the branch is skipped.
8. **Buckets against Torches** (beat 8): the Torch Saboteurs set the storehouse or the tool shed alight; put the fire out with a **Fire Bucket**. The Communal Stew appears after it.
9. **Wagon Passage and the riders** (beats 9 and 10): ride the supply wagon on the platform; it can be damaged but never breaks. Knock the mounted raiders off their horses.
10. **Storehouse Interception** (beat 12, `beat=12`): the raiders first, then Rovan rides in. Below about half his Health he pulls the wagon pin; at 35 % he withdraws. The Broken Wagon injures Liang exactly once: as solo Liang, Sheng takes over (caption *Sheng Guo pulls him clear*); as solo Sheng, you fight on; in co-op Liang's player becomes the Field Protector.
11. **Checkpoint after the injury:** after the injury, lose on purpose and **Continue**: you are back in beat 12 after the injury; it does not happen again and Liang does not come back.
12. **Field Protector** (co-op, from beat 12): Player 2 uses a direction plus **Num 4**: Up *Warn the Lane*, forward *Brace the Gate*, Down *Redirect the Debris*, back *Hand Over a Provision*. Each works once per run, also after a Continue.
13. **Branch 2** (after beat 12, upper half of the exit): *The Warning Endures*, Qiao's workshop: save her mallet and the original warning catch.
14. **The Road-Cutter Stopped** (beat 15, `beat=15`): Rovan in his Last Stand; take him into custody (a Resolve break or the forced capture), then seal the route records. The evidence text names all four anchors.
15. **Results:** the epilogue cards play (Skip works), then *The Bell Before Dawn* with six grades (Combat mastery, People protection, Reserve stewardship, Infrastructure discipline, Transport control, Boss discipline) and three sections: *Fixed historical outcome* (Qiao, Liang, Rovan, Oren), *Player performance* (reserve, warning, anchors, property, transport, capture, branch bonus) and *Run integrity* (continues, hand-over or Field Protector).
16. **Unbroken:** finish once with a continue: no Stage 5 achievement and no emblem or title. Finish without one: *The Bell Before Dawn* achievement unlocks.
17. **Not applicable cheat:** in the Village Guide's *Secrets* page with Stage 5 picked, **SAFEPASSAGE** says *Not Applicable in This Stage*.
18. **Backdrops:** each act shows its own Stage 5 picture (Ledger Annex, Trade Entrance, Relay Road, Reserve, Storehouse, Qiao's workshop, Warning Gate), not a Stage 4 one.
19. **Languages:** switch to 中文 and Deutsch: the beats read e.g. 对不上的重量 / *Das Gewicht, das nicht stimmte*, the people 杜山, 方茹, 谭秀, 苏妍; the briefing, captions, epilogue and results have no English left over and no cut-off text.
20. **Earlier stages unchanged:** Stage 4 (`?stage=4&difficulty=medium&beat=4`) and the M32 Lab rooms play as in 0.32.0.

Write down any beat that is too hard or too easy (the bot clears Medium solo and co-op; Hard and above need your runs), anything a ledger shows that you did not cause, and any text that is missing or wrong.

### M32b fixes after Guo's first Stage 5 test (2026-12-07)

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use the fix branch named in the pull request instead of `main` in the checkout and pull lines.)

1. **Hero screen:** Play → Solo → Stage 5: the hero screen shows the full pictures of young Sheng Guo and Liang Zhen (no broken image).
2. **Ledger Annex** (`?stage=5&difficulty=easy&beat=1`): collect *Su Yan's receipts* with **J**: the label now reads *Collected: hold Interact to seal it before you go on* (yellow). Stand at the case and hold **J** again until it reads *Sealed*; then walk right: the next beat starts. Every evidence anchor (False Colours, Road-Cutter) works the same way.
3. **Protected people** (`beat=4`, `beat=6`, `beat=7`, `beat=11`): Du Shan's porters (with their cart), Fang Ru's reserve staff (with sacks), Su Yan's clerks (with ledgers) and Tan Xiu with the children and the old neighbour are drawn as people, not as purple boxes: calm when Secure, crouched and shielding when bound or Strained, walking on their own walk pictures on the way to safety.

## M32c · Stage 5 Chronicle, Remix and media (0.32.2)

Stage 5 is complete: every story picture (37, in nine chapters), the F01 title loop with its sound, the *Warning Remembered* score and stingers, the Chronicle record and *Mission Remix* with any hero, the Guide chapter *Answer the Bell*, the Museum (pictures, chapters, music, four pieces) and the new **Campaign Chronicle**, the road-cutter dossier page, four Coming-soon outfits, the Warning Bell emblem and achievement icons in Records, Free Practice with the historical heroes, **Suspend Stage**, Stage 5 over Wi-Fi with **Take Sheng's place**, a **Warning bells** volume, the HUD ledger strip and sound captions, all in English, Chinese and German.

- **Scale check (lesson W2):** M32c draws no new character or world prop. It adds stills, the title clip, Museum renders (bell, ledger, mallet, catch), outfit previews, icons and portraits: all in menus or the HUD, none on the stage floor. So no draw size changed. Still look at step 6 once (the HUD ledger icons sit beside the Remix banner, not over a hero).
- **Deferred (delivered, not shown yet):** the three expression sheets (young Sheng, Liang, Rovan). The *Answer the Bell* Academy lessons stay with M35.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-249xzl` instead of `main` in the checkout and pull lines.)

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

Open `http://localhost:5173/`. Every title shows **v0.32.2** in the corner. Use a profile that has Stage 4 complete.

1. **Opening chapter:** Play → Solo → Stage 5 → (What's New the first time) → *Records under Lamplight* plays: the elder, Wen Shuyi and Kael at the archive box, then the four documents, with subtitles and the quiet *Records under Lamplight* music.
2. **Two-layer briefing:** the first two lines say *The present · the sealed records* over the documents picture, the next three *The reconstruction · the night of the bell* over the old village. The summary shows both heroes' pictures and *Historical circumstances may change active responsibilities*.
3. **Answer the Bell:** press the *Answer the Bell* button on the briefing: the Guide opens on that chapter. Before your first Stage 5 clear it never mentions the injury or the Field Protector. **Esc** returns to the briefing.
4. **Two Defenders:** after the briefing, the chapter *Two Defenders* plays (the reconstruction label, then young Sheng and Liang in the lane), then the ready screen.
5. **Score in play:** each act has its own music (*Before the Bell*, *False Colours at the Gate*, *The Bell Carries*, *Timber and Duty*, Rovan's four parts). Checkpoints, Qiao's warning (with the near bell), a thrown rider, Rovan's withdrawal and committed evidence each play a short sting and show a caption in brackets at the bottom.
6. **HUD ledger strip:** three icons at the top right (reserve, warning, evidence). They change when a reserve item is threatened or recovered, when the warning is raised and when evidence is committed.
7. **In-stage pictures:** at *The Weight That Did Not Match* (beat 2), *Hold the Old Gate* (beat 4: Qiao's warning, the empty post, respect at the gate), the injury (beat 12) and Rovan's custody (beat 15) a small picture with subtitles plays over the fight; the fight keeps running.
8. **Suspend Stage:** in Stage 5, between fights, press **Esc** → *Suspend Stage*. You are back in the village; *Resume Stage* is the first menu item. Press it: you are exactly where you left (same beat, same health). Go back to the village: *Resume Stage* is gone (it works once). During a locked fight the pause menu does not offer it.
9. **Ending chapters:** finish Stage 5 (or `?stage=5&difficulty=easy&beat=15`). After the epilogue cards: *What Judgment Left Behind* (with *The Ledger Holds* and *The Warning Endures* pictures first only if you completed those branches), then *Both Truths*, ending on the bell at the rebuilt gate.
10. **Record Authenticated:** the results list *Record Authenticated: The Bell Before Dawn* and *Opened: Remix: The Bell Before Dawn*.
11. **Title screen:** back in the village, the F01 warning-gate loop plays **with its sound** (the menu music rests). Settings → Accessibility → Cinematics → *Still pictures with subtitles*: the Stage 5 menu picture shows and *Before the Bell* plays instead.
12. **Mission Remix:** Missions → Remix → *Remix: The Bell Before Dawn*: the card shows *Non-canonical Remix* over the Stage 5 key art. Play solo with **Mountain** (or any hero): a short Remix card instead of the chapters, the banner in the briefing, the ready screen, the HUD and the results. Nobody is injured; Mountain wears his Stage 3 outfit and can pick up the Village Gate Staff and the other Stage 5 weapons. No Credits and no Stage 5 achievement after it; Records lists it as a Remix run.
13. **Canonical Replay:** Missions → Chronicles → *The Bell Before Dawn*: solo offers Sheng or Liang only; co-op takes both.
14. **Museum:** Pictures (key art, the scenes, the three portraits), Cinema (ten entries including the title loop), Music (seven cues), Collection: *The First Warning Bell* and *The Trade Ledger* after any clear; *Qiao Lan's Mallet* and *The Original Warning Catch* only after *The Warning Endures*; the ledger note says preserved after *The Ledger Holds*; with both branches in one run every piece adds *Memory Defended*.
15. **Campaign Chronicle:** Museum → *Campaign Chronicle*: three groups (present investigation, the reconstructed night, across the campaign), each entry labelled *Confirmed*, *Corroborated*, *Unresolved* or *Locked*. Oren's guilt and the family's exile are separate entries. Investigation → *The Road-Cutter Routes* page.
16. **Store and Records:** Store → Wardrobe: four Coming-soon outfits for Sheng and Liang with their pictures. Records: the Warning Bell emblem picture and the Stage 5 achievement icons (grey until earned).
17. **Free Practice:** Academy → Free Practice → Hero: young Sheng Guo and Liang Zhen are offered (after a Stage 5 clear).
18. **Warning bells volume:** Settings → Audio → *Warning bells*: at 0 the warning sting at the old gate is silent while the music and effects stay.
19. **Wi-Fi with two PCs:** host Stage 5 (Assisted aids shared as in Stage 4). In *Road-Cutter's Last Stand* (beat 15) with the Liang player in Field Protector support, close Sheng's game: after the grace the Liang player's notice offers **Take Sheng's place**. Click it: at the next safe moment the Liang player controls Sheng and Liang rests. Reopen the other game and rejoin: Sheng goes back to his player. If Sheng's player is away more than a minute, the finished run is archived as Continued.
20. **Languages:** 中文 and Deutsch: chapter titles (灯下的记录 / *Akten im Lampenlicht*), subtitles, the Guide (应钟而行 / *Dem Ruf der Glocke folgen*), Museum, Chronicle, Suspend and Remix texts have no English left over and nothing is cut off.
21. **Earlier stages unchanged:** Stage 4 and its title loop still play as in 0.32.1 (the village shows the Stage 5 title only after a Stage 5 clear).

Write down any picture that shows at the wrong moment, a sting that is too loud or missing, any Remix rule that does not hold, and any text that is missing or wrong.

## M32c follow-up · young Sheng's weapon and motorbike sheets (0.32.2)

Young Sheng Guo now has his own sheets for every weapon in the game, each armed walk, the rescue moves and all six motorbike poses (Codex #001–#037, lesson Z1). Before this, he fell back to the modern Sheng's sheets whenever he picked up anything other than his Stage 5 staff, axe and hook pole. Codex drew them on white; `tools/art/white_to_alpha.py` cuts them out, and `tools/art/size_fixes.py` matches each sheet to his idle height. Liang's set (#038–#074) and the Fire Bucket sheets (#075–#096) follow the same way when they arrive.

- **Debug:** `__ffp.giveItem` now swaps: the item the hero holds is put down first.
- **Scale check (lesson W2):** every new sheet is fitted to young Sheng's idle sheet: the head for attacks and two-handed walks, the standing height for one-handed walks. He should be the same size whatever he holds.

### Get and start the build

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

(Before the merge, use `claude/project-thread-249xzl` instead of `main` in the checkout and pull lines.)

### Test steps

Open `http://localhost:5173/?lab`.

1. **Pick young Sheng:** press **F2** → *Player 1 hero* → `young-sheng-guo`, then **F2** again to close. He stands with the Lab's Workstaff.
2. **Change weapons:** open the browser console (**F12** → Console) and type, one at a time: `__ffp.giveItem(0,'hiking-staff')`, `'service-lance'`, `'six-round-sidearm'`, `'wood-axe'`, `'quarry-hammer'`, `'wooden-cudgel'`, `'road-baton'`, `'handwheel'`, `'tire-iron'`, `'utility-hook'`, `'quarry-hookstaff'`, `'rescue-hook-pole'`, `'support-gun'`. The label above his head names the weapon each time.
3. **Each weapon:** walk with **A/D** and attack with **T**. It is the young Sheng in his Stage 5 clothes with every weapon (never the modern Sheng), the weapon matches the label, and he stays the same height as when idle.
4. **Motorbike:** in the console, `__ffp.startPursuit('broken-road-track')`. Young Sheng rides in the same clothes; **T** attacks, **G** guards, and his special and ultimate show his own poses.
5. **In play:** Academy → Free Practice → Hero: young Sheng Guo; pick up any weapon on the floor: the same as in step 3.

## M32c follow-up · Liang Zhen's weapon and motorbike sheets (0.32.2)

Liang now has his own sheets for every weapon, armed walk, the rescue moves and the six motorbike poses (Codex #038–#074), cut out and sized the same way as young Sheng's. His walks are fitted to his plain walk's standing height, and the attack sheets to his idle head.

Use the build steps of the section above (on `main` after the merge).

1. Open `http://localhost:5173/?lab`, press **F2** → *Player 1 hero* → `liang-zhen`, **F2** again.
2. In the console (**F12**), give him each weapon with `__ffp.giveItem(0,'wood-axe')` and the other ids from the young Sheng section; walk with **A/D** and attack with **T**. Always Liang in his green jacket, the right weapon, the same size as when idle.
3. `__ffp.startPursuit('broken-road-track')`: Liang rides the cream motorbike with his helmet; **T**, **G**, special and ultimate show his own poses.
4. **Free Practice:** Academy → Free Practice → Hero: Liang Zhen; pick up weapons on the floor: the same as step 2.

## M32c follow-up · the Fire Bucket in every hero's hands (0.32.2)

Every playable hero now carries, walks with and empties the Fire Bucket with their own sheets (Codex Batch H3, #075–#096, lesson Z1): the four modern heroes in both outfits, young Sheng and Liang. Before, the bucket had no hero sheet. Lin Lan's two bucket sheets are cut out and wait in the Pictures repo until she joins the game. The sheets are fitted to each hero's idle and walk height like the Raider Saber.

Use the build steps of the young Sheng section above (on `main` after the merge).

1. Open `http://localhost:5173/?lab`, press **F2** → *Player 1 hero* → `mountain`, **F2** again.
2. In the console (**F12**): `__ffp.giveItem(0,'fire-bucket')`. He holds the wooden bucket at his belt in both hands.
3. Walk with **A/D**: he carries it in front of him. Press **T**: he swings it back and empties it forward (no water is drawn, and the dummy takes no damage).
4. Repeat for `river`, `wind`, `fire`, `young-sheng-guo` and `liang-zhen`. Each is the same size as when idle.
5. **Stage 3 outfit:** play Stage 5 with a modern hero in the Stage 3 outfit and pick up a Fire Bucket: the hero stays in the Stage 3 outfit while carrying and emptying it.

## M33a · No Escape at Reedwater systems in the Combat Lab (0.33.0)

What's new: the first of three Reedwater milestones (M33a systems, M33b the mission, M33c Lin Lan everywhere and media). Everything *No Escape at Reedwater* needs is playable in the **Combat Lab** with the approved Reedwater art: the guest hero **Lin Lan** (*Reed Warden*) with her full kit; the **Custody Arsenal** (the **Mooring Hook** and the **Short Restraint Baton**, which never hit a civilian, a custody target, a boss, a bike, the ferry or protected property: they glance off); **live custody** (a key target whose Resolve breaks is controlled on the ground, a hero restrains them with **J**, the Council medic checks them, the officer documents and leads them away; Health 0 alone never ends it); the six band roles (**Toll Enforcer**, **Signal Runner**, **Cargo Controller**, **Bike Interceptor**, **Ferry Feinter**, **Lockdown Captain**) who surrender into group custody; the three lieutenants (**Ivo Strand**, **Hu Dagang**, **Nadia Sorel**) with their escape runs; **Cassian Rook** in three phases; the **Escape-Network Ledger** (relay, winch, motorbike: Active, Disabled or Used, written at the top right); the **Market Zone** evacuation; the Reedwater food, evidence and 29 coded sounds. No Reedwater mission yet (M33b). Lin Lan appears only in the Lab: the normal hero pickers still offer the four founders.

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-xz2y3c
git checkout claude/project-thread-xz2y3c
git pull origin claude/project-thread-xz2y3c
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Every room opens from the Lab: `http://localhost:5173/?lab`, press **F1**, pick the room in the **Arena** list (all start with "M33") and press **Restart**. The M33 rooms offer all five difficulties. Pick the hero with **F2** (Lab settings): *Player 1 hero* `lin-lan` (any founder works too), **F2** again to close, then **Restart**. Keys: move **W A S D**, attack **T**, jump **Y** (Z on QWERTZ), guard **G**, grab / pick up / interact / restrain **J**, Special **U** (with **D** forward, **A** backward), Ultimate **H**, Team Attack **B**. Player 2 joins with **Num 4** (Interact Num 3).

1. **Version:** the corner shows 0.33.0.
2. **Lin Lan** (*M33 Lab: Reed Warden*, hero `lin-lan`): short open-hand strikes, circling steps, low sweeps; **U** *Whirlpool Guard* (forearm parry), **D + U** *Crossing Wake* (a long circling step), **A + U** *Reed Warden's Lock* (catches an attack into a joint lock and a controlled takedown), **H** *Still Water, Open Passage*. Every move shows its whole six-pose picture (wind-up, strike, return). Lin is a little shorter than Mountain (about 97 %) and keeps that size in every move.
3. **Phase A scale check (screenshots, please):** in *M33 Lab: Reed Warden* with Player 2 `mountain`, take one screenshot each of Lin beside Mountain in idle, walk, attack and hit, and Lin holding each tool (step 4). In *M33 Trial: Toll Enforcer*, *Signal Runner*, *Cargo Controller*, *Bike Interceptor*, *Ferry Feinter*, *Lockdown Captain*, *Ivo Strand*, *Hu Dagang*, *Nadia Sorel* and *Cassian, Deck Counter-Control*, one screenshot of each new character beside Mountain in idle, walk, attack and hit. In *M33 Lab: Custody Arsenal*, one with the hook, the baton, the forged permits and a food item on the floor next to a hero. Cassian should stand a little taller than Mountain, Grandpa Yu and He Ping a little shorter, everyone else as tall as Mountain.
4. **Custody Arsenal** (*M33 Lab: Custody Arsenal*): pick up the **Mooring Hook** (**J**): Lin holds it in her own hookstaff pose and walks with it; **T** sweeps and pulls. Hit the light barrier and the mooring line: the hook pulls them toward you instead of breaking them. Hit the ring buoy (protected): nothing breaks, a short glance. Drop it and pick up the **Short Restraint Baton**: quick flicks and checks. Then repeat with `mountain` (in his Stage 3 outfit, as in Stage 4): he uses his own hookstaff and baton pictures, the moves stay the tool's own.
5. **Deny list:** with either tool, hit Ivo once he kneels at Resolve 0 (step 6), hit Gu Fen when the market evacuates, and hit Cassian in *Cassian, Deck Counter-Control*: the tool glances off every time (the hero recoils, no damage).
6. **Live custody, solo** (*M33 Lab: Restraint*, hero `lin-lan`): wear Ivo Strand's Resolve down (any attacks). At Resolve 0 he kneels (*Resolve Broken*, then *Controlled* above his head). Waiting does nothing: the room never ends on its own. Walk next to him and press **J**: Lin kneels and straps his wrists (*Restrained*, four pictures); nothing can hit her while she does. Then the Council medic and officer walk in (*Assessment*, then *Documented*), and the officer leads him away on his escorted walk (*Handed Off*). Only then does the room continue.
7. **Restraint with a tool:** the same room with the Mooring Hook in hand: pressing **J** next to the kneeling Ivo sets the hook down behind Lin (*Tool set aside*); nobody can pick it up until he has been handed off, then it can be taken again.
8. **Live custody, co-op** (same room, Player 2 `mountain`): Player 1 restrains while Player 2 defends. Let the Toll Enforcer hit the restraining hero: the restraint breaks (Ivo stays *Controlled*), and Player 2 can finish it with **Num 3**.
9. **Anchor:** knock Ivo out at the far edge of the room (or into a corner): when he is controlled he is moved to the open floor near the Council's spot, never left where nobody can reach him.
10. **Group custody** (*M33 Trial: Toll Enforcer*): beat an enforcer: he kneels with open hands (*Surrendered*), sits strapped (*Group custody*) and stays there, seated, until the room ends (changed after your 13 Dec finding). No **J** prompt and no score for him. On **Hard** the Veteran comes too.
11. **Each band role** (one Trial room each): Toll Enforcer (shield, baton crack, shield shove and bash; scares civilians), Signal Runner (slaps and hit-and-run kicks; runs for the relay with the radio raised), Cargo Controller (hook pull, rope lash, shoulder ram, the winch), Bike Interceptor (rides warned lane passes on the bike; at Stability 0 he gets off safely, the bike is never crashed), Ferry Feinter (a held false start, then the delayed swing; a counter jab), Lockdown Captain (palm shove, trip, push kick; unfolds a barrier and whistles the two-lane order).
12. **The Relay** (*M33 Lab: The Relay*): Ivo or the Signal Runner works the relay box (warning pose with the radio, then the commit). Hit him during it: the top right reads *Relay: Disabled* for good. Let it finish once (Restart): *Relay: Used*, then the next wave brings extra Toll Enforcers (two on Easy and Medium, three from Hard). *The Relay (II)* shows the second room with a carried *Used* relay.
13. **The Winch** (*M33 Lab: The Winch* and *(II)*): the same with Hu Dagang or the Cargo Controller at the winch; a finished winch raises one new cover crate in the second room.
14. **Market Zone** (*M33 Lab: Market Zone*): after a few seconds Gu Fen and Grandpa Yu start to leave the stalls (*Evacuating*, their walk cycles) and reach the left side (*Cleared*). A Toll Enforcer may scare them (*Evacuation disrupted*, once, their frightened pictures). If they are blocked for about 25 seconds they are moved to the exit without a disruption.
15. **The lieutenants** (*Ivo Strand*, *Hu Dagang*, *Nadia Sorel*): each fights with his or her own moves. Below about a third of Health a lieutenant makes one warned **escape run** (*Escape run!*) toward the relay, the winch or the bike: hit him or her on the way and the run stops; if it arrives, that asset becomes *Used*. Each ends in live custody (step 6) with their own kneeling, seated and escorted-walk pictures. Nadia rides her bike first.
16. **Crane Yard** (*M33 Lab: Crane Yard and Loading Lanes*): the cargo swings in with a warning; hit it with the Mooring Hook during the warning to send it back. Bikes use the lanes.
17. **Cassian, Mounted Toll Run** (*Cassian, Mounted Toll Run*): he rides warned passes on his black bike (braking sweep, baton pass). Bring the bike's **Stability** to 0 first: he gets off safely, *Motorbike: Disabled*. Restart and avoid him for six passes: he reaches the barrier, *Motorbike: Used*, and opens the deck phase with one counterable *Deck Entry*.
18. **Cassian, Deck Counter-Control:** baton checks and cracks, a body counter, a low sweep and the *Toll Clinch* (escape with **G**); he blocks and counters.
19. **Cassian, The Last Tollgate:** the yellow ring on the floor reads *Emergency gate* with *Cassian may run here to close it: hit him while he works it* under it; it disappears once he is down. Below 25 % he makes exactly one attempt at the emergency gate (*Emergency gate!*, the bracing and dragging pictures). Hit him during it: *Gate attempt stopped* and he staggers. Restart and let it finish: *Gate closed: lane narrowed* and one cover appears. A Resolve break ends in live custody (step 6) with his seated, medic and escorted-walk pictures; he is never simply defeated.
20. **The whole fight** (*The Tollmaster Stopped (I)*, then *(II)*): room I ends when he withdraws up the deck; room II starts him in *The Last Tollgate* with the Health he had.
21. **Toll Band** (*M33 Lab: Toll Band*): try Easy, Medium, Extreme and Ultimate: more roles appear with the difficulty.
22. **Food:** Fish and Rice Bowl (Health), Citrus Barley Tea (Defense), Peanut Sesame Crisp (Attack Bar), Reedwater Lunchbox (a little of all three); small pictures on the floor and in hand.
23. **Sounds:** in the Lab sound panel pick the group **Reedwater · reedwater** and listen to the 29 new sounds (Lin's palm and lock, the hook and baton, the glance, the restraint strap and check, the hand-off, relay, winch, bike, barrier and gate warnings, ferry bell and horn, water, ropes, crane, the steward's whistle). The six warnings must sound clearly different from each other. In play they are not triggered yet (M33b).
24. **Languages:** in Deutsch and 简体中文 Lin's name, moves, the band, the lieutenants, Cassian's phases (骑行闯卡 / 甲板反制 / 最后一道卡, *Die Zollflucht* / *Gegenwehr an Deck* / *Das letzte Zolltor*), the tools (系泊钩 / 短制伏棍, *Festmacherhaken* / *Kurzer Festnahmestab*), food, rooms and the Ledger, zone and custody words are translated. German keeps the people's Latin names.
25. **Hero pickers:** Play, the Academy, Records, Preview and Wi-Fi still offer only the four founders; Lin Lan appears only in the Lab settings.
26. **Earlier stages unchanged:** play a Stage 5 room and an M32 Lab room: nothing should feel different from 0.32.2.

Write down anything that looks too big or too small, any pose that looks wrong (the Reedwater cast was fitted once from their idles; seven of Lin's sheets and Nadia's attack were scaled by head size), any sound that is wrong or too loud, and any room that is too hard or too easy.

### Re-test after the 13 Dec findings

1. **Group custody** (*M33 Trial: Toll Enforcer* and *Signal Runner*): a beaten band member kneels, then sits strapped (*Group custody*) and stays there; nobody slides off the screen any more.
2. **Emergency gate** (*Cassian, The Last Tollgate*): walk right until the yellow ring is on screen: it reads *Emergency gate* and the hint under it. While Cassian works it the hint turns orange: *Hit Cassian now to stop the gate!*. Once he is in custody the ring and its words are gone, and there is no dark dot above it.
3. **Market words** (*M33 Lab: Market Zone*): *Evacuating* / *Cleared* / *Evacuation disrupted* now sit above Gu Fen's and Grandpa Yu's names instead of on top of them, and the Toll Enforcer's warning reads *Scaring the market* (it showed `m25.channel.intimidate` before). In Deutsch and 简体中文 the same lines are translated.
4. **Hook and baton for Sheng Guo and Liang Zhen** (*M33 Lab: Custody Arsenal* or *Cassian, The Last Tollgate*, Player 1 hero `young-sheng-guo`, then `liang-zhen`): picking up the Mooring Hook shows their own hookstaff pictures (stance, walk, sweep), the baton their baton pictures, as for the founders.
5. **Relay and winch rings** (*M33 Trial: Signal Runner*, *M33 Lab: The Relay*, *The Winch*, *Market Zone*): before anything happens the small ring reads *Relay box: stop anyone who works it* (*Winch: …*, *Market: …*); after a finished signal *Relay used: reinforcements called*, after you stop it *Relay disabled*. No bare "Done" any more.
7. **Clean hook pictures:** with `liang-zhen` and `young-sheng-guo`, attack with the Mooring Hook (sweep, pull, throw) and the baton: no sliver of another pose next to them any more; their size matches their idle.
6. **Lin's run:** double tap **D** and hold it, and take a short screen recording (Win + Alt + R with the Xbox Game Bar) instead of a screenshot: the Snipping Tool takes focus away, so the game pauses on whichever picture is showing. Tell me whether she still looks frozen.

## M33b · No Escape at Reedwater, the mission (0.33.1)

What's new: *No Escape at Reedwater* is playable from the **Hub** once Stage 3 is complete: twelve beats from the market toll line to the secured ferry deck, two optional branches (*The Right to Passage* after the market, *Secure Every Line* after the winch), four checkpoints, the **Escape-Network Ledger** carried through the whole run (relay, winch, motorbike), three civilian zones the exit waits for, live custody of **Ivo Strand**, **Hu Dagang**, **Nadia Sorel** and **Cassian Rook**, the *Apprehension Grade* with its caps and causes, eight achievements, the *Open Passage* emblem and *Keeper of Safe Passage* title, **Lin Lan unlocked** after any clear, the Museum record, the story as stills (*The Toll at Dawn*, *Passage Restored*) and the seven Reedwater backdrops. The music is still Storm over Qinglan's (the Reedwater score is M33c).

### Get and start the build

To test the branch before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin claude/project-thread-k27s7s
git checkout claude/project-thread-k27s7s
git pull origin claude/project-thread-k27s7s
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/`, use a profile that has completed Stage 3 (or `http://localhost:5173/?hublab=stage3`, which opens the Hub on a test profile at that point). Keys as in M33a: move **W A S D**, attack **T**, jump **Y**, guard **G**, interact / restrain **J**, Special **U**, Ultimate **H**. Player 2 joins with **Num 4** (Interact Num 3).

1. **Version:** the corner shows 0.33.1.
2. **Hub case:** Hub, **Curated**: *No Escape at Reedwater* is open with its own key art (the ferry crossing). Play solo with Mountain.
3. **The Toll at Dawn:** four still scenes with subtitles (an ordinary morning, the toll line and Peng Shou's refusal, the relay, winch and motorbike, the authorization reaching Lin Lan). **Skip all** works.
4. **Briefing:** the command post first, then **Lin Lan at the map table**; the speaker is *Lin Lan*. The objective names the four people to take alive. Start again with **Lin Lan** as your hero: the second picture is the dispatcher **Ruan Qiu** and she speaks instead (Lin is never shown twice).
5. **Market Toll Line and Market Evacuation:** the market backdrop (stalls, crane and ferry). Toll Enforcers with crate shields: grab them (**J**) or hit them from behind, their shield takes frontal hits. In the evacuation Gu Fen and Grandpa Yu walk to the Council line; the exit opens only once they are *Cleared*. Please note how hard the Enforcers feel on Easy and Medium (the test bot could not beat them without help).
6. **The Right to Passage** (take the upper exit lane after the market): the toll office. Recover the permits, receipts and bags, and Peng Shou and Ada Kerr walk to the Council; the run returns to the warehouse.
7. **Warehouse and Relay Control:** stop whoever works the relay box (*Relay: Disabled* at the top right) or let it finish once (*Relay: Used*): the next safe wave brings extra Toll Enforcers. Bring Ivo Strand to Resolve 0 and restrain him with **J**; the medic and officer lead him away.
8. **Checkpoint 1:** the crane yard begins with a checkpoint. Lose all Health once: you continue from the crane yard with the same Ledger (a Used relay stays Used).
9. **Crane Yard and Winch Control:** the workers zone, the winch (Disabled or Used), Hu Dagang in custody.
10. **Secure Every Line** (upper exit lane after the winch): secure the mooring lines and keep both safety cabinets standing. When the goal is met, three provisions appear per hero (fish bowl, barley tea, sesame crisp): take one, the other two disappear (your choice is on the results).
11. **Loading Approach and Bike Captain:** the passengers zone (He Ping and Tao Xiaoyu), Bike Interceptors on warned lanes (bring their Stability to 0), Nadia Sorel in custody. If the winch was Used, cover appears here.
12. **Mounted Toll Run:** a picture of Cassian's entrance appears over the fight. Bring his bike's Stability to 0 before six passes (*Motorbike: Disabled*), or let him reach the barrier (*Motorbike: Used*); he withdraws up the deck.
13. **Secured Ferry Deck:** the deck backdrop. If the motorbike was Used he opens with his counterable deck entry. Below 25 % he tries the emergency gate once (hit him to stop it). Restrain him at Resolve 0: the recovered-records picture appears, then examine the evidence to end the mission.
14. **Passage Restored:** up to two inserts first (every route closed or a route was used, safe passage for all, a branch), then Cassian in custody, the permits returned, the barrier coming down, the ferry sailing.
15. **Results:** title *No Escape at Reedwater: Operation Complete*, four grades (Live apprehension, Civilian safety, Combat and restraint mastery, Resource and active-time efficiency), the three blocks (*Fixed outcome*, *This run* with each asset, zone, the gate, recovery choices and any *Rank cap* line with its cause, *Run integrity*), and **Lin Lan unlocked** on the first clear only.
16. **Caps:** a run with two Used assets or two disrupted evacuations is at most A and names the cause; all three is at most B.
17. **Rewards and achievements:** first A gives *Open Passage*, first S *Keeper of Safe Passage*, each once. A clear with a cheat (e.g. SAFEHEART) unlocks Lin Lan but gives no rank, Credits, achievement, emblem or title (the integrity block says so).
18. **Museum** (Stage 3 pages): *Cassian's Toll Baton* and both cinemas after any clear; *The Returned Permits* and *The Emergency Mooring Line* after their branches; the *Reedwater Civic Passage Archive* after either branch.
19. **Guide:** a new chapter *Apprehension Operations* once Stage 3 is complete.
20. **Co-op** (Player 2 joins with Num 4, pick Lin Lan for one of you): one restrains while the other defends; the population is a little larger.
21. **Languages:** in Deutsch and 简体中文 the case, briefing, subtitles, beats, results, caps, achievements, Museum and Guide are translated (German keeps the people's Latin names; Reedwater is *Schilfwasser* / 芦水渡口).
22. **Earlier content unchanged:** play a Storm over Qinglan beat and an M33 Lab room: nothing should feel different from 0.33.0 (the M33 Lab rooms now draw the Reedwater backdrops).

Write down any beat that is too hard or too easy (especially the first two with the Toll Enforcers), any picture that shows the wrong person or place, and any text that is wrong or cut off.

### M33b fixes after Guo's playtest (2026-12-13)

Same commands as above (`git pull origin claude/project-thread-k27s7s`, then `pnpm dev`).

1. **Evidence is a collectable:** in *The Right to Passage*, walk into the forged permits bundle on the ground. It disappears at once and *Collected: Forged Toll Permits* shows over the hero, who holds nothing (no carrying, no throwing). The same goes for the seized luggage in *Relay Control* and the cut mooring line in *Winch Control*. The results' *This run* block lists *Evidence collected: …*.
2. **Evidence labels:** the evidence points over the arena read *Toll permits*, *Toll receipts*, *Passengers' bags* (and *Mooring lines*, *Line spools* in *Secure Every Line*), also in Deutsch and 简体中文, instead of `m25.case.permits`.
3. **Hero selection:** Lin Lan shows her full-body picture; in a run her HUD portrait shows too.
4. **Readiness:** before Reedwater the *Ready?* screen is the command post over the ferry (the map table with Lin, or the dispatcher when you play Lin), not the Stage 1 village path with the elder. The button now says **Start** (it said *Start Stage 1* for every stage).
5. **Cassian's size after his defeat:** on the deck, bring Cassian to Resolve 0 and restrain him. While he kneels, sits and is checked by the medic he stays the size he was standing (before, the seated pictures drew him about a third larger), and he is the same size again when he stands up and is walked off.
6. **Fleeing runner:** in *Market Evacuation* (beat 2), beat the Signal Runner until he flees. He leaves the arena even when the crate stack at the right is in his way (he steps round it instead of running on the spot).
7. **Hookstaff pictures (base outfit):** pick up the mooring hook with Mountain, River, Wind and Fire in Reedwater (they wear their own clothes there). Swing, thrust and throw it: no piece of the next pose shows beside the hero any more.
8. **Other weapon pictures re-cut:** in Free Practice, give Liang Zhen and young Sheng Guo the wood axe, hammer, handwheel, support gun, hiking staff, rescue hook pole, lance, workstaff, tire iron and utility hook, and Fire the workstaff (both outfits). Use each attack and the throw: no piece of the next pose shows beside the hero, and the hero keeps the same size. Wind's Tailwind Chase (Stage 3 outfit) is clean too.

## M33c · Lin Lan everywhere and the Reedwater media (0.33.2)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-z0oowe
git pull origin claude/project-thread-z0oowe
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/` with a profile that has completed Stage 3 (or `http://localhost:5173/?hublab=stage3`). Keys as in M33b. Turn the speakers on.

1. **Version:** the corner shows 0.33.2.
2. **Case page loop:** Hub, **Curated**, *No Escape at Reedwater*: the RW-F01 ferry crossing moves behind the case page with its water and reed sound, and *Reedwater Before the Bell* plays under it. Play solo: the set-up screen keeps the loop.
3. **Still fallback:** in Settings set cinematics to *Stills* (or turn on reduced flashing): the case page shows the RW-F01 start picture instead, without movement.
4. **Before the unlock:** *Storm over Qinglan* (Curated) does not list Lin Lan in its set-up; Academy Free Practice does not offer her.
5. **Score in the mission:** play *No Escape at Reedwater*. *The Toll at Dawn* has the Reedwater intro; links 1 and 2 play *Close the Crossing* (calm while walking, fuller in a fight); links 3 and 4 play its line-securing sections; Cassian's three phases (ride, deck, gate) each have their own section and custody its own; *Passage Restored* and the results play the ending and coda.
6. **Stingers with captions:** disabling an asset (*Getaway route closed*), letting one be used (*Getaway route used*), clearing a zone (*Civilians safe*), finishing a custody (*Custody documented*) and stopping the gate (*Gate stopped*) each play a short stinger once with its caption.
7. **Unlock line:** the first clear's results show *Lin Lan unlocked* and the line that she can now be picked in Free Practice, Curated Missions, opened Remixes and over Wi-Fi, while Story Mode keeps its heroes.
8. **Free Practice:** Academy, Free Practice: Lin Lan is in the hero list.
9. **Curated and Remix:** *Storm over Qinglan* lists Lin Lan in its set-up; play a beat with her, including the switchback ride: she rides with her own pictures and her own six mounted moves. Any Remix you have opened (e.g. *The Bell Before Dawn* Remix) lists her too.
10. **Story Mode never:** Story Mode and Chronicles do not offer her.
11. **Weapons:** with Lin in Free Practice (or a Curated Mission) pick up every weapon you can find (staff, axe, hammer, lance, revolver, saber, tire iron, hook pole, gate staff, work axe, wagon hook, bucket…). She stands, walks and attacks with each in her own pictures, the weapon is never drawn on top of her empty-handed pose, and her head stays the same size as with empty hands (watch the axe, work axe, tire iron, revolver and saber).
12. **Optional Lab screenshot:** `http://localhost:5173/?lab`, pick Lin Lan, give her the axe and the tire iron, take a screenshot beside her idle pose and send it if anything looks too big or too small.
13. **Museum:** Music Hall lists four Reedwater tracks (*Reedwater Before the Bell*, *Close the Crossing*, *Cassian · The Tollmaster's Last Run*, *Passage Restored*) after any clear; each plays.
14. **Wi-Fi (two PCs):** host a Wi-Fi game; the stage list now has *Storm over Qinglan* and *No Escape at Reedwater* beside the story stages; under a curated mission each player can pick Lin Lan if their own profile has her unlocked (a hint line says so); under a story stage she is not offered.
15. **Local co-op:** if only Player 2's profile has Lin unlocked, a Curated Mission still offers her.
16. **Languages:** in Deutsch and 简体中文 the unlock line, the five captions, the Music Hall titles and the Wi-Fi hint are translated.
17. **Earlier content unchanged:** a Stage 5 beat and a Storm beat with a founder look and sound as before.

Write down any weapon or mount picture of Lin that is the wrong size or shows a piece of another pose, any section of music that starts at the wrong moment, and any caption that is wrong.

## Loading screen before every run (0.33.3)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-0vazzr
git pull origin claude/project-thread-0vazzr
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/` with your usual profile. Reload the page (`Ctrl+F5`) before each of steps 2 to 6, so the pictures are not already in memory.

1. **Version:** the corner shows 0.33.3.
2. **Story Mode:** Play, solo, pick Stage 3, go through the chapter, briefing and Ready screen, press **Start**. A dark screen with **Loading…**, a yellow bar and a percentage appears; the bar only moves forward. When it disappears, the stage appears complete at once: backdrop, your hero in their own pictures, no grey boxes, no empty background. Nothing moved while the bar showed (the hero starts where the stage puts them, no enemy has attacked yet).
3. **Later beats:** play on into the second and third beat of Stage 3 (and a horse ride). The backdrop and the enemies appear with the beat, without a grey or empty moment and without the loading screen coming back.
4. **Curated Mission:** Hub, Curated, *Storm over Qinglan* (or *No Escape at Reedwater*), solo, Start: the same loading screen, then the complete stage.
5. **Other modes:** start a Mission Remix you have opened (and a Random Operation, if one is open), the Academy's Free Practice with a hero you have not used since the reload, and Stage 2 in local co-op with two heroes. Each start shows the same loading screen if the pictures take a moment, then the complete game screen.
6. **Restart and Continue:** in a stage, open the pause menu and restart from the checkpoint; and from the village use Continue on a suspended run. If anything has to load, the same screen shows; otherwise the game appears straight away.
7. **No flash when nothing loads:** restart the same stage right after finishing it (results, **Play again**): the pictures are already in memory, so the game appears without the loading screen flashing up.
8. **Languages:** in Deutsch the screen reads *Wird geladen …*, in 简体中文 *正在载入…*.
9. **Wi-Fi (two PCs, optional):** host and join a game. The Wi-Fi screen still loads everything first (*Loading art…*), and the match starts without a loading screen.

Write down any start where you still see grey boxes or an empty background, the mode and stage, and roughly how long the bar showed.

## M34a · The Medicine Road frame (0.34.0)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-oqgllw
git pull origin claude/project-thread-oqgllw
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

M34a is the frame only: the mission cannot be played yet (M34b to M34d). Turn the speakers on.

1. **Version:** the corner shows 0.34.0.
2. **Case page loop:** open `http://localhost:5173/?hublab=stage6` (Stage 5 complete), **Curated**, *The Medicine Road*: the MR-F01 forest switchbacks move behind the case page with their breeze, and *Dawn Dispatch* plays under it. **Play solo** is greyed out (the mission is not built yet).
3. **Still fallback:** in Settings set cinematics to *Stills* (or turn on reduced flashing): the case page shows the MR-F01 start picture instead, without movement.
4. **Hero list on the case page:** the four heroes are listed; Lin Lan is listed only on a profile that has her unlocked (clear Reedwater once); Sheng Guo and Liang Zhen are never listed.
5. **Lab panel:** open `http://localhost:5173/?lab` and pick Mountain and Lin Lan (or any two heroes). The panel *Medicine Road stills · music* is on the Lab screen.
6. **Before the Long Road:** press it. Four pictures with a slow pan and a cross-fade to their end picture: the six cases checked (Bai Jing, Su Wanqing), Su Wanqing on the remote villages, the bikes beside the truck with **the picked heroes' portraits and their own lines** (the speaking one lit), and the dawn departure; *Dawn Dispatch* plays. **Next** steps through; **Skip** ends it.
7. **The Road Reaches Them:** pick each record in the *record* list and play it: Luo Jian assessed by Deng Hao, the cases received, then the inserts of that record (clean: *Every Seal Intact*; scuffed: the scratched seal accepted; stabilized: seals intact plus the bolted truck; branches: seals intact, the beacon and the parcel; everything: scratched seal, bolted truck, beacon and parcel), then distribution and the next route; *The Road Reaches Them* plays.
8. **Luo's demand:** one picture with his two lines.
9. **Briefing:** the desk with the route map; the five place names sit on the map (Dispatch Yard, Forest Switchbacks, Old Service Tunnel, Stone Viaduct, Changling Clinic), each paper tag reads its case (Medicine 1 and 2, Diagnostic 1 and 2, Supplies 1 and 2), and the manifest box lists 2 of each. Click to close.
10. **Music list:** press each button once: *Dawn Dispatch* brief and intro; *Wheels Along Changling* travel and blockade; *Light in the Service Tunnel* tunnel and viaduct; *The Roadmaster's Demand* run, baton, cornered and custody (30 s, then silence); *The Road Reaches Them* ending and coda; the five stingers (each under 3 s). Listen for a wrong key between Luo's three phases and the custody (all on D), and for the baton section (it was measured at 61 BPM half-time). **stop** ends the music.
11. **Ambience:** the four beds (clinic yard, forest wind, tunnel hum, viaduct wind) loop without a click.
12. **Sounds:** in *Sound effects*, pick the group *Medicine Road* (29 sounds) and play them all. The five warnings (case taken, repair under attack, barrier, sling, Luo's horn) each sound different from each other.
13. **Line-up picture (Phase A scale check):** open `docs/art/m34a-lineup.png`. Luo Jian stands a little taller than Mountain; the six roles and Bai Jing stand at Mountain's height; Mountain carrying the case stands at his own height. The clinic truck is about 1.75 people tall (driver's head at a person's size) and about 2.5 people long. The Luo and Harrier rides match the hero bike. Say if any of them looks wrong.
14. **Languages:** in Deutsch and 简体中文 the subtitles, speaker names, briefing labels, tags and music titles are translated.
15. **Earlier content unchanged:** a Reedwater beat and a Stage 5 beat look and sound as before.

Write down any picture that is wrong or missing, any line that reads wrong, any music section in a wrong key or tempo, and any size in the line-up that looks off.

## M34b · The Medicine Road convoy in the Combat Lab (0.34.1)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-tjc8ai
git pull origin claude/project-thread-tjc8ai
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

M34b builds the convoy systems in the Lab only; the road gang is M34c and the playable mission M34d. The Lab's dummies stand in for the road gang. Open `http://localhost:5173/?lab`, pick the room in the Lab's **Arena** list and press **Restart**. Interact is your Grab key (J on the default keyboard).

1. **Version:** the corner shows 0.34.1.
2. **Convoy Drive:** walk beside the clinic truck. After two seconds it drives to the next anchor and stops there, then goes on. Stand far behind it: it stops and shows *Waiting for the escort*. Walk a dummy (or let one walk) near it: it stops and shows *Stopped: road not clear*. It never pushes you. Bai Jing stays in the cab while it drives. The truck rolls on its drive pictures and stands on its condition picture when parked.
3. **Six Cases:** the six cases sit in the rack beside the truck and cannot be picked up. The Ledger panel (upper right) lists all six as *Secured · Intact*. Wait for a dummy to work the rack spot (*Lifting a case from the rack*): it runs off with a case (*Case snatched!*, that case *Displaced*).
   - Hit it before it reaches the room edge: it drops the case (*Case dropped, seal intact*). Grab the case: *Recovered*.
   - Let another one reach the edge: the case appears at the right end of the room, *Scuffed*.
4. **Carrying:** with a case in your hands you only walk (no run, dash, jump, attack, guard). Your hero holds it on the carry pictures and walks with the carry walk. Press Interact away from the truck: you set it down in front of you. Stand at the ring by the side hatch (*Side hatch: rack the case*) and press Interact: the case goes back into the rack. Get hit while carrying: the case is set down on the floor beside you.
5. **Wheel Repair:** stand in the ring behind the truck (*Repair the truck*) and hold Interact. Your hero kneels with the cross wrench, and Bai Jing climbs down and works beside you. Let go halfway: the bar keeps its progress. Let a dummy hit you during the hold: the hold pauses (*Paused*), the Ledger counts one interruption, and holding again continues from where it stopped. When the bar is full the panel says *Completed*. Pick up the Tire Iron first in a fresh try: the hold takes half as long.
6. **Cargo Frame:** wait for the dummy's mallet swing at the truck (*Swinging a mallet at the truck*); the truck becomes *Damaged* and shows its damaged picture. Hold Interact at the frame ring (your hero uses the lever): *Completed*, and the truck becomes *Stabilized*. No later swing can damage it.
7. **Road Clearance:** the truck stops at the barrier (*Stopped: road not clear*). Hold Interact in *Clear the road* (your hero heaves at the barrier): the barrier shows *Being Cleared*, then *Reopened*, and the truck drives on. In a fresh try, use the winch post ring instead (*Winch post: clear by hand (slower)*): it takes longer and needs no tool.
8. **Tunnel Lights:** the room is dark. Hold Interact at the *Tunnel lights panel*: the room brightens.
9. **Beacon and Parcel:** hold Interact at *Restart the beacon*: the bar fills in three segments and the beacon lights. Pick up the relief parcel (a blue ring on the floor marks it: *Relief parcel: pick it up, carry it to the locker*), carry it to the health-post locker (its ring says *bring the relief parcel here* until you carry it, then *Deliver the parcel*) and hold Interact. The holds keep working after *ARENA CLEARED*: the locker opens with the parcel inside.
10. **Hold forms:** in the Lab's *Medicine Road* panel set **Hold form** to *Toggle*, restart a hold room: one press starts the hold, a second press stops it. Set *Reduced input*: one press runs the hold to the end on its own.
11. **Outfit:** set **Outfit** to *Base*: the founders carry and work in their base clothes; back to *Stage 3*. Try each of the seven heroes (Mountain, River, Wind, Fire, Lin Lan, Sheng Guo, Liang Zhen): each carries and works on its own pictures at its own height.
12. **Two Bike Sections:** press **Two Bike Sections** in the panel. You ride the Broken-Road Test Track; when it ends the Broken Road starts with each bike at the Stability it ended with. In co-op, let one bike reach zero in the first section: that hero starts the second section on foot.
13. **Pantry:** the Tire Iron and the Road Baton lie next to where you start (a dummy that reaches a loose weapon first may pick it up and throw it at you, as in earlier rooms). Pick up each of the four provisions (congee, plum drink, sesame-peanut cake, lunchbox); each shows its own picture and heals or fills as named.
14. **Co-op:** join Player 2 in Six Cases and both press Interact at the same dropped case: Player 1 gets it.
15. **Languages:** in Deutsch and 简体中文 the room names, ring labels, drive states, Ledger panel and call-outs are translated.
16. **Earlier content unchanged:** a Reedwater room and a Stage 5 beat play as before.

Write down any ring without a label, any picture that is missing or at the wrong size, and any hold that resets or does not finish.

## M34c · The Medicine Road gang and Luo Jian in the Combat Lab (0.34.2)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-0oh9mv
git pull origin claude/project-thread-0oh9mv
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

M34c builds the road gang and Luo Jian in the Lab only; the playable mission is M34d. Open `http://localhost:5173/?lab`, pick the room in the Lab's **Arena** list, press **Restart**, and press F1 to hide the panels. Interact is your Grab key (J on the default keyboard). In the Lab you are always on foot; riding against Luo Jian comes with M34d.

1. **Version:** the corner shows 0.34.2.
2. **Sizes (scale check):** in each *M34 Trial* room stand beside the enemy. Nobody should look like a giant or a child next to Mountain, and nobody should change size between standing, walking, attacking, being hit and lying down. The parked bikes are as big as the ridden ones.
3. **Trial: Roadblock Builder:** she walks to the truck and raises her mallet (*Swinging a mallet at the truck*). Hit her: it stops. Leave her alone: the truck becomes *Damaged* and shows it.
4. **Trial: Bike Harrier:** the lane she will ride glows red. Step out of it and hit her as she passes: the blue Stability bar drops. At zero she lays the bike down safely, the bike stays on the road, and she fights on foot. Sometimes she brakes in front of you (*Braking feint: strike now*).
5. **Trial: Cargo Snatcher, and Snatch on the Road:** a Snatcher kneels at the rack (*Lifting a case from the rack*), then runs with the case in her arms. Hit her: the case drops *Intact*. Let one get away: the case turns up at the recovery point, *Scuffed*. Alone, you never face two snatches at the same time.
6. **Trial: Ridge Lookout, and Lookout over the Repair:** a red line shows each sling shot before it flies. While you repair the wheel alone she holds her fire. She never shoots at the truck, the cases or Bai Jing.
7. **Trial: Tow-Chain Enforcer:** he hooks a loose barrier (a dashed line runs from him to it) and hauls it into your way. It stops short of you. He never pulls you, a case or the truck.
8. **Trial: Road-Gang Dispatcher:** he raises the whistle (*Whistle order: hit him to stop it*). If he finishes, one Harrier or Snatcher who is already in the room acts at once; nobody new appears. Hit him in time: no order.
9. **Barrier and Panel:** start clearing the barrier, then walk away: she puts it back up (*The barrier is back up: clear it again*). Finish the cargo-frame repair: she no longer strikes the truck.
10. **Surrender:** defeated gang members kneel with open hands, then stay seated where they are. Some may run off instead while friends are still fighting.
11. **Harrier Lanes:** two riders. A barrier in a lane is kicked away or stops the bike.
12. **The Beacon:** Fang Guangming walks in and says his line. Hold Interact at *Restart the beacon*: he works the lens beside you in three steps and nods when it is lit. Let an enemy come close: he crouches in cover. Nothing can hit him. Doctor Shao and the orderly wave when the light is on.
13. **Luo Jian, Road Closure Run:** he speaks, then rides. Stand behind a road barrier so that he rides into it (*He hit the barrier: Stability lost*), and strike during his braking feints. At zero Stability he steps off the bike, and the bike stays there.
14. **Luo Jian, Baton Interception:** he fights with the folding baton. Disarm him, or bring his Health down: he loses the baton and it stays on the ground; nobody can take it.
15. **Luo Jian, Cornered Leader:** he boxes, checks, kicks low and throws. When his Health is gone he sits down with open hands and says *Enough. I am done.* Nothing is finished yet: stand beside him and use Interact. Your hero restrains him, Deng Hao checks his pulse and eyes, Luo admits he acted alone for the money, and the Council officer leads him out. Only then the room is cleared, and the screen says *CAPTURED: Luo Jian* (not Marek).
16. **The Roadmaster Stopped:** press **The Roadmaster Stopped** in the Lab's *Medicine Road* panel. Get him off the bike: he draws back, and after two or three seconds the clinic yard starts by itself with his Health and Resolve as they were.
17. **Road Gang:** play it on Medium, then on Ultimate (all six roles appear only there). It should be busy but fair: alone, only one of them works on the convoy at a time.
18. **Co-op:** join Player 2 in *Cornered Leader*. While one restrains Luo Jian, the other guards; a hit on the restraining hero stops the restraint and you can start again.
19. **Languages:** in Deutsch and 简体中文 the room names, enemy names, moves, Luo's lines and phases, and every ring and call-out are translated.
20. **Earlier content unchanged:** a Reedwater room and the M34b rooms play as before.

**Fixed after Guo's first look (2026-12-21):** check these again.

21. **Case size:** in *Trial: Cargo Snatcher* hit the Snatcher while she runs with the case. The case on the ground is as big as it is in her arms and in yours. The cases on the truck's rack are larger too.
22. **Truck:** in any room with the clinic truck, walk up against the truck and fight there. You and the enemies stay in front of it; nobody can go behind it.
23. **Luo Jian when hit:** hit him in *Cornered Leader* and *Baton Interception*. He keeps his size when he reels, falls, kneels and sits.
24. **Cargo Snatcher's size:** watch her as she crouches at the rack, lifts the case and runs with it: she keeps her size. The same holds for every gang member who runs away.

Write down any ring without a label, any picture at the wrong size, any text that shows a key such as `m34c.…`, and any attack that hits without a warning.

## M34d · The Medicine Road, the mission (0.34.3)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-30awdr
git pull origin claude/project-thread-30awdr
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/` with a profile that has completed Stage 5 (or `http://localhost:5173/?hublab=stage6`, which opens the Hub on a test profile at that point). Keys as before: move **W A S D**, attack **T**, jump **Y**, guard **G**, Interact / grab / restrain **J**, Special **U**, Ultimate **H**. Player 2 joins with **Num 4** (Interact Num 3). Turn the speakers on. A full run takes about 25 to 35 minutes.

1. **Version:** the corner shows 0.34.3.
2. **Hub card:** Hub, **Curated**, *The Medicine Road*: the card is open, shows the new key art, and **Play solo** works now.
3. **Before the Long Road:** after the set-up, the intro plays its pictures with the heroes you picked over the bikes. Then Su Wanqing briefs at the route map, and the ready screen shows the truck leaving the yard.
4. **Convoy strip:** in the first room a dark strip at the upper right shows five icons: Truck, Cases, Seals, Repairs and Road. They change when a case is snatched or a repair is done. No older text list overlaps the strip.
5. **The route:** play through the twelve beats: *Dispatch Test*, *First Bend*, *Cedar Rest Raid*, the *Harrier Run* bike section, *Tunnel Breakdown*, *Tunnel Exit Blockade*, *Viaduct Seizure*, *Turnout Repair Siege*, *Road Closure Run*, *The Roadmaster Stopped*. Each room has its own backdrop: yard, forest switchbacks, tunnel, viaduct, turnout and clinic. The truck drives on once the road is clear and waits for you when you fall behind.
6. **Cases:** let a Cargo Snatcher run off with a case. The exit stays shut until you get the case back. In the next room it waits at the recovery point, *Scuffed*; grab it and carry it to the truck's side hatch, then press Interact.
7. **Repairs and holds:** hold Interact at the wheel and frame repairs, the barrier clearance and the tunnel lights. A hit pauses a hold but keeps its progress.
8. **Branch 1, Beacon:** after *Tunnel Breakdown*, walk to the upper half of the exit to take the beacon path. Restart the beacon with Fang Guangming. Walk to the lower half instead to skip it; the run still counts.
9. **Branch 2, One More Clinic:** after *Turnout Repair Siege*, take the upper exit. Carry the relief parcel from the truck to the health-post locker and press Interact there.
10. **Luo Jian:** *Road Closure Run* (he rides; barriers stop him), then *The Roadmaster Stopped* (baton, then on foot). He keeps his Health and Resolve between the two rooms. When he sits down, restrain him with Interact. Deng Hao checks him, the Council officer leads him out, and only then does the run end.
11. **Ending and results:** *The Road Reaches Them* shows only the inserts your run earned: a beacon picture only if you lit it, the parcel only if you delivered it. The results show the four Medicine Road grades, the **Delivery Report** (each case, its seal, the truck and the repairs), **Protective Duty** and up to three Highlights. **Village** leads back.
12. **Checkpoint:** lose all your health once after *Tunnel Breakdown* and continue. You start at the checkpoint, and nothing is better than it was: no seal is repaired and no case comes back.
13. **Music:** the yard and the switchbacks play *Wheels Along Changling*, which turns into *Blockade at the Bend* when the gang attacks. The tunnel and the viaduct play *Light in the Service Tunnel* and *Cases on the Viaduct*, and Luo has his own *Roadmaster's Demand* sections. Short stingers with captions play at checkpoints, repairs, recovered cases, branches and when Luo dismounts.
14. **Guide:** Pause, **Guide** opens on the *Medical Escort Operations* chapter, with cards for holds and the rack.
15. **Rewards and Records:** the first clear opens the Museum's *Clinic Network* page, both cinemas and two music tracks; the beacon adds *The Beacon Lens* and the parcel adds *The Route Token*. A first A gives the *Six-Case Convoy* emblem, and a first S the *Clinic Route Patrol* Wardrobe preview. A first clear on Ultimate gives the *Road of Care* title. Records shows the four Medicine Road achievements with their own icons.
16. **Co-op:** play a few rooms with Player 2. One player carries a case to the hatch while the other fights. In Luo's last phase, one restrains him while the other guards.
17. **Languages:** in Deutsch and 简体中文 the beat names, the briefing, the strip, the results sections, the Guide cards and the Museum entries are translated.
18. **Earlier content unchanged:** a Reedwater beat and a Combat Lab M34 room play as before.

Not in this milestone: in *Road Closure Run* Luo rides while the heroes fight on foot (the two bikes stand parked); your bike only rides in the *Harrier Run* section. The Wardrobe shows the patrol colourway as a reward line in Records, not yet as a Store item.

Write down where the bot-tested route still traps you (a spot you cannot reach, a door that does not open), any picture at the wrong size, and any text that shows a key such as `m34d.…`.

**Fixed after Guo's first look (2026-12-22):** check this again.

19. **Luo Jian into custody:** in *The Roadmaster Stopped*, beat Luo until he sits down with open hands, then restrain him with Interact. He keeps his size when he goes from sitting with open hands to sitting restrained, and when he reels or kneels after a hit.

## M35a · Academy frame (0.35.0)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-g7d1ue
git pull origin claude/project-thread-g7d1ue
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/` with your own profile. Keys as before: move **W A S D**, attack **T**, jump **Y**, guard **G**, Interact / grab **J**, Special **U**, Ultimate **H**. Turn the speakers on.

1. **Version:** the corner shows 0.35.0.
2. **The Yard Opens:** open the **Academy** from the village. The first time, a short still sequence plays: Master Liang opens the empty yard before sunrise, with two subtitle lines. Skip works. Open the Academy a second time: it does not play again. The **The Yard Opens** entry near the bottom plays it again.
3. **The loop:** behind the Academy, Free Practice set-up and My Combos, the yard loop moves (water in the channel, the willow, mist), with *The Training Yard* playing. With reduced flashing on, or cinematics set to still pictures, the start picture stands instead.
4. **Courses:** the Academy lists seven sections in this order: *Orientation and Controls*, *Combat Foundations*, *Defense and Survival*, *Conversion and Combo Grammar*, *Resources, Equipment and Environments*, *Hero and Co-op Specialization*, *Mastery and Freestyle*. Each lesson shows its package under its name (*First Steps*, *Stage 2*, …). A section with nothing open yet says what opens it, or that its lessons come later.
5. **Resources:** with Stage 2 to 4 open, the two mounted lessons, the revolver lesson and *Road Control* sit under *Resources, Equipment and Environments*. Your earlier lesson states (Certified, Mastered) are all still there.
6. **Detail panel:** move the focus over a lesson. The right panel shows the course and its description, the package, the hero rule ("Taken with any hero you can practise with" or the fixed hero) and "In the training yard" or "In the drill's own room".
7. **Gamepad:** with a controller, move through all seven sections with the D-pad and start a lesson with A. Nothing needs the mouse.
8. **The yard:** start *Move, jump and dash* or *Your first chain*. The lesson stands in the new training yard: the pavilion on the left, stone flags and sand, the wall and the willow. No barrels, hazards or weapons on the floor.
9. **Master Liang:** at the start of the lesson he walks slowly with his staff from the pavilion to his spot at the left edge, then stands and teaches; his pose changes with the phase (watch, explain, at ease, the Stone stance, a nod at the end). He never gets in the way and nothing hits him.
10. **His lines:** the lesson panel shows his face and one line per phase ("Watch first…", "Now you…", "On your own now…", "Good. Once more…", "That is the lesson…"). After a timed attempt runs out he looks encouraging and says "Again. No hurry…". Stage drill lessons (Stage 2 to 4, Kael) show no speaker.
11. **Sparring Partner:** the training opponent in the yard, Free Practice and the Lab is the new Sparring Partner with the padded helmet and the padded stick (not the Pressed Recruit any more). He reacts, kneels and jogs away with his own pictures. In Stage 1 the Pressed Recruit still looks like himself.
12. **Line-up check:** open `docs/art/m35a-lineup.png`. The partner stands at Mountain's height in every sheet (the attack's raised stick reaches higher), the recruit keeps his own size, and Master Liang is a little shorter than Mountain, the same in his teaching and walking pictures.
13. **Music:** the Demonstration plays the quiet zither part of *The Training Yard*; Guided Practice and Free Practice play *Practice Rhythm* low, the Independent Trial its main section and the Mastery Goal its fuller section. The changes wait for a phrase end. Short stingers play for Practised, Certified and Mastered, and a soft one when a timed attempt runs out. Both pieces came in C major (F was asked) and about 99 and 104 BPM (76 and 100 asked); they still match each other. Tell me if they should be shifted to F.
14. **Sounds:** a soft practice-bell tap plays when a phase changes. In the Lab's sound list there is an *Academy* group with five sounds.
15. **Master Liang's story:** before you have completed Stage 5, the Academy's intro panel calls him only "the village's old teacher". After the Stage 5 clear it tells who he is, and the Museum's collection shows *Liang Zhen, Stone-and-Current Master*.
16. **Languages:** in 简体中文 the Academy is called 武馆 everywhere (village menu, Guide, Records, Store). In Deutsch the course names, package tags, his lines and the yard sequence are translated.
17. **Earlier content unchanged:** the Combat Lab still uses the mill corner and stays silent; a Stage 2 drill lesson still opens its own room.

Not in this milestone: the 42 new lessons, the drill packages' own goals, *Two Paths* playback, the Academy achievements and Guide chapter (M35b); Release 2 (M35c).

Write down any text that shows a key such as `academy.…` or `m35.…`, any picture at the wrong size, and any place where Master Liang overlaps the fight.

## M35b · Academy courses and drills (0.35.1)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-7yxp59
git pull origin claude/project-thread-7yxp59
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Open `http://localhost:5173/` with your own profile. Keys as before: move **W A S D**, attack **T**, jump **Y**, guard **G**, Interact / grab **J**, Special **U**, Ultimate **H**. Turn the speakers on.

1. **Version:** the corner shows 0.35.1.
2. **Every course has lessons:** open the **Academy**. All seven courses now list lessons from the start: the new *Core* lessons (depth lanes, pick up and eat, aerial/low/ground, grab and throw, weapons, Counter and Combo Breaker, two at once, launch, low to ground, cancel into a Special), *Stone and Current: Two Paths*, *Stage 1* (the working mill) and the *Acquisition* challenges. Your earlier lesson states are still there.
3. **Two Paths:** start *Rooting against pressure*. The first time, the *Two Paths* still sequence plays (Master Liang with Mountain Guardian and River Scout, two subtitle lines), then the lesson starts. Start another Two Paths lesson: no film. The **Two Paths** entry near the bottom plays it again.
4. **Core lesson:** take *Into the depth lanes* and *Pick up and eat* through Guided Practice and the Independent Trial. In *Pick up and eat* three meals lie behind you and weapons lie on the floor. The goal lines are readable and show your keys.
5. **Two at once:** in *Two at once* two Sparring Partners attack you.
6. **Partner lesson:** start *Protect your partner* alone. After your first input a partner hero (the River Scout beside the Mountain Guardian) appears on the far side of the Sparring Partner and fights with you; when you stagger the partner with your chain's last hit, the partner takes the handoff. With a second keyboard player or a gamepad joined, Player 2 plays the partner instead.
7. **Mill lesson:** *The working mill* stands in the Lab's mill corner: knock the partner into a pillar, break a board, guard the hazard, and both heroes strike before the knock.
8. **Phases start fresh:** after Guided Practice the room starts again for the Trial (a broken board is whole again). If you are knocked out in a lesson, you get back up after two seconds and the goals you already met stay met.
9. **Acquisition Challenge:** with a technique you do not own yet (for example *Acquisition Challenge: Skybreak Column*), the panel says the technique becomes yours and that no Credits are paid. Pass the trial (the technique three times within 30 seconds): a message says the technique is yours; the Store shows it as owned and lets you equip it; your Credits did not go down. A technique you had already bought shows its challenge as Certified.
10. **Stage packages:** with Stage 5 reached, *Answer the Bell* opens (six lessons in their own rooms). Nothing in its lesson names gives away who Master Liang is.
11. **Mission drills:** with *Storm over Qinglan*, *No Escape at Reedwater* and *The Medicine Road* open in the Hub, their drills appear (Storm: *Stabilize and shelter*, *Turn the debris*; Reedwater: *Protect the market*, *Restraint and the Mooring Hook*, *The bike and the gate*; Medicine Road: five lessons). Each says "No Credits" and pays nothing when Certified or Mastered.
12. **Lin Lan:** after Lin Lan is unlocked, *Circle and restrain* opens with her.
13. **Achievements:** Records shows four new Academy achievements with their icons: *Seven Courses*, *Two Paths*, *Every Drill Answered*, *The Master's Nod*. Certify one lesson in every course: *Seven Courses* is awarded.
14. **Museum:** the Cinema lists *The Academy: The Yard Opens* and *The Academy: Two Paths*, and both play.
15. **Guide:** the Guide chapter is now *The Academy and My Combos* and explains courses, packages, no-Credits drills and Acquisition Challenges.
16. **Languages:** in 简体中文 and Deutsch every new lesson name, goal line, package name, achievement and the Guide chapter are translated; Chinese still says 武馆.

Write down any text that shows a key such as `m35b.…` or `academy.…`, any lesson you could not finish with a hero it offers, and any place where the partner gets in your way.

## M35a follow-up: online play loads only the chosen stage's pictures

Branch `claude/project-thread-g7d1ue` (after the merge: `main`). Two games on one PC (or two PCs on the same network).

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-g7d1ue
git pull
pnpm install
pnpm dev
```

### Test steps

1. **Host and Connect at once:** open Play → Wi-Fi. *Host* and *Connect* can be pressed straight away (no "Loading art…" wait on this screen any more).
2. **Ready waits for the pictures:** host a room in one window and join it from a second one. In the lobby each player's Ready button says "Loading art…" for a moment, then *Not ready*; it can be pressed once the pictures are in.
3. **A new hero clears readiness:** press Ready on the guest, then pick another hero on the host. The guest's Ready drops back while the new hero's pictures load, and can be pressed again once they are in.
4. **The match starts smoothly:** both ready, Stage 1 starts in both windows with no long freeze, and both heroes walk together without "Reconnecting".
5. **Another stage:** with Stage 2 or later open on the host, pick it in the lobby, get ready and play a little: enemies and backdrops show without a pause in the middle of the fight.

## M35c · Release 2 (0.35.2)

What's new: 0.35.2 is **Release 2**, the portable zip with Stages 1–5 (the Stage 5 Chronicle, Canonical Replay and Remix), *Storm over Qinglan*, *No Escape at Reedwater* and *The Medicine Road* on the Mission Hub, Lin Lan and the full Academy. Nothing new to play: this milestone hardens and checks what is there. The manifest and both readmes name Release 2; five new golden replays; profiles saved by Release 1 (0.30.0) and by 0.33.2 load with everything kept; sweeps over every Release 2 beat at every difficulty; the zip's size is printed and watched. Acceptance record: `docs/review/41-release2-acceptance.md` (no Critical or High defect; three findings for you, steps 1 and 12).

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-rv45a2
git pull origin claude/project-thread-rv45a2
pnpm install
pnpm release
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm release
```

`pnpm release` builds the game and writes `release\FightForPeace-0.35.2.zip` (a few minutes). Then unzip it into a clean folder and start it the way a player would:

```powershell
Remove-Item -Recurse -Force C:\AI\Claude\FFP-Release2 -ErrorAction SilentlyContinue
Expand-Archive release\FightForPeace-0.35.2.zip -DestinationPath C:\AI\Claude\FFP-Release2
explorer C:\AI\Claude\FFP-Release2\FightForPeace-0.35.2
```

Double-click `start.bat` in that folder. Close its window to stop the game. The zip keeps its saves in your user folder, as Release 1 did.

### Test steps

Keys as before: move **W A S D**, attack **T**, jump **Y**, guard **G**, Interact / grab **J**, Special **U**, Ultimate **H**.

1. **Zip size:** `pnpm release` printed `Zip size: about 447 MB`, the five largest folders and a warning that the zip grew about 78 % since 0.30.0 (Release 1 was 250.7 MB). Tell me if this size is a problem for you; only then do I re-encode pictures or music (finding R2-1).
2. **Release 2 in the zip:** `README.txt` starts with *Release 2 (0.35.2)* and names Stage 4, Stage 5, the three Curated Missions and Lin Lan; `manifest.json` has `"game": "0.35.2"` and `"release": "Release 2: Stages 1-5, Storm over Qinglan, No Escape at Reedwater and The Medicine Road"`.
3. **Start:** `start.bat` opens the game in the browser; the corner shows 0.35.2. Make a profile (or use yours if the zip finds it).
4. **A Release 1 profile:** Settings → *Profile Data* → *Import a backup* → pick `C:\AI\Claude\FightForPeace\tests\fixtures\profile-release1.ffpsave` (or an export of your own from the 0.30.0 zip, if you have one) → *Add them*. Two profiles appear, *Guo* and *Lan*. Switch to that *Guo*: Records shows Stages 1–3 and *Storm over Qinglan* cleared, the Store shows the bought outfits, badges and techniques as owned, the Academy shows earlier lesson states, My Combos has *Gate opener* and *Shoulder hook*.
5. **Its gates:** with that Release 1 *Guo*, Play offers Stage 4 but not Stage 5; the Hub has *No Escape at Reedwater* open and *The Medicine Road* locked; Lin Lan is not offered anywhere. The other profile, *Lan*, has only Stage 1 cleared: Stage 2 is open, the Curated Missions are locked.
6. **A 0.33.2 profile:** import `tests\fixtures\profile-0.33.2.ffpsave` the same way. Its *Guo* has Stages 1–5 cleared: *The Medicine Road* is open, the Stage 5 Remix is open, Lin Lan is offered in the Curated Missions and her Academy lesson *Circle and restrain* is open.
7. **First beat of each Release 2 content** (from the zip, Easy is enough): Stage 4, Stage 5 (Sheng Guo), *Storm over Qinglan*, *No Escape at Reedwater* and *The Medicine Road* each start, draw their area and play for a minute without an error. Quit each from the pause menu.
8. **Academy:** seven courses with their lessons; take one lesson of a mission drill to Certified.
9. **Languages:** switch to 简体中文, then Deutsch: the Hub cards of the three missions and the Remix, the Academy, the Store and the Museum's Chronicle show no English text and nothing cut off.
10. **Gamepad only:** with a pad, go from the village to the Hub, the curated family, *The Medicine Road*, *Solo*, press **A** in the lobby to be ready: the set-up offers Lin Lan. Then from the village to the Academy and start a lesson, all with the pad.
11. **Quit and restart:** close the `start.bat` window, double-click `start.bat` again: the same profile is there with everything from steps 4 to 8.
12. **Difficulty (finding R2-3):** the bot measures Stage 4 (and Stage 5 in co-op) as about as hard on Ultimate as on Easy. Play one Stage 4 beat on Hard or Ultimate and tell me if it feels hard enough; the values are data and can be tuned in a later milestone.
13. **Optional, two PCs:** host one Curated Mission over Wi-Fi from two 0.35.2 zips; both join and play.

Write down anything from an imported profile that is missing, any Release 2 content that does not start from the zip, and any English text in Chinese or German.

## M36a · Stage 6 frame (0.36.0)

What's new: the first of five Stage 6 *The Price of Leverage* milestones. Nothing new to play yet (M36b to M36e build the district, the crew, Brandt and the stage). Stage 6 shows on the stage select after a Stage 5 clear with the bridge loop and *Renewal in Motion*, previews its briefing, and cannot launch. The Lab has a *Stage 6* panel with the three still sequences, the music, the stingers and the ambience. Behind it: the five infrastructure ledgers, the score with the new **D** rank, the sounds, the strings and the size check of the eleven Part A anchors.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-nirh4d
git pull origin claude/project-thread-nirh4d
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

Turn the speakers on.

1. **Version:** the corner shows 0.36.0.
2. **Stage select before Stage 5:** with a profile that has not cleared Stage 5, Play → Solo: the list ends with 🔒 *The Price of Leverage* and says to complete *The Bell Before Dawn* first.
3. **Stage select after Stage 5:** with your profile (Stage 5 cleared), pick *The Price of Leverage*: the empty new bridge at first light moves behind the panel with its quiet river sound, *Renewal in Motion* plays, the panel says *Coming in a later update*, and **Next** is greyed out. Pick Stage 5 again: the old picture and music come back and **Next** works.
4. **Still fallback:** in Settings set cinematics to *Stills* (or turn on reduced flashing): Stage 6 shows the bridge picture without movement.
5. **Briefing preview:** on Stage 6 press *Preview the briefing*: the coordination room with the wall map. The six zone names sit on the map (Renewal District, Modern Transport Bridge, Solar Service Yard, Charging and Logistics Concourse, Robot Maintenance Bay, Recovery Terminal and Village Perimeter), five of them with a green ◆ asset name, the Solar Service Yard and the Robot Maintenance Bay with a yellow ★ *Optional task*; Sheng Guo's four orders are listed at the bottom left. The music changes to the briefing part of *Renewal in Motion*. Click to close. Say if a label sits badly on the map.
6. **Lab panel:** open `http://localhost:5173/?lab`. The panel *Stage 6 stills* is on the Lab screen.
7. **Morning of Renewal:** four pictures with a slow pan and a cross-fade: traffic on the bridge, the district waking (Sheng Guo's portrait with his line), robots and people working, then the three warnings in order (vehicles at the bridge, false maintenance credentials, *an unexplained gap in regional tracking*). **Next** steps through; **Skip** ends it.
8. **The Line Is Cut:** Tomas alone in his van, the intercepted packet, the van leaving, then the evidence picture: the five blank documents each carry a label (recovery-order header, procurement-cutout identifiers, concealed subsidy records, asset-seizure notices, extraction instructions). The last 30 s of the Brandt cue play under it.
9. **Leverage Retained:** pick each record in the *Record* list and play it: Brandt in custody, work resuming, then the inserts of that record (clean: bridge, microgrid, logistics and robot bay running; one Functional: the same plus repairs; all Emergency Bypass: only repairs; both branches: the four plus the stabilized microgrid and Old Helper in its alcove; everything at once: all of those with repairs), then the bridge at sunset and Tomas with his copy. *Leverage Retained* plays.
10. **Music list:** press each button once: *renewal-in-motion* title, brief and intro; *across-the-new-bridge* bridge and strain; *freight-spine* freight and hands; *recovery-order* a, b, c, d and e (30 s, then silence); *leverage-retained* ending and coda; the seven stingers (each under 3 s). Listen for a loop that clicks or jumps, and whether *strain* (after the dip in M02) and *hands* (the A minor half of M03) sound right for the pursuit and the robot bay. **Stop** ends the music.
11. **Ambience:** the six beds (district, bridge, solar yard, concourse, robot bay, terminal) loop without a click.
12. **Sounds:** in *Sound effects*, pick the group *Stage 6* (29 sounds) and play them all. The five warnings (hostile operation, Gunner aiming, cargo targeted, load being taken, robot route confirmed) each sound different from each other.
13. **Line-up picture (Phase A scale check):** open `docs/art/m36a-lineup.png`. Brandt stands a little taller than Mountain; the six roles and the courier stand at Mountain's height; Mountain with the automatic is crouched to pick it up (his head is the same size as in his idle). The cart is about 1.6 people long with its seat at the blue hip line. **Tieniu** is one person long but stands between the knee and hip lines (168 px with its cover panels; the spec asks knee-high). Say whether Tieniu's size is right before M36c, or if it should be smaller.
14. **Languages:** in Deutsch and 简体中文 the stage name, the planned note, the briefing labels and orders, the subtitles, speaker names and evidence labels are translated.
15. **Earlier content unchanged:** a Stage 5 beat and a Medicine Road beat look and sound as before, and their results show the same ranks.

Write down any picture that is wrong or missing, any line that reads wrong, any loop or music section that sounds wrong, and any size in the line-up that looks off.

## M36b · Stage 6 district systems (0.36.1)

What's new: the building blocks of Stage 6, each playable in its own Lab room (Stage 6 itself still cannot be launched): the bridge corridors, the twelve device channels with their override rigs and the jammer, *Keep the Current*, the cargo and the utility carts, breakables with safe throwables and the Collateral Care measure, the **Short Automatic** for every hero, the grenade carry limit and the four district meals. The new district people, vehicles and props are drawn.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-uprdl8
git pull origin claude/project-thread-uprdl8
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. In the Lab, pick each room in the **Arena** list of the *Stage and arenas* panel and press **Restart**; **F1** hides the debug panels for a clean look.

### Test steps

Turn the speakers on.

1. **Version:** the corner shows 0.36.1.
2. **Line-up picture:** open `docs/art/m36b-lineup.png`. Every hero holds the automatic at the same size as in their idle; Tang Wei, Yao and the four technicians and civilians stand at Mountain's height; the carts and the minibus look right next to the people. Say if anything looks too big or too small.
3. **Bridge Corridors:** the record panel at the top right lists the five assets as *Protected*. Walkers wait at the left with *Waiting to cross*. Beat the first attackers: the walkers cross (*Crossing*) and reach the right (*Across safely*). Then the minibus crosses with the second wave, then the van with the third. While an attacker stands in a lane, its corridor says *Stopped: clear the attackers from its lane*.
4. **Bridge devices:** an operator walks to the utility vehicle, the lane cabinet and the power relay in turn; the label changes to *Under attack: stop the operator*. Hit the operator: the channel ends. Let one finish: the device shows *Compromised* and only the Transport Bridge changes in the record panel.
5. **Bridge breakables:** break the concrete barrier and the polymer screen with attacks: each leaves a **Barrier Post** or **Polymer Panel** you can pick up (**J**) and throw (**T**). The protected cabinet at the far right never breaks; hitting it lowers *Collateral Care* by 25 %.
6. **Solar Yard:** a courier jammer stands in the yard (rippling rings). Break it: the rings stop. Then *Keep the Current*: the three steps are the floor rings marked **Step 1**, **Step 2** and **Step 3** (not the solar cabinets, whose names also say "switch"). Stand in the Step 1 ring and hold **J** until its bar is full, then Step 2 (the lever), then Step 3. A step that is not open yet is grey and says *Locked: do step 1 first* (or steps 1 and 2); pressing **J** there does nothing for the step. A hit stops the hold, so clear the attackers first. The attack team only comes at step 3. The ring at the far left is *Emergency isolation* (skips the task). Finish all three: the Microgrid shows its result in the record panel.
7. **Jammer toggle:** in the *Stage 6* panel, tick *Solar yard prepared by the attackers (jammer)* off and restart the Solar Yard: no jammer. Tick it on again.
8. **Concourse:** breaking a rig stops its channel (*Override rig broken*); the technician who then walks past is a protected person going about her work. Walk to a utility cart and hold **J** with a direction to push it along its lane; it brakes at the end of the lane and before a person, never hurts anyone, and after enough hits shows *Cart damaged: cover only*. Press **J** without a direction next to the cart to take its door: one door drops on the floor and the cart shows without its door. Pick it up: the hero carries the flat door in front (not a staff), **T** swings it, a throw sends it. Stand behind a cart: the cart turns see-through so you can see the fight. The medical pallet and the civil-protection cases cannot be hurt; a Gunner who takes a *Firing position* must be driven out.
9. **Terminal Record Devices:** each of the three devices has a dashed area. When you hit the operator, or push them out of the area, the channel pauses; knocking them down ends it.
10. **Automatic, Revolver and Grenade:** pick up the Short Automatic (**J**). The HUD shows 24 rounds. **T** fires a three-round burst (21 left), **T** with **W** or **S** aims up or down. Walk with it: the hero walks holding it. Fire until empty: **T** then strikes with the stock, and a throw sends it away. Pick up one grenade, then try the second: you cannot carry two. The revolver works as before.
11. **Every hero:** press **F2**, pick another hero, restart the arms room and repeat step 10 for Mountain, River, Wind, Fire (also in their Stage 3 outfits under *Outfit*), Lin Lan, Young Sheng Guo and Liang Zhen. The automatic sits in their hands in every pose.
12. **Breakables and Collateral Care:** break the four breakables: each leaves its own safe throwable (post, panel, short restraint bar, tool-case lid). Hit each protected prop once: *Collateral Care* drops 25 % per prop and never below 0 %.
13. **Meals:** each room has a district meal (Greenhouse Vegetable Wrap, Aquaponic Fish Broth, Fruit-Energy Gel, Balanced Village Meal). Solo, walking over it restores Health as usual. With a second player (press **Num 4**), the meal splits into two *co-op portions*, one for each hero.
14. **Sounds:** devices being attacked, finished and stopped, the jammer breaking, cart pushes and the automatic each have a sound with a caption.
15. **Languages:** switch to 简体中文 and Deutsch: every room name, corridor, device and cart label is translated and nothing is cut off.
16. **Earlier content unchanged:** a Stage 5 beat and a Medicine Road beat look and play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

## M36c · Stage 6 crew, retrieval team and robots (0.36.2)

What's new: the people who fight in Stage 6 and the things they go for, each playable in its own Lab room (Stage 6 itself still cannot be launched): seven new enemy roles, formation caps (some attackers wait in reserve), surveillance loads that only the crew carries, the heavy gun that must be surrendered at a clamp, the robot bay with three robots to release and Tieniu called to three stations, and *The Courier Pursuit* on the bike that leads into the Yard.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-0rm2jd
git pull origin claude/project-thread-0rm2jd
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. In the Lab, pick each room (all start with *M36 Lab:*) in the **Arena** list of the *Stage and arenas* panel and press **Restart**; **F1** hides the debug panels for a clean look.

### Test steps

1. **Version:** the corner shows 0.36.2.
2. **Line-up picture:** open `docs/art/m36c-lineup.png`. The seven roles stand at Mountain's height in every pose (a kneeling or crouching pose is lower on purpose); the striker and courier on their bikes match the hero bikes; Tieniu, the three robots and the truck look right next to the people. Say if anything looks too big or too small.
3. **Mercenary Striker:** jab, cross, low kick, a lunging hook (block or step aside, then punish) and a short hip throw. Each attack has its own picture.
4. **Retrieval Shield:** hit the shield: she blocks a few hits, then staggers once; after that the rod comes over the shield. Knock the shield away: she fights with the rod only.
5. **Hijack Technician:** she walks to the lane cabinet and works it (*Under attack: stop the operator*). Hit her or push her out of the dashed area: the channel stops.
6. **Gunner and Cargo Breach:** the Gunner warns before each burst (a line toward the hero). When his magazine is empty he punches and shoves. The revolver Gunner fires single warned shots.
7. **Recovery Specialist:** drop or knock away the compact automatic lying on the floor; the specialist walks to it and recovers it once (*Recovering a dropped firearm*). Break the rig next to the charging hub: he restarts it once.
8. **Systems Breacher:** he takes over the station or the side barrier (*The Breacher has taken a system*). The station cannot be used until he is down; then *The system is free again*.
9. **Formations and Caps:** many attackers come at once. Above the limit some show *In reserve* over their heads: they move around but never attack. The panel at the top right shows *Waiting in reserve: n*. Take some down: the reserves step in. With a second player (**Num 4**) more may attack at once.
10. **Loads, Heavy Gun and Clamp:** stand next to a surveillance load and press **J**: *Leave the load: stop the people carrying it*. Strikers pick the loads up (*Picking up a load*), carry them toward the truck on the right, and drop them on their marker when hit. Pick up the heavy gun at the left (**J**) and walk right: at the dashed red line *The heavy gun stays out here*. Walk to the clamp at the far left and hold **J**: the gun is locked away (*Heavy gun: locked in the clamp* in the panel). Beat every attacker: the truck shows *immobilized*, and after a moment *Custody confirmed: the loads are recovered*.
11. **Robot Bay:** each robot sits on its rack (*On its rack: hold Interact to release*). Stand in the ring under a rack and hold **J**: the robot heads out along the floor. Solo only one robot moves at a time; with a second player two can. If an attacker stands on a robot's route long enough the robot *stops safely* and is lost. All three safe: *All three robots are safe* and the history alcove (Old Helper's arm) appears at the far right.
12. **Tieniu:** stand at one of the three stations (cover, lane, gate) and press **J**: Tieniu drives over and works it (cover wall, slowing the lane, the gate cable). Press **J** at a second station while he is busy: *Tieniu can work one station at a time*. If an attacker reaches the station while he is on the way, he is disrupted; the station then shows *One retry left: press Interact*.
13. **Evacuation line:** the three floor areas (calibration, charging, gate) are amber while attackers hold them and turn green when cleared. An attacker standing in a cleared area too long forces an *emergency reroute*.
14. **The Courier Pursuit:** pick *The Courier Pursuit* in the **Arena** list and press **Restart**. Ride right: the courier rides ahead. At each of the three gates (bridge exit, service bend, yard approach, amber lines on the road) he slows down: hit him with a bike attack, or crash the Striker escort before he screens you, to earn the gate (the gate lines turn green; *Pressure on the courier* goes up). On foot, stand at the post at the road edge and hold **J** to work the service control instead. At the end the game leads into *The Yard after the Pursuit*: the escorts that got away are there; stopped escorts are not.
15. **The Yard:** the courier runs to his spot and places the jammer (*The courier placed the jammer*), unless the pursuit denied the yard. Catch the courier and he hands over the device (*Lead taken: the courier's device* in the panel).
16. **Languages:** switch to 简体中文 and Deutsch: room names, roles, labels and the panel lines are translated and nothing is cut off.
17. **Your findings from 2026-12-23:** walk into the extraction truck (apron) and the medical pallet (Gunner room): both are solid now, and the truck turns see-through while someone stands behind it. In the Solar Yard the *Emergency isolation* ring has moved away from the start (lower left, near the broth). Use it, beat the first attackers: the team still comes, and beating it clears the room.
18. **Earlier content unchanged:** an M36b room, a Stage 5 beat and a Medicine Road beat look and play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

## M36d · Hollis Brandt and the reveal (0.36.3)

What's new: Stage 6's boss, Hollis Brandt, in four Lab rooms (Stage 6 itself still cannot be launched): his three phases, the weapon recovery windows, the disarm counter, one grenade, the withdrawal order with *The Line Is Cut* in the middle of the fight (skippable with a recap), his one extraction attempt, the Reversal Chain of *Leverage Reversed*, and his live capture with Deng Hao and the Council officer. A defeat restarts the fight from its start.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-pctoza
git pull origin claude/project-thread-pctoza
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. In the Lab, pick a room (*M36 Lab: Brandt, …*) in the **Arena** list of the *Stage and arenas* panel and press **Restart**; **F1** hides the debug panels for a clean look. The *Brandt (M36d)* lines at the top of the *Stage 6* panel show the chain, the extraction and the restarts.

### Test steps

1. **Version:** the corner shows 0.36.3.
2. **Line-up picture:** open `docs/art/m36d-lineup.png`. Brandt stands at the same height in every sheet (kneeling, crouching and rolling poses are lower on purpose), next to Mountain and the Council officer; the fallen shield looks right beside him. Say if anything looks too big or too small.
3. **Boss bar:** in any Brandt room his portrait sits left of the bar, and a thin yellow Defense bar runs under Resolve.
4. **Control the Perimeter** (*Brandt, Control the Perimeter*): shield push, shield-edge check, rod jab, the two-strike string, the joint-control throw, the warned low sweep, the jumping strike (dodge it, then punish the landing) and the ground restraint (a second player, **Num 4**, can hit him to break it). Each has its own picture. Bring his Health down: at the first tick he stays in Phase 1 until the shield breaks; keep hitting and the shield breaks (shield-break pictures), falls and lies on the floor for the rest of the fight.
5. **Recovery windows** (*Brandt, Reclaim the Assets*): after a few seconds *He goes for the weapon on the floor* appears and a ring marks the compact automatic. Hit him while he crouches: *Recovery stopped: punish now*, and he reels long enough for a combo. Next time let him take it: he aims (a warned line) and fires; when it is empty he tosses it away (*Empty: he tosses it aside*). The second window is the revolver. There is never a third.
6. **Disarm counter:** pick up the tire iron (**J**) and fight him: the warned disarm counter knocks it out of your hands; it lands next to you, never breaks and is yours to pick up again first.
7. **One grenade:** in Reclaim the Assets, keep some distance: he arms and throws one concussion grenade (a circle shows where it goes off). He never throws a second one.
8. **The withdrawal order and the reveal** (*Brandt, Cut the Line*): he pulls out his earpiece (*Withdrawal order*; a firearm he holds drops loose). When nothing is attacking, the fight stops and *The Line Is Cut* plays (three stills and the evidence insert). Press **Skip**: a recap card explains what happened; press *Continue the fight*: the fight goes on exactly where it stopped.
9. **Extraction, completed:** keep hitting him until his Resolve bar is low: *Extraction signal* appears, he makes one more attack, then runs to the yellow gate frame (*Perimeter gate*) and channels there with a red bar. Let it finish: he only raises his guard where he stands (*He holds his ground*); he never leaves and his Resolve does not come back. He tries only once.
10. **Extraction, interrupted, and the Reversal Chain:** restart the room. At *Extraction signal*, Exact Block his next attack (**G** just before it hits) or Counter it (**D**+**G**): *Reversal Chain armed* shows at the top. Run after him and hit him during the channel within 4 seconds: he is staggered (*Extraction stopped*) and the top line says *Reversal Chain set*. Beat him and restrain him: *Leverage Reversed*. If you wait too long after the block, it says *Reversal Chain expired*.
11. **Live capture:** when his Health or Resolve runs out he kneels with his hands raised (*Restrain him*); he does not finish by himself. Stand next to him and press **J**. Deng Hao checks him, Brandt says the order came through procurement (he names nobody), and the officer walks him away. The room ends as cleared.
12. **Defeat restarts from CP7** (*Brandt, the Whole Fight*): let him beat you. The fight starts again from the beginning in Phase 1 with the same food and weapons on the floor, and the panel's *Restarts from CP7* counts up.
13. **Lab buttons:** in a Brandt room press *Arm the chain (test only)*: the panel shows *armed (armed by the Lab: never awarded)*. Press *Restore CP7*: the room starts over and the chain is cleared.
14. ***Leverage Retained*:** in the *Stage 6* panel press *Leverage Retained*: the first picture shows Brandt's portrait beside his line.
15. **Languages:** switch to 简体中文 and Deutsch: the room names, his attacks, the warnings, the recap and the panel lines are translated and nothing is cut off.
16. **Earlier content unchanged:** an M36c room (for example the robot bay) and Luo Jian's room look and play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

### M36d fixes after Guo's first test (2026-12-23)

17. **Courier colour:** open *M36 Lab: The Yard after the Pursuit* and watch the Courier walk in, fight and get beaten (kneeling, then seated). His jacket and trousers stay the same dark tone the whole time.
18. **Brandt never vanishes:** fight *Brandt, the Whole Fight* and land combos until his Stagger bar breaks. He shows his hit pose for the whole stagger, even when it lands during one of his attacks; he no longer flashes and disappears.

## M36e · Stage 6 *The Price of Leverage*, the whole stage (0.36.4)

What's new: Stage 6 can be played from the stage select. *Morning of Renewal*, the civil-protection briefing map, twelve rooms and the courier pursuit with two optional side tasks (*Keep the Current*, *Every Helping Hand*) and seven checkpoints, Hollis Brandt with *The Line Is Cut* in the middle of the fight, his capture, *Leverage Retained* and the Stage 6 results. The five-asset strip on the HUD, the eight achievements, the bridge-and-sun emblem and the *Guardian of the Renewal* title, the two Coming-soon outfit families, four Museum exhibits, three Chronicle entries, the *Infrastructure Defense Operations* Guide card, six Academy lessons, Suspend Stage, and the M36b Lab rooms now fight the real Stage 6 roles.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-vh9737
git pull origin claude/project-thread-vh9737
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` for the game (your profile needs a Stage 5 clear) and `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. A shortcut to any room: in the Lab, pick *Stage 6: The Price of Leverage (full journey)* in the **Arena** list, choose a room in **Start at beat** and press **Restart** (a run from a later room counts as practice).

### Test steps

1. **Version:** the corner shows 0.36.4.
2. **Stage select:** Play → Solo → pick *The Price of Leverage*. The bridge key art (the four heroes at the railing, Tieniu beside them) is the background, there is no "Coming in a later update" note, and **Next** works.
3. ***Morning of Renewal*:** the silent montage plays with its subtitles; **Skip all** jumps to the briefing.
4. **Briefing:** first the briefing map (six zone names, five asset markers, the two side-task markers, Sheng Guo's four priorities). Click or press **Enter**: the briefing panel follows with the loadout, five transcript lines, an **Infrastructure Defense Operations** button (it opens that Guide page; going back does not show the map again) and **Elder's Secrets**. **Next** → **Ready**.
5. **Renewal District:** the run starts with Tang Ruoxi and Yao Bin at work. Upper right: five icons (bridge, microgrid, charging network, robot bay, terminal), each with its name and *Protected*; the *Stage 6 record* panel (cargo, Collateral Care) sits below it, not on top of it.
6. **Bridge (CP1):** *Open the Crossing* (three corridors) and *Hold the Bridge Controls* (three warned attempts: hit the operator in the warning ring). Let one attempt finish: the bridge icon changes to *Functional*. Leaving the bridge takes the *Bridge Response* checkpoint.
7. **Courier pursuit (CP2):** on the bike, win the three Pressure Gates. Escorts you do not stop wait for you in the Solar Yard.
8. **Solar Yard and *Keep the Current*:** *False Maintenance* (three sabotage actions, capture the courier). At the exit the signs read *↑ upper lane: Keep the Current (optional)* and *↓ lower lane*. Take the upper lane, isolate, reroute and balance the microgrid, beat the team: *Microgrid Stabilized* and a Fruit-Energy Gel appears. Restart and walk out of the side task without finishing: a bar *Leaving the side task unfinished: stay at the exit to confirm* fills first.
9. **Concourse (CP3, CP4):** *Break the Hijack* (three override rigs), then *Secure the Freight Spine* (Gunners with finite ammunition; keep the marked cargo sealed). Weapons you pick up keep their rounds into the next room.
10. **Robot bay (CP5) and *Every Helping Hand*:** *Clear the Evacuation Line*; take the upper lane, release the three robots and keep their routes clear: *Technicians and Robots Protected*. Then *Hold the Service Gate* with Tieniu.
11. **Apron (CP6):** *Break the Extraction Line*: keep the three surveillance loads off the truck; the heavy gun can be used here but is never carried into the next room.
12. **Terminal (CP7) and Brandt:** *Preserve the Record*, then Brandt. In Phase 3 *The Line Is Cut* plays while the fight waits (Skip shows the recap). Capture him alive and examine the recovered order: *Leverage Retained* plays with the pictures your record earned (for example *The microgrid stayed stable* only if you finished *Keep the Current*), then the results.
13. **Results:** five grades (Combat Mastery, Infrastructure Protection, Emergency Response, Tactical Discipline, Hero and Team Resilience), the rank, the score (grade points × 1,000), *The five assets* with what happened to each, *Protective duty* (side tasks, cargo, loads, Pressure Gates, bikes, Collateral Care, the line about Tomas, the side-task bonus, *Standard run: ranked*). **Back to the village** works.
14. **Defeat and Continue:** lose to Brandt and continue: the fight restarts from CP7 with the same food and weapons; the results show the rank and say *Continued: ranked*, as on the other stages (Guo 2026-12-23).
15. **Cheats:** start a run with any Elder's Secret: the results say *Cheat-Assisted*; *SAFEPASSAGE* reads *Not Applicable in This Stage*. With *FULLPANTRY*, the bridge has a second Greenhouse Vegetable Wrap, but Brandt's room still has only one Balanced Village Meal.
16. **Rewards:** after an eligible clear, Collection and Records shows the Stage 6 achievements with their gold medallions; an A gives the bridge-and-sun emblem, an S the *Guardian of the Renewal* title.
17. **Village Store:** Wardrobe shows the *Infrastructure Emergency-Response Outfit* and the *Village Renewal Festival Attire* for each of the four heroes as Coming soon, with their pictures.
18. **Museum:** Stage 6 pages show the key art, the briefing and the story pictures, the three cinematics, five music pieces, the heroes' Stage 6 outfits, and *The Abandoned Instrument* with its six fields and the Confirmed / Corroborated / Unresolved lines (no organization is named). *Power in Balance* comes with *Keep the Current*, *Old Helper* with *Every Helping Hand*, *Renewal through Cooperation* with both in one run. The Chronicle adds *The recovery order*, *A larger organization* and *What Tomas took*.
19. **Academy:** *Infrastructure Defense Drill* has four lessons once Stage 6 is open (Priorities under Pressure, Ride, Dismount, Regroup, Finite Arms Discipline, Break the Retrieval Formation); *after the clear* adds Direct the Helper and Capture the Extraction Marshal.
20. **Suspend Stage:** in a solo Stage 6 run open the pause menu: *Suspend Stage* is offered; resuming continues exactly where you left.
21. **Lab rooms on the real roles:** the six M36b rooms (*Bridge Corridors*, solar, concourse, terminal devices, arms, property) now have Hijack Technicians working the channels, a Gunner at the Cargo Breach and Mercenary Strikers instead of the grey training actors.
22. **Languages:** switch to 简体中文 and Deutsch: the room names, objectives, briefing, results, Guide card, Museum texts and lesson names are translated and nothing is cut off.
23. **Earlier content unchanged:** a Stage 5 beat, a Medicine Road beat and the M36d Brandt Lab rooms look and play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

### Re-test after the first findings (Guo 2026-12-23)

Pull the branch again (`git pull origin claude/project-thread-vh9737`, then `pnpm install` and `pnpm dev`).

1. **Get Ready screen:** start Stage 6, then Stages 2 to 5, *Storm over Qinglan*, Reedwater and the Medicine Road up to Get Ready: each shows its own briefing place (Stage 1 still the village path with the elder), and the briefing and Get Ready play that stage's briefing music, not the village music.
2. **Courier pursuit:** let an escort finish his screen: he rides off on his bike instead of standing beside it and sliding. After the last gate your hero stands beside the parked bike picture, not a grey placeholder.
3. **Technicians:** in the robot bay and the concourse, the two technicians waiting for the area to be safe stand still (their standing picture) and walk only once the area is safe.
4. **Brandt's shield:** break his shield before his Health reaches the phase line: he fights on with the baton and never holds a second shield.
5. ***The Line Is Cut*:** the lines are spoken (Settings → voice on); **T** steps, **S** pauses, **Esc** or **Skip** shows the recap, **Continue** goes back to the fight.
6. **The run to the gate:** in Phase 3 his legs move while he runs for the gate.
7. **After the capture:** the officer and Deng Hao walk him out; he faces the way he walks and stays with them.
8. **The recovered order:** once it is examined it is gone from the ground.
9. **Rank after a Continue:** lose to Brandt once, continue and finish: the results show an overall rank and *Continued: ranked*, and Credits are paid. A run with an Elder's Secret still shows "–" with *Cheat-Assisted: story and catalogue only, no rank* under it.
10. **No placeholder flash:** close the dev server, start `pnpm dev` again, open the game and start any stage: after Get Ready the screen goes straight to the dark loading screen (or the stage), never the grey placeholder floor and figures.

## M37a · *The Vanishing Survey* frame (0.37.0)

What's new: the first of four milestones of the third Curated Mission. The mission's record and its Survey Recovery Grade are data with tests; the Hub case page loops the VS-F01 cableway clip over the key art under *The Missing Measure* (the mission itself arrives with M37d, so the case cannot be launched yet); the Lab's *Vanishing Survey* panel plays *Lines That Protect*, *Every Line Restored* with five sample records, the briefing with its drawn labels, the music, fifteen stingers, five ambience beds and 32 new coded sounds; and the Phase A scale check of the eleven anchors.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-huw23e
git pull origin claude/project-thread-huw23e
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` for the game (your profile needs a Stage 6 clear) and `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.37.0.
2. **Case page:** Mission Hub → Curated Missions → *The Vanishing Survey*. The empty cableway at first light loops behind the card with its quiet sound, *The Missing Measure* plays, the heroes line names the four heroes (Lin Lan joins once you have unlocked her), and **Play solo** / **Play co-op** are greyed out with "not installed in this version". With Settings → reduced motion on, the start still shows instead of the clip.
3. **Lab panel:** open the Lab; the *Vanishing Survey stills* panel is in the left column.
4. ***Lines That Protect*:** press *Lines That Protect*. Three pictures (the emptied rack, the manifest table, the route on the map) with Wen Shuyi's two lines; on the third your Lab heroes' portraits and their own lines appear. **T** steps, **Skip** ends it.
5. ***Every Line Restored*:** pick each record in turn and play it: *Clean run* shows I01 and I04 between the van and the sensor pictures; *One Scuffed case* adds the service bench; *One Damaged case, Disturbed market* adds the stall repair; *Both branches* adds the Warning Bench layer, the margin folios and the restored Atlas; *Everything at once* shows all seven. Subtitles are white on a dark band.
6. **Briefing:** press *Briefing*. The depot office shows *Genuine manifest* with the five item names under the five drawn cases (no names overlap), *Route* with Depot, Tram Yard, Market, Incline and Station up the map's river, and the card *Wen Shuyi's priorities* with three lines. Click to close.
7. **Music:** play each cue state (*The Missing Measure* brief, intro, depot; *False Consignment* yard, market; *Above the Old Cable* incline, station; *The Broker's Last Lift* inventory, counter, last cable, final, custody; *Every Line Restored* ending, coda). Loops repeat without a jump; none is louder than the Stage 6 cues.
8. **Stingers:** each of the fifteen buttons plays a short musical accent under 3 s; none sounds like a warning beep.
9. **Ambience:** the five beds (depot hum, tram yard, market murmur, cable wind, empty station) loop quietly; the market murmur has no words.
10. **Coded sounds:** Lab → *Sound effects (300)* → group *Vanishing Survey*: the 32 sounds play; the four warnings (Rough Transfer, Hook drag, crane, safety brake) each sound different.
11. **Line-up picture:** open `docs/art/m37a-lineup.png`. Ivo and the six ring roles stand at Mountain's height (the red line); Mountain with the Tripod, the Pry Bar and inspecting matches his idle (the two lunges are lower on purpose); Mountain standing in the cable car shows from the waist up. Tell me any figure that looks too big or too small before M37b imports their other sheets.
12. **Languages:** switch to 简体中文 and Deutsch and repeat steps 4 and 6: the subtitles, speaker names (温淑仪 for the engineer), briefing labels and panel are translated and nothing is cut off.
13. **Earlier content unchanged:** the Medicine Road and Stage 6 Lab panels and a Stage 6 room look and play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

## M37b · *The Vanishing Survey* evidence and custody (0.37.1)

What's new: every system a survey case, a decoy or a hero's hands go through, proved in six new Combat Lab rooms before the rest of the salvage ring uses them (M37c). Heroes inspect a case, compare its six fields in the Evidence Tray, mark it Genuine or Decoy and fit the recovery tag; the Decoy Carrier lifts cases, carries them to an exit or a new spot, sets them down safely when hit and threatens a warned Rough Transfer; an item that has moved on twice waits in the Terminal Recovery Bay. The Surveyor's Tripod and the Salvage Pry Bar, four provisions, and the tool and inspection poses for all eleven hero looks.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-zh9q36
git pull origin claude/project-thread-zh9q36
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

In the Lab pick each room in the **Arena** list (they are at the end, named *M37 Lab: …*); **Restart** replays a room. Hold **Interact** means keep the Interact key (J by default) pressed. Press `Num 4` (or Start on a second pad) to add a second hero for the co-op checks.

### Test steps

1. **Version:** the corner shows 0.37.1.
2. ***Depot Exercise*:** walk to the first case (the reference copy, labelled *Reference copy (practice)*). The prompt says *Hold Interact: inspect*. Hold it: Mountain crouches, works the latch and compares a card, a bar fills, and *Inspected: compare the six fields* appears. The **Evidence Tray** (top right) lists Silhouette, Seal, Handles, Latches, Band marking and Partial serial, each in words with *✓ matches* or *✗ differs*.
3. **Mark choice:** right after the inspection a box *Mark this case* shows *◀ ● Genuine* and *Decoy ✕ ▶*. Press left, then Interact: Mountain holds out his open palm and the case reads *● Verified Genuine*. Inspect and mark the second case (the decoy): at least one field says *differs*; mark it Decoy and it reads *✕ Verified Decoy*. Walk to the blue crate or the grey tin and press Interact: *Not a survey case*.
4. **Pause and resume:** in ***Read the Cases*** start inspecting a case and let go halfway: *Inspection paused (progress kept)*, a small bar stays over the case. Hold again: it finishes from where it stopped. In the Mark box press Guard: the box closes and nothing is marked; Interact beside the case opens it again.
5. **Seven cases:** in *Read the Cases* inspect every case and compare the fields; mark Sensors A, B and C Genuine and the four decoys Decoy (a wrong mark says *Marked wrongly* and stays). On a verified genuine case the prompt becomes *Hold Interact: recovery tag*; hold it (Mountain presses the strap closed) and a tag appears on the case with *Recovery Tagged*. Defeat the two recruits: *Handed to Council custody*.
6. ***Stop the Carrier*:** stand back near the left. The Decoy Carrier walks to Sensor A, crouches and lifts it (*Lifting a case* with a bar), then carries it (*Carrying a case away*, *▼ Unknown case* over it) and sets it down at a new spot (*The case was moved within the room*). Later it carries it to the right edge and it is gone (*The case moved on to the next interception*). Restart and hit the carrier while it carries: it drops the case at a fixed spot (*Case set down safely*) and does not pick it up again for a few seconds. While carrying, the carrier never attacks.
7. ***Rough Transfer*:** let the carrier reach the right end with a case: it stops, *Rough Transfer: stop it now!* flashes with a bar. Hit it before the bar fills and the case is set down. If the bar fills: *Rough Transfer done* and, once the case is verified, the Tray shows it *Scuffed*. Inspect a case first and verify it, then let it be carried: the marker reads the item's name instead of *Unknown case*.
8. ***The Terminal Recovery Bay*:** Sensor A sits inside the green cage (*Terminal Recovery Bay*). The carrier never takes it out. Sensor C stands in a slot and may still be carried.
9. ***Surveyor's Tripod and Salvage Pry Bar*:** pick up the tripod (Interact on it): Mountain holds it braced and walks with it level in both hands; Attack, a direction plus Attack, a low attack, a jump attack and a running attack each show a tripod pose; the light shutter at the right gives way to a tripod hit. Drop it (throw), pick up the pry bar: guard with it (Guard while holding), its attacks show bar poses, and one hit opens the ring tool crate. Walk over the bun, the tea, the seed bar and the lunchbox: each is eaten and restores as described in the Lab's item list.
10. **All eleven looks:** repeat step 9 (tripod and pry bar walk, one attack each) and step 2 (inspect) with River, Wind, Fire, Lin Lan, young Sheng Guo and Liang Zhen, and with Settings → outfit on Stage 3 and on base clothes for the four founders. Every pose shows the right clothes and the hero is the same size as when standing.
11. **Co-op:** add the second hero in *Read the Cases*. Both start Inspect on the same case: the second hears *Your partner is working this case*. In *Stop the Carrier* two carriers may work at once (one solo).
12. **Line-up picture:** open `docs/art/m37b-lineup.png`. Each look with its tripod, tripod walk, pry bar, pry bar walk and inspection pose stands at its idle's height; the Decoy Carrier with each sheet; every case, decoy, the worn cases, the tag, the Bay and the tools beside Mountain. Tell me any picture that looks too big or too small.
13. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2 and 3: prompts, the Mark box, the Tray's fields and values and the call-outs are translated and nothing is cut off.
14. **Earlier content unchanged:** a Stage 6 Lab room and the *Vanishing Survey stills* panel play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

### Re-test after Guo's findings (2026-12-23)

Pull the branch again (`git pull origin claude/project-thread-zh9q36`, then `pnpm install` and `pnpm dev`).

1. **Recovery Bay is solid:** in ***The Terminal Recovery Bay*** walk into the green cage from the front, the sides and behind: Mountain stops at it. Standing in front of it he still reaches Sensor A inside (*Hold Interact: inspect*).
2. **Same case in her hands:** in ***Stop the Carrier*** watch the Decoy Carrier lift Sensor A: the case vanishes from the floor and the very same case (same colour, latches and plate) is in her hands while she lifts, carries and sets it down. In ***Rough Transfer*** check the same with the long Archive case and the decoys.
3. **Weapon and food sizes:** in ***Surveyor's Tripod and Salvage Pry Bar*** the tripod on the ground is about as long as in Mountain's hands, the pry bar on the ground is about as long as when he holds it, and the bun, tea, seed bar and lunchbox are hand-sized.
4. **Evidence Tray:** inspect a case: every line of the Tray sits inside its dark panel, also while Mountain walks and the camera moves.

### Re-test after Guo's second findings (2026-12-23)

1. **Case drops where she is hit:** in ***Stop the Carrier*** hit the Decoy Carrier while she carries a case: the case lands at her feet, where she was hit (not back where she picked it up).
2. **Walks forwards:** while she walks to a case and while she carries it, she faces the way she walks.
3. **Never vanishes:** watch her until both cases have left the room and she stands still: she stays visible standing (before, only her name was left).
4. **No Escape Network list:** the *Escape Network* list (Relay, Winch, Motorbike) no longer shows in the M37 rooms; the Evidence Tray is uncovered.

## M37c · *The Vanishing Survey* salvage ring, machinery and Ivo Serrin (0.37.2)

What's new: the rest of the salvage ring, its machines and its leader, proved in nineteen new Combat Lab rooms before the mission uses them (M37d). Five roles beside the Decoy Carrier (Salvage Brawler, Hook Runner, Equipment Guard, Case Rigger, Manifest Forger), each with warned jobs you can stop; the five formations and the active caps; shutters, the cable car, the jib crane, the market terraces with Pan Yue and Property Care; and Ivo Serrin's four phases with the Tablet case, the Pry Bar, the lift and his custody.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-er22xa
git pull origin claude/project-thread-er22xa
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

In the Lab pick each room in the **Arena** list (the new ones follow the M37b rooms, named *M37 Lab: …*); **Restart** replays a room; **F1** hides the Lab panels. Hold **Interact** means keep the Interact key (J by default) pressed. Press `Num 4` (or Start on a second pad) to add a second hero for the co-op checks.

### Test steps

1. **Version:** the corner shows 0.37.2.
2. ***Salvage Brawler*:** he fights with his forearm, a low shoulder charge, a lifting throw and a stamp, and never touches a case. Bring his Resolve to zero: he raises his hands, then sits in group custody.
3. ***Hook Runner*:** he walks to a case, *Hook drag: stop it now!* flashes over him with a bar, and he hooks and pulls the case along (*The case was dragged along*). Restart and hit him during the bar: *Stopped*, the case stays. Later he walks to the shutter lever: *Closing the shutter: stop it!*; if the bar fills, the shutter comes down (*The shutter came down*). Stand at the lever or beside the shutter: *Hold Interact: work the control* opens it again. A shutter never closes on anybody standing in it.
4. ***Equipment Guard*:** he blocks with his case-lid panel (high and low guard pictures). Break it with a throw, from behind or with an Exact Block: his panel is dropped and he fights with his forearms.
5. ***Case Rigger*:** he clips a harness to a case (*Clipping a harness: stop it!*, a bar); if it fills he hauls the case on the rope towards the exit. Hit him while he clips: *Stopped*.
6. ***Manifest Forger*:** she fits a false sleeve over an Unknown decoy (*Fitting a false sleeve: stop it!*). If it finishes (*A false sleeve covers the case*), stand at the case: *Hold Interact: peel the false sleeve* removes it (*False sleeve peeled off*).
7. ***Rigger and Forger*:** the two never work at the same time; after one job there is a short pause before the next.
8. **The five formations** (*False Escort*, *Hooked Route*, *Decoy Split*, *Rigged Transfer*, *Counterfeit Screen*): each plays as its name says. Switch Difficulty to Extreme: in *Rigged Transfer* a Case Rigger replaces a Brawler; on Ultimate *Counterfeit Screen* also has a Forger. Solo only one warned job runs at a time; with a second hero two may run, never on the same case.
9. ***The Cable Car*:** a Decoy Carrier takes Sensor C to the green cable car: *Loading the cable car*, then *Departure warning: stop the loading!* with chevrons on the cable. Hit him while he loads: the case is not loaded. Let it finish: the car moves right with the case (*The cable car is moving*) and stops at the far station. Stand on the car platform: Mountain rides with it, behind its front panel.
10. ***The Jib Crane*:** stand at the orange control: *Hold Interact: work the control*, and a faint ring shows where the load will land. Hold it: the crane swings, a flashing amber ring and *Load coming down: clear the ring!* appear, then the load lands and staggers enemies in the ring. Mountain standing in the ring is never hurt. *Loads left* counts down from 3.
11. ***Clear the Terraces*:** three market groups stand at their stalls. Once the fight starts and a group's area is free of enemies, they walk away (*The terrace is moving to safety*) with Pan Yue guiding them; *Terrace cleared* when they are gone. An enemy in the area keeps them waiting; a Brawler blocking a route (*Blocking the route: drive them off!*) makes them stop (*The people stopped: clear the route*).
12. ***Property Care*:** knocking crates and stall items over writes *Property damaged: noted in the ledger* once per stall cluster.
13. ***Ivo, Reinforced Inventory*:** Ivo fights with the Tablet case (pushes, low push, overhead drop, edge turn, grab and throw, jumping press) and guards with it. Break its Guard (throws, flanks, Exact Block): he staggers, sets the case in its cradle (*The Tablet case is safe in its cradle*), draws the Pry Bar and Phase 2 begins.
14. ***Ivo, Appraiser's Counter*:** he counters close attacks with the Pry Bar and once uses a warned disarm that knocks Mountain's weapon to the floor. If you knock his Pry Bar away he fights unarmed (palm, collar grab, low kick, shoulder check) and walks to pick up only a Pry Bar.
15. ***Ivo, The Last Cable*:** at low Health he goes for the lift: *Ivo is going for the lift!*, an amber cage outline, and he works the gate lever, steps on the platform and puts a foot in the cage. Hit him before the cage: *Stopped him at the lift* and he staggers. Let him reach the cage: the safety brake holds (*Safety brake on*) and he walks back. Either way *Final Appraisal* follows.
16. ***Ivo, the Whole Fight*:** all four phases in one go; bring his Resolve to zero: he kneels, Deng Hao assesses him, the Tablet is checked, and the officer leads him off (*Ivo Serrin is in custody*). Repeat with a second hero (co-op).
17. **Line-up picture:** open `docs/art/m37c-lineup.png`. Each role with its sheets, Ivo with all fourteen, Pan Yue and the six market people, the cable car's states, the crane and the lift stand beside Mountain at their idle's height. Tell me any picture that looks too big or too small.
18. **Languages:** switch to 简体中文 and Deutsch and repeat steps 3 and 10: the warnings, prompts and call-outs are translated and nothing is cut off.
19. **Earlier content unchanged:** an M37b room (*Stop the Carrier*) and a Stage 6 Lab room play as before.

Write down anything that does not match a step, any picture that is wrong or the wrong size, and any label that reads wrong.

### Re-test after Guo's findings (2026-12-24)

Pull the branch again (`git pull origin claude/project-thread-er22xa`, then `pnpm install` and `pnpm dev`).

1. **Hook Runner pull:** in ***Hook Runner*** he walks to the far side of Sensor B, crouches and hooks it (*Hook drag: stop it now!*), then walks backwards pulling the case along on his hook until it is past the post (*The case was dragged along*). Hit him while he pulls: the case stays where it is. At the shutter lever he now pulls the lever (no reaching up).
2. **Case Rigger haul:** in ***Case Rigger*** once he has clipped the case, it slides on the floor behind him on his rope while he walks to the exit. Hit him: it stays where it is. Each Rigger clips only one case per room (by design: one harness opportunity), then he fights.
3. **Equipment Guard without her panel:** in ***Equipment Guard*** break the panel: from then on she stands with her forearms up, walks and runs with only the mallet, and attacks without the panel.
4. **Market people:** in ***Clear the Terraces*** every person and Pan Yue faces the way they walk, left or right.
5. **Ivo's case:** in ***Ivo, Reinforced Inventory*** break the case's Guard (the small bar under his Health): Phase 2 starts at once, even with most of his Health left. He no longer attacks with a broken case.
6. **Ivo's pry bar attacks:** in Phase 2 each bar attack shows its swing for longer (from the middle of the wind-up), so the hit matches what you see.
7. **Ivo's size:** beat him: kneeling and in custody he is the same size as before.
8. **Evidence Tray:** in every Ivo room the Tray sits below Ivo's Health bar.

### Re-test after Guo's second findings (2026-12-24)

1. **Grabbed without the panel:** in ***Equipment Guard*** break her panel, then grab her and hit her: she stays without the panel (forearms up) while grabbed and hit.
2. **Everywhere in M37:** the fixes are part of each enemy, not of a room: check the Hook Runner's pull in ***Hooked Route***, the Rigger's rope haul in ***Rigged Transfer*** (Extreme), and the Equipment Guard without her panel in ***False Escort***.

### Re-test: broken shields everywhere (2026-12-24)

1. **Retrieval Shield (Stage 6):** in the Lab room ***M36 Lab: Retrieval Shield***, break her panel; then hit her, grab her, let her walk, guard and attack: the panel never comes back (fists up, rod strike, her run without the panel).
2. **Brandt, Ivo and the Equipment Guard** keep their earlier fixes (no shield, case or panel after the break).
3. **Wagon Guard (Stage 5), new art:** in the Lab room ***M32 Trial: Wagon Guard***, break his shield (the small bar under his Health). From then on he never shows the shield again: he stands holding his pole, walks and flees with only the pole, blocks with the pole, and attacks without the shield (the shield bash becomes a two-handed shove with the pole). Hit him, grab him, knock him down and let him get up: no shield in any of these. With the shield still intact, everything looks as before. (Kneeling to surrender still uses his old picture, with the shield lying on the ground beside him.)
4. **Toll Enforcer (Reedwater), new art:** in the Lab room ***M33 Trial: Toll Enforcer***, break his board shield (the small bar under his Health). From then on he never shows the shield again: he stands with the baton and a raised fist, walks and flees with only the baton, blocks with the baton raised in both hands, and attacks without the shield (an overhead crack, a palm shove instead of the shield shove, a shoulder bash and a low swing), returning to his ready pose after each attack. When he blocks the market stalls (*intimidate*), he holds his palm out instead of the shield. Hit him, grab him, knock him down and let him get up: no shield in any of these, and he wears one orange armband throughout. With the shield still intact, everything looks as before.

## M37d · *The Vanishing Survey* mission (0.37.3)

What's new: *The Vanishing Survey* is playable from the Mission Hub (Curated, after Stage 6). It runs from the Depot exercise through the Yard, the Market, the Incline and the Station to Ivo Serrin at the last lift, with the two optional branches (*The Warning Bench* and *Routes in the Margin*), the Survey Recovery Grade, the Survey Report, eight achievements, the Survey Triangle emblem, the Survey Line Patrol fact and the Keeper of the Safe Routes title, four Museum exhibits, the *Survey Recovery Operations* Guide chapter and the *Survey Recovery Drill* in the Academy. Your M37 test-round findings are part of it: a wrong Genuine or Decoy mark adds 45 seconds and loses *No False Trail*, each lift step Ivo completes lowers the grade, and the Hook Runner, Case Rigger and Equipment Guard fixes hold in every room.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-qe107x
git pull origin claude/project-thread-qe107x
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). The mission needs Stage 6 completed on your profile; for a quick look without that, open `http://localhost:5173/?hublab=stage6` (a temporary Lab profile with Stages 1–6 done). Hold **Interact** means keep the Interact key (J by default) pressed. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.37.3.
2. **Hub:** Missions → Curated → *The Vanishing Survey* is open (after Stage 6) and its page loops the key art. **Play solo** is enabled now.
3. **Opening:** *Lines That Protect* plays (the emptied rack, the manifest table, the route traced with your hero's line). Skip works.
4. **Depot-office briefing:** the manifest board shows the five item names, the map the five link names and Wen Shuyi's three priorities, in your language. Click or press confirm: the briefing panel follows with five lines, the objective and a **Survey Recovery Operations** button that opens the new Guide chapter.
5. **HUD:** in the Depot a strip top right shows Cases (0 of 5 tagged), Condition, Terraces and Last lift. It updates as you play.
6. **Depot exercise:** inspect the reference copy, the decoy and the crate (hold Interact, then choose Genuine or Decoy). The exit opens only once all three are verified. This room's time is not counted.
7. **Wrong mark:** in *The False Consignment* mark a decoy Genuine on purpose. The results later show the wrong mark with +45 s, and *No False Trail* is not earned.
8. **Carriers and exits:** a carrier runs for the room exit with a case; hit him and it drops. A room's exit stays closed while a case is still carried or loose; carry a case on (it waits in the next room) or tag it.
9. **Shutter Transfer:** the shutter sits on the upper service lane only and never traps enemies behind it; its lever reopens it.
10. **The Warning Bench** (optional, after the Yard): tag the calibration plates, the housing and the notes. Leaving early is allowed; nothing on the main route needs it.
11. **Clear the Terraces:** clear all three groups before the ring blocks their route; Pan Yue guides them; the Terraces counter goes to 3 of 3.
12. **Incline:** the cable car's departure warning, the crane's warned landing ring, *Counterweight Crossing*. **Routes in the Margin** (optional) secures three folios.
13. **Station:** *The Sorting Hall* and *Seal the Lift*: every non-Tablet case goes to Council Custody before Ivo.
14. **Ivo:** his four phases. In *The Last Cable* each lift step he completes raises the Last lift counter (escape steps) and lowers the grade; stop him before the cage for *The Last Lift Stopped*. Bring him into custody and tag the Tablet case.
15. **Ending:** *Every Line Restored* plays with the inserts your run earned (branches, Intact cases).
16. **Survey Report:** the results show the five grade categories (Survey Item Integrity, Custody and Recovery, Civilian and Property Care, Mastery, Efficiency), each case's custody and condition with its causes, the decoys and wrong marks, the terraces, the three property ledgers, escape pressure, Ivo's custody, both branches, the active time without branch time, and Highlights.
17. **Rewards:** first clear unlocks the Hazard Atlas in the Museum (Collection, Stage 6 page); each branch its exhibit; both branches in one run *Regional Hazard Atlas Restoration*. Records shows the new achievements with their icons; an A grants the Survey Triangle emblem.
18. **Cheats:** with any Elder's Secret on, the run is Cheat-Assisted: no grade, Credits, achievements or rewards, but the Museum record still opens. In the Guide's Secrets, STEADYRIDE and SAFEPASSAGE show *Not Applicable* for this mission.
19. **Continue:** use a continue after a defeat: the run restarts at its last anchor, and the results say *Continued* with no grade.
20. **Academy:** the Academy shows the *Survey Recovery Drill* with five lessons (Read the Case, Stop the Carrier, Protect the Condition, Clear the Market, Work the Cableway); after a clear, *Break the Broker's Escape* opens. No Credits.
21. **Pause:** the pause menu's Guide opens on *Survey Recovery Operations*. Suspend Stage is offered in a solo run.
22. **Co-op:** play with a second hero on the same PC (Num 4 or Start on a second pad): both can inspect, mark, carry and tag; the results add a Team work section.
23. **Languages:** switch to 简体中文 and Deutsch: the briefing labels, HUD strip, Survey Report, Guide chapter, Academy lessons and achievement names are translated and nothing is cut off.
24. **Earlier content unchanged:** an M37c Lab room and a Stage 6 run start as before.

Write down anything that does not match a step, and any label that reads wrong.

### M37d re-test after your findings (same branch)

Fixed: (1) the Get Ready screen now shows the depot office and the briefing music is the Survey's own, not Stage 1's. A new test fails the build if any stage is missing its own Get Ready picture or briefing music (lessons AP4 and AP5). (2) In the Depot the exit waits until both cases are marked, and the left case in your screenshot was only inspected. The GO arrow no longer shows while the exit is closed, and at the closed exit the hero is told what is still missing. The crate now uses its art (the blue produce crate on a shelf), and the status strip moved to the left, under the hero panel, so it no longer covers the Evidence Tray.

```powershell
cd C:\AI\Claude\FightForPeace
git checkout claude/project-thread-qe107x
git pull origin claude/project-thread-qe107x
pnpm install
pnpm dev
```

1. Start *The Vanishing Survey* (Chinese is fine). The **Get Ready** screen shows the depot office with the map, not the elder. The music on the briefing and Get Ready screens is the Survey's, not the village title music.
2. In the Depot, the status strip (Cases, Condition, Terraces, Last lift) sits on the left under your hero panel and does not overlap the Evidence Tray.
3. The crate right of the cases is the blue produce crate on a wooden shelf, not a plain blue box. Interact beside it: "Not a survey case".
4. Inspect the left case (hold Interact) but leave the mark panel with Guard. Walk to the right edge: no GO arrow, and an orange line says "Mark every case first: Interact, then Left = genuine or Right = decoy, then Interact". The hero cannot leave.
5. Go back, press Interact at the left case, press Left (Genuine), press Interact. Do the same at the right case and press Right (Decoy). The GO arrow appears and the hero walks on into *The False Consignment*.
6. Carry on with steps 7 onwards of the M37d list above.

### M37d second re-test (same branch)

Fixed: (1) the branch objects in *The Warning Bench* and *Routes in the Margin* are drawn from their approved art and named in your language (the grey box was a placeholder and "m25.case.margin-folios" a missing name). (2) River's third chain hit, Open Channel Kick, was drawn about 15 % too large; a check of every hero's attack pictures found Fire's Hammer Cross too, now fixed. (3) A continued run is graded, paid and recorded again; only cheats and a party change remove the rank, as on Stage 6. (4) A collected branch object leaves the floor, and the evidence after Ivo is taken when you collect it (the Stage 6 fix covered Stage 6 only). Lessons AP6–AP8.

```powershell
cd C:\AI\Claude\FightForPeace
git checkout claude/project-thread-qe107x
git pull origin claude/project-thread-qe107x
pnpm install
pnpm dev
```

1. In *The Warning Bench* the calibration plate, the round reference housing and the bundle of notes lie on the floor with their names (Chinese: 退役校准板, 基准外壳, 工程师笔记). Collect one: it disappears.
2. In *Routes in the Margin* the three tied folios lie on the floor named 边注图页. Collect them: they disappear.
3. With River, land three Attack hits in a row on an enemy: her size stays the same on the third hit (the kick). With Fire, his Hammer Cross keeps his size too.
4. After Ivo, collect the evidence: it leaves the floor.
5. Finish a run with at least one continue: the Survey Report shows an overall rank and says "已续关：已评级并记录。".

## M38a · *The Road Between* frame (0.38.0)

What's new: the frame of the third Chronicle. Kael, Soren and Chen Yue exist as playable-hero data (names, moves, placeholder balance) but stay hidden from every picker until their sheets arrive in M38b. The Chronicle page in the Mission Hub loops the Lantern Pass at dawn over the key art under *The First Contract*, and still cannot be launched (M38d). The Lab's new *Road Between* panel plays both still sequences, the tea-stall briefing, the *Three Paths, One Road* music, twelve stingers and three ambience beds; 22 new coded sounds form the *Road Between* sound group. The Hub's Chinese title is now 行路之间. The nine Part A anchor sheets are imported for the scale check.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-esg6ge
git pull origin claude/project-thread-esg6ge
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` for the game and `http://localhost:5173/?lab` for the Lab. For the Chronicle page without a Stage 6 clear, open `http://localhost:5173/?hublab=stage6`. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.38.0.
2. **Chronicle page:** Mission Hub → Chronicles → *The Road Between*. The empty Lantern Pass at dawn loops behind the card with its quiet wind, *The First Contract* plays, the heroes line reads "Fixed participants: Kael Rell, Soren Beck, Chen Yue", and **Play solo** / **Play co-op** are greyed out with "not installed in this version". With Settings → reduced motion on, the start still shows instead of the clip. In 简体中文 the title reads 行路之间.
3. **No founder in any picker yet:** the Lab's hero list, the story hero select and the Academy still show only the earlier heroes (the founders arrive in M38b).
4. **Lab panel:** open the Lab; the *Road Between stills* panel is in the left column under *Vanishing Survey stills*.
5. ***The First Contract*:** press it. Four pictures (the room above the tea house, Ma Lihua's request, the caravan at dawn, the "fee" at the bend); on the second, Kael's portrait (his playable look, not the Stage 4 enemy portrait) lights while he answers Ma Lihua. **T** steps, **Skip** ends it.
6. ***Nothing Taken, Nothing Owed*:** pick each record in turn and play it: *Clean run* and *A lost crate, route disturbed* show I01, I04 and I05 between the refused envelope and the evening walk; *A scuffed crate* adds the retied crate (I02); *The Returned Fees* adds the fees returned (I03); *Everything at once* shows all five. Subtitles are white on a dark band.
7. **Briefing:** press *Briefing*. The tea-stall table shows 1 · Caravan Camp, 2 · Meltwater Gorge and 3 · Lantern Pass beside the three tokens on the dashed route, the card *The five seed crates* (Seed Crate 1 to 4 and The Cracked Crate) and the card *The Watch's three rules*. Click to close.
8. **Music, stingers, ambience:** play each cue state (*The First Contract* brief, intro, camp; *Over the Old Pass* gorge, shelter; *Ren Qiao · The Pass Keeper's Toll* toll, no-guide, custody; *Nothing Taken, Nothing Owed* ending, coda). Loops repeat without a jump, and toll → no-guide meets in the same key. Each of the twelve stinger buttons is a short accent under 3 s, none like a warning beep. The three beds (camp murmur, meltwater, pass wind) loop quietly; the camp murmur has no words.
9. **Coded sounds:** Lab → *Sound effects (322)* → group *Road Between*: the 22 sounds play; the five warnings (crate snatched, truck struck, rockfall, Ren Qiao's guard about to break, the whistle call) each sound different, and the whistle call is clearly a sound effect, not music.
10. **Line-up picture:** open `docs/art/m38a-lineup.png`. Each founder stands at the same height as their Stage 4 enemy self beside them (Kael 315, Soren 312, Chen Yue 296 px); Ren Qiao is a little taller than Mountain; the four racket roles stand at Mountain's height (the red line). The truck is 2.4 adults long, which puts its cab roof at about 1.3 adults (a real light truck); tell me if you want it smaller (2.0 adults long puts the roof just above Mountain's head) or any figure resized before M38b imports their other sheets.
11. **Languages:** switch to 简体中文 and Deutsch and repeat steps 5 to 7: the subtitles, speaker names (马丽华, 姚顺, 任峭), briefing labels and panel are translated and nothing is cut off.
12. **Earlier content unchanged:** the Vanishing Survey Lab panel, a Vanishing Survey run and the Kael Matchup lesson in the Academy look and play as before.

## M38b · The three Wayfarer kits (0.38.1)

What's new: Kael, Soren and Chen Yue are playable in the Combat Lab with all their pictures (101 each: every move, every weapon with its walk, horse and motorbike, the select picture and expressions). Kael is the pressure grappler (short reach, hard punches, weaker in the air), Soren the long-range kicker (longest reach, weaker up close), Chen Yue the thrower and protector (strongest throws, a fast covering Rescue Step, *Steady Hands* holds her line and puts the crowd down; nothing heals). Two founders together use their own team attack, **Wayfarer Strike**; with any other partner, Confluence Strike. Outside the Lab they stay hidden until the Chronicle unlocks them (M38d).

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-yblz94
git pull origin claude/project-thread-yblz94
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.38.1.
2. **Line-up picture:** open `docs/art/m38b-lineup.png`. In each row the founder's idle, walk, run, guard, staff, hiking staff, pry bar, cargo carry and restraint stand at one height (the red line is the idle top). Chen Yue's carries and weapon walks were drawn a little larger than her idle and are now scaled to it. Tell me any picture that still looks bigger or smaller.
3. **Lab hero list:** press **F2**: *Player 1 hero* now lists kael, soren and chen-yue. Pick **kael**, press **F2** to close, then pick an arena in the right panel (for example Stage 1, Medium) and **Start**.
4. **Kael's kit:** press **F5** for the move list (it names *The Chosen Road*, *Wayfarer Strike* and *Confluence Strike*; F5 closes it). Try the three-hit chain (**T T T**: Measured Jab, Pressure Cross, Body Hook), forward + T, back + T, up + T, hold T, the air moves, the low and ground moves, the dash attack, guard, exact counter, grab (**J**) and both throws, and the three Specials (**U**, forward + U, back + U: Body Counter catches into Counter Takedown). Kael stays the same size in every move and never turns into a placeholder.
5. **The Ultimate:** in **F2** tick *Infinite attack meter*, close F2, then **H**: *The Chosen Road*. Repeat steps 3 to 5 with **soren** (*Clear Road Ahead* reaches far ahead; his kicks hit from further away than Kael's punches) and **chen-yue** (*Steady Hands*: she is not knocked out of it while it starts; her throws hit hardest; forward + U *Rescue Step* closes in quickly).
6. **Weapons:** open the browser console (**F12** → Console) and type, one at a time: `__ffp.giveItem(0,'hiking-staff')`, then the same with `'service-lance'`, `'six-round-sidearm'`, `'wood-axe'`, `'quarry-hammer'`, `'road-baton'`, `'salvage-pry-bar'`, `'restraint-baton'`, `'mooring-hook'`. Each time the founder holds the weapon in their own hands, walks with it (**A/D**, the legs alternate) and swings it with **T**, at the same size as when idle. **F10** names what they hold.
7. **Horse and motorbike:** in the arena panel pick *Horse Test Track*, then *Broken-Road Test Track*: each founder rides with their own pictures; try **T**, **U**, **H** (with a full meter), duck and lean. Nothing hovers or slides.
8. **Team attacks:** press **Num 4** on the split keyboard (or Start on a second gamepad) to join Player 2; in F2 set Player 2 to another founder. Stagger a dummy and press **B** with both: **Wayfarer Strike**. Set Player 2 to Mountain (or any other hero) and repeat: Confluence Strike.
9. **HUD portrait:** outside the Lab panels the top-left portrait shows the founder's playable portrait (Kael with his rust scarf), not the Stage 4 enemy portrait.
10. **Still hidden elsewhere:** the story hero select, Academy Free Practice and the Mission Hub pickers do not offer the founders yet.
11. **Earlier heroes unchanged:** Mountain, River, Wind, Fire and Lin Lan play and look as before; Lin's team attack with a founder is Confluence Strike.
12. **Your findings of 2026-12-27 (fixed):** (a) In the line-up, Chen Yue now stands at about 87 % of Mountain, and her run is no taller than her idle. (b) Give each founder the handwheel, staff, axe, baton and any other weapon (step 6): there is no white border around them any more, on foot, on the horse or on the motorbike. (c) While holding the handwheel, **T** shoves with the wheel (drawn back, pushed out). **J** still throws it, and Specials and the Ultimate keep their own pictures. (d) The hero-select pictures `apps/game/public/art/shell/select-kael.webp`, `select-soren.webp` and `select-chen-yue.webp` are clean full-body renders in the same format as Mountain's. The story hero select shows them from M38d.

## Fix · White borders on the M37, Stage 6 and Medicine Road environment (after 0.38.1)

What's new: no new feature, and the version stays 0.38.1. The light rim left where the white background was cut away is gone from 75 environment pictures. That is 15 props and machines of *The Vanishing Survey* (market stairs, yard railing, tools, crane, lift, cart, cases, depot crates, provisions, breakables, branch, cableway), plus 13 Stage 6 props, the 4 Stage 6 vehicles and the mid and foreground layers of the nine Stage 6 areas, plus 8 *Medicine Road* props, its bikes and clinic truck, and the mid and foreground layers of its eight areas. The rim pixels now take the colour of the picture just inside them. No outline, size or position changed. The Vanishing Survey's backdrop layers (and its foreground occluders) had no rim and are unchanged. Some pictures are left as they were on purpose: the effects sheets, the Stage 6 service road's pampas grass, the Medicine Road turnout's pale grass in front, and the Medicine Road food (its steam).

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-aoac9k
git pull origin claude/project-thread-aoac9k
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. **F1** hides the debug panels for a clean look.

### Test steps

1. **Vanishing Survey props:** in the Lab, pick *The Vanishing Survey (full journey)* in the **Arena** list. If it is not listed, open `http://localhost:5173/?hublab=stage6` and start the mission from Missions → Curated. In the Depot, the Market (the stone stairs), the Yard (the yellow railing), the bench with the loose tools, the Lift (the cage) and the crane rooms, look at the edges of the props and machines. You should see no white or light outline against the floor, only the dark drawn outline.
2. **Vanishing Survey backdrops unchanged:** the posts, shelves, railings and plants in front of the fight look exactly as before.
3. **Stage 6 backdrops:** pick *Stage 6: The Price of Leverage (full journey)* and use **Start at beat** to visit the bridge, the concourse (the yellow railing in front and the silver railing behind), the district (the bike racks), the solar yard (the fence), the perimeter (the chain-link fence), the robot bay, the terminal and the apron. The railings, fences and racks have no white rim. The silver railing behind the concourse now looks a little greyer, because its white rim is gone.
4. **Stage 6 props and vehicles:** the cargo pallets, food, breakables, throwables, logistics and terminal props, the bikes and the four carts and vehicles have no white rim. White objects (the white charging posts, the white cart body, the white boxes) are still white.
5. **Medicine Road:** pick *The Medicine Road (full journey)* in the **Arena** list. If it is not listed, open `http://localhost:5173/?hublab=stage6` and start it from Missions → Curated. In the yard (the chain-link fence and the barriers), the footpath (the log rails), the switchbacks, the tunnel, the viaduct, the clinic and the beacon, the fences, rails, barriers, cases, the bikes and the clinic truck have no white rim.
6. **Unchanged on purpose:** the Stage 6 service road's pampas grass, the Medicine Road turnout's pale grass in front, the steaming bowls, and sparks, dust and flashes, all look as before.
7. **Your finding of 2026-12-27 (fixed):** tell me any prop, machine or backdrop in *The Vanishing Survey*, Stage 6 or *The Medicine Road* that still shows a light border, with the room name.

## M38c · The racket, Ren Qiao and the caravan in the Combat Lab (0.38.2)

What's new: twelve *M38 Lab* rooms for the third Chronicle's road. The four racket roles fight in them: the **Pass Tout** shoves travellers, the **Staff Guide** fights with a hiking staff, the **Crate Lifter** snatches seed crates and the **Whistle Spotter** calls for help. Each one surrenders into group custody. **Ren Qiao** fights in two phases: *Toll of the Staff* with her staff, where breaking her guard makes the warned disarm, then *No Guide Left* bare-handed. After her restraint, Chen Yue checks her and the Reedwater Council officer takes her. The **cooperative truck** drives the road with its own condition pictures. It carries five seed crates (your hero carries them on the cargo poses), and four traveller groups walk with it. You can clear the rocks and repair the truck, and the room has the four new provisions. A panel at the upper right keeps *The Road Between* record. The full Chronicle comes in M38d.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-5klaxz
git pull origin claude/project-thread-5klaxz
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. **F1** hides the debug panels for a clean look. Pick each room in the Lab's **Arena** list (they all start with *M38 Lab:*) and press **Start** or **Restart**. Interact is your Grab key (**J**).

### Test steps

1. **Version:** the corner shows 0.38.2.
2. **Line-up picture:** open `docs/art/m38c-lineup.png`. Ren Qiao, the four roles, the travellers, the truck and the props stand at the M38a scale next to Mountain. Tell me any picture that looks too big or too small, or has a light border.
3. **Pass Tout** (*M38 Lab: Pass Tout*): he walks to the travellers beside the truck. A red marker and *Shove at the travellers: stop it!* show above him before he shoves. Hit him during the warning: *Stopped*. Let him finish: one group stumbles (*A traveller group stumbled (nobody hurt)*), and the panel shows that group as *stumbled*. The other groups move to shelter behind the truck. Beat him down: he surrenders and is counted *In custody*.
4. **Staff Guide** (*M38 Lab: Staff Guide*): she fights with her hiking staff (thrust, sweep, rising strike) and, after a warning, pries at the truck (stop her, or the panel's *Truck* line drops to *Worn*). Knock her down: the staff falls on the road and any hero can pick it up (**J**). If you leave it there she takes it back; without it she only shoves.
5. **Crate Lifter** (*M38 Lab: Crate Lifter*): he works the crate rack on the truck (*Seed Crate · Ready* bar), then runs off with a crate. He holds it on his carry pictures, and the panel shows *Snatched*. Hit him before the edge: he sets the crate down safely (*On the road*). Pick it up (**J**), walk it back to the truck ring and press **J**: *On the truck* again. In *M38 Lab: A Snatched Crate Recovered*, let him reach the edge once: the crate is put down at the recovery spot, now *Scuffed*. If a scuffed crate gets away again, it is *Lost*.
6. **Carrying a crate:** your hero carries the seed crate on the cargo carry and cargo walk, with the green-covered crate drawn over the case. You only walk. Press **J** away from the truck to set it down. Try Mountain, Lin Lan and Chen Yue: each carries it on their own pictures.
7. **Whistle Spotter** (*M38 Lab: Whistle Spotter*): he raises the whistle with *Whistle call: stop it before help comes!* above him. Hit him during the call: *Stopped*, and nobody comes. Let it finish: *The whistle brought a Pass Tout*, and one Pass Tout walks in (two in co-op). He calls only once, and only one call runs at a time.
8. **The Racket** (*M38 Lab: The Racket*): all four roles together. Each one does its own job (shove, staff, crates, whistle) and each surrenders. The panel counts *In custody* and *Fled*.
9. **Ren Qiao, Toll of the Staff** (*M38 Lab: Ren Qiao, Toll of the Staff*): she holds the Pass Keeper's Staff (the boss bar names it), and the *Gear* bar is her staff guard. Hit her from the front until the guard breaks: *Her staff guard broke: she is jarred*. A moment later she lets the staff fall behind her (*The staff is down, out of reach*). You cannot pick it up. The panel says *Disarmed at the warned break*. Her whistle brings one helper, and a Pass Tout supports her.
10. **Ren Qiao, No Guide Left** (*M38 Lab: Ren Qiao, No Guide Left*): she fights bare-handed (shove, trip, collar grab). Bring her down: she sits for the restraint. **Chen Yue** walks in and kneels for the check, then the Council officer leads Ren Qiao away: *Ren Qiao is in custody*. Then play *M38 Lab: Ren Qiao* (both phases) once more and beat her so hard in phase 1 that she drops to phase 2 before her guard breaks: the panel says *Disarmed by force*.
11. **Chen Yue as a player:** in **F2** set Player 1 to **chen-yue** and repeat step 10. The Chen Yue actor stays away, because you are playing her.
12. **Truck repaired and escorted** (*M38 Lab: The Truck Repaired and Escorted*): the truck drives from stop to stop with the four traveller groups walking behind it. At the rocks it stops (*Stopped: road not clear*). Hold **J** in the *Clear the road* ring: the rocks go (their pictures change), and the truck drives on. When a Pass Tout hits the truck it becomes *Worn*, then *Damaged* with its damaged picture. Only then does the repair ring appear: hold **J** there and the truck is *Worn* again. Bring the truck to the last stop: *The truck reached the depot*, and the crates on it are *Delivered*. Walk far ahead without the travellers: a group that falls far behind is *left behind*.
13. **Provisions:** in the escort room, walk over the barley cake, ginger-jujube tea, walnut brittle and caravan rice parcel. Each one is taken by walking over it and shows its own picture.
14. **Custody solo and co-op** (*M38 Lab: Racket Custody*, then *(Co-op)* with Player 2 joined on **Num 4**): beaten roles surrender together, sit, and are handed over as a group.
15. **Languages:** in Deutsch and 简体中文, the room names, role names, Ren Qiao's phases, the warnings, the call-outs and the record panel are translated.
16. **Earlier content unchanged:** a Medicine Road convoy room (*M34 Lab*) and the founders from M38b play as before.

Write down any picture with a light border or at the wrong size, any warning you could not stop, and any record line that looks wrong.

## Fix · M38c review: backdrops, sounds, Ren Qiao, the crate and double-tap running (after 0.38.2)

What's new: no new feature, and the version stays 0.38.2. These are fixes for your M38c findings of 2026-12-27. Every *M38 Lab* room now stands on one of the six *Road Between* places (Caravan Camp, Meltwater Gorge, Old Arch Bridge, Cache Hut, Lantern Pass Shelter, Pass Gate), and the record panel sits on a dark card. The Crate Lifter faces the way he runs on every run. The whistle call has its sound, and so do the crate snatch, set-down, pickup and loading, the truck hit and repair, the staff landing and custody. Ren Qiao's dropped staff lies at the length it has in her hands. After the disarm she reels back empty-handed when hit, and she kneels at her own size. The seed crate's rope handles are cut out whole, and the light patch at the truck's headlight is gone. Finally, a double tap away from an enemy who is beaten, seated, surrendering or fleeing is a dash (held, a run) and no longer a backstep that turns the hero round.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/m38c-review-fixes-179838193418704
git pull origin claude/m38c-review-fixes-179838193418704
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Backdrops:** open each *M38 Lab* room. Pass Tout, Staff Guide and *The Truck Repaired and Escorted* are in the Meltwater Gorge. Crate Lifter and *A Snatched Crate Recovered* are in the Caravan Camp. Whistle Spotter is at the Lantern Pass Shelter and *The Racket* at the Old Arch Bridge. The three Ren Qiao rooms are at the Pass Gate, and the two custody rooms at the Cache Hut. The record panel at the upper right stays readable on its dark card.
2. **Crate Lifter** (*M38 Lab: Crate Lifter*): let him snatch a crate, walk back and snatch again. He faces the edge he runs to every time, never the hero behind him.
3. **Sounds** (*M38 Lab: Whistle Spotter*): the whistle sounds as he starts the call, once per call. In the crate rooms the snatch, the set-down, your pickup and the loading each have a sound. So do the truck being struck and repaired in the escort room.
4. **Ren Qiao's staff** (*M38 Lab: Ren Qiao, Toll of the Staff*): break her guard. The staff lands behind her at about her own height in length, not longer. Hit her afterwards: she reels back with empty hands, and no staff appears in her hands.
5. **Ren Qiao kneeling** (*M38 Lab: Ren Qiao, No Guide Left*): bring her down. Kneeling with hands up, then for the restraint, she is clearly smaller than Mountain standing, with her head and body the same size as when she stands.
6. **The crate and the truck:** the seed crate's two rope handles are open loops with no grey inside, on the truck, on the road and in your hands. The truck's headlight has no light square beside it.
7. **Double tap and hold:** in *M38 Lab: Pass Tout*, beat the Pass Tout so he sits in custody. Then stand to his right facing right, double-tap **D** and hold it: the hero dashes and runs right without turning left. Do the same next to a Lab dummy that is still standing: double-tapping away from it and letting go is still the backstep dodge (facing the dummy).

## M38d · The Road Between Chronicle (0.38.3)

What's new: the third Chronicle is playable from the Mission Hub once Stage 6 is complete. Solo you pick one of **Kael, Soren and Chen Yue**, in co-op two different ones. *The First Contract* opens it, then the tea-stall briefing. You escort the cooperative truck with its five seed crates and four traveller groups over three links (Caravan Camp, Meltwater Gorge, Lantern Pass) through six encounters, the optional *The Returned Fees* at the Cache Hut, and Ren Qiao at the Pass Gate. *Nothing Taken, Nothing Owed* and the **Caravan Report** with the Wayfarer Escort Grade close it. The clear unlocks the three founders elsewhere and opens *Remix: The Road Between*.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-h9lwhi
git pull origin claude/project-thread-h9lwhi
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. To reach the Chronicle without replaying the story, open `http://localhost:5173/?hublab=stage6` (a test profile with Stage 6 complete).

### Test steps

1. **Version:** the corner shows 0.38.3.
2. **The Hub:** in the Mission Hub, *Chronicles* shows *The Road Between* open, with the moving pass behind the key art. Before Stage 6 is complete it is locked.
3. **Who plays:** press **Play solo**. The hero picker offers only Kael, Soren and Chen Yue. In co-op each player picks a different one.
4. **Opening:** *The First Contract* plays; the request picture shows your founder's portrait and line. Then the tea-stall map with the three links, the five crates and the three rules. Click it: Ma Lihua's five briefing lines, then the panel with the objective, the **Wayfarer Watch** button (opens the Guide card) and **Next**. Get Ready shows the tea-stall table, not Stage 1.
5. **The Fee at Dawn (Caravan Camp):** the camp backdrop, the truck with the crates and the four traveller groups. The record panel at the upper right lists the truck, the five crates, the travellers and conduct. Beaten racket members surrender and are counted *In custody*.
6. **Room exits:** try to leave while a crate is off the truck, while rocks block the road, or before the truck reaches its stop: the GO arrow waits, and at the exit a line says what still holds it.
7. **Scattered Crates and the gorge:** stop a Crate Lifter, pick up the crate (**J**), carry it to the truck ring and press **J**. In *Rockfall Detour* hold **J** in the *Clear the road* ring. In *The Old Arch Bridge* the bridge stands behind the road.
8. **The branch:** after the bridge, take the upper half of the exit to the Cache Hut (*The Returned Fees*), open the chest and finish the room; it leads to *Shelter Ambush*. The lower half skips it.
9. **Lantern Pass:** at *Hold the Lantern Post* the truck reaches the waystation: *The truck reached the depot*, crates on it are *Delivered*.
10. **Ren Qiao at the Pass Gate:** break her staff guard for the warned disarm, then *No Guide Left*, restraint, Chen Yue's check (not shown if you play Chen Yue) and the officer's handoff. The music changes with her phase and her custody.
11. **Ending and results:** *Nothing Taken, Nothing Owed* with the inserts your run earned (a scuffed crate, the returned fees), then the **Caravan Report**: the grade categories (Caravan, Travellers, Conduct, Efficiency), each crate, each group, custody, the disarm, the route and the Cache Hut, branch points, Highlights.
12. **Unlocks:** after the clear, Free Practice and the Remix offer Kael, Soren and Chen Yue; *Remix: The Road Between* is open; Curated Missions offer Soren and Chen Yue, but not Kael.
13. **Rewards and records:** the first A grants the Three Paths emblem, the first S the title *Keeper of the Open Road*. Records shows the four achievements with their medallions. The Museum (Stage 6 page) has the first logbook, Ren Qiao's staff, the fee pouches (after the branch), both chapters and two score entries; the Stage 4 road-guardian token shows its new commentary.
14. **Academy and Store:** *Kael's Chosen Road* opens in the Academy after the clear (played as Kael). The Store's wardrobe shows Kael's *Road Guard* and *Chosen Road* as Coming soon with their pictures.
15. **Suspend:** pause in a quiet moment and choose *Suspend Stage*; resume from the village: the run continues where it was.
16. **Co-op and Wi-Fi:** play with two founders; on two PCs, if the partner drops, *Continue alone* marks the run Party Changed (no grade).
17. **Languages:** in Deutsch and 简体中文 the briefing, the exit lines, the Caravan Report, the Guide card, achievements and Museum texts are translated.

Write down any room where the bot-free run got stuck, any exit line that stayed after the reason was gone, and any record line that looks wrong.

### M38d re-test: the travellers' walk (Guo 2026-12-27)

1. In *The Fee at Dawn* (or *M38 Lab: The Truck Repaired and Escorted*), let the truck drive: the four traveller groups walk behind it with moving legs, without flashing between walking and standing pictures.
2. When the truck stops at a stop or at the rocks, the groups stop with it and stand after a moment.
3. Start *The Road Between* solo as Søren. Halfway, let Player 2 join with Numpad 4: Player 2 gets Kael or Chen Yue, never a second Søren. The same holds for any stage with a fixed hero list.
4. Museum → Music: *The First Contract*, *The Old Pass*, *The Pass Keeper* and *Nothing Taken* show their names (no `museum.music…` keys), and the two Road Between films play from Museum → Cinema.

## Fix · Stage 5 playtest: item pictures, the relay ride, Rovan's weapons and the ghost wagon (after 0.38.3)

What's new: no new feature, and the version stays 0.38.3. These are fixes for your Stage 5 findings 1 to 5 of 2026-12-27. All twelve Stage 5 evidence and reserve items now show their pictures instead of grey boxes (Su Yan's receipts, the concealed weapons, Brann Holt's testimony, grain, seed, medicine, the annex ledgers, the tools, the trade strongbox, Qiao Lan's mallet, the warning catch and the route records). A disturbed item shows its damaged picture (toppled sacks, scorched ledger, cut rope), and the sealed receipts lie on their cloth with the seal. After the relay ride the hero keeps the Stage 5 outfit and stands beside a saddled horse instead of a grey bike. Rovan no longer shows a weapon that has left his hands: without the hook pole he guards with the saber, without the saber he fights and runs with empty hands. The carriage you could walk through was the reserve wagon from *The Reserve Wagon Passage*, whose picture was never removed when the run moved on. It is gone from every later room, and so are other leftover props.

Still to come: Rovan's empty-handed run is a stand-in (he steps between two empty-handed poses) until the new picture is made. The Codex prompt is `art/prompts/codex_rovan_withdraw_empty.md` in the project files. The game uses the picture as soon as it is imported as `rovan-withdraw-empty.webp`.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-x7w5k8
git pull origin claude/project-thread-x7w5k8
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?stage=5&difficulty=easy&beat=1` to start Stage 5 at a beat (change the last number: 1 is *The Ledger Annex*, 15 is *The Road-Cutter Stopped*). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Ledger Annex** (`beat=1`): Su Yan's receipts are a bundle tied with red string on a crate, not a grey box. Collect them (hold **J**) and seal them: they lie on a cloth beside a wax seal.
2. **False Colours Fall** (`beat=3`): the concealed weapons show the merchant wagon with its opened hidden panel, and Brann Holt's testimony is a sealed paper on a stool.
3. **Grain, Seed and Medicine** (`beat=6`): grain is a stack of sacks, seed a stack of sacks and baskets, medicine a tagged crate. If a raider spoils one, it shows its toppled picture.
4. **The Ledger Holds** (`beat=7`): the annex ledgers are a closed book; once disturbed, the scorched one.
5. **Buckets against Torches** (`beat=8`): the tools are a rack with a staff and an axe, the trade strongbox is a pile of bales with an iron-bound box.
6. **The Warning Endures** (`beat=13`): Qiao Lan's mallet and the original warning catch (a pulley with its rope) show their pictures. The names and states stand above each picture, not over it.
7. **Relay ride outfit and horse:** play the Stage 5 Remix as Mountain from the menu. Ride to the end of *The Reserve Relay Ride*. When the record panel shows, Mountain wears the same dark jacket and boots as in the rooms before, and stands beside a saddled horse, with no grey bike.
8. **Rovan without the hook pole** (`beat=12`, *Storehouse Interception*): knock the hook pole out of his hands. While you hit him and while he guards, he holds only the saber, never the pole.
9. **Rovan without the saber:** in his second phase, knock the saber away. He guards and fights with empty hands. When he withdraws, the saber lies on the road and he runs off with empty hands (two poses for now, see above).
10. **No ghost wagon:** play from *The Reserve Wagon Passage* (`beat=9`) through to *The Road-Cutter Stopped*. The reserve wagon with its horses appears only in the Wagon Passage and the Broken Wagon only in *Storehouse Interception*. In Rovan's last stand there is no wagon in front of the evidence box, and nothing you can walk through.
11. **Earlier stages:** a Stage 4 room (`?stage=4&difficulty=easy&beat=1`) and a Stage 3 room still show their evidence pictures as before.

Write down any item that still shows a grey box, any picture at a wrong size, and any moment where Rovan shows a weapon he no longer holds.

## Fix · Stage 5 retest: the convoy guard's size, Liang Zhen collecting, Rovan's run, coat and seated size (after 0.38.3)

What's new: no new feature, and the version stays 0.38.3. These are fixes for your Stage 5 retest findings of 2026-12-27. The convoy guard (护车守卫) is now about as tall as Liang Zhen and keeps one size whether he stands, walks, guards, attacks or is hit (his standing picture was drawn about 11 % larger than his others, and all of them were small). Liang Zhen no longer grows while he collects an item (that picture was drawn about 13 % larger than his idle). Rovan now always faces the way he runs. He keeps his coat on throughout, before he withdraws and in his Last Stand (the torn-shirt picture was the only one without the coat, so it is no longer used and no new picture is needed). In the Last Stand he walks empty-handed instead of with the hook pole, he is no longer too big when kneeling and seated after his capture, and Sheng Guo's hook pole swing no longer shows a coil of rope on the hook. When he runs off without his saber he now uses the new Codex run sheet (second version, trousers one colour in every pose): a full six-pose run with the sack and the records satchel, and no weapon.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-x7w5k8
git pull origin claude/project-thread-x7w5k8
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?stage=5&difficulty=easy&beat=12` (*Storehouse Interception*). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`.

### Test steps

1. **Guard size:** play as Liang Zhen. Walk right until the False Merchant and the convoy guard (护车守卫) arrive. Standing next to Liang Zhen, the guard's head is at about the same height as Liang Zhen's.
2. **Guard stays one size:** watch the guard stand, walk, raise his shield, strike with the staff and take a hit. He never jumps in size between these.
3. **Liang Zhen collecting:** after the fight, collect an item (hold **J** next to it). Liang Zhen bends and stands with the item at his normal size, never taller than when he stands idle.
4. **Rovan keeps his coat:** fight Rovan until he withdraws. During the pause before he runs he keeps his brown road coat (pointing with the saber, or in a fist guard if the saber is gone). The torn shirt never appears in this room.
5. **Rovan faces the way he runs:** when he runs off, he faces the direction he is running, left or right. Without the saber he runs with the new six-pose run (sack in one hand, satchel on his side, no weapon), with dark trousers in every step.
6. **Last Stand in his coat, empty-handed** (`beat=15`, *The Road-Cutter Stopped*): Rovan keeps his brown coat the whole fight, standing, walking, fighting and when hit (the torn-shirt picture is no longer used, because every Last Stand fighting picture shows the coat). When he walks, he uses the empty-handed run, never the hook pole or the saber.
7. **Rovan seated after his capture** (`beat=15`): when he kneels and sits bound, he is clearly smaller than when standing: seated, his head is at about the height of Sheng Guo's chest, not his shoulders.
8. **Sheng Guo's hook pole** (`beat=12`): pick up the Wagon Hook Pole as Sheng Guo and attack with it (light, heavy, low and air). The hook head never has a coil of rope on it; rope appears only at the two grips.

Write down any character that still changes size between poses, and any runner who faces backwards.

## Fix · Mounted riders crash into a hero who stays in their lane, and the rider rebalance (after 0.38.3)

What's new: no new feature, and the version stays 0.38.3 (rules `m38d-rider`; the name M38e stays free for the planned milestone). Your finding of 2026-12-27: when a mounted enemy reached the edge of an encounter and turned, a hero who kept attacking it was pushed ahead of the horse or bike for the whole ride and never got hit. Now a pass runs down every hero standing in its marked lane, also one who is touching the mount or attacking it at the edge. The lane warning still shows first, and **guarding (facing the mount), jumping or stepping out of the lane** still avoids the hit. Because a hero can no longer ride along and hit the rider all the way across, the riders' Stability is about a quarter lower (Mounted Raiders 130 → 100, Bike Pursuers 120 → 90, Bike Interceptors 110 → 80, Bike Harriers 100 → 75, Nadia Sorel 150 → 115) and the mounted bosses' about 15 % lower (Rovan Kest 260 → 220, Cassian Rook 200 → 170, Luo Jian 180 → 150). The way to unseat a rider is now to strike it while it rests at the edge, then leave the lane when the warning comes.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-g5rnmi
git pull origin claude/project-thread-g5rnmi
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Your case, Stage 5** (`http://localhost:5173/?stage=5&difficulty=easy&beat=10`, *Riders at the Platforms*): walk up to a mounted raider resting at the left or right edge and keep attacking it. When its lane warning shows and it rides off, stay where you are and keep attacking. The horse now hits you once (you take damage and are knocked back) instead of carrying you along untouched.
2. **The warning still saves you:** in the same room, when the warning shows, either step up or down out of the marked lane, or hold **Guard** facing the horse, or jump as it arrives. Each of the three avoids the hit (with Guard you take only a guard push).
3. **Rovan mounted** (`beat=12`, *Storehouse Interception*): stand in his lane next to him at the edge and attack as he sets off. He runs you down. Unseat him by striking him while he rests and stepping out of the lane at each warning; it should take noticeably fewer rests than before.
4. **Stage 3 Mounted Raiders** (`http://localhost:5173/?stage=3&difficulty=medium&beat=14`, *The Outer Fence*): the same rule. The raider still turns at the timber in its lane, and striking it while it rests there or at the edge unseats it.
5. **Stage 4 Bike Pursuers** (`http://localhost:5173/?stage=4&difficulty=medium&beat=9`, *Riders on the Broken Road*): a bike's pass hits you if you stand in its lane, also when you are touching it.
6. **Reedwater bikes** (`http://localhost:5173/?stage=reedwater&difficulty=medium&beat=10`, *Bike Captain* with Nadia Sorel, then `beat=12`, *Secured Ferry Deck* with Cassian): Nadia's and Cassian's passes run you down in their lane; both can still be unseated.
7. **Medicine Road** (`http://localhost:5173/?stage=medicineroad&difficulty=medium&beat=4`, *Harrier Run*): the Bike Harriers' braking feint still stops short of you (no hit while it stands), and a lane change still leans first. Luo Jian (`beat=12`, *The Roadmaster Stopped*) can still be redirected into a road barrier.
8. **Crash sound** (Guo 2026-12-27, follow-up): in step 1, when the horse runs you down you hear hooves, a heavy thud and a body fall. In step 5 a bike hit sounds like a short engine snarl, a thud with a metal clank and the fall. A pass you guard plays only the guard sound, no crash. Both sounds are in the Lab's sound list (*enemies* group): `sfx.raider.run-down` and `sfx.raider.bike-hit`.
9. **Feel of the fights:** play one rider room per stage on Medium. Write down any rider fight that now feels too long, too short or unfair, with the stage, room and difficulty.

## M39a · Stage 7 frame (0.39.0)

What's new: the frame of Stage 7 *The Hidden Ledger*. After a Stage 6 clear the stage select offers Stage 7 with the Meridian Forum at grey dawn looping behind it under *Converging Testimony*; it says "Coming in a later update", cannot be launched yet (M39e) and previews its briefing. The Lab's new *Stage 7* panel plays both still sequences (*Converging Testimony* and *The Name behind the Ledger* with the record's inserts), the Forward Office briefing, the *Lines behind the Ledger* music, twelve stingers and five ambience beds; 26 new coded sounds form the *Stage 7* sound group. The stage's record and its 100-point grade exist as tested data. The ten Part A anchor sheets are imported for the scale check.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-8y0x8j
git pull origin claude/project-thread-8y0x8j
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. For the stage select with Stage 6 cleared without touching your saves, open `http://localhost:5173/?hublab=stage6`, go back to the main menu, then **Play → Solo**. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.39.0.
2. **Stage select:** with Stage 6 cleared, pick *The Hidden Ledger* in the stage list. The Forum's empty colonnade in the rain loops behind the panel and *Converging Testimony* plays quietly. The panel says "Coming in a later update" and **Next** is greyed out. With Settings → reduced motion on, the still shows instead of the clip. Before a Stage 6 clear it shows as locked, with a hint naming *The Price of Leverage*.
3. **Briefing preview:** press **Preview the briefing**. The Forward Office table at grey dawn shows the card *The route* (the six places from the Forward Office to the Forum Branch Archive), the three records over the three grey crates by their neutral names (*Acquisition Ledger*, *Operations Register*, *Strategy Memorandum*) and the card *Sheng Guo's priorities* (four lines). Nothing names the Compact or any leader. Click to close.
4. **Lab panel:** open the Lab; the *Stage 7 stills* panel is in the left column under *Road Between stills*.
5. ***Converging Testimony*:** press it. Four pictures in about 30 seconds (records locked in an empty office at night, freight diverted in the rain, Tomas arriving unarmed at the Council checkpoint, the Wayfarer Watch taking witness calls). On the fourth your Lab hero's portrait lights with their line (Mountain, River, Wind, Fire or Kael; with another hero, Kael speaks). **T** steps, **Skip** ends it.
6. ***The Name behind the Ledger*:** pick each record in turn and play it. *Clean run* shows I01 (the three keys), I02 (all three preserved) and I04 (every voice safe) after the proof secured; *A reconstructed record, a disrupted group* shows I01 and I03; *Essential Core, emergency exit, one purge step* shows the sealed archive (I08) right after Silas in custody, then I01, I03 and I05; *Both branches* adds I06 and I07 to the clean run; *Everything at once* shows I08, I01, I03, I05, I06 and I07. The end shows Tomas's statement, Kael's own road, Xu Lian's notice and preparing for what comes next, with the elder's portrait and your hero's on the last.
7. **Music, stingers, ambience:** play each cue state (*Converging Testimony* title, intro, office; *Locked Offices* locked-offices, freight-under-seal; *The Public Face* public-face, three-keys; *The Name behind the Ledger* ending, coda). Loops repeat without a jump. Each of the twelve stinger buttons is a short accent under 3 s, none like a warning beep. The five beds (rain on glass, office hum, freight hall, Forum concourse, archive) loop quietly; the concourse murmur has no words.
8. **Coded sounds:** Lab → *Sound effects (350)* → group *Stage 7*: the 26 sounds play; the five warnings (record being erased, witness route control, emitter lane, purge step, Wenshou suppressed) each sound different.
9. **Line-up picture:** open `docs/art/m39a-lineup.png`. Silas is a little taller than Mountain (314 px); the six cleanup-crew roles stand at Mountain's height (the red line); the courier and Mountain on the cargo bike sit at the height of Mountain on his Stage 6 bike; Wenshou is about one adult long with its lamp top just above the blue hip line. Tell me if any figure should be resized before M39b imports their other sheets.
10. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 3, 5 and 6: the stage reads 隐秘账簿 / *Das verborgene Hauptbuch*, and the subtitles, briefing labels and panel are translated and nothing is cut off.
11. **Earlier content unchanged:** Stage 6 and *The Road Between* still launch from their menus as before.

## M39b · Stage 7 evidence, witnesses and Wenshou (0.39.1)

What's new: the systems of Stage 7 *The Hidden Ledger*, playable in nine new Lab rooms (`M39 Lab: …` in the Lab's arena list), each on its own Stage 7 backdrop. The three records are searched, reviewed (an untimed safe review that compares everything for you), stabilized and secured by holds; the Archive Suppressor's marked erasure lowers a record's integrity unless you stop it in time, and at Essential Core a completed erasure sends the room back to its checkpoint instead. The witness groups walk to the Council once you authorize their route, and the Witness Grabber can force the alternate route or the emergency exit. Wenshou, the Council robot, brings one effect per room (Mobile Cover, Objective Interference or Reserve Delay); a crew member in its path sends it back once, and the Technology Disabler can jam an active effect. Protected property counts against its ledger once per cluster; cleanup partitions, consoles and crates break in three steps and may drop one throwable piece. The Control Baton and four new provisions lie on the floor; Tomas hands over his annex at the Forward Office. The crew are drawn as Pressed Recruits for now (their own sheets come with M39c).

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-ylhtxm
git pull origin claude/project-thread-ylhtxm
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab and pick each room under **Stage and arenas → Arena**. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

Keys (keyboard player 1): move **W A S D**, Interact is the Grab key **J** (tap or hold), Guard **G**.

### Test steps

1. **Version:** the corner shows 0.39.1.
2. **Backdrops:** every `M39 Lab` room stands on a Stage 7 place (consultancy corridor, executive suite, archive, library, freight dispatch floor, unloading bay, Forum concourse, Forward Office), not on a Stage 1 courtyard. The heroes wear their Stage 3 outfit.
3. ***The Acquisition Ledger*:** walk to the filing cabinet in the middle. "Interact: search" shows above your hero; hold **J** about one second: the record panel (upper right) reads *Acquisition Ledger: Identified · Preserved*. Tap **J**: the *Safe review* card opens with five rows (Record ID, Timestamps, Signatures, Routing, Custody), each "✓ matches the annex". Wait as long as you like: nothing times out and no crew member starts an erasure while the card is open. Tap **J** once: the card closes and *Stabilizing* fills on its own (no need to hold), and the record reads *Stabilized*; **G** during the fill stops it. Hold **J** again to secure it (*Secured*, a confirm sound).
4. **Warned erasure:** restart the room and only search the record, then step away. After a few seconds an Archive Suppressor walks to the cabinet, a red ring and "Erasing NN%" show over him and a warning sound plays. Hit him before 100 %: "Stopped in time", the record stays *Identified · Preserved*. Let the next one finish: the record drops to *Reconstructed*.
5. ***The Three Records*:** the Operations Register starts *Identified*, the Strategy Memorandum *Stabilized · Reconstructed*. Each can be worked from its own state (review, then secure). A secured record is never erased.
6. ***Essential Core Restores the Checkpoint*:** stand back and let the Suppressor finish: "Essential Core held: back to the checkpoint" shows, your hero is back at the start, the record is back as it was and *Checkpoint restored: 1* appears in the panel.
7. ***The Erasure Specialist (Extreme)*:** set Difficulty to Extreme and restart: while a Suppressor erases, the Erasure Specialist joins with "Speeding up the erasure" and the percentage climbs twice as fast. On Hard or lower she never speeds an erasure up.
8. ***Protected Transfer*:** clear or avoid the Witness Grabbers, then hold **J** at the lever panel beside the sheltering consultancy staff: the group walks its green dotted route to the right and reads *Safe*; the panel shows *Council Safe · Protected*. A standing crew member near the group stops it until you deal with him. Restart and let a Grabber work the lever panel ("Cutting the route NN%"): the route turns amber (*Disrupted*); a second completed tamper turns it red (*Emergency Extracted*, the group leaves left, more slowly).
9. ***Alternate Route and Emergency Exit*:** authorize all three groups: the consultancy staff walk the first route, the freight workers the alternate, the Forum staff the emergency exit; the panel ends with *Protected*, *Disrupted* and *Emergency Extracted*.
10. ***Wenshou*:** walk right to the blue ellipse on the floor (Wenshou is parked further left) and tap **J**: the card *Wenshou: one effect for this room* opens; **A**/**D** pick, **J** sends. *Mobile Cover*: Wenshou rolls to its point and unfolds its panel; enemies stop against it; after about ten seconds it folds and rolls home (*Used*). *Objective Interference* (restart): while a Suppressor erases, Wenshou's arm holds the lever and "Held by Wenshou" replaces his percentage until the effect ends, then he carries on. *Reserve Delay* (restart): knock out the first wave; the second wave comes about ten seconds later than usual. Restart and walk an enemy into Wenshou's path: it pulls back (*Pulled back, one more try*), cools down a few seconds, and the second disruption uses it up. The Technology Disabler walks up to an active effect with "Jamming Wenshou NN%"; if he finishes, Wenshou reads *Suppressed*.
11. ***Property, Pickups and Provisions*:** hit the filing cabinet, the control pedestal and the catalogue desk: each property line in the panel counts once (*Disturbed (1)*). Hit the partition panel, the console and the two-shelf trolley: they show Intact, then cracked, then broken pieces lower down; the partition and the trolley drop one throwable piece; the property lines do not change. Pick up the Control Baton (a road baton with a slate grip), the Compact Sidearm, the Compact Automatic and the Concussion Device with **J**; walk over the rice bowl, the pale-blue drink, the cocoa-nut bar and the meal box to eat them.
12. ***Tomas's Handover*:** walk toward Tomas at the counter: he offers the annex case, then bends to sign, then walks out to the right; the label under his name follows each step.
13. **Line-up picture:** open `docs/art/m39b-lineup.png`: the seven witnesses, Kong Rui and Tomas stand at Mountain's height (Xie Huiyin a little shorter), Wenshou's drive, actions and states are one size, the cargo bike, courier bike, freight cart, lift and van keep one scale, the breakable objects show Intact, Damaged and Broken, and the food and the baton read clearly. Tell me if anything should be resized.
14. **Languages:** switch to 简体中文 and Deutsch and repeat steps 3, 8 and 10: the hold labels, the review card, the Wenshou card, the warnings and the record panel are translated and nothing is cut off; no text names the Compact or any of its leaders.
15. **Earlier content unchanged:** the M38 Lab rooms, *The Road Between* and Stage 6 play as before.

#### Playtest fixes (Guo, 2026-12-28)

16. **See-through foreground:** with Settings → Quality at High, walk behind a pillar, plant or shelf in the front layer of any `M39 Lab` room: the front layer fades so the hero stays visible, and comes back once the hero steps out.
17. **Review and stabilize:** in *The Three Records*, beside the Operations Register (yellow ring) tap **J** to open *Safe review*, then tap **J** again: the green bar fills by itself; one more hold of **J** secures it (green ring). Same for the Acquisition Ledger and the Strategy Memorandum.
18. **Wenshou is solid:** in the *Wenshou* room walk into Wenshou from either side: your hero stops against him instead of walking through.
19. **Control Baton:** in *Property, Pickups and Provisions* the baton on the floor is as long as a forearm, not a hero. Pick it up with **J** and press **T**: your hero swings the baton and the hits land; its low and jumping attacks swing it too.

#### Playtest fixes, round 2 (Guo, 2026-12-28)

20. **Solid records:** in *The Acquisition Ledger* and *The Three Records* walk into each record (cabinet, terminal, folio stand) from left, right and front: your hero stops against it and "Interact: search / review / secure" still shows, so **J** still works from there.
21. **Who takes the annex:** in *Tomas's Handover* a *Council custody officer* with a tablet stands facing Tomas at the counter. Walk toward them: Tomas holds the annex out to the officer, signs, and the officer walks him out to the right at his side (documented custody, no restraints).

## M39c · Stage 7 corridor, crew and Forum (0.39.2)

What's new: the Stage 7 cargo bike corridor *Intercept the Cleanup Convoy* and the cleanup crew on their own pictures, in the Lab. All fourteen looks ride the Council cargo bike; three Pressure Gates (Break the Screen, Clear the Barrier, Stop the Credential Transfer) can each be won from the saddle or on foot at a marked control, and the number won decides how prepared the Exchange is. The crew (Archive Suppressor, Witness Grabber, Shield Escort, Technology Disabler, Erasure Specialist, Counter-Intelligence Captain, Credential Courier) have their own sheets and attacks; at most 4/5/6/6/6 of them act at once solo (6/7/8/8/8 in co-op) and the rest wait. Forum security and Kong Rui are never targets; they follow the Council's order. Pallet lifts, freight carts and barriers move on fixed cycles and never hurt anyone. Six new Lab rooms.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-dyxvyu
git pull origin claude/project-thread-dyxvyu
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab and pick each room or the corridor under **Stage and arenas → Arena**. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

Keys (keyboard player 1): move **W A S D**, Interact is the Grab key **J** (tap or hold), Guard **G**. On the bike: **W**/**S** steer, **D** faster, **A** slower, **T** the mounted attack.

### Test steps

1. **Version:** the corner shows 0.39.2.
2. **The corridor:** pick *Intercept the Cleanup Convoy*. Your hero rides the Council cargo bike (white rack, front basket) in the Stage 3 outfit and pedals; the Credential courier rides his violet bike a little ahead. Steering shows the swerve picture, **A** the hard brake.
3. **Break the Screen:** at the first gate a Shield Escort stands behind his raised panel on one lane. Steer into his lane and press **T** as you reach him: the panel is pushed aside, "Pressure Gates won: 1 of 3" shows at the top.
4. **Clear the Barrier:** at the second gate a cleanup barricade stands on a lane; hit it with **T** from the saddle: it falls apart and the count goes to 2. The line under it changes to "The Exchange gets one barrier".
5. **Stop the Credential Transfer:** at the third gate the courier slows and holds his case out ("Handing the case over: stop it"); reach him with **T**: he startles, the count reads 3 and "The Exchange is denied its opening". He still rides on to the finish, marked *The Exchange*.
6. **Missed gates:** restart and ride past every gate without attacking: the count stays 0 and the line reads "The Exchange is reinforced". The ride still ends normally.
7. **Step off and the on-foot path:** restart, hold **A** and **J** together: after a moment your hero steps off safely (the step-off picture) and goes on foot. Walk to the blue-topped post at the road's edge in the first gate and hold **J**: a bar fills and the gate is won without the bike. In co-op, two heroes at one post fill one bar, not two.
8. **The crew** (*M39 Lab: The Cleanup Crew*): each enemy has its own look: the Archive Suppressor, the Shield Escort with his clear panel (block him: his panel takes your hits until it breaks), the Witness Grabber, the Technology Disabler and the Credential Courier on foot; they walk, attack, take hits, surrender and are taken into custody with their own pictures, never the Pressed Recruit's.
9. **Formation caps** (*Formation Caps and Reserves*): eight hostiles; on Medium solo at most five come for you at once, the others hang back with a small hollow diamond over their heads. On Ultimate solo six; in co-op on Easy six. Only one Suppressor aims at a time solo (a warned line first).
10. **Forum security** (*Forum Security and the Council Order*): four guards and Kong Rui stand in grey suits, "At the post". Your attacks pass through them and they never count as enemies. Stand next to Kong Rui and hold **J** ("Interact: present the Council order"): he raises his palm, then the guards walk off: two withdraw, one stands aside with his hands raised, one holds the exit open; Kong Rui steps back last.
11. **Lifts, carts and barriers** (*Lifts, Carts and Barriers*): the pallet lift rises (*Up: cover*), stays, lowers; it is solid in every state, so you walk round it, not through it. The yellow freight cart drives its track and stops in front of you ("Stopped for safety") without pushing or hurting you. At the cart's pedestal hold **J** ("call the tagged redirect"): a blue dotted path shows, and the cart takes it the next time it is back at its start. The Technology Disabler walks to a pedestal ("Pausing the freight NN%"): if he finishes, the lift or cart reads *Paused*; hold **J** at its pedestal to reset it. He may also switch a barrier once.
12. **The Strategy Index** (*The Strategy Index Handshake*): at the archive lift door hold **J** ("Interact: hold the handshake"): the bar fills; let go and it keeps its place; finish it: "The archive lift opens". Restart and stand back: the Suppressor works the panel ("Corrupting the handshake NN%"); if he finishes, "Handshake corrupted: take the manual route" shows, the bar is longer and a time debit is added. You can still open it.
13. **The Captain** (*The Counter-Intelligence Captain (Ultimate)*, set Difficulty Ultimate): the Captain stops and gives one command ("Coordinating the crew NN%"); hit him to interrupt it. If he finishes, the waiting crew jobs start together, once.
14. **Line-up picture:** open `docs/art/m39c-lineup.png`: the fourteen looks on the cargo bike are one size, the crew stand at Mountain's height, and every sheet keeps its scale. Tell me if anything should be resized.
15. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 10 and 12: the gate names, the corridor lines, the Forum labels and the hold texts are translated and nothing is cut off.
16. **Earlier content unchanged:** the M39b rooms, the Stage 6 Courier Pursuit and the M38 Lab rooms play as before.

### Playtest fixes (Guo, 2026-12-28)

Pull the branch again (`git pull`, then `pnpm install` and `pnpm dev`) and check:

17. **Clean edges:** in every M39c room and the corridor, the crew, Forum security, the witnesses, the cargo bikes and the props have no light border against the dark floor.
18. **Crew attacks:** in *The Cleanup Crew*, watch each crew member attack: the swing or shove picture now shows from the wind-up until the recovery, so you can tell an attack is coming and when it lands.
19. **Pose sizes:** knock crew members down and let them surrender: kneeling, seated and lying pictures are no bigger than a standing Mountain. The crouching witness in *Protected Transfer* matches the people next to her.
20. **Walking right:** in *Formation Caps and Reserves*, walk right from the start before anyone comes: the floor, the pillars and the back wall slide past you all the way, so you clearly move further into the room.
21. **Forum security:** five people in grey suits is intended: four guards and their supervisor Kong Rui (the last one, the man with the grey hair).
22. **Solid lift:** in *Lifts, Carts and Barriers*, walk into the pallet lift while it is down and while it is up: you stop at it each time. You can still jump over it while it is down.
23. **Archive lift door:** in *The Strategy Index Handshake*, the door is taller than your hero and you cannot walk through it; standing against it, hold **J**: the handshake still fills.
24. **Who is shooting:** in *The Counter-Intelligence Captain (Ultimate)*, let the Archive Suppressor aim at you: first the blinking red line, then each of his three rounds shows a bright flash at his gun and a yellow tracer along the line.

### Playtest fixes, second round (Guo, 2026-12-28)

25. **Archive lift door:** in *The Strategy Index Handshake* no stone pillar stands in front of the door any more (it was the door's own solid box drawn with the wrong picture). Walk up to it from the left and hold **J**: the handshake fills. The cleanup barriers in *The Cleanup Crew*, *Lifts, Carts and Barriers* and the Captain's room show only their own picture, no pillar.
26. **Difficulties in the Lab:** every M39 room now offers all five difficulties. *The Erasure Specialist (Extreme)* offers Extreme and Ultimate, *The Counter-Intelligence Captain (Ultimate)* only Ultimate (the Stage 7 spec: the Erasure Specialist joins on Extreme and stays on Ultimate; the Captain is Ultimate only).
27. **Wide rooms:** walk across *Formation Caps and Reserves* again: the foreground pillars and crates appear only once each, never in front of a machine.


## M39d · Stage 7 Silas Kern, the Three Keys and the reveal (0.39.3)

What's new: *Hold the Three Keys* and the boss Silas Kern, in the Lab. Three key nodes (archive stands) are aligned by holding Interact; a crew member who finishes a reset at a half-done node empties that node's bar and adds one node incident, never touching the records. When all three are aligned, the reveal shows the three dossier portraits and the records take their leaders' names; Silas walks in at once, with no other wave. Silas has four parts: *Controlled Access* (baton and a finite projection shield), *Suppression Geometry* (three emitters, one warned lane solo, two staggered lanes in co-op; he may raise his hand to suppress Wenshou's effect), *Last Redaction* (Seal Supplemental Archive, Divert Emergency Power, Trigger Purge at a console; any hit stops it) and *Closed File* (no shield, no emitters, no adds). Health 0 gives the non-QTE disarm, restraint, Deng Hao's assessment, Silas's confirmation and the hand-off; then Tomas walks in and gives his statement in nine lines. Six new Lab rooms. Silas's music (four layers and custody) is built; the game plays it from M39e.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-t7d6sq
git pull origin claude/project-thread-t7d6sq
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab and pick each room under **Stage and arenas → Arena** (the six rooms start with *M39 Lab: Hold the Three Keys* and *M39 Lab: Silas*). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

Keys (keyboard player 1): move **W A S D**, Interact is the Grab key **J** (tap or hold), Guard **G**.

### Test steps

1. **Version:** the corner shows 0.39.3.
2. **The key nodes:** pick *M39 Lab: Hold the Three Keys and Silas Kern*. Three archive stands carry "Key node 1/2/3" with an empty bar. Walk to node 1 and hold **J**: the stand turns amber, the bar fills, after about 5 s it reads "Aligned" and the stand shows all green. Letting go keeps the bar where it was.
3. **A crew reset:** leave node 2 half done and fight away from it. A crew member walks to it with "Resetting a key node" over him; stop him, or let him finish: node 2's bar empties, "A key node was reset: align it again" shows, and the panel's "Node incidents" goes up by one. The records' states and integrity in the panel do not change.
4. **The reveal:** align all three nodes. A card shows "The three keys are aligned", "The approval mark of the Meridian Compact" and three portraits fading in one by one with their names (Han Weiming, Rhea Calder, Damon Kess). The record names in the panel and over the records change to their named forms. Any crew still standing sits down in custody.
5. **Silas enters at once:** after the card, Silas Kern walks in (black technical jacket, violet panels, three pucks on the harness, the shield panel on his left forearm). No other crew wave comes. Next to Mountain he is a little taller, and every picture of him keeps one size (walking, attacking, guarding, kneeling, seated).
6. **Controlled Access:** pick *M39 Lab: Silas, Controlled Access*. He fights with the baton behind the panel (push, low flick, levelled baton, edge, long lean, grab and throw, jump). Wear the panel down with throws, attacks from behind, Exact Blocks and pushes: the moment it breaks he shakes it off and folds it (six pictures), and the part ends even if his Health is still high.
7. **Suppression Geometry:** pick *M39 Lab: Silas, Suppression Geometry*. Three emitters sit at the right edge at three depths. A blinking amber band across the room warns one depth, then it lights up white for a moment: anyone standing in it is struck once (Guard blocks it). Step to another depth to stay clear. Solo there is only one lane at a time.
8. **His raised hand:** in the same room, walk to the blue marker on the floor near the left (Wenshou's station) and tap **J**; pick Mobile Cover with **J**. While the cover stands, Silas stops and raises a flat hand ("Silas raises his hand at Wenshou: hit him to stop it"). Hit him: "His raised hand was stopped" and the cover stays. Restart and let him finish: "Wenshou's effect is suppressed" and the cover goes early.
9. **Last Redaction completed:** pick *M39 Lab: Silas, Last Redaction* and stay away from him. He walks to the purge console on the right ("Silas goes to seal the supplemental archive: stop him"), a red bar fills ("Seal Supplemental Archive"), then "Divert Emergency Power", then "Trigger Purge"; each completed step shows "Archive Preservation Incident" and adds one to the panel's count. After the third the archive label reads "Emergency isolation". Then *Closed File* begins.
10. **Last Redaction stopped:** restart that room and hit him while he walks to the console or works it: "Last Redaction stopped", he staggers back (redaction pictures), the count stays where it was, and *Closed File* begins. He never goes back to the console.
11. **Interference pauses a step:** pick *M39 Lab: Silas, the Whole Fight*, bring him to Last Redaction by fighting, and while he works a step request Objective Interference at the station: the bar turns blue, "Paused by Wenshou", and does not move until the effect ends; it neither finishes nor cancels the step.
12. **Closed File:** pick *M39 Lab: Silas, Closed File and Custody*. No panel, no emitters, a boxer's guard; baton strike, kick, straight punch and two-hand grab. No other enemy ever joins.
13. **Custody:** bring his Health to 0. He kneels and slides the baton ahead of him (no button prompt). Walk up to him and tap **J**: his wrists are strapped, Deng Hao checks him seated, then he stands bound and says "Rhea Calder gave the order. I carried it out. The rest you will have to prove yourselves." The officer walks him out.
14. **Tomas's statement:** Tomas walks in from the left with the officer and stops; a box at the bottom shows "Tomas's statement · 1 / 9" and his nine lines, one every five seconds (the raids, the false accounts, the kidnapping and ransom, Xu Lian's family and Kael's upbringing, the revenge network, the annex, restitution review, "What was done to me as a child does not excuse what I chose as a man"). The room ends only after line 9.
15. **Wenshou's one allocation:** in *the Whole Fight*, use Wenshou once in Controlled Access. After it is used it cannot be requested again in any later part.
16. **Co-op:** with a second player, repeat steps 7 and 13. In Suppression Geometry two lanes can be up, warned one after the other, never at the same depth, so one depth is always safe.
17. **Languages:** switch to 中文 and Deutsch and look at the key node hint, the reveal card and two statement lines.

**Playtest fixes (Guo, 2026-12-28), same branch and commands:**

18. **Key nodes are solid:** in *M39 Lab: Hold the Three Keys*, walk Mountain straight into each node stand from the left and the right: he stops against it and never passes through. Standing against it, hold **J**: the node still aligns.
19. **The lane comes at you:** in *M39 Lab: Silas, Suppression Geometry* on Easy, stand in the warned depth. While it warns, amber arrows run along the band from the emitter on the right. When it fires, a bright blue beam with a white head runs from the emitter across the whole band in half a second, and Mountain is struck when the head reaches him (Guard blocks it). Step out of the band before it fires and nothing hits you.
20. **Archive and console bigger and solid:** in *M39 Lab: Silas, Last Redaction*, the supplemental archive's shutter stands about as tall as Mountain and the purge console about shoulder high. Walk into both from either side: Mountain stops against them. Silas still walks to the console and works it from its side (step 9 and 10 still play the same).
21. **Silas keeps one size:** in any Silas room, watch him walk, push with the panel, flick the baton, raise his hand, guard, get hit and kneel: his head stays the same size in every picture; he no longer grows when he attacks.
22. **Dropped automatic is visible:** in *M39 Lab: Hold the Three Keys and Silas Kern*, defeat the crew member with the Short Automatic (he surrenders). The gun now lies on the floor where he dropped it, drawn as a compact automatic (with its magazine out once it is empty). Picking it up still needs **J** (Grab) while standing over it, as in Stage 6. Pick it up, then drop or throw it: it lies visible on the floor again. In *M39 Lab: Property, Pickups and Provisions* the automatic and the concussion device on the floor are drawn too (they were thin brown bars before).
23. **Clean floor automatic:** look closely at the automatic on the floor: the opening in its folding stock and its trigger guard show the floor through them (no white fill).
24. **Suppressor without his gun:** in *M39 Lab: Hold the Three Keys and Silas Kern*, bring the crew member with the Short Automatic low. When his nerve breaks he drops the gun on the floor and either kneels with his hands up (the last one standing) or runs off. Kneeling, seated in custody, led away and running, he no longer has a gun or strap on him. While he still holds the gun, his hit pictures keep the gun on its strap.

## M39e · Stage 7 *The Hidden Ledger*, the whole stage (0.39.4)

What's new: Stage 7 is playable. After a Stage 6 clear the stage select launches *The Hidden Ledger* with Mountain, River, Wind, Fire or Kael (in co-op two different heroes). *Converging Testimony* opens it, then the Forward Office briefing. You go through thirteen rooms over six links (Forward Office, consultancy, convoy corridor, freight exchange, Forum, archive), the two optional branches, the Three Keys and Silas Kern. *The Name behind the Ledger* and the **Ledger Report** close it. Silas's music now plays in the game.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-to3jn4
git pull origin claude/project-thread-to3jn4
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. To reach Stage 7 without replaying the story, open `http://localhost:5173/?hublab=stage6` (a test profile with Stage 6 complete), go back to the village and choose **Play → Solo → Story**.

### Test steps

1. **Version:** the corner shows 0.39.4.
2. **Stage select:** Stage 7 *The Hidden Ledger* shows the new key art with the Forum loop behind it, and **Next** is enabled (no "coming in a later update"). Before Stage 6 is complete it is locked.
3. **Who plays:** solo, the picker offers Mountain, River, Wind, Fire and Kael. In co-op each player picks a different hero.
4. **Opening:** *Converging Testimony* plays with your heroes' portraits and lines. Then the Forward Office briefing (the six links, the three records by their plain names, Sheng Guo's four priorities). Click it: Sheng Guo's five briefing lines, then the panel with the objective, the **Evidence Protection Operations** button (opens the Guide chapter) and **Next**. Get Ready shows the Forward Office table, not Stage 1.
5. **Forward Office:** the record strip under your hero panel shows the three records and the witnesses (0 of 3 Council Safe). Walk to the right: at the exit a line says *Finish receiving the handover first* until Tomas's handover is done.
6. **Consultancy:** open the safe route and walk the staff to the Council; secure the Acquisition Ledger (review, stabilize, secure by holding **J** at its desk). A crew member who starts an erasure shows the warning text with an orange dashed ring and a page above it: hit him to stop it.
7. **The first branch:** after *Open the Safe Route* you can take *Voices Behind the Door* (the upper lane) or skip it (the lower lane). Both lead on.
8. **Convoy corridor and freight exchange:** *Intercept the Cleanup Convoy*, then *Hold the Dispatch Floor* and *Orders in Transit* (the Operations Register at the command terminal). *Routes of the Forgotten* is the second optional branch.
9. **Forum and archive:** present the order to Forum security, finish the archive lift handshake, secure the Strategy Memorandum in *The Hidden Ledger*.
10. **Three Keys and Silas:** align the three keys, watch the reveal, then fight Silas Kern. The music changes with each of his four parts and plays the custody section when he is taken in. (In any earlier room, when Wenshou interferes with an erasing crew member, a grey pause badge shows above him instead of the orange ring.)
11. **Ending and results:** *The Name behind the Ledger* with the pictures your run earned (inserts for preserved records, safe witnesses, branches), then the **Ledger Report**: the five grade categories, each record (now with the leaders' names), each witness group, property, Wenshou, the gates, Silas's purge and custody, *In custody* and *fled* for the crew (no longer always 0), the branches, time and the integrity line.
12. **Continue and integrity:** after a run where you used a continue, the report says *Continued: graded and recorded, but no achievements*. With a cheat it says *Cheat-Assisted* and gives no grade.
13. **Rewards and records:** the first A grants the Three Keys emblem, the first S the title *Guardian of the Record*. Records shows the eight Stage 7 achievements with their icons (for example *The Hidden Ledger* after a clear).
14. **Museum and Chronicle:** the Stage 7 page has the key art, the opening and ending pictures, both films, the score entries with their names, *The Three Ledgers* after a clear, *A Public History* after either branch and *The Accountability Gallery* after both. The Chronicle adds four Stage 7 entries after the clear.
15. **Academy and Store:** *Ledger Protection Drill* opens with Stage 7 (four lessons); *Break the Projection Shield* after the clear. The Store's wardrobe shows the *Evidence-Protection Outfit* and *Cooperative Formal Attire* as Coming soon for eight heroes, with pictures.
16. **Suspend:** pause in a quiet moment and choose *Suspend Stage*; resume from the village: the run continues where it was.
17. **Co-op and Wi-Fi:** play with two heroes; on two PCs, if the partner drops, *Continue alone* marks the run Party Changed (no grade).
18. **Languages:** in Deutsch and 简体中文 the briefing, the exit lines, the Ledger Report, the Guide chapter, achievements and Museum texts are translated.

Write down any room where you got stuck, any exit line that stayed after the reason was gone, any picture with a white edge, and any report line that looks wrong.

### M39e re-test: the witness route and the gun pictures (Guo 2026-12-28)

Commands: as for M39e above (before the merge, branch `claude/project-thread-to3jn4`; after it, `main`).

1. Start Stage 7 and play *Open the Safe Route*. Defeat the crew but walk past the consultancy staff without touching their route control. Near the exit the line now reads *Witnesses here are still waiting: open their route at the route control*. There is no GO arrow and no lane signs, and *◀ Witnesses waiting at the route control* blinks under the objective.
2. Walk back left. The route control (a wall switch next to the staff) is now drawn larger and says *Witnesses waiting: hold Interact here to open their route*. Hold **J** there: the staff walk out along the dotted line, the strip shows 1 of 3 Council Safe, and GO and the two lane signs appear.
3. The same holds in *Hold the Dispatch Floor* (the freight workers), *Separate the Public Wing* (the Forum staff) and the optional *Voices Behind the Door*. A record that is not secured yet shows *◀ Record not secured yet* (or ▶ when it is ahead).
4. The top-right corner shows only the *Hidden Ledger record* panel. The Reedwater escape network (relay, winch, motorcycles) no longer lies over it.
5. Pick up a Short Automatic with River and look at her against a dark floor: no white border round her, and no white patch between her arm and the gun or behind her neck. Check Mountain, Fire, Kael, Soren, Chen Yue and Lin Lan too.

### M39e re-test, second round (Guo 2026-12-28)

Commands: as for M39e above (before the merge, branch `claude/project-thread-to3jn4`; after it, `main`).

1. *Voices Behind the Door*: Tian Hao (dark blazer over a grey hoodie) keeps his blazer while he waits, while he walks and once he is safe. He crouches in his own blazer and hoodie, and stands safe with a blanket (NPC-S7-TIANHAO-STATES).
2. *The Acquisition Ledger*: the Shield Escort stands a little taller than River and Mountain, in every pose.
3. Pick up a concussion device: the hero holds a small grenade in the fist (no wheel). **J** throws it.
4. *Intercept the Cleanup Convoy*: the ride panel sits right of the Hidden Ledger strip, under the progress line, and shows the cargo bike *YC-07*. Stability reads 100 (the cargo bike's 160 is its full bar). At the end the courier stands beside his parked bike. In the next room no bike or courier is left over.
5. *Separate the Public Wing*: after holding **J** on Kong Rui, Kong and his guards walk away as men with alternating legs (NPC-S7-KONG-WALK).
6. *The Strategy Index*: the handshake bar and its label sit above the lift door. Walk into the door from the left, straight and diagonally: you stop at its left frame. Walk round in front of it to the keypad side and hold **J**.

## M40a · Stage 8 frame (0.40.0)

What's new: the frame of Stage 8 *Fight for Peace*. After a Stage 7 clear the stage select offers Stage 8 with the Meridian Forum's empty Public Atrium at first light looping behind it under *Mandate to Protect*; it says "Coming in a later update", cannot be launched yet (M40f) and previews its briefing at the staging canopy. The Lab's new *Stage 8 stills* panel plays every still sequence: *Mandate to Protect*, the three reviews, *The Last Order Ends* with the record's inserts, and *Peace Is Built* in three chapters with Kael's choice on picture cards in between. It also plays the *Strength in Service of Peace* music (20 cue states, 15 stingers, and Stage 1's *River Returned* for the credits later) and seven ambience beds; 30 new coded sounds form the *Stage 8* sound group. The stage's record and its 100-point grade exist as tested data. The ten Part A anchor sheets are imported for the scale check.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-axcxpx
git pull origin claude/project-thread-axcxpx
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab` for the Lab. For the stage select with Stage 7 cleared without touching your saves, open `http://localhost:5173/?hublab=stage7`, go back to the main menu, then **Play → Solo**. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched.

### Test steps

1. **Version:** the corner shows 0.40.0.
2. **Stage select:** with Stage 7 cleared (`?hublab=stage7`), pick *Fight for Peace* in the stage list. The empty Atrium at first light loops behind the panel and *Mandate to Protect* plays quietly. The panel says "Coming in a later update" and **Next** is greyed out. With Settings → reduced motion on, the still shows instead of the clip. Before a Stage 7 clear it shows as locked, with a hint naming *The Hidden Ledger*.
3. **Briefing preview:** press **Preview the briefing**. The staging canopy on the riverside (vans and Wenshou parked, the Forum across the river) shows the card *The seven links* (from the Regional Council Intervention Staging to the Steering Command Complex), two place labels (*Council staging* on the table, *Meridian Forum* on the building) and the card *Sheng Guo's priorities* (four lines and the note that Kael and the Wayfarer Watch help by their own choice). Click to close.
4. **Lab panel:** open the Lab; the *Stage 8 stills* panel is in the left column under *Stage 7 stills*.
5. ***Mandate to Protect*:** press it. Five pictures in about 35 seconds (the Stage 7 records safe off-site, the order signed under review, an ordinary morning at the Forum, the Council approaching, the lockdown). On the fifth your Lab hero's portrait lights with their line (Mountain, River, Wind, Fire or Kael; with another hero, Kael speaks). Click or **T** steps, **Skip** ends it.
6. **The three reviews:** pick each record in turn and press *The three reviews*. Bai Shulan says both groups are safe (on *Delayed*, *Assisted* and *Everything* she says some took the slower route); Ruan Qiu names the archive (*Clean* and *Both branches*: complete; *Delayed*: rebuilt from backups; *Assisted* and *Everything*: the essential set); the third shows Damon Kess led out in custody.
7. ***The Last Order Ends*:** pick each record and play it. After Rhea's stand-down and Han leaving the chamber: *Clean run* shows I01 (everyone safe), then I03 (the full account) and I07 (the Forum unharmed); *Delayed* and *Assisted* show I02 (the slower route), I04 (reconstructed) and I07; *Both branches* shows I01, I03, I05 (care continues), I06 (every victim recorded) and I07; *Everything at once* shows I02, I04, I05 and I06. It ends with the Forum under independent administration, with your hero's portrait on the archives and the last picture.
8. ***Peace Is Built* and Kael's choice:** press it. Three pictures (proceedings, restitution, the Forum working again), then Ruan Qiu bringing Xu Lian's letter. Then the choice screen: the envelope card above three picture cards *Meet Now*, *Reply and Meet Later*, *Not Yet*. Pick each in turn (mouse, arrow keys and Enter, or a gamepad's d-pad and A): the next picture is the matching one (the bench under the tree, the letter being written, the folder kept on the window sill), then the last five (the rule against collective punishment, the Wayfarer road, the festival, the training yard, the bridge at sunrise with Sheng Guo's line "Strength does not create peace. It protects the chance to build it."). Your profile is not changed by the choice.
9. **Music, stingers, ambience:** play each cue state (*Mandate to Protect* title, intro, staging; *Open the Forum Doors* forum-doors, hold-what-remains; *Break the Command Line* command-line, withdrawal; *Rhea Calder · Vector Command* authority, baton, last-order, custody; *The Last Order Ends* review, coda, results; *Peace Is Built* repair, choice, homecoming, ending; *River Returned* theme, whole). Loops repeat without a jump. Each of the fifteen stinger buttons is a short accent under 3 s, none like a warning beep. The seven beds (riverside, atrium, care wing, data spine, operations yard, transport hub, command floor) loop quietly.
10. **Coded sounds:** Lab → *Sound effects (380)* → group *Stage 8*: the 30 sounds play; the seven warnings (route-control pylon, Isolation Lock, Emergency Re-seal, archive token, route seal, baton sweep, grab) each sound different.
11. **Line-up picture:** open `docs/art/m40a-lineup.png`. Rhea and the seven Compact force roles stand at Mountain's height (the red line); Damon and Han a little lower (the blue line); Han seated is drawn too. The rows below show every pose of each sheet at the same scale: no pose should look bigger or smaller than its neighbours. Tell me if any figure should be resized before M40b imports their other sheets.
12. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 3, 5 and 8: the stage reads 为和平而战 / *Kampf für den Frieden*, and the subtitles, briefing labels, choice cards and panel are translated and nothing is cut off.
13. **Earlier content unchanged:** Stage 7 and *The Road Between* still launch from their menus as before.

## M40b · Stage 8 civilians, Employee Services and the support network in the Lab (0.40.1)

What's new: eight Combat Lab rooms for the first Stage 8 encounters, all in the Lab only (the stage itself still says "Coming in a later update"). *Open the Forum Doors* (authenticate the Council's order, Forum security answers, release two exits), *Hold the Public Atrium* and *Route-Control Pylons* (the visitors walk out while Compact crews try to force them onto a slower route; a Systems Jammer darkens exit signs), *Protect the Support Corridor* (restore three safe partitions; the warned Isolation Lock and Emergency Re-seal), *Wenshou* (Mobile Cover, Objective Interference, Evacuation Guidance and Recovery Relay), *Property, Pickups and Provisions* (the Public and Employee Services ledger, the Telescoping Response Staff, the security sidearm, the compact automatic, the concussion capsule and four meals), *Care Must Continue* (accept or decline, five steps and rejoin) and *Delayed and Emergency Assisted*. Three stand-in Compact crews (Formation Guard, Baton Interceptor, Systems Jammer) use the Stage 7 crew pictures until M40d.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-wsid9x
git pull origin claude/project-thread-wsid9x
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`, then pick the room in the Lab's *Arena* list (the eight rooms start with *M40 Lab:*). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. The interact button is the Grab button: **J** for player 1 on the keyboard (A on a gamepad). Every M40 room shows the next step under its title ("Next: hold Grab at …"), with an arrow when the place is off screen and a ▼ marker over it when it is on screen.

### Test steps

1. **Version:** the corner shows 0.40.1.
2. ***Open the Forum Doors*:** walk to the Council officer (Ye Qing) at the order stand and hold **J**: a bar fills, "The order is authenticated" appears and every hostile gets the Council's hollow diamond above the head. The Forum security guards (grey suits) answer: one withdraws, one stands aside with open hands, one holds an exit open. Walk to each locked exit and hold **J** to release it; the panel at the top right shows *Exits open: 2 / 2*.
3. **Top-right panel:** in every M40 room only the *Intervention record* panel shows there; the older Reedwater panel (relay, winch, motorbike) no longer lies over it.
4. ***Hold the Public Atrium*:** the visitors (a student and an older man, then more) shelter until you hold **J** at *Open the routes here*. They walk out to the exit and the panel says *Public visitors: Council Safe · Secure*. Nothing is ever shown hurting them.
5. ***Route-Control Pylons*:** a Formation Guard goes to a pylon, a red arc warns above it and the label *Working a route pylon* shows. Hit him before the arc fills: "Stopped in time". Let one finish: the people change route and the panel shows *Delayed*. Let a second finish: *Emergency Assisted*, and one person is walked out with help. Each pylon works only once.
6. **Exit signs (Systems Jammer):** the Jammer darkens an exit sign (*Darkening an exit sign*). With both signs dark the visitors wait (*Waiting: both exit signs are dark*). Hold **J** at a dark sign to relight it and they go on. The panel's condition does not change because of the signs.
7. **Co-op:** join a second player (**Num 4** on the split keyboard). In the pylon room two crews now work, one after the other, never both at once.
8. ***Protect the Support Corridor*:** three closed safe partitions; hold **J** at each to open it. The Baton Interceptor tries the *Isolation Lock* and later the *Emergency Re-seal* (each once, with a warning arc): stop them, or watch one partition close again and reopen it by hand. A partition never closes on a hero or a person.
9. ***Wenshou*:** walk to the call point in the middle of the room (the hint says *Interact: call Wenshou*) and hold **J**: the card *Wenshou: one effect for this room* opens. Left/right picks, **J** sends, Guard steps back. Try each effect over several runs (Restart): *Mobile Cover* (a shield wall), *Objective Interference* (a crew's warning bar pauses, *Held by Wenshou*), *Evacuation Guidance* (more time to stop the action), *Recovery Relay* (your next hold is shorter). If a crew member hits Wenshou on its way, it pulls back and tries once more (*Pulled back, one more try*). The Jammer can jam it (*Jamming Wenshou*): stop him in time.
10. ***Property, Pickups and Provisions*:** break the atrium benches and service carts: the panel's *Public and Employee Services* moves from Intact to Disturbed to Damaged. Medical supplies, the access point and emergency equipment are protected: they cannot be broken or picked up. Grab (**J**) picks up the Response Staff, the sidearm, the compact automatic and the concussion capsule; walking over a meal (pack, pouch, chew, bento) uses it.
11. ***Care Must Continue*:** hold **J** at the care wing door to accept (or at *Decline here* to skip). Then clear the wing, hold **J** in each of the three care zones, walk with the care group (one in a wheelchair) to *Rejoin here*. The panel goes Offered → Accepted → The wing is open → The wing is clear → Care zones safe → The care group is out → Rejoined.
12. ***Delayed and Emergency Assisted*:** both groups start; the panel lists both with their conditions.
13. **Art:** the new Stage 8 places (entry, atrium, services, care wing) show behind the rooms; people, crews and Wenshou stand at the same size as the heroes. Open `docs/art/m40b-lineup.png` to see every imported sheet at scale.
14. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 4 and 11: every hold, hint, warning, panel line and room name is translated and nothing is cut off.
15. **Earlier content unchanged:** the M39 Lab rooms and Stage 7 still play as before.

### M40b re-test after Guo's first round (2026-12-29)

Commands: as for M40b above (before the merge, branch `claude/project-thread-wsid9x`; after it, `main`).

1. **Next step:** in every M40 room the line under the title always says what is left (for example *Next: hold Grab at Route control to call the people out*). Follow only that line in each of the eight rooms: each ends with *Arena cleared*.
2. **Solid doors:** *Open the Forum Doors*: walk up into each exit door, straight and diagonally: you stop in front of it and never go behind it. The same at the care wing door and the access door (*Care Must Continue*), the cabinet and the access shutter (*Property*), and the three safe partitions (*Protect the Support Corridor*), which now stand as one solid row.
3. **Door size:** the care wing door and the Forum exit doors stand about a head taller than the heroes.
4. **Scrolling:** in the pylon room (and every M40 room) the floor and the back wall move with the hero while he runs right, also past the middle of the picture.
5. **The older visitor** sits on an Atrium bench while the people shelter.
6. **Formation Guard:** he aims a compact automatic (a warned aim line). Beat him until he gives up: the gun falls to the floor, he kneels or runs off without it, and you can pick it up with Grab.
7. **Atrium floor:** the water channel is gone; the people and the heroes walk on the stone floor.

### M40b foreground clean-up and the Stage 7 guide (Guo 2026-12-29, second and third rounds)

Commands: before the merge, the M40b commands with branch `claude/project-thread-wsid9x`; after it, `main`.

1. **No foreground in Stage 8:** in every M40 room nothing stands in front of the fight any more: no pillar, balcony, lantern, plant, leaves or planter.
2. **No foreground in Stage 7:** the same in every M39 Lab room and in Stage 7 itself (*The Hidden Ledger*): no pillar, lamp, shelf, locker, desk or crate in front.
3. **Stage 7 guide:** in every Stage 7 room (Lab and stage) the line under the title says what is left, with an arrow when the place is off screen and a ▼ over it when it is on screen: search for the record, review and stabilize it, secure it, open the witnesses' route at the route control, keep the witnesses safe, walk to Tomas, present the Council order to Kong Rui, finish the archive lift handshake, align the keys (with the count left), listen to Tomas's statement, or stop the cleanup crew. Follow only that line in *The Acquisition Ledger*, *Hold the Dispatch Floor*, *Separate the Public Wing*, *The Strategy Index* and *The Three Keys*: each room opens its exit.
4. **Languages:** in 简体中文 and Deutsch the Stage 7 guide line is translated and fits on screen.

### M40b provision size (Guo 2026-12-29, fourth round)

Commands: before the merge, the M40b commands with branch `claude/project-thread-wsid9x`; after it, `main`.

1. In the Lab, *M40 Lab: Property, Pickups and Provisions*: the meal pack, the hydration pouch, the energy chew and the coordination meal lie about a hand's size, smaller than the weapons beside them.
2. Walk over one while hurt: it is still eaten and heals.

## M40c · Stage 8 archive, Damon and the custody ledger in the Lab (0.40.2)

What's new: six more Combat Lab rooms, still in the Lab only. *Preserve the Physical Record* (three records cages to secure, warned relocation and inventory corruption, then hand the records to Council custody), *Hold the Data Spine* (three backup nodes, slower manual key switches in front of them, the manual path a Jammer can cut, the victim and asset index to send to the Council, Wenshou's Spine allocation), *Special Recovery* (two archive tokens already spent: a third one starts the encounter again, the record kept), *Accounts for Every Victim* (two vault keys, the vault clear, the victim index, three folios, Council custody, rejoin), and *Damon's Last Transaction* plus a short-warning version (Damon Kess at his three suite controls: index deletion, asset-key transfer, suite sealing; you stop his protection, open the suite lawfully and take him into custody, with no timing test). The Lab plays the Archive Review when the spine room clears and the Leader Custody Review when a Damon room clears.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-vboccn
git pull origin claude/project-thread-vboccn
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`, then pick the room in the Lab's *Arena* list (the new rooms are the last six *M40 Lab:* entries). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. The interact button is the Grab button: **J** for player 1 (A on a gamepad). Every room shows the next step under its title ("Next: …").

### Test steps

1. **Version:** the corner shows 0.40.2.
2. ***Preserve the Physical Record*:** hold **J** in front of each of the three records cages: the cage gets a sealed band and *Records secured*. A Formation Guard walks to an open cage with a red arc and *Moving the records out*: hit him before it fills ("Stopped in time"). Let one finish: the cage tips over and the panel's *Archive condition* becomes *Reconstructed* (*Physical Record: spent*). A second finish counts only as a *Repeat incident*. With all three secured, hold **J** at *Council custody*: *Records in Council custody*, and the room can clear.
3. **Records are not weapons:** the cages, the custody console and the folios cannot be broken, picked up or thrown, and you cannot walk behind them.
4. ***Hold the Data Spine*:** hold **J** at each backup node (*Backup node isolated*). A Jammer tries *Deleting the backups* at a node and *Deleting the index*; stop him or watch *Backup Set* and then *Transmission Index* show *spent* (condition *Essential Set*). When he cuts the manual path (*Manual path: cut*), the nodes need the slower *Manual key switch* in front of them, or restore the path at the patch panel. Finally hold **J** at the victim and asset index: *Index with the Council*. The room clears and the Archive Review plays with the right line (Complete, Reconstructed or Essential Set).
5. **Wenshou in the spine room:** call it as in M40b; *Objective Interference* pauses a deletion (*Held by Wenshou*).
6. ***Special Recovery*:** the panel starts with two tokens spent. Let the Guard finish a relocation: the call-out *Special recovery: back to the start of the encounter, the archive record kept* shows, the heroes stand at the start again, the cages are as at the start, Health and defeated crews stay, and the panel shows *Special recoveries: 1* with the same token list. Doing it again gives 2, never anything better.
7. ***Accounts for Every Victim*:** hold **J** at a vault key to accept (or at *Decline here* to skip, the panel then says *Declined*). Turn the second key, stop every crew member in the vault, hold **J** at the victim index, at each of the three folios, and at *Council custody*, then walk to *Rejoin here*. The panel goes Offered → Accepted → Dual authorization → The vault is clear → Victim index secured → Asset records secured → In Council custody → Rejoined.
8. ***Damon's Last Transaction*:** Damon stands behind the suite door; he cannot be hit, grabbed or used as a shield. When he works a control a red arc and *Damon: …* show over him; hold **J** at that control to stop him (*Stopped: that control is secured*). Secure all three controls, stop his protection, then hold **J** at the suite door (*Opening the suite lawfully*): Damon raises his hands. Hold **J** beside him: assessment, rights, restraint, and the Council leads him out. The Leader Custody Review plays.
9. ***Damon's Three Actions (short tells)*:** let all three actions finish: the panel shows *Transmission Index: spent*, *Custody Incident Ledger: 1* and *Suite sealed*, and opening the door takes longer.
10. **Art:** the records hall, the data spine, the vault and Damon's suite show behind the rooms; the cages, nodes, consoles, folios and Damon stand at hero scale; no foreground layer.
11. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 7 and 8: every hold, hint, warning, panel line and room name is translated and nothing is cut off.
12. **Earlier content unchanged:** the eight M40b rooms and Stage 7 play as before.

### M40b and M40c re-test after Guo's playtest (2026-12-29)

Commands: as for M40c above (before the merge, branch `claude/project-thread-vboccn`; after it, `main`).

1. **Same people from start to end:** in *Hold the Public Atrium* and *Delayed and Emergency Assisted*, the older man in the green jacket and cap who sits on the bench is the same man who stands at the end of the room (he no longer turns into a young man in a blanket).
2. **Same staff:** in *Protect the Support Corridor* and *Delayed and Emergency Assisted*, the woman in the grey blazer stays the same woman at the end (no woman in a teal cardigan), and in the Emergency Assisted group the woman in the wheelchair stays with the group once it is safe.
3. **Hold bar at the doors:** hold **J** at a locked Forum exit (*Open the Forum Doors*) and at the care wing door (*Care Must Continue*): the green bar and its label show over the door while it fills.
4. **Care group:** in *Care Must Continue* the care group walks out through the wing's exit and leaves the room; this is intended (they are evacuated out of the wing). The groups in the other rooms stay because the Council takes them over inside the room.
5. **Suite door:** in *Damon's Last Transaction* the suite door now stands about a head taller than Mountain, like the care wing door, and opens when you open the suite lawfully.

## M40d · Stage 8 the Compact force, the Operations Yard and the Transport Hub in the Lab (0.40.3)

What's new: the seven Compact roles with their own art and kits (Formation Guard, Baton Interceptor, Shield Controller, Systems Jammer, Vector Lieutenant from Extreme, the Command Anchor and Command Striker pair from Ultimate), the seven formation families with their difficulty caps (extra members wait at a reserve point and step in later), and eight more Combat Lab rooms, still in the Lab only: *The Compact Force (seven roles)*, *The Command Link*, *Formation Families and Caps*, *Break the Command Line* (three finite command platforms: formation timing, defensive positioning, reserve guidance), *Open the Transport Route* (two warned route seals, the manual override, the Hub credentials, the convoy), *Route Seals (short tells)*, *Active Escort and Barrier (Route Forced)* and *Neutral Cover (two gates won)*. Three Hub rides on the cargo bike, *Cut Off the Withdrawal*, in the Route Secured, Disrupted and Forced versions, with the three Pressure Gates.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-azxp9p
git pull origin claude/project-thread-azxp9p
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`, then pick the room in the Lab's *Arena* list (the new rooms are the last eight *M40 Lab:* entries; the three *Cut Off the Withdrawal* rides are at the end of the list too). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. The interact button is the Grab button: **J** for player 1 (A on a gamepad). Every room shows the next step under its title ("Next: …").

### Test steps

1. **Version:** the corner shows 0.40.3.
2. ***The Compact Force (seven roles)*, on Ultimate:** the waves bring the Formation Guard, Baton Interceptor, Shield Controller and Systems Jammer, then the Vector Lieutenant, then the Command Anchor with the Command Striker. Each has its own look (no stand-ins from Stage 7), stands at about Mountain's height and shows its own action names. The Formation Guard can draw a six-round sidearm with a *Warned Aim*. Defeated members surrender and are taken into custody once (the panel's custody count goes up by one per person, never twice).
3. **Shield Controller:** his cover field blocks hits from the front; get round him or wait until the field is spent (he then walks off with the panel down).
4. ***The Command Link*:** the Anchor raises his rod (*Link command*) and a line joins him to the Striker (*Link holding*); only then the Striker uses *Linked Rush*. Knock the Anchor back or make him busy and the link breaks (*Link broken*); after three links it is *spent* for good.
5. ***Formation Families and Caps*:** try Easy and Ultimate. Easy never has more than four fighters on the floor at once, Ultimate six (co-op 6 and 8); the others wait at the reserve point and come in when someone is out. The Vector Lieutenant shows only from Extreme, the Command pair only on Ultimate.
6. ***Break the Command Line*:** three command platforms with lamps. Each lights up (*lamps lit: pulse coming*) before it pulses, and runs out after a few pulses (*out of pulses*). Hold **J** at each platform to disable it (*disabled*); the panel counts them. Call Wenshou (as in M40b): it can help but never finishes a platform itself. Some breakables here are protected Operations and Transport Infrastructure property: breaking one counts against the record.
7. ***Open the Transport Route*:** a Formation Guard or Systems Jammer walks to a route seal box with a red arc (*Sealing the route*). Hit him before it fills ("Stopped in time"), or hold **J** at the seal box first (*Seal box secured*). Then hold **J** at the manual override and at the Hub credentials. The convoy van drives to the right and arrives; the panel shows *Route Secured* (no seal), *Route Disrupted* (one) or *Route Forced* (two).
8. ***Route Seals (short tells)*:** the seals start at once with short warnings; let both finish and check the panel shows *Route Forced*.
9. ***Active Escort and Barrier (Route Forced)*:** the escort position fires only along its marked lane, after a warning (*Warned lane: guard or step out*); guard or step out of the lane. Hit it to wear its Guard down until it is *inert*. The route-pressure barrier blocks the lane; the *Alternate approach* lets you round it.
10. ***Neutral Cover (two gates won)*:** the escort van stands disabled as neutral cover: it blocks movement but never fires.
11. ***Cut Off the Withdrawal* (three versions):** ride the cargo bike behind the convoy van. The three gates are *Close the Departure Lane* (rolling barrier), *Disable the Escort Relay* (escort van) and *Secure the Transfer Bridge*; each can be won from the bike or on foot at its marked control. The second HUD line says what the command floor will meet (no escort, one disabled neutral-cover van, one active escort position, and with Route Forced also its barrier); winning more gates makes it milder. The finish says *Departure bay*.
12. **Art:** the Operations Yard, the transport route and the Hub show behind the rooms; the platforms, seal boxes, convoy van, escort van and barrier stand at the right scale.
13. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 6, 7 and 11: every hold, hint, warning, panel line, role, action and room name is translated and nothing is cut off.
14. **Earlier content unchanged:** the M40b and M40c rooms and Stage 7 (including its cleanup convoy ride) play as before.

### M40d re-test after Guo's playtest (2026-12-29)

Commands: as for M40d above (before the merge, branch `claude/project-thread-azxp9p`; after it, `main`).

1. **Command Anchor walk:** in *The Compact Force (seven roles)* on Ultimate, the Command Anchor walks with alternating legs, also after her link is broken or spent; the link poses show only while she stands.
2. **Convoy on the ground:** in *Open the Transport Route* the convoy van drives along the back of the floor with its wheels on the ground, not in the air.
3. **Fleeing past devices:** in every new M40 room (and the M40b and M40c rooms), a fleeing member runs past seal boxes, platforms, consoles, doors and the escort van instead of getting stuck at them.
4. **The escort's shot:** in *Active Escort and Barrier*, stand in the red lane: after the warning you hear a shot and see a flash at the escort van and a yellow tracer along the whole lane; only then the hero is knocked down. Guard or step out of the lane to avoid it.
5. **Backdrop on the ground:** in the Hub rooms the bus, the platform, the booth and the tower stand on the ground line; in the Yard and on the route the containers, lamps, gate and van do too.
6. **Van size:** the escort van stands about a head taller than Mountain, the convoy van a little more (high roof); on the Hub ride the convoy and escort vans are in proportion to the rider.

## Player guide in Stages 1 to 6 (Guo's M40d finding 4, 2026-12-29)

The next-step guide of Stage 7 and Stage 8 now also shows in every room of Stages 1 to 6: the line under the objective says what to do next, with ◀ or ▶ when the place is off screen and a ▼ over it when it is on screen. Lesson AZ5b says every further stage and game mode gets it too.

### Commands (PowerShell)

Before the merge:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-ij3owl
git pull origin claude/project-thread-ij3owl
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open a stage directly with `http://localhost:5173/?stage=1&beat=3` (change the numbers for other stages and beats), or play from the village as usual. If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. Grab is **J** for player 1.

### Test steps

1. **Stage 1, *Dry Fields*** (`?stage=1&beat=1`): the line under the objective says *Next: move on* with a ▼ where the first fight starts. Walk there: during the fight it says *Next: stop the attackers (n left)* with a ▼ over the nearest attacker (◀ or ▶ when he is off screen). After the last fight it says *Next: walk to the exit*.
2. **Stage 1, *Worker Rescue*** (`?stage=1&beat=3`): it says *Next: hold Grab beside the bound worker to free them (2 left) ▶*. Free both workers (hold **J**): the count goes to 1, then the line moves on to the fight or the exit.
3. **Stage 1, *Investigation*** (`?stage=1&beat=5`): it points to the clue and says it is optional; after you inspect it, *Next: walk to the exit*.
4. **Stage 2** (`?stage=2&beat=2` and any greenhouse room): *stop the attackers* during the fight, then *walk to the exit*. The mounted pursuits show no guide line.
5. **Stage 3, a room with a captive** (for example the signal hut, `?stage=3&beat=5`, or *Two Voices*, `?stage=3&beat=8`): *Next: hold Grab beside the captive to free them* with the ▼ over the person, then the fight, then the exit.
6. **Stage 5, *The Ledger Annex*** (`?stage=5&beat=1`): *Next: hold Grab at the evidence case to collect it*, then *hold Grab at the evidence again to seal it*, then the fight and the exit.
7. **Stage 6, *Open the Crossing*** (`?stage=6&beat=2`): *stop the attackers*, then *keep the corridors clear while the people cross (n left)*, then *walk to the exit*. In a side task (*Keep the Current* or *Every Helping Hand*) left unfinished, the line says *walk to the exit and stay there to leave the side task behind*.
8. **Stage 6 courier and custody** (the false maintenance room, `?stage=6&beat=5`): first *stop the courier until he gives up* with the ▼ over him; when the courier or another key target kneels, *use Grab beside the kneeling target to restrain them*, then *protect the restrained target until the Council officer takes over*.
9. **Last beats:** in each stage's last room, after the fight it says *hold Grab at the marked spot to secure the evidence* with the ▼ over it.
10. **Follow only the line:** in any room of Stages 1 to 6, doing only what the line says always opens the exit; it never says *walk to the exit* while the exit is still shut.
11. **Languages:** in 简体中文 and Deutsch the line is translated, names the Grab action as the controls bar does (擒拿, Packen) and fits on screen.
12. **Stage 7 and Stage 8** keep their own guide as before (no second line).

### Stage 7 and Stage 8 guide wording (follow-up, 2026-12-29)

Commands: as above, before the merge with branch `claude/project-thread-ij3owl`; after it, `main`.

1. **简体中文:** in any Stage 7 room (for example `?stage=7`) or M39/M40 Lab room, the guide line under the title says 擒拿键 (as on the controls bar), never 抓取键.
2. **Deutsch:** the same line says *Packen* (as on the controls bar), never *Greifen*.

## M40e · Stage 8 Rhea Calder and Han in the Lab (0.40.4)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-f422y3
git pull origin claude/project-thread-f422y3
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?lab`, then pick the room in the Lab's *Arena* list (the new rooms are the last seven *M40 Lab:* entries). If Vite prints another port than 5173, use that one. Stop the server with `Ctrl+C`. Your saves are not touched. The interact button is the Grab button: **J** for player 1 (A on a gamepad). Every room shows the next step under its title ("Next: …").

### Test steps

1. **Version:** the corner shows 0.40.4.
2. ***Secure the Command Floor*:** the room starts with the active escort van and its barrier from Route Forced. Hold **J** at each of the three facility controls (*Control secured*); after the third, the escort van turns *inert* and stops firing. Then hold **J** at both command floor exits (*Exit open*). The room only clears once the controls, the exits and the fighters are all done; the panel counts *Facility controls* and *Exits*.
3. ***Han's Record Attempts (short tells)*:** Han Weiming stands at the records station (he is never a fighter and cannot be hit). A red arc *Destroying the custody records* fills; let both attempts finish. Each finished one shows *Records destroyed* at its console and adds one entry to the Custody Incident Ledger (the panel's *Custody records: destroyed* rises to 2). Then Han walks to the leadership chamber door and sits there.
4. **Same room again, stopping him:** while the arc fills, hold **J** at the console it points to (*Console locked by the Council*); no ledger entry is written for it. Lock the other console too: *destroyed 0*.
5. ***End the Withdrawal*:** lock the consoles, hold **J** at both transport controls and clear the Compact members; the call-out *The withdrawal has ended* comes and the room clears.
6. ***Rhea Calder*:** she fights in *Vector Authority* (bare hands, three lit protective pieces). Breaking a piece (enough hits on her guard) shows a stagger and one *Wearables broken* count; breaking none is fine too. Exact Block or Counter her *Cross-Axis Palm*: the panel's *Designated answers* rises to 1/3.
7. **Baton Directive:** at about two thirds of her Health she draws the baton (*Vector Command* changes with a short sting). Her *Warned Disarm* comes only if you hold a weapon (pick up the response staff in *Rhea Calder (Baton Directive)*), and only once. Exact Block or Counter her *Directive Arc* for the second answer.
8. **Last Order:** at about one third her baton is removed and the remaining pieces go dark (*Her baton is removed*); the change into it is shorter for every piece you broke. Her *Desperation Grab* is warned (*Warned: Rhea lunges for a hold*); in co-op the partner can break the hold. Answer her *Final Vector Strike* for the third answer.
9. **Wenshou in her room:** call Wenshou; only Cover and Relay are offered. Once it acts, Rhea warns once (*Rhea signals Wenshou to stand down*) and then suppresses the effect; hitting her during the warning stops it.
10. **Custody:** break her Resolve, then press **J** next to her: she is restrained, assessed and gives the stand-down order (no timing test). Afterwards the Council takes Han into custody at the chamber door and leads him out (*Han is led out by the Council, unhurt*); the room then clears. Try once solo and once in co-op.
11. **Restart:** fail her fight once (or restart the room): the answers and Wenshou's allocation are back as they were before her fight.
12. ***The Withdrawal and Rhea Calder*:** Rhea comes only after the withdrawal has ended, and no other fighter joins her.
13. **Art:** the command floor and the leadership chamber show behind the rooms; Rhea's walks, baton walk, attacks, breaks, hit and custody poses stand at Mountain's scale with her feet on the ground; Han sits in the chamber and walks out in custody.
14. **Languages:** switch to 简体中文 and Deutsch and repeat steps 2, 3 and 6: every hold, hint, warning, panel line, action and room name is translated and nothing is cut off.
15. **Earlier content unchanged:** the M40b, M40c and M40d rooms and Stage 7 play as before.

## M40f · Stage 8 *Fight for Peace*, the ending, the credits and Campaign Completed (0.40.5)

What's new: Stage 8 is playable and the campaign can be finished. After a Stage 7 clear the stage select launches *Fight for Peace* with Mountain, River, Wind, Fire or Kael (in co-op two different heroes). *Mandate to Protect* opens it, then the staging briefing. You go from the Council's staging area through the Forum doors, the atrium, the employee corridor, the archive, the data spine, Damon's suite, the operations yard, the Transport Hub ride and the command complex to Rhea Calder, with the two optional branches (*Care Must Continue*, *Accounts for Every Victim*). Three short reviews play over the held game. *The Last Order Ends*, Kael's choice, *Peace Is Built*, the **Campaign Completed** page and the credits *Those Who Built Peace* (with a new medley of the eight music families) close it, then the **Intervention Report**.

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-e7ewfm
git pull origin claude/project-thread-e7ewfm
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. To reach Stage 8 without replaying the story, open `http://localhost:5173/?hublab=stage7` (a test profile with Stage 7 complete), go back to the village and choose **Play → Solo → Story**. The interact button is the Grab button: **J** for player 1 (A on a gamepad).

### Test steps

1. **Version:** the corner shows 0.40.5.
2. **Stage select:** Stage 8 *Fight for Peace* shows its key art with the Forum loop behind it, and **Next** is enabled (no "coming in a later update"). Before Stage 7 is complete it is locked.
3. **Who plays:** solo, the picker offers Mountain, River, Wind, Fire and Kael. In co-op each player picks a different hero.
4. **Opening:** *Mandate to Protect* plays (the records safe, the order, an ordinary morning at the Forum, the Council arriving, the lockdown). Then the staging briefing map; click it: Sheng Guo's five briefing lines, then the panel with the objective, the **Final Intervention and Peacekeeping** Guide button and **Next**. Get Ready shows the staging canopy, not Stage 1.
5. **Staging and the doors:** walk with the Council to the Forum. At the doors present the order (hold **J**), release the exits and stop the Compact members. The record strip shows the two groups (*Sheltered*), the archive and the leaders.
6. **Atrium and corridor:** open the routes and walk each group to the Council until it shows *Council Safe*. A cut route makes a group *Delayed*, an emergency exit *Emergency Assisted*: both safe, but they cap the grade. The first branch, *Care Must Continue*, can be taken or skipped here.
7. **Evacuation Review:** after the corridor a short review plays over the held game (Skip works; the recap line shows after a skip), then the game goes on where it stopped.
8. **Archive and data spine:** keep the records groups together and hand them to the Council; hold the backup nodes. The second branch, *Accounts for Every Victim*, can be taken or skipped before Damon. The **Archive Review** plays after the physical record room.
9. **Damon:** stop his transfer and take him into custody alive. The **Leader Custody Review** plays afterwards.
10. **Yard, Hub, command floor, Rhea:** break the three formations, ride the Hub on the cargo bike, secure the command floor, end the withdrawal, then capture Rhea (her three phases as in M40e) and watch Han being led out. A room exit with a custody still running says *Finish the custody handover first*.
11. **Ending:** *The Last Order Ends* with the pictures your run earned, then *Peace Is Built: Accountability* and *The Invitation*. **Kael's choice** shows three cards (Meet now / Reply and meet later / Not yet); pick one with the mouse, the arrow keys or the gamepad. *Kael's Answer* shows the still for your pick, then *Homecoming* ends at the bridge at sunrise. **Skip All** jumps to the Campaign Completed page.
12. **Campaign Completed:** the finale key art with the line about all stages staying open, and the campaign sting. **Continue** opens the credits.
13. **Credits:** five chapters (The heroes, The people who kept the peace, Made by, Pictures, clips and music, Your road) with **Next**, **Back** and **Skip credits**; each chapter moves on by itself after about 30 seconds. The music is the new medley (River Returned at the start, the peace ending at the end). The media chapter lists the approved batches with their dates.
14. **Intervention Report:** the six grade categories, each group with its condition, the archive and its three tokens, the leaders, the custody ledger, the four property ledgers, Wenshou, the Hub route, Rhea's wearables and answers, the branches, time, caps and the integrity line. The closing line: *The Forum is open, its records whole, and its last order has ended.*
15. **Continue and integrity:** after a run with a continue the report says *Continued: graded and recorded, but no achievements*. With a cheat it says *Cheat-Assisted* and gives no grade, but the ending, Campaign Completed and the credits still play.
16. **Rewards and records:** the first A grants the Open Hands and Shield emblem, the first S the title *Guardian of Peace*. Records shows the eight Stage 8 achievements with their icons.
17. **Museum and Chronicle:** the Stage 8 page has the key art, the opening, review, ending and credits pictures, every film including the credits, the score entries and the medley, *The Final Exhibit* after a clear, *The Compact Accountability Archive* after either branch and *Peace and Restitution Collection* after both. The Chronicle adds three Stage 8 entries and a note with Kael's answer; play the ending again with another answer and the note changes.
18. **Academy and Store:** Academy shows *Peacekeeping Mastery* with seven lessons, its trial after the clear. The Wardrobe shows two Stage 8 outfits per hero as *Coming soon* with their pictures.
19. **Second clear:** clear Stage 8 again: Campaign Completed is not shown as new again, everything stays open.
20. **Languages:** switch to 简体中文 and Deutsch and repeat steps 4, 11 to 14: briefing, choice, Campaign Completed, credits and report are translated and nothing is cut off.
21. **Co-op:** one run in co-op (same PC or two PCs): both heroes share the report; *Continue alone* after a disconnect marks *Party changed*.
22. **Earlier content unchanged:** Stages 1 to 7 and the M40 Lab rooms play as before.

### M40f follow-up: no riverside ambience in Stage 8 (Guo, 2026-12-30)

Same commands as M40f (before it is merged, check out `claude/project-thread-e7ewfm`; after, `main`).

1. Open `http://localhost:5173/?hublab=stage7`, go back to the village and start Stage 8 (**Play → Solo → Story**).
2. In the staging area at the start only the music plays; the riverside water and birds bed is gone.
3. From the Forum doors on, the other Stage 8 beds (atrium, services, data spine, yard, Hub, command floor) still play under the music.
4. Earlier stages keep their ambience.

## M41a · Random Operations, the frame and the generator (0.41.0)

### Commands (PowerShell)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-70m3gt
git pull origin claude/project-thread-70m3gt
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. For a test profile with Stages 1 and 2 cleared, open `http://localhost:5173/?hublab=stage2`; with every stage cleared, `?hublab=stage7` and clear Stage 8, or use your own profile.

### Test steps

1. **Version:** the corner shows 0.41.0.
2. **The board:** in the Mission Hub choose **Random Operations**, then the Defeat entry. The **Civil-Protection Duty Room** opens over the cork board, the RO-F01 duty-room loop plays silently in its window (with reduced motion or video off its still shows instead), and only *Operations Board* plays. The right side lists the cleared stages, combat spaces and enemy families.
3. **Guide line:** under the title it reads *Next: choose an objective, Defeat or Safeguard*. Pick **Defeat** (the card shows ● and a pin sound). If Player 1 has no hero yet the line asks for one.
4. **Players:** switch to **Co-op on this device**: a **Player 2 profile** row appears (Guest or your other local profiles) and a **Hero, Player 2** row; the guide line asks for Player 2's hero. The two heroes can never be the same. Switch back to **Solo**.
5. **Difficulty, loadout:** Easy to Ultimate, Standard or Open.
6. **Generate:** the guide line says *Next: generate the operation*. Press **Generate**: the generated sting plays and the music moves to *Operation Assembled*. The briefing shows Objective, Arena (a place of a stage you cleared, e.g. Loading Yard), Waves (*5 waves, N troublemakers; Operation Captain: …*), Difficulty, Heroes, Loadout and a Seed like `04B77-5CDA9`.
7. **Start:** disabled, with *Defeat opens in the next update (M41b)*.
8. **Regenerate:** a new seed and usually another arena or captain.
9. **Back to the board:** the **Seed** row now offers *Keep seed* with the same code; **Generate** again gives exactly the same briefing. Choose *New seed* and it changes.
10. **Safeguard:** pick **Safeguard** and Generate: the music moves to *Safeguard Assigned*; the briefing names a person or object to **Protect** (e.g. Water engineer, Medicine cold box) and the phases; Start says Safeguard opens in M41c. With only Stage 1 cleared some difficulties may say no place can hold the operation yet.
11. **Keyboard and gamepad:** every control is reached with arrows / D-pad and changed with left and right; Escape (B) goes from the briefing to the board, then to the Hub.
12. **Languages:** switch to 简体中文 and Deutsch: board, briefing, guide line, arena and target names are translated and nothing is cut off.
13. **Lab:** open the Lab: the sound panel has an **Operations** group (13 sounds, the objective warning distinct from other warnings); the *Operations* panel plays every cue state of the four pieces, the 14 stingers and the duty-room bed. Listen that the Safeguard sections (perimeter, threats, hold the line, extraction) are from the new *Until Help Arrives* take and nothing clips.
14. **Line-up picture:** open `docs/art/m41a-lineup.png`: the four Safeguard people, the responders, the objects and the field props stand beside Mountain at the agreed sizes (people about Mountain's height, objects about knee height).
15. **Earlier content unchanged:** Story stages, Curated Missions and the M26 Hub entries play as before.

### M41a follow-up: all heroes, no Stage 8 river sound (Guo, 2026-12-30)

Same commands as M41a (before it is merged, check out `claude/project-thread-70m3gt`; after, `main`).

1. Open `http://localhost:5173/?hublab=all`, press Escape to reach the village: the Stage 8 title loop (the Forum atrium) plays without any water or river sound; *Mandate to Protect* plays instead.
2. Choose **Mission Hub**: only the music plays, no water sound. Go back to the village and to **Play → Solo → Story**, pick Stage 8: its loop is silent too.
3. In the Hub choose **Random Operations**: only *Operations Board* plays; the RO-F01 window and the board have no rain or water sound (the duty-room bed is in the Lab's *Operations* panel only).
4. **Hero, Player 1** cycles through all ten heroes: Mountain, River, Wind, Fire, Lin Lan, Kael, Soren, Chen Yue, Young Sheng Guo and Liang Zhen, also with a fresh profile (`?hublab=stage2`). In co-op both seats offer all ten, never the same hero twice.

## M41b: Random Operations, Defeat (0.41.1)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-n22af6
git pull origin claude/project-thread-n22af6
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. For a test profile with Stages 1 and 2 cleared, open `http://localhost:5173/?hublab=stage2`.

### Test steps

1. **Version:** the corner shows 0.41.1.
2. **Start:** Mission Hub → **Random Operations** → Defeat. Pick **Defeat**, a hero, **Generate**. On the briefing **Start** is now enabled; press it.
3. **Wave 1:** the place of the briefing (e.g. Loading Yard) loads; the top line reads *Defeat · <place> · <difficulty>*, the box on the right *Wave 1 of 5 · N left*, and the guide line *Next: hold your ground, the first wave is coming*, then *Next: stop the wave (N left)*. *Waves of Resolve* (first contact) plays. Troublemakers come in from just outside the screen, never more than a few at once.
4. **Wave cleared:** when the last one is down, surrendered or gone, *Wave 1 held* shows with its sting, and the **Intermission** panel opens: your hero stands still, the time counts down from 20 s, the music moves to the intermission bed.
5. **Ready:** after waves 1 and 3 there is no cache: press **Attack** to say ready. *Wave 2 begins* shows briefly, then the next wave comes.
6. **Caches:** after waves 2 and 4 the panel offers **Life**, **Defense** and **Momentum** caches. Move with ◀ ▶ and take one with **Attack**. A cache that would restore nothing (e.g. Health already full) is greyed out with its reason and cannot be taken. If you wait the full 20 s a helpful cache is taken for you.
7. **Music by wave:** wave 3 *pressure rising*, wave 4 *breakpoint*, wave 5 *final wave*.
8. **Operation Captain:** in wave 5 the captain enters first, with **★ Operation Captain** over his name and an orange ring; the box on the right names him and the guide line says to bring him down. When he is down *The Operation Captain is down: the escorts withdraw* shows and his escorts run off the field.
9. **Result:** after wave 5, *Field Secured* plays and the result screen shows the rank (S/A/B/C), points out of 100 and four lines (Objective, Combat, Efficiency, Difficulty), then defeated/surrendered/withdrew, caches taken, heroes and seed. **Play this operation again** starts the same operation (same place and waves); **Back to the board** returns to the duty room.
10. **Losing:** let your hero go down: *Regroup and Retry*, no rank, no points.
11. **Co-op:** on the board choose *Co-op on this device*, two different heroes, Generate and Start. Player 2 uses the right half of the keyboard. Both seats have their own column in the intermission; the next wave waits until both are ready. If one hero went down in a wave, they stand up at the intermission with about a third of their Health.
12. **Pause menu:** during an operation, **Restart** plays the same operation from wave 1; **Return to the village** goes back to the operations board.
13. **Cheats:** with a cheat on, the result says *Cheat-Assisted* and shows no rank.
14. **Lab:** in the Lab's *Operations* panel, **Start a Defeat operation · 1P / 2P** starts one with a fresh seed; **End this wave** ends the current wave at once (to see intermissions and the captain quickly).
15. **Languages:** switch to 简体中文 and Deutsch: the wave box, intermission, caches, call-outs, guide lines and result are translated and nothing is cut off.
16. **Earlier content unchanged:** Story stages, Curated Missions and the M41a board play as before; Safeguard's Start still says it opens in M41c.

### M41b follow-up: the briefing shows the place and the troublemakers; enemies from every stage (Guo, 2026-12-30)

Same commands as M41b (before it is merged, check out `claude/project-thread-n22af6`; after, `main`).

1. Open `http://localhost:5173/?hublab=stage7` (or your own profile), Mission Hub → **Random Operations** → Defeat. The board has a new row **Enemies**: *From every cleared stage* (default) or *From this place's own stage*.
2. Keep *From every cleared stage*, pick a hero, **Generate**. On the right the duty-room window is replaced by the **picture of the generated place** (the same backdrop you fight on), with its name and *Troublemakers in this operation* underneath: one still per enemy type, the **★ Operation Captain** first with an orange frame.
3. The briefing's guide line now reads *Next: check the place and the troublemakers, then Start; Regenerate for another draw*, and a new line **Enemies** says which source was used.
4. **Regenerate** a few times: the picture and the troublemakers change with each draw. Enemies from different stages appear together, including Stage 5's people in other places and other stages' troublemakers in Stage 5's storehouse and trade entrance.
5. Back to the board, choose **From this place's own stage**, Generate: every troublemaker shown comes from the place's own stage (e.g. only Stage 6 enemies in the Stage 6 district). Some places may not be offered at low difficulties if their stage has too few kinds of enemies.
6. **Start**: the place you fight on matches the picture, and the enemies are the ones shown.
7. Switch to 简体中文 and Deutsch: the Enemies row, its two choices, the briefing line and the troublemakers heading are translated.

### M41b follow-up 2: cover, weapons and mounted troublemakers on the board (0.41.2, Guo, 2026-12-30)

Before it is merged, check out `claude/project-thread-n22af6` (same commands as M41b); after, `main`.

1. **Version:** the corner shows 0.41.2.
2. Open `http://localhost:5173/?hublab=stage7` (or your own profile with many stages cleared), Mission Hub → **Random Operations** → Defeat. Under *Enemies* there are three new rows: **Cover and props** (*This place's own* / *Extra cover from cleared places*), **Weapons at the start** (*This place's own* / *Extra weapons on the floor*) and **Mounted troublemakers** (*None* / *From wave 3, in wide places*).
3. Switch all three on and **Generate**. The briefing has a new **Extras** line, for example *3 extra props · on the floor: Tire Iron, Short Automatic, Folding Road Baton · 2 mounted*. In a narrow place it says there are no mounted ones (the place is too narrow). With only Stages 1 and 2 cleared it says no extra props yet.
4. Mounted troublemakers show in the troublemakers strip with *· mounted* after their name.
5. **Start.** Props from other places (crates, barriers, guardrails, Stage 6 to 8 furniture) stand on the floor away from the edges and the middle, and can be broken. The listed weapons lie on the floor and can be picked up. Breaking a lent prop does not cost Objective points (only the place's own protected scenery counts).
6. From wave 3 a rider waits at an edge, marks its lane with a warning, rides through, and after enough hits dismounts safely and fights on foot. At most one rider per wave.
7. Troublemakers no longer get stuck walking into a crate or guardrail: they step round it.
8. In wave 5, when the captain goes down, a disguised escort (a "merchant" who has not shown himself yet) leaves with the others.
9. Switch everything back to *This place's own* / *None*: no Extras line, and the operation is as before.
10. Switch to 简体中文 and Deutsch: the three rows, their choices and the Extras line are translated.
11. **Rider size (Guo's finding, 2026-12-30):** generate with *Mounted troublemakers* on until the strip shows a bike rider (*Bike Pursuer*, *Bike Interceptor* or *Harrier · mounted*) and play to that wave. The rider on the motorbike is now about the size of the same rider on foot and of the heroes, like the horse riders. The bikes in their own stages (Reedwater, Stage 4, Medicine Road) keep the size they had there.

### Two-player camera no longer jumps when a hero goes down (Guo, 2026-12-30)

Before it is merged, check out `claude/project-thread-ebczqs`; after, `main`.

1. Open `http://localhost:5173/?hublab=stage7` (or your own profile), Mission Hub → **Random Operations** → Defeat, with **two players** on one PC (keyboard and a controller, or two controllers). Generate and Start.
2. Walk the two heroes apart, one to each side of the screen.
3. Let one hero be beaten (stop defending him). The camera now **pans smoothly** to the other hero over about a second; the standing hero no longer seems to be thrown to the middle of the screen.
4. Finish the wave: at the intermission the beaten hero stands up, and the camera pans back to the middle of the two just as calmly.
5. **Ordinary following unchanged:** in a wide Stage 7 or Stage 8 room (campaign or Lab), run and dash right with one hero: the room keeps moving with him past the middle of the picture, as fixed in M39c/M40b.
6. While the camera pans, the orange off-screen warning arrows still sit at the screen edges.

#### Follow-up: the same calm camera in the whole game (Guo, 2026-12-30)

Same branch. Every fight in the game (story stages, Curated Missions, the side modes and Random Operations) uses the camera fixed above; the bike and horse rides had their own camera and now pan the same way.

7. **Story stage, two players:** play a wide room of any stage (for example a Stage 7 or Stage 8 room) with two players, walk apart and let one hero be beaten: the camera glides to the other hero, as in Defeat.
8. **Ride, two players:** play a bike or horse ride with two players (Reedwater, Stage 3's gallop, Stage 4 or Medicine Road). When one rider crashes out of the ride, the road glides forward to the other rider instead of jumping. Normal riding looks exactly as before.
9. **New room:** go through an exit into the next room or a new ride. The new room appears at once where it starts; it does not slide across from where the last one ended.

## M41c: Random Operations, Safeguard (0.41.3)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-882slm
git pull origin claude/project-thread-882slm
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. For a test profile with many stages cleared, open `http://localhost:5173/?hublab=stage7`.

### Test steps

1. **Version:** the corner shows 0.41.3.
2. Mission Hub → **Random Operations** → choose **Safeguard**. The same rows as Defeat are there: *Enemies*, *Cover and props*, *Weapons at the start*, *Mounted troublemakers* (now *In the later waves of wide places*). Pick a hero and **Generate**.
3. **Briefing:** the place's picture, under it **You protect** with a picture of the person or object and its name (one of four people: water engineer, elderly resident, clinic courier, field researcher; or four objects: radio relay, cold box, water kit, seed box), then the troublemakers. The **Start** button is enabled and says *Protect the target until the responders take over*.
4. **Start.** The heroes stand on both sides of the target. The Safeguard panel (top) shows *Phase 1 of 3 · Establish the Perimeter*, the target with its condition (e.g. *Secure*), and the guide line says what to do next. Music: *Until Help Arrives, Perimeter*.
5. **Warned attack:** a troublemaker walks to the target and starts working on it: a blinking red ring under him, a red line to the target, a round progress mark over his head and *Threatening ... · n %* / *Breaking ... · n %* with *Stop the attacker!*; a warning sound plays. Hit him before the mark is full: *Attack stopped in time* shows. If it completes, the target drops one step (person: Secure → Strained → Critical; object: Stable → Damaged → Critical) and the picture of the target changes. Solo only one attacker works at a time; in co-op at most two, never starting together.
6. **Phase 2 · Protection Pressure:** the panel shows **Extraction n %** filling over about four minutes, with a tick sound at each quarter. Music changes to *Threats*, then *Hold the Line* past half. The perimeter posts appear on both sides of the target. When it is full: *Extraction ready* and the lamp on the extraction post lights.
7. **Stabilization:** once the target is one or two steps down (from half of phase 2 on), a kit appears beside it and the panel says *Stabilization ready*. Stand next to the target and **hold Grab / Interact**: a ring fills over your hero; when full, the target is one step better (*... steadied*), a person shows the relieved pose. It works once per operation. Getting hit stops the hold.
8. **Mounted troublemakers (with that row on, in a wide place, from phase 2):** a rider still aims at the line you stand on, with the same lane warning. If you stand on the target's line between the rider and the target, the rider comes, but brakes and turns before the target (you can be hit, the target never). If you stand right next to the target, the rider takes the nearest free line beside it instead; you are safe from the ride there, but troublemakers on foot still come for you and the target.
9. **Cover and props:** with that row on, the extra props never stand between the target and the extraction post (the way out stays clear).
10. **Phase 3 · Secure the Transfer:** after the last group, the two responders (team lead and medic) walk in from the extraction side. For a person the medic kneels and helps them up and they walk off together; for an object the lead closes it into the transport case and carries it away. Music: *Extraction*, then *Safe Transfer*.
11. **Result:** *Safe Transfer* with the target's picture, rank and points, four lines (Objective = final condition, Combat, Efficiency = warned attacks stopped, Difficulty), the lowest condition and whether stabilization was used. **Play this operation again** and **Back to the board** work.
12. **Losing the target:** let three attacks complete (without the SAFEPASSAGE cheat): a person ends in *Emergency evacuation*, an object in *Lost* (its picture greyed); no rank, no points. Letting every hero go down gives *Regroup and Retry*.
13. **SAFEPASSAGE cheat:** with it on, the target never goes past *Critical*; the result says *Cheat-Assisted* without a rank.
14. **Co-op:** choose *Co-op on this device*, two heroes: two attackers can work at once (one after the other), a downed partner stands up between phases.
15. **Lab:** the *Operations* panel has **Start a Safeguard operation · 1P / 2P**, **Finish the extraction** and **One step worse for the target**, plus *End this wave* to skip a phase.
16. **Languages:** switch to 简体中文 and Deutsch: the panel, warnings, call-outs, guide lines, briefing and result are translated and nothing is cut off.
17. **Defeat unchanged:** a Defeat operation plays as before.

### M41c follow-up: prop sizes and the white walk border (Guo, 2026-12-30)

Same commands as M41c (branch `claude/project-thread-882slm` until it is merged).

1. **Safeguard props:** play Safeguard until the target is one or two steps down and the stabilization kit appears. The bag, bottle and blanket are now about knee high beside the person (the bottle about the size of a hand). The perimeter barriers are about waist high, and the transport case the responders close an object into is about as big as a suitcase.
2. **Borrowed cover:** generate Defeat or Safeguard with *Cover and props* on until the Extras line names props in a place that lends the Stage 3 timber barrier (the heavy wooden stand). In an operation it is now a quarter smaller, about the size of a sawhorse. In Stage 3 itself it keeps its old size. The other borrowed props (crates, road barriers, guardrails, kiosks, benches, shelves, crowd barriers) were measured and keep their size.
3. **White border:** pick up the **Short Control Baton** with River and walk: there is no light rim round her any more. Do the same with Mountain, Fire and Wind, in both outfits, and also with the **Tire Iron**. Mountain's cudgel, hook rescue and utility hook pictures were cleaned the same way.
4. **Crouching people (Guo, 2026-12-30):** in Safeguard with a person to protect, let the condition drop (Strained: crouching; Critical: sitting on the ground) and use the stabilization (being steadied). The person's head stays the size it has standing; they no longer grow when they crouch or sit. The same holds for the team lead and the medic when they kneel during the transfer. Check all four people (water engineer, elderly resident, clinic courier, field researcher); the Lab's *One step worse for the target* button gets there quickly.

## M41d: Random Operations, records, sharing and acceptance (0.41.4)

Before it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout claude/project-thread-t39zi0
git pull origin claude/project-thread-t39zi0
pnpm install
pnpm dev
```

After it is merged:

```powershell
cd C:\AI\Claude\FightForPeace
git fetch origin
git checkout main
git pull origin main
pnpm install
pnpm dev
```

Open `http://localhost:5173/?hublab=stage7` (if Vite prints another port, use that one). Stop the server with `Ctrl+C`. Your saves are not touched. For a **second profile**, open the same address in a private (InPrivate) window or another browser: it starts with its own empty storage.

### Test steps

1. **Version:** the corner shows 0.41.4.
2. **Share code:** Mission Hub → **Random Operations** → Safeguard, solo, Normal, pick a hero, **Generate**. The briefing shows a **Share code** of 20 characters in four groups of five (like `28H1A-KVY64-M0000-4FXR4`) with **Copy code** and **Export file**.
3. **Save Operation:** on the briefing type a name (try `Night <b>shift</b>`: the angle brackets are removed, at most 32 characters are kept) and press **Save Operation**: *Saved as "…"*. **Update Name** and **Save as Copy** now show; try both. Back on the board, **Saved operations** lists them with Open, Export and Delete (Delete asks a second time with *Delete it for good*).
4. **Export file:** press **Export file**: a `.ffp-operation` file lands in your downloads.
5. **Regenerate Variant:** on the briefing, pick another difficulty (or objective, or player count) under **Regenerate Variant**: a different operation with a different code opens. The original is unchanged.
6. **Rewards:** play the operation to *Safe Transfer*. The result shows **Rewards**: *Completion*, *First clear of this objective, difficulty and player count*, the rank line and Hero Mastery, with the total in Credits. **Play this operation again** and win again: only *Completion* (and the difference if the rank is better). Save Operation is on the result too.
7. **Failure and cheats:** lose an operation (let the target be lost, or every hero go down): *Nothing is paid…*; with a cheat on: *Cheat-Assisted: no Credits, rank, record or achievement.*
8. **Records:** Records shows the **Operations** achievement group with four icons (*The Line Held*, *Help Arrived*, *Seasoned Responders* with n/2, *Shared Duty*) and a **Random Operations** scoreboard with one line per category (objective, solo or co-op, difficulty).
9. **Run Archive:** Mission Hub → Run Archive: the operation is listed with its name and code; **Replay** reopens its briefing.
10. **Second profile, code:** in the private window (step above), Random Operations → **Open a shared operation**, type or paste the code from step 2 and **Open code**: the same place, target and troublemakers. Play it through: the rewards include *Achievement · Shared Duty*.
11. **Character pad:** press **Type the code with the character pad**, enter the code only with the pad (with a gamepad if you have one), *Remove the last character* works.
12. **Mistyped code:** change one character: *That code does not check out…*; a code that is too short: *A share code has 20 characters…*.
13. **Second profile, file:** **Open a file** and choose the file from step 4: the operation opens with its name.
14. **Spoiler-safe report:** in a fresh private window open `http://localhost:5173/?hublab=stage2` and open a code made from later places (e.g. a Defeat code from the Stage 7 profile): only *Complete Stage N to play this operation* shows, never an enemy, place or target name.
15. **Guide:** the Guide has the chapter **Civil-Protection Operations**.
16. **Wi-Fi co-op (two PCs):** on the host, generate a co-op operation and keep the briefing open (or save it), then Wi-Fi → Host: the lobby offers *Random Operation*. The guest joins; the difficulty is the operation's. Both can be ready, the operation starts on both PCs, and each PC records its own player's result. A guest whose profile has not cleared the content sees the spoiler-safe line and cannot be ready.
17. **Languages:** switch to 简体中文 and Deutsch: the board, saved operations, the code and file lines, the rewards and the Guide chapter are translated and nothing is cut off.
18. **Earlier modes unchanged:** a Defeat and a Safeguard operation still play as before; Story stages are unchanged.

### M41d follow-up: camera, perimeter barriers and the cache menu (Guo, 2027-01-01)

Same commands as M41d (branch `claude/project-thread-t39zi0` until it is merged). Open `http://localhost:5173/?hublab=stage7`.

1. **Camera and background:** generate a few operations in places borrowed from Stages 1 to 6 and the side modes (for example the transfer yard, the storehouse, the quarry, the district, the clinic) and walk from one end to the other. Past the middle of the screen the floor and the back wall keep moving with you (the picture repeats, every other copy mirrored). The scene no longer looks stuck while the camera waits. Story stages look as before; a wide room there now scrolls the same way.
2. **Perimeter barriers:** in Safeguard, once phase 2 begins the two yellow barriers stand on both sides of the target. Walk into one from the front, the back and the sides: your hero stops at it and walks round it. Troublemakers step round it too, and nobody gets stuck there.
3. **Cache menu:** after waves 2 and 4 of Defeat, the caches are chosen with **up / down** (W / S or the stick up and down). Left and right do nothing there. The hint and the guide line show ▲ ▼.
4. **Mission Hub (Guo, 2027-01-01, second round):** Mission Hub → **Random Operations**: *Defeat* and *Safeguard* no longer say *Not installed*; once Stage 1 is completed they show as open and lead to the operations board.
5. **Extraction post:** in Safeguard, walk into the flag on its tripod (the extraction post) from every side: your hero stops at it and walks round it. Enemies entering there are pushed beside it and nobody gets stuck.
