import { MenuView, type MenuAction } from '@expo/ui/community/menu';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { PlatformColor, StyleSheet, View } from 'react-native';
import type { FabProps } from './buttonTypes';

type NativeMenuProps = Pick<FabProps, 'bottomOffset' | 'onSelect' | 'openLabel' | 'testIDPrefix'> & { actions: MenuAction[] };

export function IosFabMenu({ actions, onSelect, bottomOffset = 88, openLabel = 'Amallar', testIDPrefix }: NativeMenuProps) {
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <MenuView actions={actions} testID={testIDPrefix} style={[styles.menu, { bottom: bottomOffset }]}
      onPressAction={event => {
        const id = event?.nativeEvent?.event;
        if (typeof id === 'string') onSelect(id);
      }}>
      <View style={styles.trigger} accessibilityRole="button" accessibilityLabel={openLabel}>
        <SymbolView name="plus.circle.fill" size={44} tintColor={PlatformColor('systemBlue')} />
      </View>
    </MenuView>
  </View>;
}

export function Fab({ actions, ...props }: FabProps) {
  const menu = useMemo(() => actions.map(({ id, label, icon }) => ({ id, title: label, image: icon.ios })), [actions]);
  return <IosFabMenu {...props} actions={menu} />;
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', right: 16, width: 56, height: 56 },
  trigger: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
});
