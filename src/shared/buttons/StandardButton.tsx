import { SheetButton } from './SheetButton';
import { FORM_SUBMIT_HEIGHT, type StandardButtonProps } from './buttonTypes';

export function StandardButton(props: StandardButtonProps) {
  return <SheetButton {...props} height={props.height ?? (props.variant === 'submit' ? FORM_SUBMIT_HEIGHT : 58)} />;
}
