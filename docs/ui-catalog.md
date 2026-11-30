# V4 UI katalogi

Yangi sahifa yoki komponent yozishdan oldin katalogdan mos UI qismini toping. Jadvalda import modullari loyiha ildiziga nisbatan ko‘rsatilgan. Ulanishda V4’dagi misollardan foydalaning. Boshqa mavjud komponentlarni umumiy inventardan, V2’dagi widgetga mos V4 modulini portlash jadvalidan toping. [V4 inventari](port/COMPONENT_CATALOG.md), [V2 → V4 jadvali](port/COMPONENT_MAP.md)

## Sahifalar

| Nomi | Vazifasi | Import moduli | Platformalar | Holati |
| --- | --- | --- | --- | --- |
| `ChatListPage` | Sessiyadagi foydalanuvchining suhbatlari ro‘yxatini ko‘rsatadi. | [src/shared/chat/ChatPages](../src/shared/chat/ChatPages.native.tsx) | iOS, Android | Tayyor |
| `ChatDirectoryPage` | Suhbat boshlash uchun foydalanuvchini qidirish va tanlash imkonini beradi. | [src/shared/chat/ChatPages](../src/shared/chat/ChatPages.native.tsx) | iOS, Android | Tayyor |
| `ChatThreadPage` | Tanlangan suhbatni ochadi. Xabarlar va ularni yuborish shu yerda. | [src/shared/chat/ChatPages](../src/shared/chat/ChatPages.native.tsx) | iOS, Android | Tayyor |
| `ProfileScreen` | Joriy foydalanuvchi profilini ko‘rsatadi, ism va avatarni tahrirlashga imkon beradi. | [src/shared/profile/ProfileScreen](../src/shared/profile/ProfileScreen.tsx) | iOS, Android | Tayyor |

### Chat

1. Rolning Chat `_layout.tsx` faylida `ChatRouteStack`ni `ChatRouteProvider` bilan o‘rang. Providerga `session`, rolning Chat manzili `basePath` va kerakli callbacklarni bering. [Provider](../src/shared/chat/ChatRouteContext.tsx), [Tayyorlov iOS layouti](../src/app/ios-preparation/chat/_layout.tsx), [Tayyorlov Android layouti](../src/app/android-preparation/chat/_layout.tsx)
2. `index.tsx`da `ChatListPage`, `new.tsx`da `ChatDirectoryPage`, `[conversationId].tsx`da `ChatThreadPage`ni ishlating. Rol o‘z tab panelini shu sahifa atrofida joylashtirishi mumkin. [Android ro‘yxat route’i](../src/app/android-preparation/chat/index.tsx), [Yangi suhbat route’i](../src/app/ios-preparation/chat/new.tsx), [Suhbat route’i](../src/app/ios-preparation/chat/[conversationId].tsx)

   Tayyorlov iOS ro‘yxat route’i sahifani bir qatorda ulaydi. [Route fayli](../src/app/ios-preparation/chat/index.tsx)

   ```tsx
   export { ChatListPage as default } from '../../../shared/chat/ChatPages';
   ```

3. Rol layoutidan tashqaridagi Chat uchun sessiyani yuklaydigan `StandaloneChatLayout`dan foydalaning. Chatga kirish ruxsati rolning o‘zida belgilanadi. Customer Chat hozir rolning bosh sahifasiga qaytaradi. [Standalone layout](../src/app/android-chat/_layout.tsx), [Customer Chat](../src/app/android-customer/chat/_layout.tsx)

### Profil

Rol route’ida `ProfileScreen`ga `session` va `onLogout` bering. Tayyorlov kunlik ishga o‘tish uchun `onDailyWork`ni, Admin faol sessiyani tekshirish uchun `isCurrent`ni uzatadi. Qolgan ixtiyoriy parametrlar `ProfileScreenProps`da ko‘rsatilgan. [Tayyorlov iOS](../src/app/ios-preparation/profile.tsx), [Admin Android](../src/admin/AdminProfileRoute.android.tsx), [ProfileScreenProps](../src/shared/profile/ProfileScreen.tsx)

## Komponentlar

