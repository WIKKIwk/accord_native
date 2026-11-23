import { RoleDrawer } from '../shared/navigation/RoleDrawer';
import { confirmRoleDrawerLogout } from '../shared/navigation/roleDrawerLogout';
import { workerDrawerItems, type WorkerDrawerProps } from './workerDrawerModel';
import { useWorkerPaddonNavigation } from './useWorkerPaddonNavigation';

export function WorkerDrawer({ displayName, canTransfer = false, onSelect, visible, ...props }: WorkerDrawerProps) {
  const paddons = useWorkerPaddonNavigation(visible);
  const select = (id: string) => {
    if (id === 'logout') confirmRoleDrawerLogout(() => onSelect(id));
    else onSelect(id);
  };
  return <RoleDrawer {...props} visible={visible} title="Bo‘limlar" items={workerDrawerItems(displayName, canTransfer, paddons)} onSelect={select}
    closeAccessibilityLabel="Menyuni yopish"
    footerAction={{ id: 'logout', label: 'Chiqish', symbol: 'rectangle.portrait.and.arrow.right', destructive: true }} />;
}
