import { StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useWorkerColors } from '../../components/useWorkerColors';
import { OrdersHeader } from '../orders/OrdersHeader';
import { OrdersList } from '../orders/OrdersList';
import { OrdersWorkspace } from '../orders/OrdersWorkspace';
import { ListFilterPicker } from './ListFilterPicker';
import { resolveListTabs, type FilteredListProps } from './filteredListTypes';

export function FilteredList({
  session, title, search, searchPlaceholder = 'Qidirish', onSearchChange, onMenu, onBack, onProfile,
  toolbarActions, tabs, filters = [], fontFamily, loading, onRefresh, renderRows, renderList, headerContent, screenActive = true,
}: FilteredListProps) {
  const colors = useWorkerColors();
  const headerOffset = useSharedValue(0);
  const headerHeight = useSharedValue(0);
  const { items, selectedId, onSelect } = resolveListTabs(tabs);
  return <View style={styles.container}>
    {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
    {headerContent ?? <OrdersHeader search={search} searchPlaceholder={searchPlaceholder} onSearchChange={onSearchChange}
      {...(onBack ? { onBack } : { onMenu })} onProfile={onProfile} actions={toolbarActions} />}
    <OrdersWorkspace session={session} tabs={items} selected={selectedId} onSelect={onSelect}
      showTabs={items.length > 0} fontFamily={fontFamily} loading={loading}>
      {tabId => {
        const active = screenActive && tabId === selectedId;
        const layout = { active, headerOffset, headerHeight, topInset: 0, onRefresh };
        const filterRows = filters.map(filter => <ListFilterPicker key={filter.id} filter={filter} backgroundColor={colors.surface} />);
        if (renderList) return renderList({ tabId, layout, filters: filterRows });
        return <OrdersList {...layout}>{filterRows}{renderRows({ tabId, active })}</OrdersList>;
      }}
    </OrdersWorkspace>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '600', paddingHorizontal: 16, paddingTop: 8 },
});

export type { FilteredListFilter, FilteredListProps } from './filteredListTypes';