| Nomi | Vazifasi | Import moduli | Platformalar | Holati |
| --- | --- | --- | --- | --- |
| `FilteredList` | Sarlavha, top bar, qidiruv, filtrlar va yangilanadigan ro‘yxatni birga ko‘rsatadi. | [src/shared/lists/FilteredList](../src/shared/lists/FilteredList.tsx) | iOS, Android | Tayyor |
| `ToolbarSheet` | Ichidagi ro‘yxat surilganda sarlavha va ✓ yopish tugmasini tepada saqlaydigan katta bottom sheet. | [src/shared/sheets/ToolbarSheet](../src/shared/sheets/ToolbarSheet.ios.tsx) | iOS | Tayyor |
| `ContentSheet` | Tafsilotlar, tanlovlar va amallar uchun bottom sheet. Balandligi sozlanadi, sarlavha va tugmalarni ichki mazmun bilan berish mumkin. | `src/shared/sheets/ContentSheet` | iOS, Android | Tayyor |
| `TransferList` | Ko‘chirish ro‘yxati: raqam belgisi, `kod • nom` va qo‘shimcha matnli guruhlangan qatorlar. Faqat o‘qish uchun yoki bosiladigan qilib ishlatiladi, refresh va keyingi sahifani yuklashni qo‘llaydi. | [src/shared/transfer](../src/shared/transfer/index.ts) | iOS, Android | Tayyor |
| `TwoPaneTransfer` | Ikki ro‘yxatni ustma-ust ko‘rsatadi va elementlarni biridan ikkinchisiga sudrab ko‘chirish imkonini beradi. Panellar orasidagi chiziqni tortib, ularning balandligini o‘zgartirish mumkin. | [src/shared/transfer](../src/shared/transfer/index.ts) | iOS, Android | Tayyor |
| `QuickScanner` | Kichik kvadrat kamera oynasida QR yoki Data Matrix kodini o‘qiydi. Oyna ichida yo‘naltiruvchi to‘r, burchak belgilari va holat yozuvi bor. Sheet yoki sahifa ichiga joylanadi. | [src/shared/camera/QuickScanner](../src/shared/camera/QuickScanner.tsx) | iOS, Android | Tayyor |
| `StandardAlert` | Qisqa xabar yoki tasdiqlash oynasini platformaning native dialogida ko‘rsatadi. | `src/shared/dialogs/StandardAlert` | iOS, Android | Tayyor |
| `RoleDrawer` | Sarlavha, bo‘limlar, faol band va ixtiyoriy pastki amal bilan yon menyuni ko‘rsatadi. | `src/shared/navigation/RoleDrawer` | iOS, Android | Tayyor |
| `Drawer` | Worker bo‘limlari, biriktirilgan apparatlarning Paddon bandlari va chiqish tasdig‘ini bir joyda ulaydi. | [src/components/Drawer](../src/components/Drawer.native.tsx) | iOS, Android | Tayyor |
| `StandardButton` | Matnli standart amal tugmasi. Asosiy va ikkilamchi amal uchun ishlatiladi. | [src/shared/buttons](../src/shared/buttons/index.ts) | iOS, Android | Tayyor |
| `StandardX` | Sheet, dialog yoki rasm oynasini yopadigan dumaloq X. | [src/shared/buttons](../src/shared/buttons/index.ts) | iOS, Android | Tayyor |
| `Fab` | Ekranning pastki o‘ng burchagida `+` tugmasi orqali amallar menyusini ochadi. | [src/shared/buttons](../src/shared/buttons/index.ts) | iOS, Android | Tayyor |

### ToolbarSheet

SwiftUI `Host` ichida `ToolbarSheet.Root`ga ochilish holati va uning o‘zgarish funksiyasini bering. Sheetni ochadigan qator yoki tugmani `anchor`ga berish mumkin. `ToolbarSheet.Content`ga sarlavha, ✓ tugmasining VoiceOver yorlig‘i, yopish funksiyasi va suriladigan `List` yoki `ScrollView`ni bering. `dismissDisabled` yoqilganda pastga tortib yopish ham, ✓ tugmasi ham bloklanadi.

```tsx
import { List } from '@expo/ui/swift-ui';
import { ToolbarSheet } from '../shared/sheets/ToolbarSheet';

<ToolbarSheet.Root isPresented={open} onIsPresentedChange={setOpen} anchor={settingsRow}>
  <ToolbarSheet.Content title={title} closeLabel="Tayyor" onClose={() => setOpen(false)}>
    <List>{sections}</List>
  </ToolbarSheet.Content>
</ToolbarSheet.Root>
```

Profilda `Root` sozlamani ochadigan qator bilan birga turadi. `Content` ichkarida yaratiladi, shu sababli sheet yopilishi tugaganda PIN tahriri holati ham tozalanadi. [Profil qatori](../src/components/ProfileView.ios.tsx), [Sozlamalar mazmuni](../src/components/ProfileSettings.ios.tsx)

### ContentSheet

`ContentSheet`ni platforma suffiksisiz import qiling. Oyna ochilganda uni render qiling, ichki mazmunni `children`ga bering va `onClose`da ochilish holatini tozalang. Ichki X tugmasi `ContentSheetCloseContext`ni chaqiradi. iOS’da bu yopilish animatsiyasini boshlaydi va animatsiya tugagach `onClose` bajariladi.

```tsx
import { useContext } from 'react';
import { StandardX } from '../shared/buttons';
import { ContentSheet } from '../shared/sheets/ContentSheet';
import { ContentSheetCloseContext } from '../shared/sheets/contentSheetContext';

function SheetCloseButton() {
  const requestClose = useContext(ContentSheetCloseContext);
  return <StandardX onPress={() => requestClose?.()} />;
}

{open && (
  <ContentSheet onClose={() => setOpen(false)} dismissible>
    <SheetCloseButton />
    {content}
  </ContentSheet>
)}
```

