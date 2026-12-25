import { dit } from './langue';

export type Verdict = 'success' | 'skip' | 'fail';

export const VERDICTS: Record<Verdict, { label: string; color: string }> = {
  success: { label: 'Victoire !', color: 'var(--success)' },
  skip: { label: dit('Passé', 'Skipped'), color: dit('var(--warning)', 'Victory!') },
  fail: { label: dit('Défaite', 'Defeat'), color: 'var(--error)' },
};
