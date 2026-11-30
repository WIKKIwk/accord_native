import { Redirect, useLocalSearchParams, useNavigation, useRoute } from 'expo-router';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { SecurityContext } from '../../components/WorkerSecurity';
import { ContentSheet } from '../../shared/sheets/ContentSheet';
import { closeNativeSheet, getNativeSheet, mountNativeSheet, subscribeNativeSheet } from '../../nativeSheet';
import { requestAdminClosedSheetTargetedPop } from '../../admin/adminClosedSheetTarget';

export default function NativeSheetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const routeKey = useRoute().key;
  const subscribe = useCallback((listener: () => void) => subscribeNativeSheet(id, listener), [id]);
  const getSnapshot = useCallback(() => getNativeSheet(id), [id]);
  const sheet = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const dismissed = useRef(false), removed = useRef(false);
  const remove = useCallback(() => {
    if (removed.current) return;
    removed.current = true;
    if (getNativeSheet(id)?.options.dismissOwnRoute) requestAdminClosedSheetTargetedPop(navigation, routeKey, id);
    else navigation.goBack();
  }, [id, navigation, routeKey]);
  // The native sheet has finished hiding: remove the route now, or start the close if the user dismissed it.
  const onDismissed = useCallback(() => {
    dismissed.current = true;
    if (getNativeSheet(id)?.closing) remove(); else closeNativeSheet(id);
  }, [id, remove]);

  // A programmatic close first plays the native dismissal (`dismissRequested`), then removes the route.
  // Removing it at once tore the sheet down without animation and blanked its content first.
  useEffect(() => {
    let mounting = true;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    const stop = mountNativeSheet(id, () => {
      if (mounting || dismissed.current) { remove(); return; }
      // Never leave an invisible modal route covering the app if the native dismissal reports nothing.
      fallback ??= setTimeout(remove, 1000);
    });
    mounting = false;
    return () => { if (fallback !== undefined) clearTimeout(fallback); stop(); };
  }, [id, remove]);

  if (!sheet) return <Redirect href="/" />;
  return <SecurityContext.Provider value={sheet.security}>
    <ContentSheet onClose={onDismissed} dismissRequested={sheet.closing} compact={sheet.options.compact} fitContent={sheet.options.fitContent} dismissible={sheet.options.dismissible} heightFraction={sheet.options.heightFraction}>
      {sheet.content}
    </ContentSheet>
  </SecurityContext.Provider>;
}
