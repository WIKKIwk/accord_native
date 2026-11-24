import { workerPaddonListRoute } from '../../workerPaddonNavigation';
import { useRoleDrawerState } from '../../shared/navigation/roleDrawerContext';
import { DarkTheme, DefaultTheme, Redirect, router, ThemeProvider, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, useColorScheme, View } from 'react-native';
import { loadSession, logout, type Session } from '../../auth';
import { Drawer } from '../../components/Drawer';
import { WorkerSessionContext } from '../../components/WorkerSession';
import { WorkerSecurityProvider } from '../../components/WorkerSecurity';
import { clearAppLock } from '../../appLock';
import { useWorkerOrderText } from '../../components/useWorkerOrderText';
import { workerDailyWorkVisible, workerInventoryVisible } from '../../workerNavigation';
import { RoleTabs, roleTabIcons } from '../../shared/navigation/RoleTabs.ios';

export default function IosWorkerLayout() {
  const { t } = useWorkerOrderText();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [signingOut, setSigningOut] = useState(false);
  const drawer = useRoleDrawerState();
  const [chatClosing, setChatClosing] = useState(false);
  const colorScheme = useColorScheme();
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    void loadSession().then(value => { if (active) setSession(value); }).catch(() => { if (active) setSession(null); });
    return () => { active = false; };
  }, []);

  if (Platform.OS !== 'ios' || session === null) return <Redirect href="/" />;
  if (session === undefined || signingOut) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;

  const onLogout = () => {
    setSigningOut(true);
    void Promise.all([logout(session).catch(() => {}), clearAppLock(session).catch(() => {})]).finally(() => setSession(null));
  };
  const selectDestination = (id: string) => {
    if (id.startsWith('paddons:')) { router.push(workerPaddonListRoute(id.slice(8))); return; }
    if (id === 'queue') { router.navigate('/ios-worker'); return; }
    if (id === 'daily') { router.navigate('/ios-worker/daily'); return; }
    if (id === 'instructions') { router.navigate('/ios-worker/instructions' as Href); return; }
    if (id === 'profile') { router.navigate('/ios-worker/profile'); return; }
    if (id === 'transfer' && workerInventoryVisible(session)) { router.navigate('/ios-worker/inventory' as Href); return; }
    if (id === 'logout') { onLogout(); return; }
  };

  return <WorkerSessionContext.Provider value={{ session, onLogout, onOpenDrawer: drawer.onOpen, setChatClosing }}>
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <WorkerSecurityProvider key={session.imageCacheScope} session={session} onLogout={onLogout}>
      <View style={{ flex: 1 }}>
        <Drawer {...drawer} onSelect={selectDestination}
          displayName={String(session.profile.display_name ?? '')} canTransfer={workerInventoryVisible(session)} showDailyWork={workerDailyWorkVisible(session)}
          active={pathname === '/ios-worker/profile' ? 'profile' : pathname === '/ios-worker' ? 'queue' : pathname === '/ios-worker/daily' ? 'daily' : pathname === '/ios-worker/inventory' ? 'transfer' : ''}>
          <RoleTabs hidden={pathname === '/ios-worker/inventory' || pathname.startsWith('/ios-worker/chat/') && !chatClosing}
            disableHiddenAnimation tabs={[
              { name: '(home)', label: t('Uy'), icon: roleTabIcons.home },
              { name: 'chat', label: t('Chat'), icon: roleTabIcons.chat },
              { name: 'profile', label: t('Profil'), icon: roleTabIcons.profile },
            ]} />
        </Drawer>
      </View>
      </WorkerSecurityProvider>
    </ThemeProvider>
  </WorkerSessionContext.Provider>;
}
