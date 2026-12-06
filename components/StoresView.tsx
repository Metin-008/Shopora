import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedAlert as Alert } from '@/components/LocalizedAlert';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { formatRuntimeNumber } from '@/constants/i18n';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { products } from '@/data/products';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Store = { id: string; name: string; category: string; productCategory: string; rating: number; reviews: number; icon: IconName; color: string; campaign: string; verified: boolean };

const STORAGE_KEY = '@shopora/followed-stores';
const stores: Store[] = [
  { id: 'tech-store', name: 'Tech Store', category: 'Elektronika', productCategory: 'electronics', rating: 4.9, reviews: 1842, icon: 'phone-portrait-outline', color: '#DFF8FF', campaign: '25%-dək endirim', verified: true },
  { id: 'urban-style', name: 'Urban Style', category: 'Geyim və aksesuar', productCategory: 'fashion', rating: 4.8, reviews: 1260, icon: 'shirt-outline', color: '#F0ECFF', campaign: 'Yeni kolleksiya', verified: true },
  { id: 'cozy-home', name: 'Cozy Home', category: 'Ev və yaşam', productCategory: 'home', rating: 4.7, reviews: 734, icon: 'home-outline', color: '#E5FBF7', campaign: 'Pulsuz çatdırılma', verified: true },
  { id: 'active-zone', name: 'Active Zone', category: 'İdman', productCategory: 'sports', rating: 4.8, reviews: 529, icon: 'bicycle-outline', color: '#FFF1D9', campaign: '15% həftəsonu endirimi', verified: false },
  { id: 'nova-electro', name: 'Nova Electro', category: 'Elektronika', productCategory: 'electronics', rating: 4.6, reviews: 418, icon: 'headset-outline', color: '#E8F0FF', campaign: 'Seçilmişlərdə sərfəli qiymət', verified: true },
  { id: 'homely', name: 'Homely', category: 'Dekorasiya', productCategory: 'home', rating: 4.6, reviews: 306, icon: 'color-palette-outline', color: '#FFE9E3', campaign: 'Yeni məhsullar', verified: false },
];

