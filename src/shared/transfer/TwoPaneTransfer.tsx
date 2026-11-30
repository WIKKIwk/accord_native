import { selectionAsync } from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useBaseTheme } from '../../components/useBaseTheme';
import { TransferList } from './TransferList';
import { TransferBatchLabel, TransferDragHandle, TransferRow, TransferVeil } from './TransferParts';
import { transferAccepts, transferBlocked, transferContains, transferDragItems, transferFlex, TransferSplit, type TransferPoint, type TransferRect } from './transferModel';
import type { TransferDropZoneProps, TwoPaneTransferProps } from './transferTypes';

type NativeView = ComponentRef<typeof View>;
type Drag = { source: unknown; items: readonly unknown[]; feedback: ReactNode; label: string | null };
type Zone = { view(): NativeView | null; accepts(drag: Drag): boolean; drop(drag: Drag): void };
type Placement = { left: number; top: number; width: number };
type TransferDrag = {
  drag: Drag | null;
  register(key: object, zone: Zone): () => void;
  start(drag: Drag, row: NativeView | null): void;
  move(translationY: number): void;
  end(point: TransferPoint): void;
  cancel(): void;
};

const DragContext = createContext<TransferDrag | null>(null);
const collapse = { duration: 220, easing: Easing.out(Easing.cubic) };
const rectOf = (view: NativeView) => new Promise<TransferRect>(resolve => view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height })));

/** @v2 TwoPaneTransfer: two panes, a draggable divider holding the bottom header, and one drag across both panes. */
export function TwoPaneTransfer({ topHeader, topBody, bottomHeader, bottomBody, testID }: TwoPaneTransferProps) {
  const { colors, direction } = useBaseTheme(), split = useMemo(() => new TransferSplit(), []);
  const ratio = useSyncExternalStore(split.subscribe, split.getSnapshot, split.getSnapshot);
  const root = useRef<NativeView>(null), zones = useRef(new Map<object, Zone>()), active = useRef<{ drag: Drag; token: number } | null>(null), tokens = useRef(0);
  const [drag, setDrag] = useState<Drag | null>(null), [placement, setPlacement] = useState<Placement | null>(null), lift = useSharedValue(0);
  const clear = useCallback(() => { active.current = null; setDrag(null); setPlacement(null); lift.set(0); }, [lift]);
  const actions = useMemo<Omit<TransferDrag, 'drag'>>(() => ({
    register(key, zone) { zones.current.set(key, zone); return () => { zones.current.delete(key); }; },
    start(next, row) {
      const token = ++tokens.current; active.current = { drag: next, token }; lift.set(0); setDrag(next); setPlacement(null);
      void selectionAsync().catch(() => undefined);
      const rootView = root.current; if (!row || !rootView) return;
      void Promise.all([rectOf(row), rectOf(rootView)]).then(([source, origin]) => {
        if (active.current?.token === token) setPlacement({ left: source.x - origin.x, top: source.y - origin.y, width: source.width });
      });
    },
    move(translationY) { if (active.current) lift.set(translationY); },
    end(point) {
      const current = active.current?.drag; clear(); if (!current) return;
      void (async () => {
        for (const zone of zones.current.values()) {
          const view = zone.view(); if (!view || !zone.accepts(current)) continue;
          if (transferContains(await rectOf(view), point)) { zone.drop(current); return; }
        }
      })();
    },
    cancel: clear,
  }), [clear, lift]);
  const value = useMemo<TransferDrag>(() => ({ ...actions, drag }), [actions, drag]);
  const lifted = useAnimatedStyle(() => ({ transform: [{ translateY: lift.get() }] }));
  const flex = transferFlex(ratio);
  // The whole divider row drags, including the bottom header; a tap still reaches the header.
  // A horizontal swipe fails here so a surrounding tab pager keeps it.
  const divider = usePanGesture({ activeOffsetY: [-6, 6], failOffsetX: [-12, 12], runOnJS: true,
    onActivate: () => split.begin(),
    onUpdate: event => split.drag(event.translationY),
  });
  return <GestureHandlerRootView style={styles.fill}><DragContext.Provider value={value}>
    <View ref={root} collapsable={false} testID={testID} style={[styles.fill, { direction: direction === 'rightToLeft' ? 'rtl' : 'ltr' }]}
      onLayout={event => split.setHeight(event.nativeEvent.layout.height)}>
      <View style={{ flex: flex.top }}>
        <View style={styles.topHeader}>{topHeader}</View>
        <View style={styles.gap} />
        <View style={styles.fill}>{topBody}</View>
      </View>
      <GestureDetector gesture={divider}><View testID="transfer-divider" collapsable={false} style={styles.divider}>
        <View style={[styles.line, { backgroundColor: colors.outlineVariant }]} />
        <View style={styles.bottomHeader}>{bottomHeader}</View>
        <View style={[styles.line, { backgroundColor: colors.outlineVariant }]} />
      </View></GestureDetector>
      <View style={{ flex: flex.bottom }}>{bottomBody}</View>
      {drag && placement && <Animated.View pointerEvents="none" style={[styles.feedback, { left: placement.left, top: placement.top, width: placement.width }, lifted]}>
        {drag.feedback}{drag.label != null && <TransferBatchLabel text={drag.label} />}
      </Animated.View>}
    </View>
  </DragContext.Provider></GestureHandlerRootView>;
}

function useTransferDrag() {
  const transfer = useContext(DragContext);
  if (!transfer) throw new Error('TransferDropZone must be rendered inside TwoPaneTransfer');
  return transfer;
}

