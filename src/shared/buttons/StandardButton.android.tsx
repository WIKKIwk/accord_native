import type { StandardButtonProps } from './buttonTypes';
import { SheetButton } from './SheetButton';
import { SubmitButton } from './SubmitButton.android';

export function StandardButton(props: StandardButtonProps) {
  if (props.variant === 'submit') return <SubmitButton {...props} />;
  return <SheetButton {...props} height={props.height ?? 58} />;
}
