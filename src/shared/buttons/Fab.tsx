import { Button, Host, RNHostView, Row, Text } from '@expo/ui';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import type { FabProps } from './buttonTypes';

export function Fab(props: FabProps) {
  return <FabMenu key={props.resetKey} {...props} />;
}

function FabMenu({ actions, onSelect, bottomOffset = 80, openLabel = 'Amallarni ochish', closeLabel = 'Amallarni yopish', testIDPrefix }: FabProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setOpen(false); return true; });
    return () => sub.remove();
  }, [open]);
  const select = (id: string) => { setOpen(false); onSelect(id); };
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    {open ? <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel={closeLabel} /> : null}
    {open ? <View style={[styles.actions, { bottom: bottomOffset + 88 }]}>
      {actions.map(action => <Host key={action.id} matchContents colorScheme="light" seedColor="#285140">
        <Button variant="filled" disabled={action.disabled} onPress={() => { if (!action.disabled) select(action.id); }}>
          <Row alignment="center" spacing={12}>
            <RNHostView matchContents><SymbolView name={{ ...action.icon, web: action.icon.android }} size={22} tintColor="#193c2c" /></RNHostView>
            <Text textStyle={{ color: '#193c2c', fontSize: 15, fontWeight: '600' }}>{action.label}</Text>
          </Row>
        </Button>
      </Host>)}
    </View> : null}
    <Host colorScheme="light" seedColor="#285140" style={[styles.fab, { bottom: bottomOffset }]}>
      <Button label={open ? closeLabel : openLabel} testID={testIDPrefix} variant="filled" style={{ width: 80, height: 80, borderRadius: 24 }} onPress={() => setOpen(value => !value)}>
        <RNHostView matchContents><SymbolView name={{ ios: open ? 'xmark' : 'plus', android: open ? 'close' : 'add', web: open ? 'close' : 'add' }} size={32} tintColor="#fff" /></RNHostView>
      </Button>
    </Host>
  </View>;
}
const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 16, width: 80, height: 80 },
  actions: { position: 'absolute', right: 16, alignItems: 'flex-end', gap: 8 },
});
