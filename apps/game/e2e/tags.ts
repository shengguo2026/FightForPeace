/**
 * Tests that run two copies of the game at once (M12, M15). On CI they run in a step of their
 * own with one worker, so no other test shares the runner's memory with the two games
 * (lessons_learned.md AG4).
 */
export const TWO_GAMES = '@two-games';
