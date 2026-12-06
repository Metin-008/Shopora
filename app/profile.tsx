import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedAlert as Alert } from '@/components/LocalizedAlert';
import { LocalizedText as Text } from '@/components/Localized';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { translate, TranslationKey } from '@/constants/i18n';
import { reportNavigationScroll, subscribeNavigationScrollTop } from '@/utils/navigationMotion';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Item = { icon: IconName; label: string; path: string; color: string; badge?: string };

const quickActions: Item[] = [
  { icon: 'time-outline', label: 'Baxdıqlarım', path: '/account/history', color: '#00C2FF' },
  { icon: 'ticket-outline', label: 'Kuponlarım', path: '/account/coupons', color: '#FF4FA3' },
  { icon: 'sparkles-outline', label: 'Shopora AI', path: '/account/assistant', color: '#7C5CFF' },
  { icon: 'mail-outline', label: 'Mesajlarım', path: '/account/messages', color: '#2585E8' },
];

const mainActions: Item[] = [
  { icon: 'cube-outline', label: 'Bütün sifarişlərim', path: '/account/orders', color: '#6D4AFF' },
  { icon: 'repeat-outline', label: 'Yenidən satın al', path: '/account/buy-again', color: '#10A875' },
  { icon: 'chatbox-ellipses-outline', label: 'Məhsul rəylərim', path: '/account/orders-review', color: '#7C5CFF' },
  { icon: 'wallet-outline', label: 'Shopora balans', path: '/account/wallet', color: '#00C2FF' },
];

const services: Item[] = [
  { icon: 'diamond-outline', label: 'Shopora Plus', path: '/account/membership', color: '#6D4AFF', badge: 'GOLD' },
  { icon: 'gift-outline', label: 'Dəvət et, qazan', path: '/account/invite', color: '#7C5CFF' },
  { icon: 'storefront-outline', label: 'İzlədiyim mağazalar', path: '/account/stores', color: '#2585E8' },
  { icon: 'card-outline', label: 'Ödəniş üsulları', path: '/account/payments', color: '#10A875' },
  { icon: 'location-outline', label: 'Ünvanlarım', path: '/account/addresses', color: '#FF4FA3' },
];

const account: Item[] = [
  { icon: 'person-outline', label: 'Şəxsi məlumatlarım', path: '/account/edit-profile', color: '#7C5CFF' },
  { icon: 'shield-checkmark-outline', label: 'Təhlükəsizlik', path: '/account/security', color: '#10A875' },
  { icon: 'notifications-outline', label: 'Bildirişlər', path: '/account/notifications', color: '#2585E8' },
  { icon: 'settings-outline', label: 'Hesab tənzimləmələri', path: '/account/settings', color: '#7C5CFF' },
];

const pathTranslation: Record<string, TranslationKey> = {
  '/account/history': 'history', '/account/coupons': 'coupons', '/account/assistant': 'ai', '/account/messages': 'messages',
  '/account/orders': 'orders', '/account/buy-again': 'buyAgain', '/account/orders-review': 'reviews', '/account/wallet': 'wallet',
  '/account/edit-profile': 'personal', '/account/settings': 'settings', '/account/security': 'security',
};

const go = (path: string) => router.push(path as never);

function ProfileProgressRing({ value }: { value: number }) {
  const segmentCount = 28;
  const activeSegments = Math.round((Math.max(0, Math.min(100, value)) / 100) * segmentCount);
  return <View pointerEvents="none" style={styles.progressRing}>{Array.from({ length: segmentCount }, (_, index) => <View key={index} style={[styles.progressSegment, { backgroundColor: index < activeSegments ? '#00C2FF' : '#CFC8E4', transform: [{ rotate: `${index * (360 / segmentCount)}deg` }, { translateY: -34 }] }]} />)}</View>;
}

