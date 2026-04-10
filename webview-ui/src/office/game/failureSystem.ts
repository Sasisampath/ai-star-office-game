import { FAILURE_REPUTATION_THRESHOLD } from './reputationSystem.js';

export const WRONG_ANSWER_STREAK_FAILURE = 3;

export function isMissionFailure(reputationScore: number, wrongAnswersInRow: number): boolean {
  return (
    reputationScore <= FAILURE_REPUTATION_THRESHOLD ||
    wrongAnswersInRow >= WRONG_ANSWER_STREAK_FAILURE
  );
}
