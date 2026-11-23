import { Row } from '@expo/ui';
import { buttonStyle } from '@expo/ui/swift-ui/modifiers';
import { OrdersList } from '../orders/OrdersList';
import { OrdersWorkspace } from '../orders/OrdersWorkspace';
import { ListFilterPicker } from './ListFilterPicker';
import { resolveListTabs, type FilteredListProps } from './filteredListTypes';

export function FilteredList({
  session, title = '', search, searchPlaceholder = 'Qidirish', onSearchChange, onMenu, onBack, onProfile,
  toolbarActions, tabs, filters = [], loading, onRefresh, renderRows,
}: FilteredListProps) {
  const { items, selectedId, onSelect } = resolveListTabs(tabs);
  return <OrdersWorkspace session={session} title={title} search={search} searchPlaceholder={searchPlaceholder}
    onSearchChange={onSearchChange} onMenu={onMenu} onBack={onBack} onProfile={onProfile} toolbarActions={toolbarActions}
    showProfile={!!onProfile} tabPickerLabel={tabs?.label ?? 'Bo‘lim'}
    tabs={items} selected={selectedId} onSelect={onSelect} loading={loading}>
    {(tabId, _pagerGesture, tabPicker) => <OrdersList active topInset={0} onRefresh={onRefresh}>
      {items.length > 0 && !filters.length ? <Row style={{ paddingVertical: 4 }}>{tabPicker}</Row> : null}
      {filters.map((filter, index) => <ListFilterPicker key={filter.id} filter={filter}
        leading={index === 0 && items.length > 0 ? tabPicker : undefined} modifiers={[buttonStyle('borderless')]} />)}
      {renderRows({ tabId, active: true })}
    </OrdersList>}
  </OrdersWorkspace>;
}

export type { FilteredListFilter, FilteredListProps } from './filteredListTypes';
