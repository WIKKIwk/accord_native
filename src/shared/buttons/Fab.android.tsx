import { useMemo } from 'react';
import { RoleFab } from '../navigation/RoleFab.android';
import type { FabProps } from './buttonTypes';

export function Fab({ actions, ...props }: FabProps) {
  const menu = useMemo(() => actions.map(({ id, label, icon, width = 224, disabled }) =>
    ({ id, label, icon: icon.android, width, disabled })), [actions]);
  return <RoleFab {...props} actions={menu} />;
}
