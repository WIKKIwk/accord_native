import { useSharedValue } from 'react-native-reanimated';
import { Row } from '@expo/ui';
import { Button, Menu, Section } from '@expo/ui/swift-ui';
import { buttonStyle, disabled } from '@expo/ui/swift-ui/modifiers';
import { OrdersList } from '../orders/OrdersList';
import { OrdersWorkspace } from '../orders/OrdersWorkspace';
import { ListFilterPicker } from './ListFilterPicker';
import { resolveListFilter, resolveListTabs, type FilteredListProps } from './filteredListTypes';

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
    tabPickerStyle={tabs?.segmented ? 'segmented' : 'menu'} tabs={items} selected={selectedId} onSelect={onSelect} loading={loading}>
    {(tabId, _pagerGesture, tabPicker) => {
      const active = screenActive && tabId === selectedId;
      const layout = { active, topInset: 0, headerHeight, headerOffset, onRefresh };
      const hasTabs = items.length > 0;
      let filterRows;
      if (hasTabs && tabs?.segmented) {
        filterRows = <Section>{tabPicker}{filters.map(filter => {
          const { selectedLabel, enabled, onChange } = resolveListFilter(filter);
          return <Menu key={filter.id} label={`${filter.label}: ${selectedLabel}`} modifiers={[disabled(!enabled)]}>
            {filter.options.map(option => <Button key={option.value} label={option.label} onPress={() => onChange(option.value)} />)}
          </Menu>;
        })}</Section>;
      } else if (hasTabs && !filters.length) {
        filterRows = <Row style={{ paddingVertical: 4 }}>{tabPicker}</Row>;
      } else {
        filterRows = filters.map((filter, index) => <ListFilterPicker key={filter.id} filter={filter}
          leading={index === 0 && hasTabs ? tabPicker : undefined} modifiers={[buttonStyle('borderless')]} />);
      }
      if (renderList) return renderList({ tabId, layout, filters: filterRows });
      return <OrdersList {...layout}>{filterRows}{renderRows({ tabId, active })}</OrdersList>;
    }}
  </OrdersWorkspace>;
}

export type { FilteredListFilter, FilteredListProps } from './filteredListTypes';
