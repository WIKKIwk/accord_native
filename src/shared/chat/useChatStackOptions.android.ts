import { useMaterialColors } from '@expo/ui/jetpack-compose';

export function useChatStackOptions() {
  const colors = useMaterialColors();
  return {
    screenOptions: {
      headerStyle: { backgroundColor: colors.surfaceContainerLow },
      headerTintColor: colors.onSurface,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.surfaceContainerLow },
    },
    indexOptions: { headerShown: false },
  };
}
