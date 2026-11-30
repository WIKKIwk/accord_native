import { useRoute } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react';

// Same technique as react-freeze (used by react-native-screens' freezeOnBlur): a never-settling thenable keeps
// the subtree suspended, so it keeps its state and native views but does not render.
const never = { then() {} };
function Suspender({ freeze, children }: { freeze: boolean; children: ReactNode }) {
  'use no memo';
  if (freeze) throw never;
  return <Fragment>{children}</Fragment>;
}

type TabsState = { index: number; routes: readonly { key: string }[] };

/**
 * Wrap a tab's layout so the tab stops rendering while another tab is selected. Sheets and pages pushed above the
 * tabs do not change the selected tab, so the visible tab keeps rendering normally under them.
 */
export function TabFreeze({ children }: { children: ReactNode }) {
  const key = useRoute().key;
  const selected = useNavigationState((state: TabsState) => state.routes[state.index]?.key === key);
  // Like react-native-screens' DelayedFreeze: one more render after deselection lets focus state settle first.
  const [frozen, setFrozen] = useState(false);
  useEffect(() => { const id = setTimeout(() => setFrozen(!selected), 0); return () => clearTimeout(id); }, [selected]);
  return <Suspense fallback={null}><Suspender freeze={!selected && frozen}>{children}</Suspender></Suspense>;
}
