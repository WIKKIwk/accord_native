import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { IosFabMenu } from '../buttons/Fab.ios';
import { createRoleFabStore, roleFabFingerprint, type RoleFabAction } from './roleFabMenu';

export type { RoleFabAction } from './roleFabMenu';
type Props = { actions: readonly RoleFabAction[]; onSelect: (id: string) => void | Promise<void>; isCurrent: () => boolean;
  onSelectionError?: (error: unknown) => void; resetKey: string; bottomOffset?: number;
  testIDPrefix?: string; openLabel?: string; closeLabel?: string };

/** Shared iOS role FAB using the same native MenuView and trigger pattern as Worker. */
export function RoleFab({ actions, onSelect, isCurrent, onSelectionError, resetKey, bottomOffset = 88, testIDPrefix = 'role-fab',
  openLabel = 'Amallar' }: Props) {
  const fingerprint = roleFabFingerprint(actions);
  const store = useMemo(() => createRoleFabStore(actions, resetKey, isCurrent, onSelect, fingerprint, onSelectionError),
    // The fingerprint catches in-place action changes; a new array also starts a fresh native menu.
    [actions, fingerprint, resetKey, isCurrent, onSelect, onSelectionError]);
  const entry = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useLayoutEffect(() => {
    // A fresh native event namespace is created for every committed effect,
    // including a cleanup/re-setup cycle with otherwise unchanged props.
    store.activate();
    return () => store.invalidate();
  }, [store]);
  if (!entry) return null;
  return <IosFabMenu key={entry.presentation.key} actions={entry.presentation.menuActions} testIDPrefix={testIDPrefix}
    bottomOffset={bottomOffset} openLabel={openLabel} onSelect={id => entry.gate.select(entry.presentation.key, id)} />;
}