`dismissible` pastga tortib yopishni yoqadi. `compact` kichikroq balandlik va ichki scroll beradi, `fitContent` oynani mazmuniga moslaydi. Maxsus balandlik kerak bo‘lsa, `heightFraction`ni uzating. [Props](../src/shared/sheets/contentSheetTypes.ts)

Worker buyurtma tafsilotlarini standart balandlikda, uzoq bosish menyusini esa mazmuniga mos balandlikda ochadi. Admin apparat tanlashda `heightFraction={0.78}`dan foydalanadi. [Worker](../src/WorkerScreen.tsx), [Admin Android](../src/admin/FactoryLocationPickerSheet.android.tsx)

### TwoPaneTransfer

Barcha qismlarni `src/shared/transfer`dan platforma suffiksisiz import qiling. `TwoPaneTransfer`ga to‘rtta slot bering: `topHeader`, `topBody`, `bottomHeader`, `bottomBody`. Pastki sarlavha panellar orasidagi chiziq ichida turadi. Chiziqni yoki uning ichidagi sarlavhani vertikal tortganda yuqori panel balandligi 24% dan 76% gacha o‘zgaradi. Sarlavhani oddiy bosish tanlash oynasini ochadi. Gorizontal surish chiziqda ushlanmaydi, shuning uchun tab pager’i ichida ham ishlaydi. Komponent sahifa sarlavhasi, safe area va ma’lumot yuklashni bilmaydi, shuning uchun alohida route’da ham, tab yoki modul ichida ham bir xil joylashadi. Faqat alohida route’da butun kontentni `TransferPage` bilan o‘rang: iOS’da u panellarni shaffof native sarlavha va pastki tab bar orasida saqlaydi. Tab yoki modul ichida `TransferPage` kerak emas, `TwoPaneTransfer`ni `flex: 1` konteynerga to‘g‘ridan-to‘g‘ri qo‘ying. Sarlavha uchun `TransferPickerHeader`dan foydalaning. Unga ko‘rinadigan nom, `icon: { ios, android }` va tanlash oynasini ochadigan `onPress` bering. Panel hali tanlanmagan bo‘lsa, `TransferMessage` ko‘rsating.

Panel tanasi istalgan kontent bo‘lishi mumkin. Ko‘chirish ko‘rinishidagi ro‘yxat faqat ko‘rsatish uchun kerak bo‘lsa, `TransferList`dan foydalaning (pastda). Elementlarni sudrab ko‘chirish kerak bo‘lsa, tanaga `TransferDropZone` bering. U ham qatorlarni `TransferList` orqali chizadi, shuning uchun ro‘yxatdagi tuzatish ikkalasiga birdan tegadi. Ekran unga panelning `zone` qiymatini, `items` ro‘yxatini, element ID’sini qaytaradigan `itemId`ni va ikki panel bir xilligini tekshiradigan `sameZone`ni beradi. Qator matni `row(item)` orqali `{ code, title, subtitle }` shaklida beriladi. Tanlangan ID’lar `selectedIds`da saqlanadi, qator bosilganda `onToggleSelect(id, zone)` chaqiriladi. `isItemDisabled` qatorni va uning ushlagichini o‘chiradi. `canMoveTo(item, target, source)` element qaysi panelga o‘ta olishini belgilaydi.

Drag ≡ ushlagichni uzoq bosish bilan boshlanadi. Tanlangan qator sudralsa, shu paneldagi barcha tanlangan va o‘chirilmagan elementlar birga ko‘chadi. Boshqa qoida kerak bo‘lsa, `dragItems`ni bering. Bo‘sh massiv qaytarilsa, drag boshlanmaydi. Drag paytida ko‘chayotgan qatorlar o‘z panelidan yig‘ilib turadi. Kamida bitta element o‘ta olmaydigan panel xiralashadi. iOS’da u qo‘shimcha ravishda blur bilan yopiladi. Element boshqa panelga tashlanganda `onMove(items, from, to)` chaqiriladi. Tasdiqlash oynasi, API so‘rovi va natijani ko‘rsatish ekranning o‘zida qoladi. Bir nechta element sudralganda barmoq ostidagi qator tagida `batchLabel(count)` matni chiqadi. `scrollToTopKey`ning har yangi qiymati ro‘yxatni boshiga qaytaradi.

