import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import type { ReactNode, RefObject } from 'react';
import type { FlatList } from 'react-native';

export type TransferIcon = { ios: SFSymbol; android: AndroidSymbol };

/** V2 TransferListRow text: `code • title` on the first line, supporting text below. */
export type TransferRowContent = { code?: string; title: string; subtitle?: string };

export type TwoPaneTransferProps = {
  /** Centered above the top pane, usually a `TransferPickerHeader`. */
  topHeader: ReactNode;
  topBody: ReactNode;
  /** Placed inside the draggable divider between the panes. */
  bottomHeader: ReactNode;
  bottomBody: ReactNode;
  testID?: string;
};

export type TransferPickerHeaderProps = {
  title: string;
  icon: TransferIcon;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
};

export type TransferDropZoneProps<T, Z> = {
  zone: Z;
  items: readonly T[];
  itemId(item: T): string;
  sameZone(a: Z, b: Z): boolean;
  row(item: T): TransferRowContent;
  selectedIds: ReadonlySet<string>;
  isItemDisabled(item: T, zone: Z): boolean;
  canMoveTo(item: T, target: Z, source: Z): boolean;
  /** Items carried by a drag. Defaults to `transferDragItems`; return `[]` to refuse the drag. */
  dragItems?(item: T, zone: Z, zoneItems: readonly T[]): readonly T[];
  onToggleSelect(id: string, zone: Z): void;
  onMove(items: readonly T[], from: Z, to: Z): void;
  /** Shown when the zone has no items. */
  empty: string;
  /** Shown under a drag that carries more than one item. */
  batchLabel(count: number): string;
  /** Each new value scrolls the list back to its first row. */
  scrollToTopKey?: number;
  /** Pull to refresh, as in `TransferList`. */
  onRefresh?(): Promise<unknown> | void;
  /** Loads the next page near the end of the list. */
  onEndReached?(): void;
  testID?: string;
};

/** State of one row, handed to a custom `renderItem`. */
export type TransferListItem<T> = { item: T; index: number; first: boolean; last: boolean; content: TransferRowContent; selected: boolean; disabled: boolean };

export type TransferListProps<T> = {
  items: readonly T[];
  itemId(item: T): string;
  row(item: T): TransferRowContent;
  /** Shown when the list has no items. */
  empty: string;
  selectedIds?: ReadonlySet<string>;
  isItemDisabled?(item: T): boolean;
  /** Omitted: rows are read-only. */
  onPressItem?(item: T): void;
  /** Pull to refresh; the spinner stays until the returned promise settles. */
  onRefresh?(): Promise<unknown> | void;
  /** Loads the next page near the end of the list. */
  onEndReached?(): void;
  /** Replaces the default `TransferRow`, e.g. to add a drag handle. */
  renderItem?(row: TransferListItem<T>): ReactNode;
  scrollEnabled?: boolean;
  /** Re-renders rows when it changes. */
  extraData?: unknown;
  listRef?: RefObject<FlatList<T> | null>;
  testID?: string;
};

/** Platform look of one row; `handle` is the drag handle supplied by the zone. */
export type TransferRowProps = {
  content: TransferRowContent;
  index: number;
  first: boolean;
  last: boolean;
  selected: boolean;
  disabled: boolean;
  /** The row drawn under the finger while dragging. */
  lifted?: boolean;
  onPress?: () => void;
  handle?: ReactNode;
  testID?: string;
};
