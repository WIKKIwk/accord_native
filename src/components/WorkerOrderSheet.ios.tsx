import { BottomSheet, Group, Host, RNHostView } from '@expo/ui/swift-ui';
import { interactiveDismissDisabled, presentationBackground, presentationDetents, presentationDragIndicator, presentationSizing, type PresentationDetent } from '@expo/ui/swift-ui/modifiers';
import { useCallback, useRef, useState, type Context, type ReactNode } from 'react';
import { PlatformColor, ScrollView, useWindowDimensions, View, VirtualizedList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WorkerSheetCloseContext } from './workerSheetContext';
import { useBaseTheme } from './useBaseTheme';

type Props = { children: ReactNode; onClose: () => void; onDismissStart?: () => void; dismissible?: boolean; preventDismiss?: boolean; compact?: boolean; fitContent?: boolean; measureContent?: boolean; heightFraction?: number };
const scrollContext = (ScrollView as unknown as { Context?: Context<unknown> }).Context;
const listContext = (VirtualizedList as unknown as { contextType?: Context<unknown> }).contextType;

export function WorkerOrderSheet({ children, onClose, onDismissStart, dismissible = false, preventDismiss = false, compact = false, fitContent = false, measureContent = false, heightFraction }: Props) {
  const fraction = heightFraction ?? (compact ? 0.5 : 0.9);
  const fixedDetent: PresentationDetent = fraction === 1 ? 'large' : { fraction };
  const [presented, setPresented] = useState(true);
  const [detent, setDetent] = useState<PresentationDetent>(fixedDetent);
  const [contentHeight, setContentHeight] = useState<number | null>(null);
  const closed = useRef(false), theme = useBaseTheme();
  const closing = useRef(false);
  const close = useCallback(() => {
    if (closing.current || closed.current) return;
    closing.current = true;
    onDismissStart?.();
    setPresented(false);
  }, [onDismissStart]);
  const { height, width } = useWindowDimensions(), insets = useSafeAreaInsets();
  const maxHeight = Math.round((height - insets.top - insets.bottom) * (heightFraction ?? (compact ? 0.65 : 0.86)));
  const measured = compact && fitContent && measureContent;
  const topPadding = dismissible ? 16 : 0;
  const measuredDetent: PresentationDetent = { height: Math.min(maxHeight, Math.max(180, Math.ceil((contentHeight ?? 264) + topPadding))) };
  const backgroundColor = PlatformColor('systemGroupedBackground');
  const dismiss = () => { if (!closed.current) { closed.current = true; onClose(); } };

  let content: ReactNode = <WorkerSheetCloseContext.Provider value={close}>
      {compact ? <ScrollView keyboardShouldPersistTaps="always"
        contentInsetAdjustmentBehavior={measured ? 'never' : 'automatic'}
        automaticallyAdjustContentInsets={!measured}
        onContentSizeChange={measured ? (_width, nextHeight) => { if (Number.isFinite(nextHeight) && nextHeight > 0) setContentHeight(Math.ceil(nextHeight)); } : undefined}
        style={measured ? { flex: 1 } : fitContent ? { flexGrow: 0, maxHeight } : { flex: 1 }}
        contentContainerStyle={measured ? { paddingBottom: 8 } : fitContent ? undefined : { paddingTop: 8, paddingBottom: 24 }}>
        {children}
      </ScrollView> : <View style={fitContent ? { maxHeight } : { flex: 1 }}>{children}</View>}
    </WorkerSheetCloseContext.Provider>;
  // Presented RN content owns a new scroll tree, even when its launcher is inside a list.
  if (scrollContext) content = <scrollContext.Provider value={null}>{content}</scrollContext.Provider>;
  if (listContext) content = <listContext.Provider value={null}>{content}</listContext.Provider>;

  return <Host style={{ position: 'absolute', width }} pointerEvents="none" colorScheme={theme.mode}
    layoutDirection={theme.direction}>
    {/* Each keyed instance presents once; a late native true echo must not reopen a closing sheet. */}
    <BottomSheet isPresented={presented} onIsPresentedChange={value => { if (!value) close(); }} onDismiss={dismiss} fitToContents={fitContent && !measured}>
      <Group modifiers={[
        presentationBackground(backgroundColor), presentationDragIndicator(dismissible ? 'visible' : 'hidden'), interactiveDismissDisabled(preventDismiss || !dismissible),
        ...(measured ? [presentationDetents([measuredDetent], { selection: measuredDetent })]
          : fitContent ? [presentationSizing('automatic', { fitted: { horizontal: false, vertical: true } })]
          : [presentationDetents(compact && heightFraction == null ? [{ fraction: 0.5 }, { fraction: 0.9 }] : [fixedDetent], { selection: detent, onSelectionChange: setDetent })]),
      ]}>
        <RNHostView matchContents={fitContent && !measured ? { vertical: true } : false}>
          <View style={{ ...(fitContent && !measured ? {} : { flexGrow: 1, height: 0 }), paddingTop: topPadding, backgroundColor }}>
            {content}
          </View>
        </RNHostView>
      </Group>
    </BottomSheet>
  </Host>;
}