```tsx
import { TransferDropZone, TransferMessage, TransferPage, TransferPickerHeader, TwoPaneTransfer } from '../shared/transfer';

const zone = (product: Product | null) => product
  ? <TransferDropZone zone={product} items={moldsOf(product)} itemId={mold => mold.id} sameZone={(a, b) => a.code === b.code}
      row={mold => ({ code: mold.code, title: mold.name, subtitle: mold.size })} selectedIds={selected}
      isItemDisabled={mold => mold.inUse} canMoveTo={(mold, to, from) => !mold.inUse && to.code !== from.code}
      onToggleSelect={toggle} onMove={(molds, from, to) => { void move(molds, from, to); }}
      empty="Qolip yo‘q" batchLabel={count => `${count} ta qolip`} />
  : <TransferMessage text="Mahsulotni tanlang" />;

<TransferPage><TwoPaneTransfer
  topHeader={<TransferPickerHeader title={source?.name ?? 'Manba'} icon={{ ios: 'shippingbox', android: 'inventory_2' }} onPress={pickSource} />}
  topBody={zone(source)}
  bottomHeader={<TransferPickerHeader title={target?.name ?? 'Nishon'} icon={{ ios: 'folder', android: 'drive_file_move' }} onPress={pickTarget} />}
  bottomBody={zone(target)} /></TransferPage>
```

Tab yoki modul ichida:

```tsx
<View style={{ flex: 1, paddingHorizontal: 4, paddingTop: 8 }}>
  <TwoPaneTransfer topHeader={header(top)} topBody={<MovePane pane={top} />} bottomHeader={header(bottom)} bottomBody={<MovePane pane={bottom} />} />
</View>
```

Ishlatiladigan joylar:

- Qolipchi → **Mahsulotga ko‘chirish**: alohida route, `TransferPage` bilan. Tanlash, 100 ta limit, tasdiqlash va ko‘chirish qoidalari `QolipProductTransferState`da qoladi. [Qolip ulanishi](../src/qolip/QolipProductTransferContent.tsx)
- Admin → Ish xaritasi → **Ko‘chirish**: Ish xaritasi sahifasidagi modul, `TransferPage`siz. Har bir panel `TransferDropZone`: buyurtmani tanlash, sudrab boshqa apparatga ko‘chirish, refresh va keyingi sahifa. Ruxsat, sabab so‘rash va server so‘rovlari `adminWorkMapMoveCommands`da qoladi. [Hook](../src/admin/useAdminWorkMapView.tsx) [iOS](../src/admin/AdminWorkMapMove.ios.tsx), [Android](../src/admin/AdminWorkMapMove.android.tsx)
- Worker va Brigader → **Paddon ko‘chirish**: ikki Paddon `TransferDropZone` bilan. Tasdiqlash va ko‘chirish `useWorkerPaddonTransfer`da qoladi. [Panellar](../src/components/WorkerPaddonTransferPanes.tsx)

[Props](../src/shared/transfer/transferTypes.ts)

### TransferList

Ko‘chirish sahifalaridagi ro‘yxatning o‘zi. `TransferDropZone` ham `onRefresh` va `onEndReached`ni shu ro‘yxatga uzatadi: har bir qatorda raqam belgisi, `kod • nom` va ostida qo‘shimcha matn. Qatorlar V2 kabi guruhlangan: iOS’da inset-grouped, Android’da M3 segmentli. `items`, `itemId`, `row(item)` (`{ code, title, subtitle }`) va bo‘sh ro‘yxat matni `empty`ni bering. `onPressItem` berilmasa, qatorlar faqat o‘qish uchun bo‘ladi. `selectedIds` raqam belgisini tanlangan rangga bo‘yaydi, `isItemDisabled` qatorni xiralashtiradi va bosishni o‘chiradi. `onRefresh` pastga tortib yangilashni yoqadi, spinner qaytarilgan promise tugaguncha turadi. `onEndReached` ro‘yxat oxiriga yaqinlashganda keyingi sahifani so‘raydi: sahifa yo‘q bo‘lsa, xato bo‘lsa yoki yuklanayotgan bo‘lsa, uni bermang. Drag ushlagichi kabi maxsus qator kerak bo‘lsa, `renderItem`dan foydalaning. `TransferDropZone` ham shunday qiladi.

```tsx
import { TransferList } from '../shared/transfer';

<TransferList items={pane.rows} itemId={row => row.id} row={row => ({ code: row.code, title: row.title, subtitle: row.customer })}
  empty="Zakaz yo‘q" onRefresh={pane.reload} onEndReached={pane.hasMore && !pane.loading ? () => { void pane.next(); } : undefined} />
```

Uchala ko‘chirish ekrani ham bu ro‘yxatni `TransferDropZone` orqali ishlatadi. [Komponent](../src/shared/transfer/TransferList.tsx)

### QuickScanner

