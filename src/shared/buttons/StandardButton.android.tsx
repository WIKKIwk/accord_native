import type { StandardButtonProps } from './buttonTypes';
import { SheetButton } from './SheetButton';

export function StandardButton({ height = 58, ...props }: StandardButtonProps) {
  return <SheetButton {...props} height={height} />;
}
