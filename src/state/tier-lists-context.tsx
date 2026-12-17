/**
 * App-wide tier list state. Loads lists from AsyncStorage once, keeps them
 * in memory, and autosaves after every change through a serialized write
 * queue (the newest snapshot always wins, writes never overlap).
 *
 * Save failures are never silent: `saveState` becomes 'error', the in-memory
 * data is kept, and screens show a banner with a Retry action. The editor
 * also blocks leaving while a save is pending or failed.
 */
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { deleteItemImages, deleteOrphanItemImages } from '@/lib/item-images';
import {
  backupAndResetStorage,
  errorText,
  loadTierLists,
  saveTierLists,
  StorageReadError,
} from '@/lib/storage';
import { createTierList, referencedImages } from '@/lib/tierlist';
import type { ListId, NewItem, TierList } from '@/lib/types';

export type LoadStatus = 'loading' | 'ready' | 'error';
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface TierListsContextValue {
  status: LoadStatus;
  loadError: string | null;
  /** True when stored data exists but can't be parsed. */
  loadErrorIsCorrupt: boolean;
  lists: TierList[];
  saveState: SaveState;
  saveError: string | null;
  reload: () => void;
  /** Backs up unreadable data to a separate key and starts with no lists. */
  startFresh: () => Promise<void>;
  getList: (id: ListId) => TierList | undefined;
  /** Returns null if lists haven't loaded (writing would overwrite data). */
  createList: (input: {
    title: string;
    itemLabels: readonly (string | NewItem)[];
    tags?: readonly string[];
    cover?: string;
  }) => TierList | null;
  /** Applies a pure updater (see lib/tierlist.ts) and autosaves. */
  updateList: (id: ListId, updater: (list: TierList) => TierList) => void;
  deleteList: (id: ListId) => void;
  retrySave: () => void;
}

const TierListsContext = createContext<TierListsContextValue | null>(null);

export function TierListsProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorIsCorrupt, setLoadErrorIsCorrupt] = useState(false);
  const [lists, setLists] = useState<TierList[]>([]);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Source of truth for writes, always the latest snapshot.
  const listsRef = useRef<TierList[]>([]);
  const writing = useRef(false);
  const dirty = useRef(false);
  // Writes are only allowed after a successful load, so a read failure can
  // never be followed by an empty write that would wipe the user's data.
  const loaded = useRef(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Image files that lost their last reference; deleted only after a
  // successful write so stored data never points at a missing file.
  const unreferencedImages = useRef(new Set<string>());

  const applyLoaded = useCallback((stored: TierList[]) => {
    listsRef.current = stored;
    loaded.current = true;
    // Remove image files left behind by crashes or discarded forms.
    deleteOrphanItemImages(referencedImages(stored));
    setLists(stored);
    setLoadError(null);
    setStatus('ready');
  }, []);

  const applyLoadFailed = useCallback((e: unknown) => {
    loaded.current = false;
    setLoadError(errorText(e));
    setLoadErrorIsCorrupt(e instanceof StorageReadError && e.corrupt);
    setStatus('error');
  }, []);

  // Initial load (status starts as 'loading'); state is set in callbacks.
  useEffect(() => {
    let cancelled = false;
    loadTierLists().then(
      (stored) => {
        if (!cancelled) applyLoaded(stored);
      },
      (e: unknown) => {
        if (!cancelled) applyLoadFailed(e);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [applyLoaded, applyLoadFailed]);

  const load = useCallback(async () => {
    loaded.current = false;
    setStatus('loading');
    setLoadError(null);
    try {
      applyLoaded(await loadTierLists());
    } catch (e) {
      applyLoadFailed(e);
    }
  }, [applyLoaded, applyLoadFailed]);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  const flush = useCallback(async () => {
    if (writing.current) return; // the running loop will pick up the change
    writing.current = true;
    if (savedTimer.current) clearTimeout(savedTimer.current);
    setSaveState('saving');
    try {
      while (dirty.current) {
        dirty.current = false;
        await saveTierLists(listsRef.current);
      }
      if (unreferencedImages.current.size > 0) {
        const stillUsed = referencedImages(listsRef.current);
        const toDelete = [...unreferencedImages.current].filter((name) => !stillUsed.has(name));
        unreferencedImages.current.clear();
        deleteItemImages(toDelete);
      }
      setSaveError(null);
      setSaveState('saved');
      savedTimer.current = setTimeout(() => setSaveState('idle'), 1500);
    } catch (e) {
      dirty.current = true; // keep it pending so Retry writes it
      setSaveError(errorText(e));
      setSaveState('error');
    } finally {
      writing.current = false;
    }
  }, []);

  const commit = useCallback(
    (next: TierList[]): boolean => {
      if (!loaded.current) return false;
      const before = referencedImages(listsRef.current);
      const after = referencedImages(next);
      for (const name of before) if (!after.has(name)) unreferencedImages.current.add(name);
      listsRef.current = next;
      setLists(next);
      dirty.current = true;
      void flush();
      return true;
    },
    [flush],
  );

  const getList = useCallback((id: ListId) => lists.find((l) => l.id === id), [lists]);

  const createList = useCallback(
    (input: {
      title: string;
      itemLabels: readonly (string | NewItem)[];
      tags?: readonly string[];
      cover?: string;
    }) => {
      const list = createTierList(input);
      return commit([list, ...listsRef.current]) ? list : null;
    },
    [commit],
  );

  const updateList = useCallback(
    (id: ListId, updater: (list: TierList) => TierList) => {
      const current = listsRef.current;
      const index = current.findIndex((l) => l.id === id);
      if (index < 0) return;
      const updated = updater(current[index]);
      if (updated === current[index]) return; // nothing changed, skip the write
      const next = [...current];
      next[index] = updated;
      commit(next);
    },
    [commit],
  );

  const deleteList = useCallback(
    (id: ListId) => {
      commit(listsRef.current.filter((l) => l.id !== id));
    },
    [commit],
  );

  const retrySave = useCallback(() => {
    if (!loaded.current) return;
    dirty.current = true;
    void flush();
  }, [flush]);

  const startFresh = useCallback(async () => {
    try {
      await backupAndResetStorage();
      await load();
    } catch (e) {
      setLoadError(errorText(e));
      setStatus('error');
    }
  }, [load]);

  const value = useMemo<TierListsContextValue>(
    () => ({
      status,
      loadError,
      loadErrorIsCorrupt,
      lists,
      saveState,
      saveError,
      reload: () => void load(),
      startFresh,
      getList,
      createList,
      updateList,
      deleteList,
      retrySave,
    }),
    [
      status,
      loadError,
      loadErrorIsCorrupt,
      lists,
      saveState,
      saveError,
      load,
      startFresh,
      getList,
      createList,
      updateList,
      deleteList,
      retrySave,
    ],
  );

  return <TierListsContext.Provider value={value}>{children}</TierListsContext.Provider>;
}

export function useTierLists(): TierListsContextValue {
  const ctx = useContext(TierListsContext);
  if (!ctx) throw new Error('useTierLists must be used inside <TierListsProvider>');
  return ctx;
}