`QuickScanner` alohida sahifa ochmasdan kamerani joyida ko‘rsatadi. Uni ixcham `ContentSheet` yoki sahifa kontenti ichiga joylang. Kamera holati ekranning o‘z hook’ida qoladi. Komponentga `camera` obyektini bering: `active`, ruxsat (`permission`, `checking`), `isCurrent`, `sessionKey`, `ready`, `failed` va ixtiyoriy `torch`. O‘qilgan kod `onDetect(raw, display)` orqali qaytadi. `status` kamera ichidagi pastki yozuvni, `busy` esa uning yonidagi indikatorni boshqaradi. Kamera ishga tushmasa, `failedText` ko‘rsatiladi. Chiroq yoki qo‘lda kiritish tugmasini `accessory`ga, kartaning ostidagi qatorni `children`ga bering. Android’da kamera `clipped` rejimida chiziladi, shuning uchun yumaloq burchak va scroll chegarasidan chiqib ketmaydi.

```tsx
import { QuickScanner } from '../shared/camera/QuickScanner';

<QuickScanner status={status} busy={checking} failedText="Kamera ochilmadi"
  camera={{ active, permission, checking: permissionChecking, isCurrent, sessionKey: `scan:${generation}`, ready, failed }}
  onDetect={raw => { void lookup(raw); }} />
```

Qolipchi → **Mahsulotga ko‘chirish** sahifasidagi QR tugmasi skanerni shu komponent bilan ixcham sheet’da ochadi. [Qolip sheet’i](../src/qolip/QolipQrScanSheet.tsx), [Worker buyurtma skaneri](../src/OrderScreen.tsx)

### StandardAlert

`StandardAlert`ni platforma suffiksisiz import qiling. `alert`ga sarlavha va xabarni bering. `null` qiymati oynani yopadi. `onConfirm` berilganda tasdiqlash va bekor qilish tugmalari chiqadi. Ekran tugma matnlarini va bajariladigan amalni uzatadi. `onDismiss` ochilish holatini tozalaydi. Bekor qilish uchun alohida amal kerak bo‘lsa, `onCancel`ni uzating. [Props](../src/shared/dialogs/standardAlertTypes.ts)

```tsx
import { StandardAlert } from '../shared/dialogs/StandardAlert';

<StandardAlert
  alert={confirming ? {
    title: 'Tozalash',
    message: 'Hamma bildirishnomalarni tozalaysizmi?',
    cancelLabel: 'Yo‘q',
    confirmLabel: 'Ha',
    onConfirm: clearNotifications,
  } : null}
  onDismiss={() => setConfirming(false)}
/>
```

Worker buyurtma amallarida, Mijoz va Supplier bildirishnomalarida ushbu dialogdan foydalanadi. [Worker](../src/WorkerScreen.tsx), [Mijoz](../src/customer/CustomerNotificationsView.ios.tsx), [Supplier](../src/supplier/SupplierNotificationsScreen.android.tsx)

### Tugmalar

Uchala tugmani ham `src/shared/buttons`dan platforma suffiksisiz import qiling. Ekran ko‘rsatiladigan matn, ruxsat va bosilganda bajariladigan amalni beradi. [Umumiy eksportlar](../src/shared/buttons/index.ts), [Props va turlar](../src/shared/buttons/buttonTypes.ts)

- **`StandardButton`** uchun `label` va `onPress` kerak. Asosiy amal uchun `variant="filled"`, ikkilamchi uchun `outlined` ishlating. Standart variant `outlined`. `disabled` vaqtincha bosishni bloklaydi. `icon` platforma belgilarini, `largeLabel` yirikroq yozuvni tanlaydi. iOS’da SwiftUI `large` kapsula ishlatiladi. iOS 26 dan boshlab oddiy `filled` va `outlined` tugmalar `glassProminent` va `glass` uslubida chiqadi. Worker amalini `orderAction` bilan ko‘rsatsangiz, iOS tizim rangini qo‘llaydi. Vaqtincha to‘xtatish to‘q sariq, Astatka ko‘k, Tugatish qizil bo‘ladi. Android’da odatiy balandlik 58 dp, uzoq bosish menyusi `height={56}` beradi. Worker buyurtmasidagi **Tugatish / Rulonni yechish** juftini iOS ustma-ust, Android yonma-yon chiqaradi. Joylashuvni ekran boshqaradi. [Worker amallari](../src/OrderScreen.tsx), [Uzoq bosish menyusi](../src/components/WorkerLongPressActions.tsx)

  Admin mahsulot guruhini yaratish, ko‘chirish va mijoz guruhlarini saqlash tugmalari `variant="submit"` bilan ulanadi. Shu variant iOS’da kamida 56 pt joy oladi, Android’da balandligi 56 dp va burchak radiusi 20 dp. Mavjud SwiftUI yoki Compose ichida tugmaga `inNativeHost` bering. [Guruh formasi](../src/admin/ItemGroupsDialogContent.tsx), [Mijoz guruhlari](../src/admin/AdminCustomerDetailSheets.android.tsx)
