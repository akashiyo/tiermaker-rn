/**
 * Drag-and-drop engine for the tier editor, built on
 * react-native-gesture-handler (v3 hook API) + react-native-reanimated.
 *
 * How it works:
 * 1. Each ItemChip owns a long-press pan gesture. When it activates, the chip
 *    writes the finger position into shared values (UI thread) so the
 *    floating DragGhost follows the finger at 60fps, and calls `begin`.
 * 2. `begin` measures every registered drop zone (tier rows + Unranked tray)
 *    and every chip in window coordinates, once.
 * 3. While moving, `move` hit-tests the finger against those rects (adjusted
 *    for any scrolling since measurement) and auto-scrolls the tier list when
 *    the finger nears its top/bottom edge.
 * 4. `end` computes the target container and insertion index and calls
 *    `onDrop`; the screen applies it with `moveItem` (pure, autosaved).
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
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
  ViewInstance,
} from 'react-native';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';

import { containerItemIds, findContainer } from '@/lib/tierlist';
import { type ContainerId, type ItemId, type TierList, UNRANKED } from '@/lib/types';

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Snapshot {
  zones: Map<ContainerId, Rect>;
  chips: Map<ItemId, Rect>;
  viewport: Rect | null;
  /** Scroll offset of the tier ScrollView when rects were measured. */
  scrollAtMeasure: number;
}

export interface DragShared {
  ghostX: SharedValue<number>;
  ghostY: SharedValue<number>;
  /** Finger position inside the chip + overlay origin, set on activation. */
  offsetX: SharedValue<number>;
  offsetY: SharedValue<number>;
  /** Overlay root position in window coordinates. */
  originX: SharedValue<number>;
  originY: SharedValue<number>;
  /** Id of the item currently dragged ('' when idle). Prevents multi-drag. */
  owner: SharedValue<string>;
}

interface DragContextValue {
  shared: DragShared;
  draggingId: ItemId | null;
  hoverZone: ContainerId | null;
  registerZone: (id: ContainerId, view: ViewInstance | null) => (() => void) | undefined;
  registerChip: (id: ItemId, view: ViewInstance | null) => (() => void) | undefined;
  begin: (itemId: ItemId, absX: number, absY: number) => void;
  move: (absX: number, absY: number) => void;
  end: (absX: number, absY: number, canceled: boolean) => void;
  pressItem: (itemId: ItemId) => void;
  /** Callback ref for the editor's root view (the ghost overlay's origin). */
  attachRoot: (view: ViewInstance | null) => void;
  onRootLayout: () => void;
  scroll: {
    /** Callback ref for the tier ScrollView. */
    attach: (view: ScrollViewInstance | null) => void;
    /** Callback ref for the view wrapping the ScrollView (visible area). */
    attachViewport: (view: ViewInstance | null) => void;
    enabled: boolean;
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onContentSizeChange: (w: number, h: number) => void;
    onLayout: (e: LayoutChangeEvent) => void;
  };
}

const DragContext = createContext<DragContextValue | null>(null);

const EDGE = 72; // px from the viewport edge where auto-scroll kicks in
const MAX_SPEED = 14; // px per frame at the very edge

function measure(view: ViewInstance | null | undefined): Promise<Rect | null> {
  if (!view) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
    } catch {
      resolve(null);
    }
  });
}

