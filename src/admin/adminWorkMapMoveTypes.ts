import type { AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';
export type AdminWorkMapMoveRow = { id: string; position: string; code: string; title: string; supporting: string };
export type AdminWorkMapMovePane = { id: 'top' | 'bottom'; name: string; rows: readonly AdminWorkMapMoveRow[];
  loading: boolean; loaded: boolean; error: string | null; empty: string; moreLabel: string; retryLabel: string; hasMore: boolean;
  onRefresh: () => Promise<void>; onMore: () => Promise<void>; onPick: () => void;
  /** @v2 _MoveDropZone: this pane's apparatus (or Tanlanmagan) as the drop zone. */
  zone: AdminWorkMapMoveSelection; selectedIds: ReadonlySet<string>;
  isItemDisabled(row: AdminWorkMapMoveRow): boolean;
  canMoveTo(row: AdminWorkMapMoveRow, target: AdminWorkMapMoveSelection, source: AdminWorkMapMoveSelection): boolean;
  dragItems(row: AdminWorkMapMoveRow, zone: AdminWorkMapMoveSelection, rows: readonly AdminWorkMapMoveRow[]): readonly AdminWorkMapMoveRow[];
  onToggleSelect(id: string): void;
  onMove(rows: readonly AdminWorkMapMoveRow[], from: AdminWorkMapMoveSelection, to: AdminWorkMapMoveSelection): void;
  batchLabel(count: number): string };
export type AdminWorkMapMoveProps = { loading: boolean; error: string | null; empty: string; retryLabel: string;
  panes: readonly AdminWorkMapMovePane[]; onRetry: () => Promise<void> };

export type AdminWorkMapMovePickerProps = { title: string; rows: readonly { selection: AdminWorkMapMoveSelection; key: string; name: string; selected: boolean }[];
  onChoose: (selection: AdminWorkMapMoveSelection) => void; closeLabel: string; onClose: () => void };