export default function ProfileScreen() {
  const { profile, showToast, language, isAuthenticated, authReady, logout, notifications } = useShop();
  const [messageUnread, setMessageUnread] = useState(3);
  const [activeCoupons, setActiveCoupons] = useState(4);
  const pageScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  useEffect(() => { const subscription = subscribeNavigationScrollTop('/profile', () => pageScroll.current?.scrollTo({ y: 0, animated: true })); return () => subscription.remove(); }, []);
  useFocusEffect(useCallback(() => {
    const task = setTimeout(() => {
      Promise.all([
        AsyncStorage.getItem('@shopora/messages-v2'), AsyncStorage.getItem('@shopora/used-coupons'), AsyncStorage.getItem('@shopora/added-coupons'),
      ]).then(([savedMessages, savedUsed, savedAdded]) => {
        if (savedMessages) {
          const chats = JSON.parse(savedMessages) as { unread?: number }[];
          setMessageUnread(chats.reduce((sum, chat) => sum + (chat.unread || 0), 0));
        } else setMessageUnread(3);
        const used = savedUsed ? (JSON.parse(savedUsed) as string[]).length : 0;
        const added = savedAdded ? (JSON.parse(savedAdded) as unknown[]).length : 0;
        setActiveCoupons(Math.max(0, 4 + added - used));
      }).catch(() => undefined);
    }, 120);
    return () => clearTimeout(task);
  }, []));
  const itemLabel = (item: Item) => pathTranslation[item.path] ? translate(language, pathTranslation[item.path]) : item.label;
  const unreadNotifications = notifications.filter((item) => !item.read).length;
  const visibleQuickActions = quickActions.map((item) => item.path === '/account/messages' ? { ...item, badge: messageUnread ? String(messageUnread) : undefined } : item.path === '/account/coupons' ? { ...item, badge: activeCoupons ? String(activeCoupons) : undefined } : item);
  const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();
  const completedProfileFields = [
    profile.firstName,
    profile.lastName,
    profile.email,
    profile.phone,
    profile.birthDate,
    profile.height,
    profile.weight,
    profile.gender,
  ].filter((value) => value?.trim()).length;
  const profileCompletion = Math.round((completedProfileFields / 8) * 100);
  if (!authReady) return <SafeAreaView style={styles.authLoading}><ActivityIndicator size="large" color={colors.primary} /></SafeAreaView>;
  if (!isAuthenticated) return <GuestProfile />;
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView ref={pageScroll} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} onScroll={(event) => reportNavigationScroll(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16}>
        <View style={styles.profileHeader}>
          <TouchableOpacity style={styles.avatarWrap} onPress={() => go('/account/edit-profile')}>
            <ProfileProgressRing value={profileCompletion} />
            <View style={styles.avatar}>{profile.avatarUri ? <Image source={{ uri: profile.avatarUri }} style={styles.avatarImage} /> : <Text style={styles.initials}>{initials}</Text>}</View>
            {profileCompletion < 100 && <View style={styles.percent}><Text style={styles.percentText}>{profileCompletion}%</Text></View>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.identity} onPress={() => go('/account/edit-profile')}>
            <Text style={styles.name}>{profile.firstName} {profile.lastName}</Text><Text style={styles.email}>{profile.email}</Text>
            <View style={styles.completeRow}><Text style={styles.completeText}>{profileCompletion === 100 ? 'Profilin tamamlandı' : 'Profilini tamamla'}</Text><Ionicons name={profileCompletion === 100 ? 'checkmark-circle' : 'chevron-forward'} size={14} color="#69D9FF" /></View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon} onPress={() => go('/account/notifications')}><Ionicons name="notifications-outline" size={21} color={colors.primary} />{unreadNotifications > 0 && <View style={styles.headerBadge}><Text style={styles.headerBadgeText}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</Text></View>}</TouchableOpacity>
        </View>

        <View style={styles.quickCard}>
          {visibleQuickActions.map((item, index) => <TouchableOpacity key={item.label} style={[styles.quickItem, index < visibleQuickActions.length - 1 && styles.quickBorder]} onPress={() => go(item.path)} activeOpacity={0.7}><View><Ionicons name={item.icon} size={25} color={item.color} />{item.badge && <View style={styles.badge}><Text style={styles.badgeText}>{item.badge}</Text></View>}</View><Text style={styles.quickLabel}>{itemLabel(item)}</Text></TouchableOpacity>)}
        </View>

        <View style={styles.actionGrid}>
          {mainActions.map((item) => <TouchableOpacity key={item.label} style={styles.actionTile} onPress={() => go(item.path)} activeOpacity={0.75}><View style={[styles.actionIcon, { backgroundColor: `${item.color}14` }]}><Ionicons name={item.icon} size={22} color={item.color} /></View><Text style={styles.actionLabel}>{itemLabel(item)}</Text><Ionicons name="chevron-forward" size={20} color="#B7B7BE" /></TouchableOpacity>)}
        </View>

        <TouchableOpacity style={styles.plusBanner} onPress={() => go('/account/membership')} activeOpacity={0.85}>
          <View><Text style={styles.plusMini}>SHOPORA</Text><Text style={styles.plusTitle}>PLUS</Text></View><View style={styles.plusLine} /><View style={styles.plusCopy}><Text style={styles.plusOffer}>10 pulsuz çatdırılma</Text><Text style={styles.plusSub}>Üstəlik özəl kupon və fürsətlər</Text></View><View style={styles.plusButton}><Text style={styles.plusButtonText}>Kəşf et</Text></View>
        </TouchableOpacity>

        <MenuSection title={translate(language, 'services')} items={services} language={language} />
        <MenuSection title={translate(language, 'account')} items={account} language={language} />

        <TouchableOpacity style={styles.helpCard} onPress={() => go('/account/help')}><View style={styles.helpIcon}><Ionicons name="help-circle" size={25} color="#7C5CFF" /></View><Text style={styles.helpText}>{translate(language, 'help')}</Text><Ionicons name="chevron-forward" size={20} color="#B7B7BE" /></TouchableOpacity>
        <TouchableOpacity style={styles.logout} onPress={() => Alert.alert('Hesabdan çıxış', 'Hesabdan çıxmaq istədiyinə əminsən?', [{ text: 'Ləğv et', style: 'cancel' }, { text: 'Çıx', style: 'destructive', onPress: async () => { await logout(); showToast('Hesabdan təhlükəsiz çıxış edildi'); router.replace('/profile'); } }])}><Ionicons name="log-out-outline" size={20} color={colors.danger} /><Text style={styles.logoutText}>{translate(language, 'logout')}</Text></TouchableOpacity>
        <Text style={styles.version}>Shopora v1.0.0</Text>
      </ScrollView>
      <BottomNavigation />
    </SafeAreaView>
  );
}

