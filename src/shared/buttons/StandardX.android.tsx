import { RNHostView, useMaterialColors } from '@expo/ui/jetpack-compose';
import type { StandardXProps } from './buttonTypes';
import { StandardXPressable } from './StandardXPressable';

export function StandardX({ inNativeHost, ...props }: StandardXProps) {
  const colors = useMaterialColors();
  const button = <StandardXPressable {...props} iconColor={colors.onSurfaceVariant} backgroundColor={colors.secondaryContainer} />;
  return inNativeHost ? <RNHostView matchContents>{button}</RNHostView> : button;
}
