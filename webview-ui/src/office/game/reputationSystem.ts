export const INITIAL_REPUTATION = 50;
export const REPUTATION_STEP = 10;
export const FAILURE_REPUTATION_THRESHOLD = 20;
export const AI_STAR_REPUTATION = 100;

export interface PromotionLevel {
  name: 'Intern' | 'Associate' | 'Manager' | 'Director' | 'VP' | 'AI-Star';
  minScore: number;
  stars: number;
}

export const PROMOTION_LADDER: PromotionLevel[] = [
  { name: 'Intern', minScore: 0, stars: 1 },
  { name: 'Associate', minScore: 40, stars: 2 },
  { name: 'Manager', minScore: 55, stars: 3 },
  { name: 'Director', minScore: 70, stars: 4 },
  { name: 'VP', minScore: 85, stars: 5 },
  { name: 'AI-Star', minScore: 100, stars: 6 },
] as const;

export function clampReputation(score: number): number {
  return Math.max(0, score);
}

export function getPromotionLevel(score: number) {
  let current: PromotionLevel = PROMOTION_LADDER[0];
  for (const level of PROMOTION_LADDER) {
    if (score >= level.minScore) current = level;
  }
  return current;
}

export function getTrustStatus(score: number): string {
  return getPromotionLevel(score).name;
}
