import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';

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
