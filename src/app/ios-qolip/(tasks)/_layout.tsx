import { Stack } from 'expo-router';
import { TabFreeze } from '../../../shared/navigation/TabFreeze';
export default function Layout() { return <TabFreeze><Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }} /></TabFreeze>; }
