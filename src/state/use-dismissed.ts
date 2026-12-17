import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'rankit.ui.dismissed.';

/**
 * Remembers on the device that the user closed a hint or optional block.
 * Returns `dismissed` = null while loading (render nothing to avoid a flash),
 * then true/false, plus `dismiss` and `restore`.
 */
export function useDismissed(key: string) {
  const storageKey = PREFIX + key;
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(storageKey)
      .then((value) => {
        if (alive) setDismissed(value === '1');
      })
      .catch(() => {
        if (alive) setDismissed(false);
      });
    return () => {
      alive = false;
    };
  }, [storageKey]);

  const set = useCallback(
    (value: boolean) => {
      setDismissed(value);
      // Best effort: if it can't be saved, the block simply shows again next time.
      void (value ? AsyncStorage.setItem(storageKey, '1') : AsyncStorage.removeItem(storageKey)).catch(() => {});
    },
    [storageKey],
  );

  const dismiss = useCallback(() => set(true), [set]);
  const restore = useCallback(() => set(false), [set]);

  return { dismissed, dismiss, restore };
}
