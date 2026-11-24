import { useWorkerColors } from '../../components/useWorkerColors';
import type { StandardXProps } from './buttonTypes';
import { StandardXPressable } from './StandardXPressable';

export function StandardX(props: StandardXProps) {
  const colors = useWorkerColors();
  return <StandardXPressable {...props} iconColor={colors.icon} backgroundColor={colors.surface} />;
}