function GuestProfile() {
  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.guestScroll} showsVerticalScrollIndicator={false}><View style={styles.guestBrand}><View style={styles.guestBrandIcon}><Image source={require('../assets/images/shopora-mark.png')} resizeMode="contain" fadeDuration={0} style={styles.guestBrandImage} /></View><Text style={styles.guestBrandText}>SHOPORA</Text></View><View style={styles.guestHero}><View style={styles.guestOrbOne} /><View style={styles.guestOrbTwo} /><View style={styles.guestIcon}><Ionicons name="person-outline" size={39} color={colors.primary} /></View><Text style={styles.guestTitle}>Shopora hesabına xoş gəlmisən</Text><Text style={styles.guestSubtitle}>Sifarişlərini izləmək, seçilmişlərini qorumaq və sənə özəl fürsətlərdən yararlanmaq üçün daxil ol.</Text></View><View style={styles.benefitList}>{[{ icon: 'cube-outline', title: 'Sifariş izləmə', text: 'Sifarişinin hər addımını gör' }, { icon: 'heart-outline', title: 'Seçilmişlər', text: 'Bəyəndiklərini hesabında saxla' }, { icon: 'ticket-outline', title: 'Özəl kuponlar', text: 'Yalnız üzvlərə aid fürsətlər qazan' }].map((item) => <View key={item.title} style={styles.guestBenefit}><View style={styles.guestBenefitIcon}><Ionicons name={item.icon as never} size={21} color={colors.primary} /></View><View><Text style={styles.guestBenefitTitle}>{item.title}</Text><Text style={styles.guestBenefitText}>{item.text}</Text></View></View>)}</View><TouchableOpacity style={styles.loginButton} onPress={() => router.push('/login')}><Text style={styles.loginButtonText}>Daxil ol</Text><Ionicons name="arrow-forward" size={19} color={colors.white} /></TouchableOpacity><TouchableOpacity style={styles.registerButton} onPress={() => router.push('/register')}><Text style={styles.registerButtonText}>Yeni hesab yarat</Text></TouchableOpacity><Text style={styles.guestLegal}>Sessiyan bu cihazda yadda saxlanılır.</Text></ScrollView><BottomNavigation /></SafeAreaView>;
}

