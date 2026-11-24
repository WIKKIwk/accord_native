import type { AndroidSymbol, SFSymbol, SymbolViewProps } from 'expo-symbols';

export const FORM_SUBMIT_HEIGHT = 56;

export type StandardButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'filled' | 'outlined' | 'text' | 'submit';
  icon?: SymbolViewProps['name'];
  largeLabel?: boolean;
  height?: number;
  testID?: string;
  inNativeHost?: boolean;
  neutralLabel?: boolean;
  orderAction?: 'start' | 'resume' | 'pause' | 'complete' | 'report';
};

export type StandardXProps = {
  onPress: () => void;
  label?: string;
  tonal?: boolean;
  neutralIcon?: boolean;
  size?: number;
  testID?: string;
  inNativeHost?: boolean;
};

export type FabAction = {
  id: string;
  label: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  width?: number;
  disabled?: boolean;
};

export type FabProps = {
  actions: readonly FabAction[];
  onSelect: (id: string) => void;
  bottomOffset?: number;
  openLabel?: string;
  closeLabel?: string;
  testIDPrefix?: string;
  resetKey?: string;
};
