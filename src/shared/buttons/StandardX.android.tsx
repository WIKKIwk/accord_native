import { useMaterialColors } from '@expo/ui/jetpack-compose';
import type { StandardXProps } from './buttonTypes';
import { StandardXPressable } from './StandardXPressable';

export function StandardX(props: StandardXProps) {
  const colors = useMaterialColors();
  return <StandardXPressable {...props} iconColor={colors.onSurfaceVariant} backgroundColor={colors.secondaryContainer} />;
}
