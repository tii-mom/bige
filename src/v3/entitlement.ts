/** UI-only rehearsal state. Never an entitlement, transaction receipt or proof of payment. */
export type PremiumPreviewState = 'unavailable' | 'synthetic-preview';
export type PremiumPreviewInput = {
  syntheticExample?: boolean;
  rehearsalEnabled?: boolean;
  hostname?: string;
};
const LOOPBACK = new Set(['localhost','127.0.0.1','[::1]']);
export function getPremiumPreviewState(input?: PremiumPreviewInput): PremiumPreviewState {
  if (!input || input.syntheticExample !== true || input.rehearsalEnabled !== true) return 'unavailable';
  // Caller must supply the actual browser hostname, not report/import/query/hash fields.
  if (typeof input.hostname !== 'string' || !LOOPBACK.has(input.hostname)) return 'unavailable';
  return 'synthetic-preview';
}
// There is intentionally no valid/paid/unlocked state or token creation/verification function.
