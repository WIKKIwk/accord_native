import { useFocusEffect, useRoute } from 'expo-router';
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { View } from 'react-native';
import { QolipFabOverlay } from './QolipFabOverlay';
export type QolipFabAction = { id: string; label: string; icon?: AndroidSymbol; symbol?: SFSymbol; disabled?: boolean };
type Entry = { owner: object; route: string; actions: readonly QolipFabAction[]; onSelect(id: string): void; enabled: boolean };
const Context = createContext<((entry: Entry) => () => void) | null>(null);
export function QolipFabProvider({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const register = useCallback((next: Entry) => { setEntry(next); return () => setEntry(current => current?.owner === next.owner ? null : current); }, []);
  return <Context.Provider value={register}><View style={{ flex: 1 }}>{children}
    {entry && entry.enabled && entry.actions.length > 0 && <QolipFabOverlay actions={entry.actions} onSelect={entry.onSelect} resetKey={entry.route} />}
  </View></Context.Provider>;
}
/**
 * Registers the focused screen's FAB. Focus decides which screen owns it: the screen's own route key is read
 * instead of the global pathname, so opening or closing a sheet does not re-render every screen that has a FAB.
 */
export function useQolipFab(actions: readonly QolipFabAction[], select: (id: string) => void, enabled = true) {
  const register = useContext(Context), route = useRoute().key, owner = useRef({}), callback = useRef(select);
  useLayoutEffect(() => { callback.current = select; }, [select]);
  const key = JSON.stringify(actions), stable = useMemo(() => JSON.parse(key) as QolipFabAction[], [key]);
  const onSelect = useCallback((id: string) => callback.current(id), []);
  useFocusEffect(useCallback(() => register?.({ owner: owner.current, route, actions: stable, onSelect, enabled }), [register, route, stable, onSelect, enabled]));
}