- **`StandardX`** uchun `onPress`ga aynan shu oynaning yopish funksiyasini bering. Standart ovozli yorliq `Yopish`. Ixtiyoriy `label` bilan masalan `Rasmni yopish` deb aniqlashtiring. Android’da tugma odatda rangli fonda chiqadi, `tonal={false}` shaffof fonni tanlaydi. Mavjud SwiftUI yoki Compose ichida `<StandardX inNativeHost onPress={close} />` ishlating. Admin mijoz mahsulotlari va guruhlari oynasida bosish maydoni iOS’da 44 pt, Android’da 48 dp. [Admin iOS](../src/admin/AdminCustomerDetailSheets.ios.tsx), [Admin Android](../src/admin/AdminCustomerDetailSheets.android.tsx), [Buyurtma sarlavhasi va rasm oynasi](../src/components/WorkerOrderHeader.tsx), [SwiftUI sarlavhasi](../src/components/WorkerOrderIdentity.ios.tsx)
- **`Fab`** uchun `actions` va `onSelect` bering. Har bandning yagona `id`si, `label`i va `icon: { ios, android }` belgilari bor. Tanlanganda `onSelect(id)` chaqiriladi. `width` Android menyu bandining enini belgilaydi (standart 224 dp). `bottomOffset` tugmaning pastdan masofasini belgilaydi. iOS’da tizim menyusi, Android’da animatsiya bilan ochiladigan Material menyusi ishlatiladi. Worker bosh sahifasidagi QR skaner va Kunlik ish menyuda ko‘rinadi. Paddonlar bandi ruxsat berilgan apparat mavjud bo‘lganda qo‘shiladi. Paddon ro‘yxati va tafsilotlari ham shu tugmadan foydalanadi. Bandni vaqtincha bloklash uchun `disabled`, amal rejimi o‘zgarganda ochiq menyuni yopish uchun `resetKey` bering. [Worker FAB ulanishi](../src/components/WorkerFab.tsx), [Paddon menyulari](../src/components/WorkerPaddonFab.tsx)

Quyidagi misolda `src/components/` ichidagi ekran har bir tugmaga o‘z amalini beradi.

```tsx
import { Fab, StandardButton, StandardX } from '../shared/buttons';

const finishButton = <StandardButton label="Tugatish" orderAction="complete" variant="filled" disabled={busy} onPress={finish} />;
const imageCloseButton = <StandardX label="Rasmni yopish" onPress={closeImage} />;
const actionsMenu = (
  <Fab actions={[{ id: 'scan', label: 'QR skanerlash', icon: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner' } }]}
    onSelect={selectAction} />
);
```

### FilteredList

- `session`, `search`, `onSearchChange`, `onRefresh` va menyu yoki ortga qaytish amalini uzating. Oddiy qatorlarni `renderRows` orqali bering. Katta ro‘yxat uchun `renderList({ tabId, layout, filters })` orqali sahifaning o‘z ro‘yxatiga `layout`ni va filtr elementlarini uzating. `title` sarlavhani, `onProfile` esa profil tugmasini chiqaradi. [Props va turlar](../src/shared/lists/filteredListTypes.ts)
- Har bir `filters` yozuviga `id`, `label`, tanlangan `value`, variantlar `options` va `onChange` bering. Masalan, `Holat` filtri `all` va `open` qiymatlariga ega bo‘lishi mumkin. Ekran qidiruv yoki filtr o‘zgarganda ma’lumotini yangilaydi, komponent esa kelgan tanlov va qatorlarni ko‘rsatadi.
- Apparat yoki bo‘lim tanlovi kerak bo‘lsa, `tabs` orqali variantlar va tanlangan ID’ni bering. iOS tanlovni ro‘yxat boshidagi picker’da chiqaradi, Android suriladigan tablarda ko‘rsatadi. `renderRows`ga tab ID’si va faolligi uzatiladi. Qatorlarni massiv shaklida qaytaring, shunda Android ularni alohida chizadi. Buyurtma rasmi, nomi va holati uchun mavjud qator komponentini ishlating. [OrderListItem iOS](../src/shared/orders/OrderListItem.ios.tsx), [OrderListItem Android](../src/shared/orders/OrderListItem.android.tsx)
- Worker bosh sahifasi shu komponentni apparat tablari va `Ko‘rsatish` filtri bilan ishlatadi. Worker `renderList` orqali `WorkerSearchQueueList`ni ulaydi. Bu apparat tabida faqat ko‘rinadigan qatorlarni yaratadi. Worker qidiruv matnini darhol ko‘rsatadi, server so‘rovini kechiktirib yuboradi va `syncSearch={false}` orqali iOS’dagi yozilayotgan matnni saqlaydi. [Worker ulanishi](../src/WorkerScreen.tsx), [Worker limit filtri](../src/components/workerQueueFilterProps.ts)
- Tayyorlov → **Ishlab chiqarish** sahifasida `Buyurtmalar`, `Batchlar` va `Rulonlar` bitta qidiruv va `Holat` filtridan foydalanadi. `tabs.segmented` iOS’da tanlovni filtr ustidagi alohida qatorga chiqaradi. Android’da joy yetganda tablar teng kenglikda chiqadi. Android ro‘yxati bo‘sh bo‘lsa, filtrga `last: true` berish kartaning pastki burchaklarini ham yumaloqlaydi. [Umumiy filtr va tab sozlamalari](../src/preparation/usePreparationProductionWorkspace.ts)
- Sahifalab yuklanadigan ro‘yxatda `renderList` bergan `layout` va `filters`ni `OrdersList`ga uzating. Tayyorlovda Android faol tab oxiriga yetganda keyingi sahifani yuklaydi. iOS’da foydalanuvchi **Yana yuklash** tugmasini bosadi. [Tayyorlov Android](../src/preparation/PreparationProduction.android.tsx), [Tayyorlov iOS](../src/preparation/PreparationProductionScreens.ios.tsx)

