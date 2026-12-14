const DRAFT_STORAGE_PREFIX = 'trams_form_draft_v1';

interface StoredDraftEnvelope {
  data: Record<string, unknown>;
  updatedAt: number;
}

/** Normalizes a route or panel identifier into a stable storage key segment. */
export function normalizeDraftSegment(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'default'
  );
}

/** Builds a browser localStorage key scoped by user, active tenant, and form scope. */
export function buildFormDraftStorageKey(params: {
  scope: string;
  userId?: number | null;
  tenantId?: number | null;
}): string {
  const userPart = params.userId ? `u${params.userId}` : 'anon';
  const tenantPart =
    params.tenantId !== undefined && params.tenantId !== null
      ? `t${params.tenantId}`
      : 't0';
  return `${DRAFT_STORAGE_PREFIX}:${userPart}:${tenantPart}:${normalizeDraftSegment(params.scope)}`;
}

/** Reads a previously saved draft object from browser localStorage, returning null if missing or malformed. */
export function readFormDraft(storageKey: string): Record<string, unknown> | null {
  if (typeof window === 'undefined' || !storageKey) return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraftEnvelope> | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

/** Saves a draft object to browser localStorage without throwing on storage quota or privacy restrictions. */
export function saveFormDraft(storageKey: string, data: Record<string, unknown>): boolean {
  if (typeof window === 'undefined' || !storageKey) return false;
  try {
    const envelope: StoredDraftEnvelope = {
      data,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(storageKey, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/** Removes a saved draft entry from browser localStorage. */
export function clearFormDraft(storageKey: string): void {
  if (typeof window === 'undefined' || !storageKey) return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage removal errors in restricted browser modes
  }
}

function areDraftFieldValuesEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    return a.length === b.length && a.every((item, idx) => String(item) === String(b[idx]));
  }
  if (typeof a === 'boolean' || typeof b === 'boolean') {
    return Boolean(a) === Boolean(b);
  }
  const normA = a === undefined || a === null ? '' : String(a);
  const normB = b === undefined || b === null ? '' : String(b);
  return normA === normB;
}

/** Extracts only persistable form keys while stripping excluded/sensitive fields. */
export function pickDraftFields<T extends object>(
  data: T,
  allowedKeys: readonly string[],
  excludedKeys?: ReadonlySet<string>
): Record<string, unknown> {
  const source = data as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (excludedKeys?.has(key)) continue;
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      picked[key] = source[key];
    }
  }
  return picked;
}

/** Checks whether any tracked non-excluded field differs from the form's default values. */
export function hasFormDraftChanges(
  current: Record<string, unknown>,
  baseline: Record<string, unknown>,
  allowedKeys: readonly string[],
  excludedKeys?: ReadonlySet<string>
): boolean {
  for (const key of allowedKeys) {
    if (excludedKeys?.has(key)) continue;
    if (!areDraftFieldValuesEqual(current[key], baseline[key])) {
      return true;
    }
  }
  return false;
}

/** Merges saved draft field values safely onto fresh create defaults while rejecting mismatched value shapes. */
export function mergeDraftWithDefaults<T extends object>(
  defaults: T,
  savedDraft: Record<string, unknown> | null,
  allowedKeys: readonly string[],
  excludedKeys?: ReadonlySet<string>
): { state: T; restored: boolean } {
  if (!savedDraft) {
    return { state: defaults, restored: false };
  }

  const defaultRecord = defaults as Record<string, unknown>;
  const next: Record<string, unknown> = { ...defaultRecord };
  let restored = false;

  for (const key of allowedKeys) {
    if (excludedKeys?.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(savedDraft, key)) continue;

    const draftVal = savedDraft[key];
    if (draftVal === undefined || draftVal === null) continue;

    const defaultVal = defaultRecord[key];
    if (Array.isArray(defaultVal) && !Array.isArray(draftVal)) continue;
    if (typeof defaultVal === 'boolean' && typeof draftVal !== 'boolean') continue;

    next[key] = draftVal;
    if (!areDraftFieldValuesEqual(draftVal, defaultVal)) {
      restored = true;
    }
  }

  return { state: next as T, restored };
}
