export type Difficulty = 'cakewalk' | 'easy' | 'medium' | 'hard' | 'extreme';

export interface MathTopic {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'advanced' | 'specialized';
}

export const MATH_TOPICS: MathTopic[] = [
  { id: 'arithmetic', name: 'Arithmetic', description: 'Basic numbers and operations', category: 'core' },
  { id: 'algebra-1', name: 'Algebra 1', description: 'Equations and inequalities', category: 'core' },
  { id: 'algebra-2', name: 'Algebra 2', description: 'Polynomials and functions', category: 'core' },
  { id: 'algebra-3', name: 'Algebra 3', description: 'Advanced algebraic structures', category: 'core' },
  { id: 'precalculus', name: 'Precalculus', description: 'Trigonometry and complex numbers', category: 'core' },
  { id: 'calculus-limits', name: 'Calculus: Limits', description: 'Continuity and limits', category: 'advanced' },
  { id: 'calculus-derivatives', name: 'Calculus: Derivatives', description: 'Rates of change', category: 'advanced' },
  { id: 'calculus-integrals', name: 'Calculus: Integrals', description: 'Area and accumulation', category: 'advanced' },
  { id: 'linear-algebra', name: 'Linear Algebra', description: 'Matrices and vectors', category: 'advanced' },
  { id: 'differential-equations', name: 'Differential Equations', description: 'Modeling change', category: 'advanced' },
  { id: 'discrete-math', name: 'Discrete Math', description: 'Logic and combinatorics', category: 'advanced' },
  { id: 'statistics', name: 'Statistics & Probability', description: 'Data and chance', category: 'advanced' },
  { id: 'complex-numbers', name: 'Complex Numbers', description: 'Imaginary and real parts', category: 'specialized' },
  { id: 'topology', name: 'Topology', description: 'Space and shapes', category: 'specialized' },
];

export const DIFFICULTY_CONFIG = {
  cakewalk: { xp: 10, coins: 5, duration: 30 },
  easy: { xp: 25, coins: 15, duration: 60 },
  medium: { xp: 100, coins: 50, duration: 120 },
  hard: { xp: 500, coins: 200, duration: 300 },
  extreme: { xp: 2000, coins: 1000, duration: 600 },
};

export const INITIAL_LEVEL_XP = 100;
export const XP_GROWTH_FACTOR = 1.2;

export function calculateLevel(xp: number): number {
  // Use a logarithmic-ish progression for levels
  // Level = floor( (xp / base) ^ (1/growth) )
  if (xp <= 0) return 0;
  
  // Simple progressive threshold: Level 1 = 100, Level 2 = 250, Level 3 = 450, etc.
  let level = 0;
  let xpRequired = INITIAL_LEVEL_XP;
  let totalXPNeeded = xpRequired;
  
  while (xp >= totalXPNeeded) {
    level++;
    xpRequired = Math.floor(xpRequired * XP_GROWTH_FACTOR);
    totalXPNeeded += xpRequired;
  }
  
  return level;
}

export function getXPForLevel(level: number): number {
  if (level <= 0) return 0;
  let totalXP = 0;
  let xpRequired = INITIAL_LEVEL_XP;
  for (let i = 0; i < level; i++) {
    totalXP += xpRequired;
    xpRequired = Math.floor(xpRequired * XP_GROWTH_FACTOR);
  }
  return totalXP;
}

export function getRankTier(level: number): string {
  if (level >= 50) return 'Singularity';
  if (level >= 40) return 'Master';
  if (level >= 25) return 'Expert';
  if (level >= 10) return 'Apprentice';
  return 'Novice';
}
