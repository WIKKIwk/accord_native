import type { ReactNode } from 'react';
import type { Session } from '../../auth';
import type { OrdersListProps } from '../orders/OrdersList.types';
import type { OrdersTab } from '../orders/ordersWorkspaceTypes';

export type FilteredListFilter = {
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  enabled?: boolean;
  placeholder?: string;
  last?: boolean;
};

type ListTabs = {
  items: readonly OrdersTab[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
  segmented?: boolean;
};

type ListLayout = Pick<OrdersListProps, 'active' | 'headerOffset' | 'headerHeight' | 'topInset' |
  'collapsibleHeaderInset' | 'pagerGesture' | 'onRefresh' | 'passthrough'>;

export type FilteredListPage = { tabId: string; layout: ListLayout; filters: ReactNode };
export type FilteredListProps = {
  session: Session;
  title?: string;
  search: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  onProfile?: () => void;
  toolbarActions?: ReactNode;
  tabs?: ListTabs;
  filters?: readonly FilteredListFilter[];
  fontFamily?: string;
  loading?: boolean;
  onRefresh: () => Promise<void>;
  headerContent?: ReactNode;
  screenActive?: boolean;
  syncSearch?: boolean;
} & (
  | { renderRows: (page: { tabId: string; active: boolean }) => ReactNode; renderList?: never }
  | { renderRows?: never; renderList: (page: FilteredListPage) => ReactNode }
) & ({ onMenu: () => void; onBack?: never } | { onMenu?: never; onBack: () => void });

export function resolveListTabs(tabs: ListTabs | undefined) {
  const items = tabs?.items ?? [];
  return {
    items,
    selectedId: items.find(item => item.id === tabs?.selectedId)?.id ?? items[0]?.id ?? '',
    onSelect: tabs?.onSelect ?? (() => {}),
  };
}

export function resolveListFilter(filter: FilteredListFilter) {
  const selected = filter.options.find(option => option.value === filter.value);
  const placeholder = { value: filter.value, label: filter.placeholder ?? 'Tanlang' };
  const enabled = filter.enabled !== false && filter.options.length > 0;
  return {
    selectedLabel: (selected ?? placeholder).label,
    pickerOptions: selected ? filter.options : [placeholder, ...filter.options],
    enabled,
    onChange: (value: string) => {
      if (enabled && value !== filter.value && filter.options.some(option => option.value === value)) {
        filter.onChange(value);
      }
    },
  };
}