export function StoresView() {
  const { showToast } = useShop();
  const [followed, setFollowed] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'followed' | 'discover'>('followed');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [tabsWidth, setTabsWidth] = useState(0);
  const tabMotion = useRef(new Animated.Value(0)).current;
  const contentMotion = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      setFollowed(saved ? JSON.parse(saved) as string[] : ['tech-store', 'urban-style', 'cozy-home']);
    }).catch(() => setFollowed(['tech-store', 'urban-style', 'cozy-home'])).finally(() => setReady(true));
  }, []);

  const persist = (next: string[]) => {
    setFollowed(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => showToast('Dəyişiklik yadda saxlanmadı'));
  };
  const changeTab = (next: 'followed' | 'discover') => {
    if (next === tab) return;
    setExpanded(null);
    setTab(next);
    contentMotion.setValue(0);
    Animated.parallel([
      Animated.spring(tabMotion, { toValue: next === 'discover' ? 1 : 0, damping: 19, stiffness: 210, mass: .8, useNativeDriver: true }),
      Animated.timing(contentMotion, { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();
  };
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx < -45 && tab === 'followed') changeTab('discover');
      if (gesture.dx > 45 && tab === 'discover') changeTab('followed');
    },
  }), [tab]);
  const toggle = (store: Store) => {
    const active = followed.includes(store.id);
    if (active) {
      Alert.alert('İzləmədən çıx', `${store.name} mağazasını izləmədən çıxarmaq istəyirsən?`, [
        { text: 'Ləğv et', style: 'cancel' },
        { text: 'Çıx', style: 'destructive', onPress: () => { persist(followed.filter((id) => id !== store.id)); showToast('Mağaza izləmədən çıxarıldı'); } },
      ]);
    } else {
      persist([...followed, store.id]);
      showToast(`${store.name} izlənir`);
    }
  };
  const visible = useMemo(() => stores.filter((store) => {
    if (tab === 'followed' && !followed.includes(store.id)) return false;
    const value = query.trim().toLocaleLowerCase('az');
    return !value || `${store.name} ${store.category}`.toLocaleLowerCase('az').includes(value);
  }), [followed, query, tab]);
  const campaignCount = stores.filter((store) => followed.includes(store.id) && store.campaign).length;

  if (!ready) return <View style={styles.loading}><Text style={styles.loadingText}>Mağazalar hazırlanır...</Text></View>;
  return <>
    <View style={styles.hero}><View style={styles.heroIcon}><Ionicons name="storefront" size={27} color={colors.white} /></View><View style={styles.copy}><Text style={styles.heroTitle}>Sevdiyin mağazalar bir yerdə</Text><Text style={styles.heroText}>Yeni məhsulları və kampaniyaları rahat izləyə bilərsən.</Text></View></View>
    <View style={styles.stats}><View style={styles.stat}><Text style={styles.statValue}>{followed.length}</Text><Text style={styles.statLabel}>İzlənən mağaza</Text></View><View style={styles.divider} /><View style={styles.stat}><Text style={styles.statValue}>{campaignCount}</Text><Text style={styles.statLabel}>Aktiv fürsət</Text></View><View style={styles.divider} /><View style={styles.stat}><Text style={styles.statValue}>{stores.length}</Text><Text style={styles.statLabel}>Bütün mağazalar</Text></View></View>
    <View style={styles.tabs} onLayout={(event) => setTabsWidth(event.nativeEvent.layout.width)}><Animated.View pointerEvents="none" style={[styles.tabIndicator, { width: tabsWidth ? (tabsWidth - 8) / 2 : '49%', transform: [{ translateX: tabMotion.interpolate({ inputRange: [0, 1], outputRange: [0, tabsWidth ? (tabsWidth - 8) / 2 + 4 : 0] }) }] }]} /><TouchableOpacity style={styles.tab} onPress={() => changeTab('followed')}><Ionicons name="heart-outline" size={16} color={tab === 'followed' ? colors.white : colors.primary} /><Text style={[styles.tabText, tab === 'followed' && styles.tabTextActive]}>İzlədiklərim</Text></TouchableOpacity><TouchableOpacity style={styles.tab} onPress={() => changeTab('discover')}><Ionicons name="compass-outline" size={16} color={tab === 'discover' ? colors.white : colors.primary} /><Text style={[styles.tabText, tab === 'discover' && styles.tabTextActive]}>Kəşf et</Text></TouchableOpacity></View>
    <View style={styles.search}><Ionicons name="search-outline" size={19} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Mağaza və ya kateqoriya axtar..." placeholderTextColor="#A29DB1" style={styles.searchInput} returnKeyType="search" />{!!query && <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={19} color={colors.muted} /></TouchableOpacity>}</View>
    <Animated.View {...swipe.panHandlers} style={{ opacity: contentMotion, transform: [{ translateX: contentMotion.interpolate({ inputRange: [0, 1], outputRange: [tab === 'discover' ? 18 : -18, 0] }) }] }}>{visible.map((store) => <StoreCard key={store.id} store={store} followed={followed.includes(store.id)} expanded={expanded === store.id} onToggle={() => toggle(store)} onOpen={() => setExpanded(expanded === store.id ? null : store.id)} />)}
    {!visible.length && <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name={tab === 'followed' ? 'storefront-outline' : 'search-outline'} size={34} color={colors.primary} /></View><Text style={styles.emptyTitle}>{query ? 'Mağaza tapılmadı' : 'İzlədiyin mağaza yoxdur'}</Text><Text style={styles.emptyText}>{query ? 'Axtarış sözünü dəyişib yenidən yoxla.' : 'Kəşf et bölməsindən sevdiyin mağazaları izləyə bilərsən.'}</Text>{!query && tab === 'followed' && <TouchableOpacity style={styles.discoverButton} onPress={() => changeTab('discover')}><Text style={styles.discoverText}>Mağazaları kəşf et</Text><Ionicons name="arrow-forward" size={17} color={colors.white} /></TouchableOpacity>}</View>}</Animated.View>
  </>;
}

function StoreCard({ store, followed, expanded, onToggle, onOpen }: { store: Store; followed: boolean; expanded: boolean; onToggle: () => void; onOpen: () => void }) {
  const storeProducts = products.filter((item) => item.category === store.productCategory).slice(0, 5);
  return <View style={[styles.card, expanded && styles.cardExpanded]}><TouchableOpacity activeOpacity={.78} onPress={onOpen} style={styles.cardMain}><View style={[styles.logo, { backgroundColor: store.color }]}><Ionicons name={store.icon} size={27} color={colors.primary} /></View><View style={styles.copy}><View style={styles.nameLine}><Text style={styles.name}>{store.name}</Text>{store.verified && <Ionicons name="checkmark-circle" size={16} color="#2585E8" />}</View><Text style={styles.category}>{store.category}</Text><View style={styles.meta}><Ionicons name="star" size={13} color={colors.warning} /><Text style={styles.rating}>{store.rating}</Text><Text style={styles.metaDot}>•</Text><Text style={styles.reviews}>{formatRuntimeNumber(store.reviews)} rəy</Text></View></View><Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={19} color={colors.muted} /></TouchableOpacity><View style={styles.campaign}><Ionicons name="pricetag-outline" size={14} color={colors.primary} /><Text style={styles.campaignText}>{store.campaign}</Text><TouchableOpacity style={[styles.follow, followed && styles.following]} onPress={onToggle}><Ionicons name={followed ? 'checkmark' : 'add'} size={15} color={followed ? colors.primary : colors.white} /><Text style={[styles.followText, followed && styles.followingText]}>{followed ? 'İzlənir' : 'İzlə'}</Text></TouchableOpacity></View>{expanded && <View style={styles.showcase}><View style={styles.showcaseHead}><View><Text style={styles.showcaseTitle}>Mağaza vitrini</Text><Text style={styles.showcaseSub}>{storeProducts.length} seçilmiş məhsul</Text></View></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>{storeProducts.map((product) => <TouchableOpacity key={product.id} style={styles.product} onPress={() => router.push(`/product/${product.id}`)}><Image source={{ uri: product.image }} style={styles.productImage} /><Text style={styles.productName} numberOfLines={2}>{product.name}</Text><Text style={styles.productPrice}>₼{product.price.toFixed(2)}</Text></TouchableOpacity>)}</ScrollView></View>}</View>;
}

