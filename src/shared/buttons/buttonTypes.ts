import type { AndroidSymbol, SFSymbol, SymbolViewProps } from 'expo-symbols';

export type StandardButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'filled' | 'outlined' | 'text';
  icon?: SymbolViewProps['name'];
  largeLabel?: boolean;
};

export type StandardXProps = {
  onPress: () => void;
  label?: string;
  tonal?: boolean;
  testID?: string;
};

export type FabAction = {
  id: string;
  label: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  width?: number;
};

export type FabProps = {
  actions: readonly FabAction[];
  onSelect: (id: string) => void;
  bottomOffset?: number;
  openLabel?: string;
  closeLabel?: string;
  testIDPrefix?: string;
};
