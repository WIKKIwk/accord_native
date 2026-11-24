import { Host, Text, useMaterialColors } from '@expo/ui/jetpack-compose';
import { padding } from '@expo/ui/jetpack-compose/modifiers';
import { isValidElement, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { DropdownFilter } from '../filters/DropdownFilter.android';
import { OrdersHeader } from '../orders/OrdersHeader';
import { OrdersList } from '../orders/OrdersList';
import { OrdersWorkspace } from '../orders/OrdersWorkspace';
import { ORDERS_TAB_BAR_HEIGHT } from '../orders/ordersWorkspaceTypes';
import { resolveListFilter, resolveListTabs, type FilteredListProps } from './filteredListTypes';

const DEFAULT_HEADER_HEIGHT = 70;

function isFilterRow(item: ReactNode) {
  return isValidElement(item) && item.type === DropdownFilter;
}

export function FilteredList({
  session, title, search, searchPlaceholder = 'Qidirish', onSearchChange, onMenu, onBack, onProfile,
  toolbarActions, tabs, filters = [], fontFamily, loading, onRefresh, renderRows, renderList, headerContent, screenActive = true,
}: FilteredListProps) {
  const colors = useMaterialColors({});
  const headerOffset = useSharedValue(0);
  const headerHeight = useSharedValue(DEFAULT_HEADER_HEIGHT);
  const [headerSize, setHeaderSize] = useState(DEFAULT_HEADER_HEIGHT);
  const { items, selectedId, onSelect } = resolveListTabs(tabs);
  const showTabs = items.length > 0;
  const topInset = headerSize + (showTabs ? ORDERS_TAB_BAR_HEIGHT : 0);
  const header = <View onLayout={event => {
    const height = event.nativeEvent.layout.height;
    if (height > 0) { headerHeight.set(height); setHeaderSize(height); }
  }}>
    {title ? <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
      <Text color={colors.onSurface} style={{ typography: 'titleLarge' }} modifiers={[padding(16, 8, 16, 0)]}>{title}</Text>
    </Host> : null}
    {headerContent ?? <OrdersHeader search={search} searchPlaceholder={searchPlaceholder} onSearchChange={onSearchChange}
      {...(onBack ? { onBack } : { onMenu })} onProfile={onProfile} actions={toolbarActions} />}
  </View>;

  return <OrdersWorkspace session={session} tabs={items} selected={selectedId} onSelect={onSelect} showTabs={showTabs}
    distributeTabs={tabs?.segmented} header={header} headerOffset={headerOffset} fontFamily={fontFamily} loading={loading}>
    {(tabId, pagerGesture) => {
      const active = screenActive && tabId === selectedId;
      const layout = { active, pagerGesture, headerOffset, headerHeight, topInset, collapsibleHeaderInset: headerSize, onRefresh, passthrough: isFilterRow };
      const filterRows = filters.map(filter => {
        const { selectedLabel, enabled, onChange } = resolveListFilter(filter);
        return <DropdownFilter key={filter.id} label={filter.label} options={filter.options}
          selectedLabel={selectedLabel} enabled={enabled} onChange={onChange} backgroundColor={colors.surface} last={filter.last} />;
      });
      if (renderList) return renderList({ tabId, layout, filters: filterRows });
      return <OrdersList {...layout}>{filterRows}{renderRows({ tabId, active })}</OrdersList>;
    }}
  </OrdersWorkspace>;
}

export type { FilteredListFilter, FilteredListProps } from './filteredListTypes';