function MenuSection({ title, items, language }: { title: string; items: Item[]; language: 'az' | 'tr' | 'en' | 'ru' }) {
  return <View style={styles.menuSection}><View style={styles.menuHeader}><Text style={styles.menuTitle}>{title}</Text><View style={styles.sectionCount}><Text style={styles.sectionCountText}>{items.length}</Text></View></View><View style={styles.menuBody}>{items.map((item, index) => <TouchableOpacity key={item.label} style={[styles.menuRow, index < items.length - 1 && styles.menuBorder]} onPress={() => go(item.path)} activeOpacity={0.7}><View style={[styles.menuIcon, { backgroundColor: `${item.color}13` }]}><Ionicons name={item.icon} size={21} color={item.color} /></View><Text style={styles.menuLabel}>{pathTranslation[item.path] ? translate(language, pathTranslation[item.path]) : item.label}</Text>{item.badge && <View style={styles.tag}><Text style={styles.tagText}>{item.badge}</Text></View>}<View style={styles.chevron}><Ionicons name="chevron-forward" size={17} color={item.color} /></View></TouchableOpacity>)}</View></View>;
}

const styles = StyleSheet.create({
  authLoading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  safe: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 110 },
  guestScroll: { padding: 20, paddingBottom: 110 }, guestBrand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 4 }, guestBrandIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DED7FF', alignItems: 'center', justifyContent: 'center' }, guestBrandImage: { width: 43, height: 43 }, guestBrandText: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 1.4 }, guestHero: { minHeight: 268, marginTop: 25, borderRadius: 30, backgroundColor: '#E9E4FF', padding: 25, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#D9D0FF' }, guestOrbOne: { position: 'absolute', width: 160, height: 160, borderRadius: 80, right: -65, top: -55, backgroundColor: '#CFC3FF' }, guestOrbTwo: { position: 'absolute', width: 100, height: 100, borderRadius: 50, left: -44, bottom: -33, backgroundColor: '#DDF8FF' }, guestIcon: { width: 76, height: 76, borderRadius: 28, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D9D0FF' }, guestTitle: { color: colors.text, fontSize: 23, lineHeight: 28, fontWeight: '900', textAlign: 'center', marginTop: 17, letterSpacing: -.5 }, guestSubtitle: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 9, maxWidth: 290 }, benefitList: { backgroundColor: colors.white, borderRadius: 23, borderWidth: 1, borderColor: colors.border, marginTop: 15, paddingHorizontal: 16 }, guestBenefit: { minHeight: 67, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, guestBenefitIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, guestBenefitTitle: { color: colors.text, fontSize: 11, fontWeight: '900' }, guestBenefitText: { color: colors.muted, fontSize: 9, marginTop: 3 }, loginButton: { height: 55, marginTop: 17, borderRadius: 18, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: colors.primary, shadowOpacity: .22, shadowRadius: 12, elevation: 5 }, loginButtonText: { color: colors.white, fontSize: 12, fontWeight: '900' }, registerButton: { height: 53, marginTop: 10, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, registerButtonText: { color: colors.primary, fontSize: 12, fontWeight: '900' }, guestLegal: { color: '#9B97A8', fontSize: 8, textAlign: 'center', marginTop: 13 },
  profileHeader: { backgroundColor: '#ECE8FF', marginHorizontal: 14, marginTop: 8, paddingHorizontal: 17, paddingVertical: 21, flexDirection: 'row', alignItems: 'center', borderRadius: 27, borderWidth: 1, borderColor: '#DCD5FF' }, avatarWrap: { width: 73, height: 73, borderRadius: 37, alignItems: 'center', justifyContent: 'center' }, avatar: { width: 63, height: 63, borderRadius: 32, backgroundColor: '#6D4AFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, avatarImage: { width: '100%', height: '100%', borderRadius: 32 }, initials: { color: colors.white, fontSize: 21, fontWeight: '900' }, progressRing: { position: 'absolute', width: 73, height: 73, left: 0, top: 0 }, progressSegment: { position: 'absolute', width: 2, height: 4, borderRadius: 2, left: 35.5, top: 34.5 }, percent: { position: 'absolute', bottom: -3, backgroundColor: '#00C2FF', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 2, borderColor: '#ECE8FF' }, percentText: { color: '#0B1437', fontSize: 8, fontWeight: '900' }, identity: { flex: 1, paddingLeft: 12 }, name: { color: colors.text, fontSize: 17, fontWeight: '900' }, email: { color: colors.muted, fontSize: 10, marginTop: 3 }, completeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 }, completeText: { color: colors.primary, fontSize: 10, fontWeight: '800' }, headerIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginLeft: 6, borderWidth: 1, borderColor: '#DCD5FF' }, iconDot: { position: 'absolute', right: 7, top: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4FA3', borderWidth: 1.5, borderColor: colors.white }, headerBadge: { position: 'absolute', right: -4, top: -5, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: colors.pink, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }, headerBadgeText: { color: colors.white, fontSize: 8, fontWeight: '900', includeFontPadding: false },
  alertBanner: { margin: 15, marginTop: 18, marginBottom: 12, minHeight: 84, borderRadius: 22, padding: 13, backgroundColor: '#DFF8FF', flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#A8ECFF' }, alertIcon: { width: 49, height: 49, borderRadius: 16, backgroundColor: '#00C2FF', alignItems: 'center', justifyContent: 'center' }, alertCopy: { flex: 1, paddingLeft: 11 }, alertTitle: { color: '#102450', fontSize: 14, fontWeight: '900' }, alertSub: { color: '#4A6680', fontSize: 9, marginTop: 4 }, updateButton: { backgroundColor: colors.primary, borderRadius: 13, paddingHorizontal: 15, paddingVertical: 11 }, updateText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  quickCard: { marginHorizontal: 15, marginTop: 10, height: 118, borderRadius: 24, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, shadowColor: '#6D4AFF', shadowOpacity: 0.07, shadowRadius: 13, elevation: 3 }, quickItem: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 78 }, quickBorder: { borderRightWidth: 1, borderRightColor: colors.border }, quickLabel: { color: colors.text, fontSize: 9, fontWeight: '800', textAlign: 'center', marginTop: 9, maxWidth: 65 }, badge: { position: 'absolute', right: -9, top: -7, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: colors.pink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white }, badgeText: { color: colors.white, fontSize: 8, fontWeight: '900' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginHorizontal: 15, marginTop: 9 }, actionTile: { width: '48.7%', height: 76, borderRadius: 21, backgroundColor: colors.white, paddingHorizontal: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, shadowColor: '#211B4F', shadowOpacity: 0.07, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 3 }, actionIcon: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, actionLabel: { flex: 1, color: colors.text, fontSize: 10, lineHeight: 14, fontWeight: '900', paddingLeft: 8 },
  plusBanner: { marginHorizontal: 15, marginTop: 1, height: 94, borderRadius: 23, paddingHorizontal: 17, backgroundColor: '#E4F8FF', flexDirection: 'row', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#BDEEFF' }, plusMini: { color: colors.primary, fontSize: 8, fontWeight: '900', letterSpacing: 1.5 }, plusTitle: { color: '#008DBB', fontSize: 19, fontWeight: '900' }, plusLine: { width: 1, height: 46, backgroundColor: '#BDE1EE', marginHorizontal: 13 }, plusCopy: { flex: 1 }, plusOffer: { color: colors.text, fontSize: 12, fontWeight: '900' }, plusSub: { color: colors.muted, fontSize: 8, marginTop: 4 }, plusButton: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.primary }, plusButtonText: { color: colors.white, fontSize: 9, fontWeight: '800' },
  menuSection: { marginHorizontal: 15, marginTop: 10, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }, menuHeader: { height: 60, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F3F0FF', borderBottomWidth: 1, borderBottomColor: colors.border }, menuTitle: { color: '#211B4F', fontSize: 18, fontWeight: '900' }, sectionCount: { minHeight: 30, paddingHorizontal: 10, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DCD5FF' }, sectionCountText: { color: colors.primary, fontSize: 9, fontWeight: '800', textAlign: 'center' }, menuBody: { paddingHorizontal: 15 }, menuRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center' }, menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.border }, menuIcon: { width: 41, height: 41, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 11 }, menuLabel: { flex: 1, color: colors.text, fontSize: 12, fontWeight: '800' }, tag: { minHeight: 28, backgroundColor: '#E9E3FF', borderRadius: 9, paddingHorizontal: 9, marginRight: 9, alignItems: 'center', justifyContent: 'center' }, tagText: { color: colors.primary, fontSize: 8, fontWeight: '900', textAlign: 'center' }, chevron: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#F1EEFF', alignItems: 'center', justifyContent: 'center' },
  helpCard: { height: 65, marginHorizontal: 15, marginTop: 10, borderRadius: 18, paddingHorizontal: 13, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border }, helpIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#F2EEFF', alignItems: 'center', justifyContent: 'center' }, helpText: { flex: 1, color: colors.text, fontSize: 12, fontWeight: '700', paddingLeft: 11 }, logout: { height: 51, marginHorizontal: 15, marginTop: 8, borderRadius: 17, backgroundColor: '#FFF0F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, logoutText: { color: colors.danger, fontSize: 12, fontWeight: '800' }, version: { textAlign: 'center', color: '#ABABB3', fontSize: 9, marginTop: 10 },
});
