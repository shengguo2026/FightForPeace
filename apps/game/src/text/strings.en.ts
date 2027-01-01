import { ARENA_TEXT, GRADE_TEXT, STAGE_TEXT, TEXT } from './en';
import { M11_EN } from './strings.m11';
import { M12_EN } from './strings.m12';
import { M13_EN } from './strings.m13';
import { M14_EN } from './strings.m14';
import { M15_EN } from './strings.m15';
import { M17_EN } from './strings.m17';
import { M18_EN } from './strings.m18';
import { M19_EN } from './strings.m19';
import { M20_EN } from './strings.m20';
import { M21_EN } from './strings.m21';
import { M22_EN } from './strings.m22';
import { M24_EN } from './strings.m24';
import { M25_EN } from './strings.m25';
import { M26_EN } from './strings.m26';
import { M27_EN } from './strings.m27';
import { M28_EN } from './strings.m28';
import { M30_EN } from './strings.m30';
import { M31_EN } from './strings.m31';
import { M31B_EN } from './strings.m31b';
import { M32B_EN } from './strings.m32b';
import { M32C_EN } from './strings.m32c';
import { M31C_EN } from './strings.m31c';
import { M32_EN } from './strings.m32';
import { M33_EN } from './strings.m33';
import { M33B_EN } from './strings.m33b';
import { M33C_EN } from './strings.m33c';
import { M34_EN } from './strings.m34';
import { M34B_EN } from './strings.m34b';
import { M34C_EN } from './strings.m34c';
import { M34D_EN } from './strings.m34d';
import { M36_EN } from './strings.m36';
import { M36B_EN } from './strings.m36b';
import { M36C_EN } from './strings.m36c';
import { M36D_EN } from './strings.m36d';
import { M36E_EN } from './strings.m36e';
import { M37_EN } from './strings.m37';
import { M37B_EN } from './strings.m37b';
import { M37C_EN } from './strings.m37c';
import { M37D_EN } from './strings.m37d';
import { M38_EN } from './strings.m38';
import { M38C_EN } from './strings.m38c';
import { M39E_EN } from './strings.m39e';
import { M40_EN } from './strings.m40';
import { M38D_EN } from './strings.m38d';
import { M39_EN } from './strings.m39';
import { M39B_EN } from './strings.m39b';
import { M40B_EN } from './strings.m40b';
import { GUIDE_EN } from './strings.guide';
import { M40C_EN } from './strings.m40c';
import { M40D_EN } from './strings.m40d';
import { M40E_EN } from './strings.m40e';
import { M40F_EN } from './strings.m40f';
import { M41_EN } from './strings.m41';
import { M41B_EN } from './strings.m41b';
import { M41C_EN } from './strings.m41c';
import { M41D_EN } from './strings.m41d';
import { M39C_EN } from './strings.m39c';
import { M39D_EN } from './strings.m39d';
import { M35_EN } from './strings.m35';
import { M35B_EN } from './strings.m35b';
import { LOADING_EN } from './strings.loading';
import { MOVES_EN } from './strings.moves';
import { LABELS_EN } from './strings.labels';

/**
 * M10 English base catalogue. Every key here must exist in strings.zh-CN.ts and
 * strings.de.ts (tests/lint/catalogues.test.ts). Prompt tokens `{action:…}` and
 * `{dir:…}` are drawn from each player's own bindings; `{name}` values are filled in.
 * No string names a key or button (tests/lint/prompt-text.test.ts).
 */
type Prefixed<P extends string, T> = { [K in keyof T & string as `${P}${K}`]: string };
function prefixed<P extends string, T extends Record<string, string>>(p: P, o: T): Prefixed<P, T> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v])) as Prefixed<P, T>;
}