const styles = StyleSheet.create({
  loading: { minHeight: 220, alignItems: 'center', justifyContent: 'center' }, loadingText: { color: colors.muted, fontSize: 11 }, copy: { flex: 1 }, hero: { minHeight: 100, padding: 16, borderRadius: 25, backgroundColor: '#E8E3FF', borderWidth: 1, borderColor: '#D7CEFF', flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, heroIcon: { width: 56, height: 56, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, heroTitle: { color: colors.text, fontSize: 15, fontWeight: '900' }, heroText: { color: colors.muted, fontSize: 9, lineHeight: 14, marginTop: 5 }, stats: { minHeight: 72, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, stat: { flex: 1, alignItems: 'center' }, statValue: { color: colors.primary, fontSize: 17, fontWeight: '900' }, statLabel: { color: colors.muted, fontSize: 8, marginTop: 3 }, divider: { width: 1, height: 31, backgroundColor: colors.border }, tabs: { height: 48, padding: 4, borderRadius: 16, backgroundColor: '#E9E5F4', flexDirection: 'row', gap: 4, marginBottom: 10, overflow: 'hidden' }, tabIndicator: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 12, backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: .22, shadowRadius: 7, elevation: 3 }, tab: { flex: 1, zIndex: 2, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, tabText: { color: colors.primary, fontSize: 10, fontWeight: '900' }, tabTextActive: { color: colors.white }, search: { height: 53, paddingHorizontal: 14, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 }, searchInput: { flex: 1, height: '100%', color: colors.text, fontSize: 11 },
  card: { borderRadius: 23, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, marginBottom: 11, overflow: 'hidden' }, cardExpanded: { borderColor: '#CFC5FF' }, cardMain: { minHeight: 89, padding: 13, flexDirection: 'row', alignItems: 'center' }, logo: { width: 58, height: 58, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 11 }, nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 }, name: { color: colors.text, fontSize: 13, fontWeight: '900' }, category: { color: colors.muted, fontSize: 9, marginTop: 4 }, meta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 }, rating: { color: colors.text, fontSize: 9, fontWeight: '900' }, metaDot: { color: '#B2ADBE', fontSize: 8 }, reviews: { color: colors.muted, fontSize: 8 }, campaign: { minHeight: 49, paddingHorizontal: 13, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#FCFBFF', flexDirection: 'row', alignItems: 'center', gap: 6 }, campaignText: { flex: 1, color: colors.primary, fontSize: 8, fontWeight: '800' }, follow: { height: 34, minWidth: 69, paddingHorizontal: 10, borderRadius: 11, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }, following: { backgroundColor: colors.secondary, borderWidth: 1, borderColor: '#DCD5FF' }, followText: { color: colors.white, fontSize: 9, fontWeight: '900' }, followingText: { color: colors.primary }, showcase: { paddingTop: 13, borderTopWidth: 1, borderTopColor: colors.border }, showcaseHead: { paddingHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between' }, showcaseTitle: { color: colors.text, fontSize: 12, fontWeight: '900' }, showcaseSub: { color: colors.muted, fontSize: 8, marginTop: 3 }, productRow: { padding: 13, gap: 9 }, product: { width: 112, padding: 7, borderRadius: 15, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }, productImage: { width: '100%', height: 87, borderRadius: 11, backgroundColor: '#EEE' }, productName: { color: colors.text, fontSize: 8, fontWeight: '800', lineHeight: 11, marginTop: 7, minHeight: 22 }, productPrice: { color: colors.primary, fontSize: 10, fontWeight: '900', marginTop: 4 }, empty: { minHeight: 245, padding: 24, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, emptyIcon: { width: 67, height: 67, borderRadius: 22, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '900', marginTop: 13 }, emptyText: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 5, maxWidth: 240 }, discoverButton: { height: 43, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 15 }, discoverText: { color: colors.white, fontSize: 9, fontWeight: '900' },
});