/** @v2 TransferDropZone: a selectable list whose rows are dragged by their handle into the other pane. */
export function TransferDropZone<T, Z>(props: TransferDropZoneProps<T, Z>) {
  const transfer = useTransferDrag();
  const { zone, items, itemId, sameZone, canMoveTo, empty, scrollToTopKey, testID } = props;
  const [key] = useState(() => ({})), view = useRef<NativeView>(null), list = useRef<FlatList<T>>(null), latest = useRef(props);
  useLayoutEffect(() => { latest.current = props; });
  const { register } = transfer;
  useEffect(() => register(key, {
    view: () => view.current,
    accepts: drag => transferAccepts(drag.items as T[], latest.current.zone, drag.source as Z, latest.current.sameZone, latest.current.canMoveTo),
    drop: drag => latest.current.onMove(drag.items as T[], drag.source as Z, latest.current.zone),
  }), [register, key]);
  useEffect(() => { if (scrollToTopKey != null) list.current?.scrollToOffset({ offset: 0, animated: false }); }, [scrollToTopKey]);
  const drag = transfer.drag, source = drag != null && sameZone(drag.source as Z, zone);
  const dragging = useMemo(() => new Set(source && drag ? (drag.items as T[]).map(itemId) : []), [source, drag, itemId]);
  const blocked = drag != null && transferBlocked(drag.items as T[], zone, drag.source as Z, sameZone, canMoveTo);
  return <View ref={view} collapsable={false} testID={testID} style={styles.zone}>
    <View pointerEvents={blocked ? 'none' : 'auto'} style={[styles.fill, blocked && styles.blocked]}>
      <TransferList listRef={list} items={items} itemId={itemId} row={props.row} empty={empty} scrollEnabled={drag == null} extraData={drag}
        onRefresh={props.onRefresh} onEndReached={drag == null ? props.onEndReached : undefined}
        renderItem={({ item, index }) => <ZoneRow item={item} index={index} props={props} transfer={transfer} collapsed={dragging.has(itemId(item))} />} />
    </View>
    {blocked && <TransferVeil />}
  </View>;
}

function ZoneRow<T, Z>({ item, index, props, transfer, collapsed }: { item: T; index: number; props: TransferDropZoneProps<T, Z>; transfer: TransferDrag; collapsed: boolean }) {
  const row = useRef<NativeView>(null), owns = useRef(false), latest = useRef({ item, index, props, transfer });
  useLayoutEffect(() => { latest.current = { item, index, props, transfer }; });
  const id = props.itemId(item), disabled = props.isItemDisabled(item, props.zone), selected = props.selectedIds.has(id);
  const count = props.items.length, content = props.row(item);
  const gesture = usePanGesture({ enabled: !disabled, activateAfterLongPress: 500, runOnJS: true,
    onActivate: () => {
      const { item, index, props, transfer } = latest.current, rows = props.items;
      const items = props.dragItems ? props.dragItems(item, props.zone, rows)
        : transferDragItems(item, rows, props.selectedIds, props.itemId, value => !props.isItemDisabled(value, props.zone));
      if (!items.length) return;
      owns.current = true;
      transfer.start({ source: props.zone, items, label: items.length > 1 ? props.batchLabel(items.length) : null,
        feedback: <TransferRow content={props.row(item)} index={index} first last selected={props.selectedIds.has(props.itemId(item))} disabled={false} lifted /> }, row.current);
    },
    onUpdate: event => { if (owns.current) latest.current.transfer.move(event.translationY); },
    onDeactivate: event => { if (!owns.current) return; owns.current = false; if (event.canceled) latest.current.transfer.cancel(); else latest.current.transfer.end({ x: event.absoluteX, y: event.absoluteY }); },
    onFinalize: () => { if (owns.current) { owns.current = false; latest.current.transfer.cancel(); } },
  });
  return <Collapse collapsed={collapsed}><View ref={row} collapsable={false}>
    <TransferRow content={content} index={index} first={index === 0} last={index === count - 1} selected={selected} disabled={disabled}
      testID={props.testID ? `${props.testID}-row-${index}` : undefined}
      onPress={disabled ? undefined : () => props.onToggleSelect(id, props.zone)}
      handle={<GestureDetector gesture={gesture}><View collapsable={false}><TransferDragHandle disabled={disabled} /></View></GestureDetector>} />
  </View></Collapse>;
}

/** V2 AnimatedSize: rows carried by a drag fold away in their pane and return when it ends. */
function Collapse({ collapsed, children }: { collapsed: boolean; children: ReactNode }) {
  const natural = useSharedValue(0), progress = useSharedValue(0);
  useEffect(() => { progress.set(withTiming(collapsed ? 1 : 0, collapse)); }, [collapsed, progress]);
  const style = useAnimatedStyle(() => {
    const value = progress.get(), height = natural.get();
    return { height: value === 0 || height === 0 ? 'auto' : height * (1 - value), opacity: 1 - value };
  });
  return <Animated.View style={[styles.collapse, style]} onLayout={event => { if (!collapsed && progress.get() === 0) natural.set(event.nativeEvent.layout.height); }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topHeader: { alignItems: 'center' },
  gap: { height: 8 },
  divider: { paddingVertical: 8, flexDirection: 'row', alignItems: 'center' },
  line: { height: StyleSheet.hairlineWidth, flex: 1 },
  bottomHeader: { maxWidth: '33.333%', flexShrink: 1 },
  zone: { flex: 1, borderRadius: 20, overflow: 'hidden' },
  blocked: { opacity: 0.42 },
  feedback: { position: 'absolute' },
  collapse: { overflow: 'hidden' },
});
