import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/store';
import {
  buildFormDraftStorageKey,
  clearFormDraft,
  hasFormDraftChanges,
  mergeDraftWithDefaults,
  pickDraftFields,
  readFormDraft,
  saveFormDraft,
} from '@/utils/draftStorage';

export interface UseCreateDraftOptions<T extends object> {
  /** Stable identifier distinguishing this create modal from others (e.g. route + title + addLabel). */
  scope: string;
  /** Disable draft persistence when set to false. Defaults to true. */
  enabled?: boolean;
  /** Whether the create/edit modal is currently open. */
  isOpen: boolean;
  /** True when editing an existing record; Edit mode never reads or overwrites Create drafts. */
  isEdit: boolean;
  /** Current controlled form values. */
  formState: T;
  /** Factory returning clean empty/default form values for Create mode. */
  getDefaultState: () => T;
  /** Keys eligible to persist and restore from browser cache. */
  allowedKeys: readonly string[];
  /** Sensitive or hidden keys to never persist (e.g. passwords or maskable secrets). */
  excludedKeys?: ReadonlySet<string>;
}

/** Persists unsaved "Add New" form inputs in browser localStorage and restores them when reopening Create mode. */
export function useCreateDraft<T extends object>({
  scope,
  enabled = true,
  isOpen,
  isEdit,
  formState,
  getDefaultState,
  allowedKeys,
  excludedKeys,
}: UseCreateDraftOptions<T>) {
  const userId = useAuthStore((s) => s.user?.userId ?? null);
  const userTenantId = useAuthStore((s) => s.user?.tenantId ?? null);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const effectiveTenantId = activeTenantId ?? userTenantId;

  const storageKey = useMemo(
    () =>
      buildFormDraftStorageKey({
        scope,
        userId,
        tenantId: effectiveTenantId,
      }),
    [scope, userId, effectiveTenantId]
  );

  const getDefaultStateRef = useRef(getDefaultState);
  getDefaultStateRef.current = getDefaultState;
  const allowedKeysRef = useRef(allowedKeys);
  allowedKeysRef.current = allowedKeys;
  const excludedKeysRef = useRef(excludedKeys);
  excludedKeysRef.current = excludedKeys;

  const [hasSavedDraft, setHasSavedDraft] = useState<boolean>(() =>
    enabled ? Boolean(readFormDraft(storageKey)) : false
  );
  const [draftRestored, setDraftRestored] = useState(false);
  const suppressAutoSaveRef = useRef(false);

  // Sync badge indicator whenever user, tenant, or modal scope changes.
  useEffect(() => {
    setHasSavedDraft(enabled ? Boolean(readFormDraft(storageKey)) : false);
  }, [enabled, storageKey]);

  const syncDraftToStorage = useCallback(
    (candidateState: T) => {
      if (!enabled) return;
      const defaults = getDefaultStateRef.current();
      const keys = allowedKeysRef.current;
      const excluded = excludedKeysRef.current;
      const sanitized = pickDraftFields(candidateState, keys, excluded);
      const baseline = pickDraftFields(defaults, keys, excluded);

      if (hasFormDraftChanges(sanitized, baseline, keys, excluded)) {
        const savedOk = saveFormDraft(storageKey, sanitized);
        setHasSavedDraft(savedOk);
      } else {
        clearFormDraft(storageKey);
        setHasSavedDraft(false);
        setDraftRestored(false);
      }
    },
    [enabled, storageKey]
  );

  // Persist create-mode edits live so closing via Cancel, X, Escape, backdrop click, or route switch retains the draft.
  useEffect(() => {
    if (!enabled || !isOpen || isEdit) return;
    if (suppressAutoSaveRef.current) {
      suppressAutoSaveRef.current = false;
      return;
    }
    syncDraftToStorage(formState);
  }, [enabled, isOpen, isEdit, formState, syncDraftToStorage]);

  const getInitialCreateState = useCallback((): T => {
    suppressAutoSaveRef.current = false;
    const defaults = getDefaultStateRef.current();
    if (!enabled) {
      setDraftRestored(false);
      return defaults;
    }

    const saved = readFormDraft(storageKey);
    const merged = mergeDraftWithDefaults(defaults, saved, allowedKeysRef.current, excludedKeysRef.current);
    setDraftRestored(merged.restored);
    setHasSavedDraft(merged.restored);
    if (!merged.restored && saved) {
      clearFormDraft(storageKey);
    }
    return merged.state;
  }, [enabled, storageKey]);

  const notifyEditOpen = useCallback(() => {
    setDraftRestored(false);
  }, []);

  const flushOnClose = useCallback(
    (currentState: T) => {
      if (!enabled || isEdit) return;
      syncDraftToStorage(currentState);
    },
    [enabled, isEdit, syncDraftToStorage]
  );

  const clearDraft = useCallback(() => {
    suppressAutoSaveRef.current = true;
    clearFormDraft(storageKey);
    setHasSavedDraft(false);
    setDraftRestored(false);
  }, [storageKey]);

  const discardDraft = useCallback((): T => {
    suppressAutoSaveRef.current = true;
    clearFormDraft(storageKey);
    setHasSavedDraft(false);
    setDraftRestored(false);
    return getDefaultStateRef.current();
  }, [storageKey]);

  return {
    hasSavedDraft,
    draftRestored,
    getInitialCreateState,
    notifyEditOpen,
    flushOnClose,
    clearDraft,
    discardDraft,
  };
}
