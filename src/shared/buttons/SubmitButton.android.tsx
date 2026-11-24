import { Button, Host, Shape, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth, height, testID } from '@expo/ui/jetpack-compose/modifiers';
import { FORM_SUBMIT_HEIGHT, type StandardButtonProps } from './buttonTypes';
import { useSheetButtonLabel } from './SheetButton';

const cornerRadii = { topStart: 20, topEnd: 20, bottomStart: 20, bottomEnd: 20 };

export function SubmitButton(props: StandardButtonProps) {
  const content = useSheetButtonLabel(props);
  const button = <Button enabled={!props.disabled} onClick={props.disabled ? undefined : props.onPress} shape={Shape.RoundedCorner({ cornerRadii })}
    modifiers={[fillMaxWidth(), height(props.height ?? FORM_SUBMIT_HEIGHT), ...(props.testID ? [testID(props.testID)] : [])]}>
    {content ?? <Text>{props.label}</Text>}
  </Button>;
  return props.inNativeHost ? button : <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>{button}</Host>;
}
