import { PlatformColor } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfileScreen } from '../shared/profile/ProfileScreen';
import { useRawSplitContext } from './RawSplitContext';
import { useRawSplitProfileGuard } from './useRawSplitProfileGuard';

export function RawSplitProfileScreen() {
  const { session, onLogout } = useRawSplitContext(), isCurrent = useRawSplitProfileGuard();
  return <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: PlatformColor('systemGroupedBackground') }}>
    <ProfileScreen session={session} onLogout={onLogout} isCurrent={isCurrent} />
  </SafeAreaView>;
}
