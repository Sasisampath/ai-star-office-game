import { getPromotionLevel, PROMOTION_LADDER } from './reputationSystem.js';

export interface PromotionProgress {
  previousScore: number;
  reputationScore: number;
}

export interface PromotionEvent {
  type: 'promotion' | null;
  title: string;
  message: string;
  badge?: string;
}

export function getPromotionEvent(progress: PromotionProgress): PromotionEvent {
  const previousLevel = getPromotionLevel(progress.previousScore);
  const nextLevel = getPromotionLevel(progress.reputationScore);

  if (nextLevel.minScore <= previousLevel.minScore) {
    return { type: null, title: '', message: '' };
  }

  const isFinal = nextLevel.name === PROMOTION_LADDER[PROMOTION_LADDER.length - 1].name;
  return {
    type: 'promotion',
    title: isFinal ? 'Office AI-Star' : `${nextLevel.name} Promotion`,
    message: isFinal
      ? 'You are now the Office AI-Star.'
      : `Your AI decisions unlocked a promotion to ${nextLevel.name}.`,
    badge: `${nextLevel.name} Unlocked`,
  };
}
