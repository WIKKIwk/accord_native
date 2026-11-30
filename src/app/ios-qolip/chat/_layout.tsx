import { TabFreeze } from '../../../shared/navigation/TabFreeze';
import { ChatRouteProvider } from '../../../shared/chat/ChatRouteContext';
import { ChatRouteStack } from '../../../shared/chat/ChatPages';
import { useQolipRole } from '../../../qolip/QolipRoleContext';
export default function Layout() { const role=useQolipRole(); return <TabFreeze><ChatRouteProvider session={role.session} basePath="/ios-qolip/chat" onOpenDrawer={role.onMenu}><ChatRouteStack /></ChatRouteProvider></TabFreeze>; }