### RoleDrawer

- Yangi rol menyusi uchun `RoleDrawer`ni platforma suffiksisiz import qiling. Ekran yoki navigatorni uning ichiga joylang. `useRoleDrawerState()` bergan `visible`, `onOpen` va `onClose`ga qo‘shimcha ravishda `title`, `items`, `onSelect` va `closeAccessibilityLabel`ni uzating. `active` tanlangan bandni, `footerAction` pastki amalni belgilaydi. Ichki menyu tugmasi `useRoleDrawer().open()`ni chaqirishi mumkin. [Ulanish misoli](port/roles/role-drawer.md#using-it-for-another-role), [Props](../src/shared/navigation/roleDrawerModel.ts)

### Drawer

Worker menyusi uchun `Drawer`ga drawer holati, `displayName`, `active`, `onSelect` va rolga mos `canTransfer`, `showDailyWork` qiymatlarini uzating. Apparatlar yuklangan bo‘lsa, `paddons`ni ham bering. Shunda drawer katalogni ikkinchi marta o‘qimaydi. U ikkala platformaga bir xil bandlar va chiqish tasdig‘ini beradi. iOS’da Worker layouti route’larni, Android’da Worker ekrani ichki bo‘limlarni ochadi. [Worker iOS layouti](../src/app/ios-worker/_layout.tsx), [Worker Android ekrani](../src/WorkerScreen.tsx)

## Tuzatish qayerda qilinadi

| O‘zgarish | Tahrir joyi |
| --- | --- |
| Chat sahifalarining umumiy ulanishi va navigatsiyasi | [ChatPages](../src/shared/chat/ChatPages.native.tsx), [Chat navigatsiyasi](../src/shared/chat/chatNavigation.ts) |
| Suhbatlar ro‘yxati, foydalanuvchi qidiruvi va xabar yuborish | [useChatConversations](../src/shared/chat/useChatConversations.ts), [useChatDirectory](../src/shared/chat/useChatDirectory.ts), [useChatThread](../src/useChatThread.ts) |
| Profilni yangilash, ism va avatar tahriri | [ProfileScreen](../src/shared/profile/ProfileScreen.tsx) |
| iOS sheet balandligi, scroll paytidagi sarlavha va ✓ tugmasi | [ToolbarSheet](../src/shared/sheets/ToolbarSheet.ios.tsx) |
| `ContentSheet` balandligi, scroll va yopilish tartibi | [iOS](../src/shared/sheets/ContentSheet.ios.tsx), [Android](../src/shared/sheets/ContentSheet.android.tsx) |
| Ko‘chirish ro‘yxati: bo‘sh holat, refresh, keyingi sahifa va qator holati | [TransferList](../src/shared/transfer/TransferList.tsx) |
| Ikki panelli ko‘chirish: chiziq, drag, qabul qilish va xiralashish qoidalari | [TwoPaneTransfer](../src/shared/transfer/TwoPaneTransfer.tsx), [Umumiy qoidalar](../src/shared/transfer/transferModel.ts) |
| Ko‘chirish qatori, sarlavha va ushlagich ko‘rinishi | [iOS](../src/shared/transfer/TransferParts.ios.tsx), [Android](../src/shared/transfer/TransferParts.android.tsx) |
| Tezkor skaner kartasi, to‘r va holat yozuvi | [QuickScanner](../src/shared/camera/QuickScanner.tsx), [Android kamerani kesish](../src/shared/camera/cameraTexturePreview.ts) |
| `StandardAlert` ko‘rinishi va tugmalari | [iOS](../src/shared/dialogs/StandardAlert.ios.tsx), [Android](../src/shared/dialogs/StandardAlert.android.tsx) |
| Matnli standart tugma o‘lchami va ko‘rinishi | [StandardButton iOS](../src/shared/buttons/StandardButton.ios.tsx), [StandardButton Android](../src/shared/buttons/StandardButton.android.tsx), [Android tugma ko‘rinishi](../src/shared/buttons/SheetButton.tsx), [Android forma tugmasi](../src/shared/buttons/SubmitButton.android.tsx) |
| Yopish X tugmasining ko‘rinishi | [StandardX iOS](../src/shared/buttons/StandardX.ios.tsx), [StandardX Android](../src/shared/buttons/StandardX.android.tsx), [Android bosish maydoni](../src/shared/buttons/StandardXPressable.tsx) |
| Suzuvchi `+` tugmasi va amallar menyusi | [Fab iOS](../src/shared/buttons/Fab.ios.tsx), [Fab Android](../src/shared/buttons/Fab.android.tsx), [Android Material menyusi](../src/shared/navigation/RoleFab.android.tsx) |
| Filtrli ro‘yxatning tanlov qoidasi va top bar bilan ulanishi | [Umumiy filtr tanlovi](../src/shared/lists/filteredListTypes.ts), [FilteredList iOS](../src/shared/lists/FilteredList.ios.tsx), [FilteredList Android](../src/shared/lists/FilteredList.android.tsx) |
| Drawer ko‘rinishi va band tanlovi | [RoleDrawer iOS](../src/shared/navigation/RoleDrawer.ios.tsx), [RoleDrawer Android](../src/shared/navigation/RoleDrawer.android.tsx), [Umumiy tanlov qoidasi](../src/shared/navigation/roleDrawerModel.ts) |
| Worker menyusining umumiy sozlamalari | [Drawer](../src/components/Drawer.native.tsx), [Worker bandlari](../src/components/workerDrawerModel.ts) |
| iOS ko‘rinishi | [Chat ro‘yxati](../src/components/ChatConversationsScreen.ios.tsx), [Chat qidiruvi](../src/components/ChatDirectoryScreen.ios.tsx), [Suhbat](../src/components/ChatThreadScreen.ios.tsx), [Profil](../src/components/ProfileView.ios.tsx) |
| Android ko‘rinishi | [Chat ro‘yxati](../src/components/ChatConversationsScreen.android.tsx), [Chat qidiruvi](../src/components/ChatDirectoryScreen.android.tsx), [Suhbat](../src/components/ChatThreadScreen.android.tsx), [Profil](../src/components/ProfileView.android.tsx), [Chat stack sarlavhasi](../src/shared/chat/useChatStackOptions.android.ts) |
| Rolga tegishli ruxsat, navigatsiya yoki amal | Shu rolning route’i yoki rol moduli. Rol sessiya va callbacklarni umumiy sahifaga uzatadi. |

Umumiy tuzatishni katalogdagi modul yoki u ishlatadigan umumiy hook ichida bir marta qiling. Shu manbani ishlatgan barcha rol sahifalari tuzatishni oladi. Platformaga xos ko‘rinish tuzatishi o‘sha platformadagi barcha ishlatilgan joylarga tatbiq etiladi.

## Katalogni yangilash

- Butun route sifatida ishlatiladigan ekranlarni **Sahifalar** bo‘limida yozing. Sahifa ichida qayta ishlatiladigan qismlarni **Komponentlar** bo‘limida yozing. Expo Router route fayllari `src/app/`da, umumiy sahifalar `src/shared/`da tegishli mavzu papkasida saqlanadi.
- iOS va Android uchun bir xil eksport nomini ishlating. Ko‘rinish platformaga bog‘liq bo‘lsa, `.ios.tsx` va `.android.tsx` fayllarini bir xil asosiy nom bilan saqlang. Ikkala mobil platformaga umumiy native modul kerak bo‘lsa, `.native.tsx`dan foydalaning. Importda platforma suffiksini yozmang. [Expo Router qo‘llanmasi](https://docs.expo.dev/router/basics/core-concepts/)
- Har yozuvda eksport nomi, vazifasi, import moduli, platformalari va holatini bering. Majburiy props yoki provider va V4 ichidagi kamida bitta ulanish misolini yozing. Umumiy eksport amaldagi route’da ishlatilganda `Tayyor` deb belgilang.
- Umumiy UI kodi va ulanish usuli o‘zgarsa, shu katalogdagi yozuvni ham yangilang.

## Tuzilma manbalari

V4’da texnik qo‘llanmalar `docs/` ichida yuritiladi. Masalan, mavjud navigatsiya qo‘llanmasida ulanish va props misollari bor. [V4 RoleDrawer qo‘llanmasi](port/roles/role-drawer.md)

React Native Paper `docs/` katalogini manba kodidan alohida yuritadi. Komponent hujjatida foydalanish misoli va props ro‘yxati beriladi. Storybook’ning React Native qo‘llanmasida komponent yonidagi `.stories.tsx` misollarini topish uchun sozlama ko‘rsatilgan. [React Native Paper repozitori](https://github.com/callstack/react-native-paper), [Paper Banner hujjati](https://oss.callstack.com/react-native-paper/docs/components/Banner), [Storybook sozlamalari](https://storybookjs.github.io/react-native/docs/intro/configuration/)