const SHELL = {
  'title.logo': 'Fight For Peace',
  'title.subtitle': 'Stage 1 · The Broken Water Pact',
  'common.back': 'Back',
  'common.confirm': 'Confirm',
  'common.cancel': 'Cancel',
  'common.next': 'Next',
  'common.on': 'On',
  'common.off': 'Off',
  'common.yes': 'Yes',
  'common.no': 'No',
  'common.player': 'Player {n}',
  'common.later': 'Opens in a later update.',
  'common.navHint':
    'Choose with {dir:Up}{dir:Down}, confirm with {action:Attack}, back with {action:Pause}',

  // --- first-launch setup ---
  'setup.title': 'Welcome to Fight For Peace',
  'setup.intro': 'A few choices before the village. Everything can be changed later in Settings.',
  'setup.language': 'Language',
  'setup.subtitles': 'Subtitles',
  'setup.subtitleSize': 'Subtitle size',
  'setup.accessibility': 'Essential accessibility',
  'setup.layout': 'Keyboard layout',
  'setup.layoutHint':
    'Pick the letters printed on your keyboard, so the game shows the right key names.',
  'setup.device': 'Your controls',
  'setup.devicePrompt': 'Press any key on the keyboard or any button on a gamepad.',
  'setup.deviceKeyboard': 'Keyboard',
  'setup.deviceGamepad': 'Gamepad',
  'setup.name': 'Profile name',
  'setup.defaultName': 'Player',
  'setup.start': 'Go to the village',
  'setup.step': 'Step {n} of {total}',

  // --- village command menu ---
  'menu.continue': 'Continue',
  'menu.continueDetail': '{stage} · beat {beat} · {difficulty}',
  'menu.play': 'Play',
  'menu.academy': 'Academy',
  'menu.academyDetail': 'The Combat Lab: practise moves, recipes and defense.',
  'menu.store': 'Village Store',
  'menu.records': 'Collection and Records',
  'menu.guide': 'Guide',
  'menu.settings': 'Settings',
  'menu.profile': 'Profile: {name}',
  'menu.readOnly': 'This profile is open in another tab: changes here are not saved.',
  'menu.noStorage':
    'This browser does not allow saving: progress is kept only until you close the tab.',
  'menu.recovered': 'The last save was damaged; the previous copy was loaded.',
  'menu.storageServer': 'Saves: your user folder',
  'menu.storageBrowser': 'Saves: this browser',
  'menu.storageMemory': 'Saves: not kept',
  'menu.version': 'Version {v}',

  // --- play flow ---
  'play.modeTitle': 'Choose how to play',
  'play.solo': 'Solo',
  'play.soloDetail': 'One hero, one player.',
  'play.coop': 'Same-device co-op',
  'play.coopDetail': 'Two players on this computer: keyboard halves or gamepads.',
  'play.lobbyTitle': 'Players',
  'play.lobbyJoin':
    'Player 2: press {action:Attack} on the other keyboard half or a free gamepad to join',
  'play.lobbyProfile': 'Profile',
  'play.lobbyGuest': 'Guest (not saved)',
  'play.lobbyDevice': 'Controls: {device}',
  'play.lobbyReady': 'Ready',
  'play.lobbyNotReady': 'Not ready',
  'play.lobbyToggleReady': 'Press {action:Attack} when ready',
  'play.lobbyLeave': 'Leave',
  'play.lobbyWaiting': 'Waiting for every player to be ready',
  'play.stageTitle': 'Stage and difficulty',
  'play.stage': 'Stage',
  'play.difficulty': 'Difficulty',
  'play.continues': 'Continues: {n}',
  'play.heroesTitle': 'Choose your heroes',
  'play.heroPick': 'Choose with {dir:Left}{dir:Right}, confirm with {action:Attack}',
  'play.heroTaken': 'Chosen by Player {n}',
  'play.heroConfirmed': 'Confirmed',
  'play.heroChange': '{action:Pause} to change',
  'play.introTitle': 'The Broken Water Pact',
  'play.skip': 'Skip',
  'play.skipHint': '{action:Attack} next · {action:Pause} skip',
  'play.briefingTitle': 'The elder’s briefing',
  'play.objective': 'Objective',
  'play.loadout': 'Loadout',
  'play.transcript': 'Transcript',
  'play.readyTitle': 'Ready?',
  'play.start': 'Start',
  'play.readyHint': 'Every player confirms with {action:Attack}',
  'play.readyWaiting': 'Waiting for Player {n}',

  // --- elder and story (Stage 1) ---
  'speaker.elder': 'Elder',
  'speaker.narrator': 'Narrator',
  'intro.1':
    'For as long as anyone remembers, the river fed the fields, turned the mill and kept the village alive.',
  'intro.2': 'Then, one morning, the water stopped.',
  'intro.3': 'Upstream, a faction closed the old sluice gate and claimed the river for itself.',
  'intro.4': 'Their commander holds the bridge, and nobody crosses without his leave.',
  'intro.5': 'Villagers who protested were taken to work the mill for the faction.',
  'intro.6': 'The elder called the village’s two protectors to his table.',
  'brief.1': 'The fields are cracking and the wells are low. We cannot wait for the rain.',
  'brief.2':
    'Cross the dry fields to the bridge. The faction’s recruits are young and frightened; send them home, do not break them.',
  'brief.3': 'Our workers are held at the mill. Free them first: nobody is left behind.',
  'brief.4': 'Look closely along the dry canal. These people did not find their iron by chance.',
  'brief.5': 'At the sluice gate, stop the commander and let the river flow again.',
  'brief.objective': 'Reach the sluice gate, free the workers, and open the river.',

  // --- HUD ---
  'hud.health': 'Health',
  'hud.defense': 'Defense',
  'hud.attack': 'Attack',
  'hud.ready': 'ULTIMATE READY',
  'hud.continues': 'Continues {n}',
  'hud.objective': 'Objective: {text}',
  'hud.down': 'DOWN',
  'hud.combo': '{n} hits',

  // --- pause ---
  'pause.title': 'Paused',
  'pause.resume': 'Resume',
  'pause.moves': 'Move List',
  'pause.howTo': 'How to Play',
  'pause.controls': 'Controls',
  'pause.access': 'Accessibility and Audio',
  'pause.objective': 'Current Objective',
  'pause.restart': 'Restart from Checkpoint',
  'pause.village': 'Return to Village',
  'pause.locked': 'Difficulty {difficulty} and the loadout stay locked during the stage.',
  'pause.confirmRestart': 'Restart from the last checkpoint? Progress since then is lost.',
  'pause.confirmVillage': 'Return to the village? Your last checkpoint stays saved for Continue.',
  'pause.coopConfirm': 'Both players must agree: Player {n}, confirm with {action:Attack}.',
  'pause.howTo1':
    'Move with {dir:Up}{dir:Left}{dir:Down}{dir:Right}; tapping a direction twice dashes.',
  'pause.howTo2': '{action:Attack} attacks; press it again as a hit lands to continue the string.',
  'pause.howTo3': '{action:Jump} jumps; {action:Attack} in the air attacks from above.',
  'pause.howTo4': '{action:Guard} guards. Pressed just before a hit it becomes an Exact Block.',
  'pause.howTo5':
    '{action:Special} uses a Special; {action:Ultimate} with a full bar uses an Ultimate.',
  'pause.howTo6': 'Next to someone, {action:Interact} grabs; next to a worker, hold it to help.',
  'pause.accessHint': 'Presentation and audio changes apply at once and never change the fight.',

  // --- results ---
  'results.again': 'Play again',
  'results.village': 'Return to Village',
  'results.continued': 'continued from beat {n}',
  'results.line1': 'Time {time} · continues used {n}',
  'results.line2': 'Enemies defeated {defeated} · surrendered {surrendered} · fled {fled}',
  'results.line3': 'Damage taken {damage} · food eaten {food}',
  'results.line4': 'Downs {downs} · partner revives {revives}',
  'results.saved': 'Saved to your records.',

  // --- records ---
  'records.title': 'Collection and Records',
  'records.stage': 'Story stages',
  'records.clears': 'Clears: {n}',
  'records.best': 'Best grade: {grade}',
  'records.time': 'Best time: {time}',
  'records.highest': 'Highest difficulty: {difficulty}',
  'records.none': 'Not cleared yet',
  'records.archive': 'Recent runs',
  'records.archiveEmpty': 'No runs yet.',
  'records.collection': 'The collection fills as you discover people, places and things.',

  // --- settings ---
  'settings.title': 'Settings',
  'settings.gameplay': 'Gameplay',
  'settings.controls': 'Controls',
  'settings.accessibility': 'Accessibility',
  'settings.audio': 'Audio',
  'settings.display': 'Display',
  'settings.language': 'Language',
  'settings.profile': 'Profile Data',
  'scope.profile': 'Profile',
  'scope.device': 'Device',
  'scope.session': 'Session',
  'scope.assisted': 'Assisted',
  'scope.profileHint': 'Saved in your profile and in its backups.',
  'scope.deviceHint': 'Saved on this computer for every profile.',
  'settings.facing': 'Facing',
  'settings.facingManual': 'Manual: you turn by moving',
  'settings.facingAssisted': 'Assisted: you turn toward the nearest enemy',
  'settings.facingHint': 'Changes only how your hero turns; it is not an Assisted Ruleset.',
  'settings.promptStyle': 'Button prompt style',
  'settings.promptAuto': 'Automatic (from the gamepad)',
  'settings.promptHint': 'Which gamepad symbols the prompts show.',
  'settings.remap': 'Remap controls',
  'settings.remapHint': 'Choose an action, then press the new key or button.',
  'settings.hudScale': 'HUD size',
  'settings.highContrast': 'High contrast',
  'settings.readableFont': 'Readable font',
  'settings.reducedFlashing': 'Reduced flashing',
  'settings.reducedShake': 'Reduced camera shake and particles',
  'settings.subtitleSize': 'Subtitle size',
  'settings.subtitleBackground': 'Subtitle background',
  'settings.speakerLabels': 'Speaker labels',
  'settings.size.small': 'Small',
  'settings.size.medium': 'Medium',
  'settings.size.large': 'Large',
  'settings.presentationHint':
    'Presentation only: the fight, its timing and your results are unchanged.',
  'settings.volumeMaster': 'Master volume',
  'settings.volumeMusic': 'Music',
  'settings.volumeEffects': 'Sound effects',
  'settings.volumeVoice': 'Voices',
  'settings.audioHint':
    'Cinematic clips play their own sound at the Music level; warnings and hits use Sound effects.',
  'settings.uiScale': 'Interface size',
  'settings.uiScaleHint': 'Bigger or smaller menus and HUD on this computer.',
  'settings.keepChange': 'Keep this size? It changes back in {n} s.',
  'settings.keep': 'Keep',
  'settings.revert': 'Change back',
  'settings.quality': 'Presentation quality',
  'settings.qualityAuto': 'Automatic',
  'settings.qualityHigh': 'High',
  'settings.qualityLow': 'Low',
  'settings.qualityHint': 'Fewer background layers on slow computers. The fight is unchanged.',
  'settings.languageHint': 'The language of menus, subtitles and prompts.',
  'settings.layout': 'Keyboard layout',
  'settings.profileName': 'Profile name',
  'settings.profiles': 'Profiles on this computer',
  'settings.newProfile': 'New profile',
  'settings.useProfile': 'Use',
  'settings.deleteProfile': 'Delete',
  'settings.confirmDelete': 'Delete the profile {name}? Its backups go too.',
  'settings.export': 'Export profiles (.ffpsave)',
  'settings.exportHint': 'Saves a backup file you can copy to another computer.',
  'settings.import': 'Import a backup',
  'settings.importHint': 'Shows what the file holds before anything changes.',
  'settings.importPreview': 'The backup from {date} (version {version}) holds:',
  'settings.importExists': 'already on this computer',
  'settings.importNew': 'new',
  'settings.importMerge': 'Add them (nothing is overwritten)',
  'settings.importReplace': 'Replace the selected profile',
  'settings.importDone': 'Imported. A recovery snapshot was saved first.',
  'settings.importBad': 'This file cannot be imported: {reason}',
  'settings.backups': 'Daily backups',
  'settings.restore': 'Restore',
  'settings.restored': 'Backup restored.',
  'settings.noBackups': 'No backups yet.',
  'settings.storage': 'Where saves are kept: {where}',
  'settings.storageServer':
    'your user folder on this computer (Windows: %LOCALAPPDATA%\\FightForPeace\\saves)',
  'settings.storageBrowser': 'this browser',
  'settings.storageMemory': 'nowhere (this browser blocks saving)',

  // --- remapping ---
  'remap.title': 'Controls',
  'remap.keyboard': 'Keyboard',
  'remap.gamepad': 'Gamepad',
  'remap.groupMovement': 'Movement',
  'remap.groupCombat': 'Combat',
  'remap.groupSystem': 'System',
  'remap.up': 'Up',
  'remap.down': 'Down',
  'remap.left': 'Left',
  'remap.right': 'Right',
  'remap.action.Attack': 'Attack',
  'remap.action.Jump': 'Jump',
  'remap.action.Special': 'Special',
  'remap.action.Guard': 'Guard',
  'remap.action.Ultimate': 'Ultimate',
  'remap.action.Interact': 'Grab and interact',
  'remap.action.TeamAttack': 'Team Attack',
  'remap.action.Dash': 'Dash (extra binding)',
  'remap.action.LowAttack': 'Low attack (extra binding)',
  'remap.action.Pause': 'Pause',
  'remap.listening': 'Press the new key or button for {action} …',
  'remap.conflict': '{key} is already used for {other}.',
  'remap.replace': 'Replace',
  'remap.swap': 'Swap',
  'remap.resetGroup': 'Reset this group',
  'remap.resetDevice': 'Reset everything',
  'remap.preset': 'Preset',
  'remap.presetNumpad': 'Split keyboard with numpad',
  'remap.presetLaptop': 'Split keyboard for laptops',
  'remap.tester': 'Live tester',
  'remap.testerHint': 'Try your controls here; nothing in the game reacts.',
  'remap.apply': 'Apply',
  'remap.applied': 'Saved.',
  'remap.incomplete': 'Every movement direction and Attack, Jump and Pause need a binding.',
  'remap.unassigned': 'Not assigned',
  'remap.guest': 'Guest controls are kept only for this session.',
  'remap.noPad': 'Connect a gamepad and use any of its buttons to remap it.',
} as const;

