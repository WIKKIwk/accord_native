import { BottomSheet, Button, Group, NavigationStack, Toolbar, ToolbarItem } from '@expo/ui/swift-ui';
import {
  disabled, interactiveDismissDisabled, labelStyle, navigationBarTitleDisplayMode,
  navigationTitle, presentationDetents, presentationDragIndicator,
} from '@expo/ui/swift-ui/modifiers';
import type { ReactNode } from 'react';

type ContentProps = {
  title: string;
  closeLabel: string;
  onClose: () => void;
  dismissDisabled?: boolean;
  children: ReactNode;
};

function ToolbarSheetContent({ title, closeLabel, onClose, dismissDisabled = false, children }: ContentProps) {
  return (
    <Group modifiers={[presentationDetents(['large']), presentationDragIndicator('visible'), interactiveDismissDisabled(dismissDisabled)]}>
      <NavigationStack>
        <Toolbar modifiers={[navigationTitle(title), navigationBarTitleDisplayMode('inline')]}>
          {children}
          <Toolbar.Content>
            <ToolbarItem placement="topBarTrailing">
              <Button label={closeLabel} systemImage="checkmark" onPress={onClose}
                modifiers={[labelStyle('iconOnly'), disabled(dismissDisabled)]} />
            </ToolbarItem>
          </Toolbar.Content>
        </Toolbar>
      </NavigationStack>
    </Group>
  );
}

export const ToolbarSheet = { Root: BottomSheet, Content: ToolbarSheetContent };
