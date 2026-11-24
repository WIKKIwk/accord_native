import { Button, Host, NavigationStack, Picker, Text, Toolbar, ToolbarItem, useNativeState } from '@expo/ui/swift-ui';
import { accessibilityLabel, frame, labelStyle, layoutPriority, lineLimit, navigationBarTitleDisplayMode, navigationTitle, pickerStyle, searchable, tag, textInputAutocapitalization, truncationMode } from '@expo/ui/swift-ui/modifiers';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { ActivityIndicator, PlatformColor, StyleSheet, View } from 'react-native';
import { WorkerProfileButton } from '../../components/WorkerProfileButton.ios';
import { visibleOrdersTabs, type OrdersWorkspaceProps } from './ordersWorkspaceTypes';

export function OrdersWorkspace({ session, tabs: tabsInput, selected, onSelect, loading, search, onSearchChange, onMenu, onBack, onProfile, showProfile = true, syncSearch = false, toolbarActions, children, title = 'Buyurtmalar', searchPlaceholder = 'Buyurtmani izlash', tabPickerStyle = 'menu', tabPickerLabel = 'Apparat' }: OrdersWorkspaceProps) {
  const query = useNativeState(search ?? '');
  useEffect(() => {
    if (syncSearch && search !== undefined && query.get() !== search) query.set(search);
  }, [query, search, syncSearch]);
  const tabs = visibleOrdersTabs(tabsInput);
  const selectedTab = tabs.find(tab => tab.id === selected) ?? tabs[0];
  const machinePicker = <Picker label="" selection={selectedTab.id} onSelectionChange={id => {
    if (typeof id === 'string' && tabs.some(tab => tab.id === id)) onSelect(id);
  }} modifiers={[
    pickerStyle(tabPickerStyle), accessibilityLabel(`${tabPickerLabel}: ${selectedTab.name}`),
    ...(tabPickerStyle === 'menu' ? [lineLimit(1), truncationMode('tail'), frame({ minWidth: 60 }), layoutPriority(-1)] : []),
  ]}>
    {tabs.map(tab => <Text key={tab.id} modifiers={[tag(tab.id)]}>{tab.name}</Text>)}
  </Picker>;

  return <>
    <Stack.Screen options={{ headerShown: false, ...(onBack ? { gestureEnabled: true } : {}) }} />
    <View style={[styles.container, { backgroundColor: PlatformColor('systemBackground') }]} collapsable={false}>
      <Host style={styles.container}>
        {/* Keep search and List in one native container so their content insets animate together. */}
        <NavigationStack>
          <Toolbar modifiers={[
            navigationTitle(title), navigationBarTitleDisplayMode('large'),
            searchable(query, { placement: 'navigationBarDrawer', prompt: searchPlaceholder, onChange: onSearchChange }),
            textInputAutocapitalization('never'),
          ]}>
            {children(selectedTab.id, undefined, machinePicker)}
            <Toolbar.Content>
              <ToolbarItem placement="topBarLeading">
                <Button systemImage={onBack ? 'chevron.left' : 'line.3.horizontal'} label={onBack ? 'Orqaga' : 'Bo‘limlar'} modifiers={[labelStyle('iconOnly')]} onPress={onBack ?? onMenu} />
              </ToolbarItem>
              {onBack && onMenu ? <ToolbarItem placement="topBarLeading">
                <Button systemImage="line.3.horizontal" label="Bo‘limlar" modifiers={[labelStyle('iconOnly')]} onPress={onMenu} />
              </ToolbarItem> : null}
              {toolbarActions ? <ToolbarItem placement="topBarTrailing">{toolbarActions}</ToolbarItem> : null}
              {showProfile ? <ToolbarItem placement="topBarTrailing">
                <WorkerProfileButton key={session.imageCacheScope} session={session} onPress={onProfile} />
              </ToolbarItem> : null}
            </Toolbar.Content>
          </Toolbar>
        </NavigationStack>
      </Host>
      {loading ? <ActivityIndicator pointerEvents="none" style={styles.loading} /> : null}
    </View>
  </>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { position: 'absolute', alignSelf: 'center', top: 12 },
});
