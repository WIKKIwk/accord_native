import { StandardButton } from '../shared/buttons/StandardButton';
import type { ItemGroupsActionButtonProps } from './itemGroupsControlTypes';

export function ItemGroupsActionButton(props: ItemGroupsActionButtonProps) {
  return <StandardButton {...props} variant="submit" testID="item-groups-submit" />;
}
