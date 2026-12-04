import { useCallback, useEffect, useState } from 'react';
import { usePreferencesStore } from '../store/preferencesStore';
import { lookupStaticTranslation } from '../i18n/translations';
import { needsDynamicTranslation, translationService } from '../services/translation.service';

export function useTranslation() {
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const [, setVersion] = useState(0);

  useEffect(() => {
    return translationService.subscribe(() => {
      setVersion((v) => v + 1);
    });
  }, []);

  const t = useCallback(
    (text: string | null | undefined, fallback?: string): string => {
      if (!text) return fallback ?? '';
      const raw = text;
      const staticMatch = lookupStaticTranslation(raw, language);
      if (staticMatch) return staticMatch;

      const trimmed = raw.trim();
      if (!needsDynamicTranslation(trimmed, language)) {
        return fallback ?? raw;
      }

      const cached = translationService.getCached(trimmed, language);
      if (cached) return cached;

      translationService.enqueue([trimmed], language);
      return fallback ?? raw;
    },
    [language]
  );

  const enqueueStrings = useCallback(
    (texts: Array<string | null | undefined>) => {
      const candidates = texts
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .filter((item) => !lookupStaticTranslation(item, language));

      if (candidates.length > 0) {
        translationService.enqueue(candidates, language);
      }
    },
    [language]
  );

  return {
    language,
    setLanguage,
    t,
    enqueueStrings,
  };
}

export default useTranslation;