export const EN = {
  ...SHELL,
  ...M11_EN,
  ...M12_EN,
  ...M13_EN,
  ...M14_EN,
  ...M15_EN,
  ...M17_EN,
  ...M18_EN,
  ...M19_EN,
  ...M20_EN,
  ...M21_EN,
  ...M22_EN,
  ...M24_EN,
  ...M25_EN,
  ...M26_EN,
  ...M27_EN,
  ...M28_EN,
  ...M30_EN,
  ...M31_EN,
  ...M31B_EN,
  ...M32B_EN,
  ...M32C_EN,
  ...M31C_EN,
  ...M32_EN,
  ...M33_EN,
  ...M33B_EN,
  ...M33C_EN,
  ...M34_EN,
  ...M34B_EN,
  ...M34C_EN,
  ...M34D_EN,
  ...M35_EN,
  ...M35B_EN,
  ...M36_EN,
  ...M36B_EN,
  ...M36C_EN,
  ...M36D_EN,
  ...M36E_EN,
  ...M37_EN,
  ...M37B_EN,
  ...M37C_EN,
  ...M37D_EN,
  ...M38_EN,
  ...M38C_EN,
  ...M38D_EN,
  ...M39E_EN,
  ...M40_EN,
  ...M39_EN,
  ...M39B_EN,
  ...M40B_EN,
  ...GUIDE_EN,
  ...M40C_EN,
  ...M40D_EN,
  ...M40E_EN,
  ...M40F_EN,
  ...M41_EN,
  ...M41B_EN,
  ...M41C_EN,
  ...M41D_EN,
  ...M39C_EN,
  ...M39D_EN,
  ...LOADING_EN,
  ...MOVES_EN,
  ...LABELS_EN,
  ...prefixed('prompt.', TEXT),
  ...prefixed('run.', STAGE_TEXT),
  ...prefixed('arena.', ARENA_TEXT),
  ...prefixed('grade.', GRADE_TEXT),
};
