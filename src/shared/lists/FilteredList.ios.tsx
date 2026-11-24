import { useSharedValue } from 'react-native-reanimated';
import { Row } from '@expo/ui';
import { buttonStyle } from '@expo/ui/swift-ui/modifiers';
import { OrdersList } from '../orders/OrdersList';
import { OrdersWorkspace } from '../orders/OrdersWorkspace';
import { ListFilterPicker } from './ListFilterPicker';
import { resolveListTabs, type FilteredListProps } from './filteredListTypes';

export function FilteredList({
  session, title = '', search, searchPlaceholder = 'Qidirish', onSearchChange, onMenu, onBack, onProfile,
  toolbarActions, tabs, filters = [], loading, onRefresh, renderRows, renderList, screenActive = true, syncSearch = true,
}: FilteredListProps) {
  const headerOffset = useSharedValue(0);
  const headerHeight = useSharedValue(0);
  const { items, selectedId, onSelect } = resolveListTabs(tabs);
  return <OrdersWorkspace session={session} title={title} search={search} searchPlaceholder={searchPlaceholder}
    onSearchChange={onSearchChange} onMenu={onMenu} onBack={onBack} onProfile={onProfile} toolbarActions={toolbarActions}
    syncSearch={syncSearch} showProfile={!!onProfile} tabPickerLabel={tabs?.label ?? 'Bo‘lim'}
    tabs={items} selected={selectedId} onSelect={onSelect} loading={loading}>
    {(tabId, _pagerGesture, tabPicker) => {
      const active = screenActive && tabId === selectedId;
      const layout = { active, topInset: 0, headerHeight, headerOffset, onRefresh };
      const filterRows = items.length > 0 && !filters.length
        ? <Row style={{ paddingVertical: 4 }}>{tabPicker}</Row>
        : filters.map((filter, index) => <ListFilterPicker key={filter.id} filter={filter}
          leading={index === 0 && items.length > 0 ? tabPicker : undefined} modifiers={[buttonStyle('borderless')]} />);
      if (renderList) return renderList({ tabId, layout, filters: filterRows });
      return <OrdersList {...layout}>{filterRows}{renderRows({ tabId, active })}</OrdersList>;
    }}
  </OrdersWorkspace>;
}

export type { FilteredListFilter, FilteredListProps } from './filteredListTypes';
