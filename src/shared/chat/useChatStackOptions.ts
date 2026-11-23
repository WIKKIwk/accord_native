import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

export function useChatStackOptions(): {
  screenOptions?: ComponentProps<typeof Stack>['screenOptions'];
  indexOptions?: ComponentProps<typeof Stack.Screen>['options'];
} {
  return {};
}
