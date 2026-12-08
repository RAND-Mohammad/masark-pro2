import AsyncStorage, { captureDataScope } from './scoped-storage';
import { professionalCertificationIds } from '../constants/professional-certifications';

// Where a certification in My Plan stands before it is earned (earning it is stored
// with the professional certifications). Kept on this device only, like skill confirmations.
export const CERTIFICATION_PREP_KEY = 'masarak-certification-prep-v1';
export const CERTIFICATION_PREP_CHECKS = 3;
export type CertificationPrep = { stage: 0 | 1; checks: number[] };
export type CertificationPrepMap = Record<string, CertificationPrep>;
let pending: Promise<unknown> = Promise.resolve();

export function parseCertificationPrep(value: unknown): CertificationPrepMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: CertificationPrepMap = {};
  for (const [id, entry] of Object.entries(value as Record<string, unknown>).slice(0, 60)) {
    if (!professionalCertificationIds.has(id) || !entry || typeof entry !== 'object') continue;
    const { stage, checks } = entry as { stage?: unknown; checks?: unknown };
    result[id] = {
      stage: stage === 1 ? 1 : 0,
      checks: Array.isArray(checks) ? [...new Set(checks.filter((index): index is number => Number.isInteger(index) && index >= 0 && index < CERTIFICATION_PREP_CHECKS))].sort() : [],
    };
  }
  return result;
}

export async function readCertificationPrep(): Promise<CertificationPrepMap> {
  const raw = await AsyncStorage.getItem(CERTIFICATION_PREP_KEY);
  if (!raw) return {};
  try { return parseCertificationPrep(JSON.parse(raw)); } catch { return {}; }
}

export function changeCertificationPrep(id: string, change: (current: CertificationPrep) => CertificationPrep): Promise<CertificationPrepMap> {
  const scope = captureDataScope();
  const operation = pending.then(async () => {
    scope.assertCurrent();
    if (!professionalCertificationIds.has(id)) throw new Error('Unknown certification');
    const current = await readCertificationPrep();
    const next = parseCertificationPrep({ ...current, [id]: change(current[id] ?? { stage: 0, checks: [] }) });
    await AsyncStorage.setItem(CERTIFICATION_PREP_KEY, JSON.stringify(next));
    scope.assertCurrent();
    return next;
  });
  pending = operation.catch(() => undefined);
  return operation;
}
