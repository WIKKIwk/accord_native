import { useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { TransferMessage, TransferRow } from './TransferParts';
import type { TransferListProps } from './transferTypes';

/**
 * @v2 TransferDropZone list: grouped `TransferRow`s with a numbered badge, `code • title` and supporting text.
 * Read-only on its own; `TransferDropZone` renders it with drag handles.
 */
export function TransferList<T>({ items, itemId, row, empty, selectedIds, isItemDisabled, onPressItem, onRefresh, onEndReached,
  renderItem, scrollEnabled = true, extraData, listRef, testID }: TransferListProps<T>) {
  const [refreshing, setRefreshing] = useState(false);
  if (!items.length) return <TransferMessage text={empty} />;
  const refresh = onRefresh && (async () => { setRefreshing(true); try { await onRefresh(); } finally { setRefreshing(false); } });
  return <FlatList ref={listRef} testID={testID} data={items as T[]} keyExtractor={itemId} scrollEnabled={scrollEnabled} extraData={extraData}
    refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={() => { void refresh(); }} /> : undefined}
    onEndReached={onEndReached} onEndReachedThreshold={0.5}
    renderItem={({ item, index }) => {
      const state = { item, index, first: index === 0, last: index === items.length - 1, content: row(item),
        selected: selectedIds?.has(itemId(item)) ?? false, disabled: isItemDisabled?.(item) ?? false };
      if (renderItem) return <>{renderItem(state)}</>;
      return <TransferRow content={state.content} index={index} first={state.first} last={state.last} selected={state.selected} disabled={state.disabled}
        onPress={onPressItem && !state.disabled ? () => onPressItem(item) : undefined} testID={testID ? `${testID}-row-${index}` : undefined} />;
    }} />;
}