function contains(r: Rect, x: number, y: number) {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

interface DragProviderProps {
  list: TierList;
  onDrop: (itemId: ItemId, to: ContainerId, index: number) => void;
  onPressItem: (itemId: ItemId) => void;
  children: ReactNode;
}

export function DragProvider({ list, onDrop, onPressItem, children }: DragProviderProps) {
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);
  const owner = useSharedValue('');
  const shared = useMemo<DragShared>(
    () => ({ ghostX, ghostY, offsetX, offsetY, originX, originY, owner }),
    [ghostX, ghostY, offsetX, offsetY, originX, originY, owner],
  );

  const [draggingId, setDraggingId] = useState<ItemId | null>(null);
  const [hoverZone, setHoverZone] = useState<ContainerId | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  // Latest props for callbacks that outlive a render (gesture callbacks).
  const latest = useRef({ list, onDrop, onPressItem });
  useEffect(() => {
    latest.current = { list, onDrop, onPressItem };
  });

  const zones = useRef(new Map<ContainerId, ViewInstance>());
  const chips = useRef(new Map<ItemId, ViewInstance>());
  const rootRef = useRef<ViewInstance | null>(null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const viewportRef = useRef<ViewInstance | null>(null);
  const scrollY = useRef(0);
  const contentH = useRef(0);
  const viewportH = useRef(0);

  const dragging = useRef<ItemId | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const snapshot = useRef<Snapshot | null>(null);
  const measuring = useRef<Promise<void> | null>(null);
  const hoverRef = useRef<ContainerId | null>(null);
  const raf = useRef<number | null>(null);

  const registerZone = useCallback((id: ContainerId, view: ViewInstance | null) => {
    if (!view) return undefined;
    zones.current.set(id, view);
    return () => {
      if (zones.current.get(id) === view) zones.current.delete(id);
    };
  }, []);

  const registerChip = useCallback((id: ItemId, view: ViewInstance | null) => {
    if (!view) return undefined;
    chips.current.set(id, view);
    return () => {
      if (chips.current.get(id) === view) chips.current.delete(id);
    };
  }, []);

  const onRootLayout = useCallback(() => {
    void measure(rootRef.current).then((r) => {
      if (!r) return;
      originX.set(r.x);
      originY.set(r.y);
    });
  }, [originX, originY]);

  /** Rect adjusted for scrolling since measurement (tiers scroll; Unranked doesn't). */
  const effective = useCallback((r: Rect, inScroll: boolean): Rect => {
    const snap = snapshot.current;
    if (!inScroll || !snap) return r;
    return { ...r, y: r.y - (scrollY.current - snap.scrollAtMeasure) };
  }, []);

  const hitZone = useCallback(
    (x: number, y: number): ContainerId | null => {
      const snap = snapshot.current;
      if (!snap) return null;
      const unranked = snap.zones.get(UNRANKED);
      if (unranked && contains(unranked, x, y)) return UNRANKED;
      // Tier rows hidden under the tray or scrolled off-screen don't count.
      if (snap.viewport && !contains(snap.viewport, x, y)) return null;
      for (const [id, rect] of snap.zones) {
        if (id !== UNRANKED && contains(effective(rect, true), x, y)) return id;
      }
      return null;
    },
    [effective],
  );

  const dropIndex = useCallback(
    (container: ContainerId, x: number, y: number, itemId: ItemId): number => {
      const snap = snapshot.current;
      const ids = containerItemIds(latest.current.list, container).filter((id) => id !== itemId);
      if (!snap) return ids.length;
      const inScroll = container !== UNRANKED;
      for (let i = 0; i < ids.length; i++) {
        const raw = snap.chips.get(ids[i]);
        if (!raw) continue;
        const r = effective(raw, inScroll);
        if (y < r.y) return i; // finger is on an earlier row
        if (y <= r.y + r.height && x < r.x + r.width / 2) return i; // left half of this chip
      }
      return ids.length;
    },
    [effective],
  );

  const updateHover = useCallback(() => {
    const zone = hitZone(pointer.current.x, pointer.current.y);
    if (zone !== hoverRef.current) {
      hoverRef.current = zone;
      setHoverZone(zone);
    }
  }, [hitZone]);

  const stopAutoScroll = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  /** One frame of edge auto-scrolling. */
  const autoScrollStep = useCallback(() => {
    const v = snapshot.current?.viewport;
    if (v) {
      const py = pointer.current.y;
      let speed = 0;
      if (py >= v.y && py < v.y + EDGE) speed = -MAX_SPEED * (1 - (py - v.y) / EDGE);
      else if (py <= v.y + v.height && py > v.y + v.height - EDGE) {
        speed = MAX_SPEED * (1 - (v.y + v.height - py) / EDGE);
      }
      if (speed !== 0) {
        const max = Math.max(0, contentH.current - viewportH.current);
        const next = Math.min(max, Math.max(0, scrollY.current + speed));
        if (next !== scrollY.current) {
          scrollY.current = next;
          scrollRef.current?.scrollTo({ y: next, animated: false });
          updateHover();
        }
      }
    }
  }, [updateHover]);

  const begin = useCallback(
    (itemId: ItemId, absX: number, absY: number) => {
      dragging.current = itemId;
      pointer.current = { x: absX, y: absY };
      snapshot.current = null;
      setDraggingId(itemId);
      setScrollEnabled(false);
      const scrollAtMeasure = scrollY.current;

      measuring.current = (async () => {
        const zoneEntries = await Promise.all(
          [...zones.current].map(async ([id, view]) => [id, await measure(view)] as const),
        );
        const chipEntries = await Promise.all(
          [...chips.current].map(async ([id, view]) => [id, await measure(view)] as const),
        );
        const viewport = await measure(viewportRef.current);
        snapshot.current = {
          zones: new Map(zoneEntries.filter((e): e is [ContainerId, Rect] => e[1] !== null)),
          chips: new Map(chipEntries.filter((e): e is [ItemId, Rect] => e[1] !== null)),
          viewport,
          scrollAtMeasure,
        };
        updateHover();
      })();

      stopAutoScroll();
      const step = () => {
        if (!dragging.current) return;
        autoScrollStep();
        raf.current = requestAnimationFrame(step);
      };
      raf.current = requestAnimationFrame(step);
    },
    [autoScrollStep, stopAutoScroll, updateHover],
  );

  const move = useCallback(
    (absX: number, absY: number) => {
      pointer.current = { x: absX, y: absY };
      updateHover();
    },
    [updateHover],
  );

  const end = useCallback(
    (absX: number, absY: number, canceled: boolean) => {
      const itemId = dragging.current;
      stopAutoScroll();
      const finish = () => {
        if (itemId && !canceled && findContainer(latest.current.list, itemId) !== null) {
          const zone = hitZone(absX, absY);
          if (zone) latest.current.onDrop(itemId, zone, dropIndex(zone, absX, absY, itemId));
        }
        dragging.current = null;
        snapshot.current = null;
        hoverRef.current = null;
        setDraggingId(null);
        setHoverZone(null);
        setScrollEnabled(true);
      };
      if (measuring.current) void measuring.current.then(finish, finish);
      else finish();
    },
    [dropIndex, hitZone, stopAutoScroll],
  );

  useEffect(() => stopAutoScroll, [stopAutoScroll]);

  const attachRoot = useCallback((view: ViewInstance | null) => {
    rootRef.current = view;
  }, []);
  const attachScroll = useCallback((view: ScrollViewInstance | null) => {
    scrollRef.current = view;
  }, []);
  const attachViewport = useCallback((view: ViewInstance | null) => {
    viewportRef.current = view;
  }, []);

  const pressItem = useCallback((itemId: ItemId) => {
    if (!dragging.current) latest.current.onPressItem(itemId);
  }, []);

  const value: DragContextValue = useMemo(
    () => ({
      shared,
      draggingId,
      hoverZone,
      registerZone,
      registerChip,
      begin,
      move,
      end,
      pressItem,
      attachRoot,
      onRootLayout,
      scroll: {
        attach: attachScroll,
        attachViewport,
        enabled: scrollEnabled,
        onScroll: (e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        },
        onContentSizeChange: (_w, h) => {
          contentH.current = h;
        },
        onLayout: (e) => {
          viewportH.current = e.nativeEvent.layout.height;
        },
      },
    }),
    [
      shared,
      draggingId,
      hoverZone,
      scrollEnabled,
      registerZone,
      registerChip,
      begin,
      move,
      end,
      pressItem,
      attachRoot,
      attachScroll,
      attachViewport,
      onRootLayout,
    ],
  );

  return <DragContext.Provider value={value}>{children}</DragContext.Provider>;
}

export function useDrag(): DragContextValue {
  const ctx = useContext(DragContext);
  if (!ctx) throw new Error('useDrag must be used inside <DragProvider>');
  return ctx;
}
