import { Text } from '@expo/ui/swift-ui';
import { background, font, foregroundStyle, frame, padding, shapes } from '@expo/ui/swift-ui/modifiers';
import { Children, type ReactNode } from 'react';
import { View } from 'react-native';
import { StandardButton } from '../shared/buttons/StandardButton';
import { BaseHost as Host } from './BaseHost';
import type { WorkerSheetButton } from './WorkerSheetButton';
import { useBaseTheme } from './useBaseTheme';

export function WorkerOrderBlockingNotice({ message }: { message: string }) {
  const { colors } = useBaseTheme();
  return <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
    <Text modifiers={[font({ textStyle: 'subheadline', weight: 'semibold' }), foregroundStyle(colors.onSurfaceVariant ?? colors.onSurface),
      padding({ all: 12 }), frame({ maxWidth: Infinity, alignment: 'leading' }), background(colors.surfaceContainerHighest, shapes.roundedRectangle({ cornerRadius: 12 }))]}>{message}</Text>
  </Host>;
}

export const WorkerOrderButton: typeof WorkerSheetButton = StandardButton;

export function WorkerOrderActionGroup({ children }: { children: ReactNode }) {
  return <View style={{ gap: 10 }}>{Children.toArray(children).reverse()}</View>;
}
