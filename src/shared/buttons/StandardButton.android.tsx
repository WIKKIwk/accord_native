import type { StandardButtonProps } from './buttonTypes';
import { SheetButton } from './SheetButton';

export function StandardButton(props: StandardButtonProps) {
  return <SheetButton {...props} height={58} />;
}
