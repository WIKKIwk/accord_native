import { BottomSheet, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef } from 'react';
import { View } from 'react-native';
import { ContentSheetCloseContext } from './contentSheetContext';
import type { ContentSheetProps } from './contentSheetTypes';

export function ContentSheet({ children, onClose, dismissible = false, compact = false, heightFraction }: ContentSheetProps) {
  const sheet = useRef<BottomSheetMethods>(null);
  return <BottomSheet ref={sheet} index={0} snapPoints={heightFraction == null ? compact ? ['65%'] : ['86%'] : [`${heightFraction * 100}%`]} enablePanDownToClose={dismissible}
    handleComponent={dismissible ? undefined : null} backgroundStyle={{ backgroundColor: '#edf1ed' }} onClose={onClose}>
    <View style={{ flex: 1 }}><ContentSheetCloseContext.Provider value={() => sheet.current?.close()}>{children}</ContentSheetCloseContext.Provider></View>
  </BottomSheet>;
}
