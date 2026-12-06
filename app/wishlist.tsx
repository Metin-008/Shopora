import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, LayoutAnimation, Platform, ScrollView, StyleSheet, TouchableOpacity, UIManager, View } from 'react-native';
import { LocalizedAlert as Alert } from '@/components/LocalizedAlert';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { products } from '@/data/products';
import { Product } from '@/types/product';
import { reportNavigationScroll, subscribeNavigationScrollTop } from '@/utils/navigationMotion';

type SortMode = 'newest' | 'priceLow' | 'priceHigh' | 'rating';
const categoryLabels: Record<string, string> = { all: 'Hamısı', electronics: 'Elektronika', fashion: 'Geyim', home: 'Ev', sports: 'İdman', sale: 'Endirimli', flash: 'Flaş endirimlər', priceDrop: 'Qiyməti enənlər', top: 'Yüksək reytinq', inCart: 'Səbətdə', budget: '50₼-dək', midPrice: '50–100₼', premium: 'Premium', popular: 'Çox rəy alan', newest: 'Yeni əlavə olunan', gifts: 'Hədiyyəlik', colorful: 'Rəng seçimi', recommended: 'Tövsiyə edilən' };
const categoryCards = [
  { id: 'all', icon: 'apps', color: '#3C206F', soft: '#EEEAFE' },
  { id: 'electronics', icon: 'headset', color: '#176B87', soft: '#DFF6FF' },
  { id: 'fashion', icon: 'shirt', color: '#C23B78', soft: '#FFE5F1' },
  { id: 'home', icon: 'home', color: '#23856D', soft: '#DDF8EF' },
  { id: 'sports', icon: 'fitness', color: '#D66B19', soft: '#FFF0DD' },
  { id: 'top', icon: 'star', color: '#A76B00', soft: '#FFF4D2' },
  { id: 'budget', icon: 'wallet', color: '#087F5B', soft: '#DDF8ED' },
  { id: 'midPrice', icon: 'cash', color: '#0077B6', soft: '#DFF3FF' },
  { id: 'premium', icon: 'diamond', color: '#6F2DBD', soft: '#F0E5FF' },
  { id: 'popular', icon: 'people', color: '#D9480F', soft: '#FFE9DC' },
  { id: 'colorful', icon: 'color-palette', color: '#D63384', soft: '#FFE3F1' },
  { id: 'recommended', icon: 'ribbon', color: '#3A7D44', soft: '#E0F5E3' },
] as const;
const sortLabels: Record<SortMode, string> = { newest: 'Ən yeni', priceLow: 'Qiymət: aşağı', priceHigh: 'Qiymət: yuxarı', rating: 'Ən yüksək reytinq' };
const topTabs = [
  { id: 'favorites', label: 'Seçilmişlərim', icon: 'heart', color: '#FF4FA3', soft: '#FFE7F2' },
  { id: 'visited', label: 'Baxdıqlarım', icon: 'time', color: '#00A98F', soft: '#DFF8F2' },
  { id: 'offers', label: 'Sənə özəl', icon: 'sparkles', color: '#8B5CF6', soft: '#EEE8FF' },
  { id: 'collections', label: 'Kolleksiyalar', icon: 'bookmark', color: '#3B82F6', soft: '#E5F0FF' },
  { id: 'alerts', label: 'Qiymət xəbərçisi', icon: 'notifications', color: '#F59E0B', soft: '#FFF1D6' },
  { id: 'newest', label: 'Yeni əlavə edilənlər', icon: 'add-circle', color: '#06A6C7', soft: '#DFF8FC' },
  { id: 'discounts', label: 'Endirimdəkilər', icon: 'pricetag', color: '#EF476F', soft: '#FFE5EC' },
  { id: 'inCart', label: 'Səbətdə olanlar', icon: 'bag-check', color: '#6D4AFF', soft: '#ECE8FF' },
  { id: 'compare', label: 'Müqayisə et', icon: 'git-compare', color: '#1677D2', soft: '#E5F1FF' },
  { id: 'gifts', label: 'Hədiyyə ideyaları', icon: 'gift', color: '#D48A00', soft: '#FFF2D5' },
] as const;

const matchesWishlistCategory = (item: Product, category: string, cartIds: string[]) => {
  const discountPercent = item.oldPrice ? (item.oldPrice - item.price) / item.oldPrice : 0;
  if (category === 'all') return true;
  if (['electronics', 'fashion', 'home', 'sports'].includes(category)) return item.category === category;
  if (category === 'sale' || category === 'priceDrop') return !!item.oldPrice && item.oldPrice > item.price;
  if (category === 'flash') return discountPercent >= .15;
  if (category === 'top') return item.rating >= 4.7;
  if (category === 'inCart') return cartIds.includes(item.id);
  if (category === 'budget') return item.price <= 50;
  if (category === 'midPrice') return item.price > 50 && item.price <= 100;
  if (category === 'premium') return item.price > 100;
  if (category === 'popular') return item.reviews >= 100;
  if (category === 'newest') return products.indexOf(item) >= Math.max(0, products.length - 12);
  if (category === 'gifts') return item.rating >= 4.6 && item.price <= 150;
  if (category === 'colorful') return item.colors.length >= 3;
  if (category === 'recommended') return item.rating >= 4.7 && item.reviews >= 50;
  return false;
};

export default function WishlistScreen() {
  const { wishlist, cart, toggleWishlist, addToCart, showToast } = useShop();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [topTab, setTopTab] = useState('favorites');
  const topTabLines = useRef<Record<string, Animated.Value>>(Object.fromEntries(topTabs.map((item) => [item.id, new Animated.Value(item.id === 'favorites' ? 1 : 0)]))).current;
  const tabPageEntrance = useRef(new Animated.Value(1)).current;
  const listEntrance = useRef(new Animated.Value(1)).current;
  const categoryRef = useRef<any>(null);
  const pageScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  useEffect(() => { const subscription = subscribeNavigationScrollTop('/wishlist', () => pageScroll.current?.scrollTo({ y: 0, animated: true })); return () => subscription.remove(); }, []);
  const favorites = useMemo(() => products.filter((item) => wishlist.includes(item.id)), [wishlist]);
  const visible = useMemo(() => {
    const cartIds = cart.map((item) => item.id);
    const filtered = favorites.filter((item) => {
      const matchesCategory = matchesWishlistCategory(item, category, cartIds);
      return matchesCategory && item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    });
    return [...filtered].sort((a, b) => sort === 'priceLow' ? a.price - b.price : sort === 'priceHigh' ? b.price - a.price : sort === 'rating' ? b.rating - a.rating : wishlist.indexOf(b.id) - wishlist.indexOf(a.id));
  }, [favorites, category, query, sort, wishlist, cart]);
  const suggestions = products.filter((item) => !wishlist.includes(item.id)).sort((a, b) => b.rating - a.rating).slice(0, 4);
  const allVisibleSelected = visible.length > 0 && visible.every((item) => selected.includes(item.id));
  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true);
  }, []);
  useEffect(() => {
    listEntrance.setValue(0);
    Animated.spring(listEntrance, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start();
  }, [category, query, sort, listEntrance]);
  const chooseCategory = (id: string, index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCategory(id);
    setSortOpen(false);
    setSelected([]);
    categoryRef.current?.scrollTo({ x: Math.max(0, index * 126 - 12), animated: true });
  };
  const exitSelection = () => { setSelectionMode(false); setSelected([]); setSortOpen(false); };
  const addSelected = () => { const chosen = products.filter((item) => selected.includes(item.id)); chosen.forEach(addToCart); showToast(`${chosen.length} məhsul səbətə əlavə edildi`); exitSelection(); };
  const removeSelected = () => Alert.alert('Seçilmişlərdən sil', `${selected.length} məhsul siyahıdan silinsin?`, [{ text: 'Ləğv et', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: () => { selected.forEach(toggleWishlist); exitSelection(); showToast('Məhsullar seçilmişlərdən silindi'); } }]);
  const chooseTopTab = (id: string) => {
    if (id === topTab) return;
    Animated.parallel([
      Animated.timing(topTabLines[topTab], { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.spring(topTabLines[id], { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }),
    ]).start();
    if (id !== 'compare' && topTab !== 'compare') LayoutAnimation.configureNext({ duration: 220, update: { type: LayoutAnimation.Types.easeInEaseOut }, create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity } });
    setTopTab(id);
    tabPageEntrance.setValue(0);
    if (id === 'compare') Animated.timing(tabPageEntrance, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    else Animated.spring(tabPageEntrance, { toValue: 1, friction: id === 'gifts' ? 11 : 9, tension: id === 'gifts' ? 58 : 78, useNativeDriver: true }).start();
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView ref={pageScroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" onScroll={(event) => reportNavigationScroll(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16}>
      <View style={styles.topNavShell}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topNav}>{topTabs.map((item) => { const active = topTab === item.id; const lineProgress = topTabLines[item.id]; return <View key={item.id} style={styles.topTabSlot}><TouchableOpacity activeOpacity={.72} onPress={() => chooseTopTab(item.id)} style={[styles.topTab, { backgroundColor: active ? item.color : item.soft, borderColor: active ? item.color : `${item.color}2E`, shadowColor: item.color }, active && styles.topTabActive]}><View style={[styles.topTabIcon, { backgroundColor: active ? item.soft : colors.white }, active && styles.topTabIconActive]}><Ionicons name={item.icon} size={20} color={item.color} /></View><Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.86} style={[styles.topTabText, active && styles.topTabTextActive]}>{item.label}</Text></TouchableOpacity><Animated.View style={[styles.activeUnderline, { backgroundColor: item.color, opacity: lineProgress, transform: [{ scaleX: lineProgress }] }]} /></View>; })}</ScrollView></View>
      <Animated.View style={{ opacity: tabPageEntrance, transform: [{ translateY: tabPageEntrance.interpolate({ inputRange: [0, 1], outputRange: [-32, 0] }) }, { scaleY: tabPageEntrance.interpolate({ inputRange: [0, 1], outputRange: [.97, 1] }) }] }}>
      {topTab === 'favorites' && <>
        <View style={styles.categorySection}><ScrollView ref={categoryRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryChips}>{categoryCards.map((item, index) => { const active = category === item.id; const count = favorites.filter((product) => matchesWishlistCategory(product, item.id, cart.map((cartItem) => cartItem.id))).length; return <TouchableOpacity key={item.id} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${categoryLabels[item.id]}, ${count} məhsul`} activeOpacity={.76} onPress={() => chooseCategory(item.id, index)} style={[styles.categoryPill, { borderColor: active ? item.color : '#E3DFE9', backgroundColor: active ? item.color : colors.white }, active && styles.categoryPillActive]}><Ionicons name={item.icon} size={17} color={active ? colors.white : item.color} /><Text numberOfLines={1} style={[styles.categoryPillText, active && styles.categoryPillTextActive]}>{categoryLabels[item.id]}</Text><View style={[styles.categoryPillCount, active && styles.categoryPillCountActive]}><Text style={[styles.categoryPillCountText, active && styles.categoryPillCountTextActive]}>{count}</Text></View></TouchableOpacity>; })}</ScrollView></View>
        <View style={styles.searchWrap}><Ionicons name="search-outline" size={19} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Seçilmişlərdə axtar..." placeholderTextColor={colors.muted} style={styles.search} />{query.length > 0 && <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={19} color="#B7B0C9" /></TouchableOpacity>}</View>
        {favorites.length === 0 ? <EmptyWishlist /> : <>
        <View style={styles.toolbar}>{selectionMode ? <><TouchableOpacity style={styles.selectAll} onPress={() => setSelected(allVisibleSelected ? selected.filter((id) => !visible.some((item) => item.id === id)) : [...new Set([...selected, ...visible.map((item) => item.id)])])}><View style={[styles.checkbox, allVisibleSelected && styles.checkboxActive]}>{allVisibleSelected && <Ionicons name="checkmark" size={14} color={colors.white} />}</View><Text style={styles.toolbarText}>Hamısını seç</Text></TouchableOpacity><TouchableOpacity onPress={exitSelection}><Text style={styles.cancelText}>Ləğv et</Text></TouchableOpacity></> : <><Text style={styles.resultText}>{visible.length} nəticə</Text><View style={styles.toolbarActions}><TouchableOpacity style={styles.toolButton} onPress={() => setSelectionMode(true)}><Ionicons name="checkmark-circle-outline" size={17} color={colors.primary} /><Text style={styles.toolText}>Seç</Text></TouchableOpacity><TouchableOpacity style={styles.toolButton} onPress={() => setSortOpen((value) => !value)}><Ionicons name="swap-vertical-outline" size={17} color={colors.primary} /><Text style={styles.toolText}>{sortLabels[sort]}</Text></TouchableOpacity></View></>}</View>
        {sortOpen && !selectionMode && <View style={styles.sortMenu}>{(Object.keys(sortLabels) as SortMode[]).map((mode) => <TouchableOpacity key={mode} style={styles.sortOption} onPress={() => { setSort(mode); setSortOpen(false); }}><Text style={[styles.sortText, sort === mode && styles.sortTextActive]}>{sortLabels[mode]}</Text>{sort === mode && <Ionicons name="checkmark" size={17} color={colors.primary} />}</TouchableOpacity>)}</View>}
        <Animated.View style={{ opacity: listEntrance, transform: [{ translateY: listEntrance.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }, { scale: listEntrance.interpolate({ inputRange: [0, 1], outputRange: [.985, 1] }) }] }}>{visible.length ? visible.map((item) => <FavoriteItem key={item.id} product={item} selectionMode={selectionMode} selected={selected.includes(item.id)} inCart={cart.some((cartItem) => cartItem.id === item.id)} onSelect={() => setSelected((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])} />) : <View style={styles.noResult}><Ionicons name="search" size={30} color={colors.primary} /><Text style={styles.noResultTitle}>Uyğun məhsul tapılmadı</Text><Text style={styles.noResultText}>Bu bölmədə uyğun seçilmiş məhsul yoxdur.</Text></View>}</Animated.View>
        </>}
      </>}
      {topTab === 'favorites' && suggestions.length > 0 && <View style={styles.recommend}><View style={styles.sectionHead}><View><Text style={styles.sectionEyebrow}>SƏNƏ UYĞUN</Text><Text style={styles.sectionTitle}>Sənin üçün məhsullar</Text></View><TouchableOpacity onPress={() => router.replace('/')}><Text style={styles.seeAllText}>Hamısını gör  ›</Text></TouchableOpacity></View><View style={styles.suggestionGrid}>{suggestions.map((item) => <SuggestionCard key={item.id} product={item} />)}</View></View>}
      {topTab !== 'favorites' && <WishlistSectionPage section={topTab} />}
      </Animated.View>
    </ScrollView>
    {selectionMode && selected.length > 0 && <View style={styles.bulkBar}><View><Text style={styles.bulkCount}>{selected.length} məhsul seçilib</Text><Text style={styles.bulkSub}>Toplu əməliyyat</Text></View><TouchableOpacity style={styles.bulkDelete} onPress={removeSelected}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity><TouchableOpacity style={styles.bulkAdd} onPress={addSelected}><Ionicons name="bag-add-outline" size={19} color={colors.white} /><Text style={styles.bulkAddText}>Səbətə at</Text></TouchableOpacity></View>}
    <BottomNavigation />
  </SafeAreaView>;
}

function WishlistSectionPage({ section }: { section: string }) {
  const { wishlist, cart, showToast } = useShop();
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [alertIds, setAlertIds] = useState<string[]>([]);
  const [giftBudget, setGiftBudget] = useState<'all' | '50' | '100' | '150'>('all');
  const [compareIds, setCompareIds] = useState<(string | null)[]>([null, null, null]);
  const [compareTarget, setCompareTarget] = useState<number | null>(null);
  const [compareCategory, setCompareCategory] = useState<'electronics' | 'fashion' | 'home' | 'sports'>('electronics');
  const pageEntrance = useRef(new Animated.Value(0)).current;
  useEffect(() => { AsyncStorage.getItem('@shopora/view-history-v2').then((saved) => { if (!saved) return; const history = JSON.parse(saved) as { productId: string; viewedAt: string; count: number }[]; setVisitedIds(history.map((item) => item.productId)); }).catch(() => undefined); }, []);
  useEffect(() => { AsyncStorage.getItem('@shopora/price-alerts').then((saved) => setAlertIds(saved ? JSON.parse(saved) as string[] : wishlist)).catch(() => setAlertIds(wishlist)); }, []);
  useEffect(() => {
    pageEntrance.setValue(0);
    if (section === 'compare') pageEntrance.setValue(1);
    else Animated.spring(pageEntrance, { toValue: 1, friction: section === 'gifts' ? 11 : 8, tension: section === 'gifts' ? 58 : 75, useNativeDriver: true }).start();
  }, [pageEntrance, section]);
  const updateVisited = (next: string[]) => { setVisitedIds(next); AsyncStorage.getItem('@shopora/view-history-v2').then((saved) => { const current = saved ? JSON.parse(saved) as { productId: string; viewedAt: string; count: number }[] : []; return AsyncStorage.setItem('@shopora/view-history-v2', JSON.stringify(current.filter((item) => next.includes(item.productId)))); }).catch(() => undefined); };
  const updateAlerts = (next: string[]) => { setAlertIds(next); AsyncStorage.setItem('@shopora/price-alerts', JSON.stringify(next)).catch(() => undefined); };
  const toggleCompare = (id: string) => setCompareIds((current) => {
    if (current.includes(id)) { setCompareTarget(null); return current.map((item) => item === id ? null : item); }
    const target = compareTarget ?? current.findIndex((item) => item === null);
    if (target < 0) { showToast('Eyni anda ən çox 3 məhsul müqayisə edilir'); return current; }
    const candidate = products.find((item) => item.id === id);
    const first = products.find((item) => item.id === current.find((itemId) => itemId !== null));
    if (first && candidate && first.category !== candidate.category) { showToast(`Müqayisə üçün ${categoryLabels[first.category]} kateqoriyasından məhsul seç`); return current; }
    const next = [...current]; next[target] = id; setCompareTarget(null); return next;
  });
  const configs: Record<string, { eyebrow: string; title: string; text: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
    visited: { eyebrow: 'SON BAXIŞLAR', title: 'Baxdıqlarım', text: 'Maraqlandığın məhsullara yenidən və daha sürətli bax.', icon: 'time-outline', color: colors.success },
    offers: { eyebrow: 'SƏNƏ XÜSUSİ', title: 'Sənə özəl təkliflər', text: 'Seçimlərinə əsasən hazırlanmış məhsullar və endirimlər.', icon: 'sparkles-outline', color: colors.primary },
    collections: { eyebrow: 'İLHAM AL', title: 'Kolleksiyalar', text: 'Məhsulları mövzu və üsluba görə bir yerdə kəşf et.', icon: 'bookmark-outline', color: '#3B82F6' },
    alerts: { eyebrow: 'QİYMƏT İZLƏMƏ', title: 'Qiymət xəbərçisi', text: 'Sevdiyin məhsul ucuzlaşanda dərhal xəbərdar ol.', icon: 'notifications-outline', color: '#F59E0B' },
    newest: { eyebrow: 'YENİ SEÇİMLƏR', title: 'Yeni əlavə edilənlər', text: 'Seçilmişlərinə ən son əlavə etdiyin məhsulları əvvəl gör.', icon: 'add-circle-outline', color: '#06A6C7' },
    discounts: { eyebrow: 'QƏNAƏT ET', title: 'Endirimdəkilər', text: 'Seçdiyin və hazırda endirimdə olan məhsulları bir yerdə gör.', icon: 'pricetag-outline', color: '#EF476F' },
    inCart: { eyebrow: 'SƏBƏT ƏLAQƏSİ', title: 'Səbətdə olanlar', text: 'Həm seçdiyin, həm də səbətə əlavə etdiyin məhsullar.', icon: 'bag-check-outline', color: '#6D4AFF' },
    compare: { eyebrow: 'YAN-YANA BAX', title: 'Müqayisə et', text: 'Yüksək reytinqli seçimlərin arasındakı fərqlərə rahat bax.', icon: 'git-compare-outline', color: '#1677D2' },
    gifts: { eyebrow: 'HƏDİYYƏ SEÇ', title: 'Hədiyyə ideyaları', text: 'Fərqli büdcələrə uyğun, reytinqi yüksək hədiyyə seçimləri.', icon: 'gift-outline', color: '#D48A00' },
  };
  const config = configs[section] ?? configs.offers;
  const favoriteProducts = products.filter((item) => wishlist.includes(item.id));
  const giftLimit = giftBudget === 'all' ? 150 : Number(giftBudget);
  const compareSource = products.filter((item) => item.category === compareCategory);
  const sectionProducts = section === 'visited' ? products.filter((item) => visitedIds.includes(item.id))
    : section === 'alerts' ? products.filter((item) => alertIds.includes(item.id))
    : section === 'newest' ? [...products].slice(-8).reverse()
    : section === 'discounts' ? products.filter((item) => item.oldPrice && item.oldPrice > item.price).sort((a, b) => ((b.oldPrice ?? b.price) - b.price) - ((a.oldPrice ?? a.price) - a.price)).slice(0, 8)
    : section === 'inCart' ? products.filter((item) => cart.some((cartItem) => cartItem.id === item.id))
    : section === 'compare' ? [...compareSource].sort((a, b) => b.rating - a.rating).slice(0, 8)
    : section === 'gifts' ? products.filter((item) => item.rating >= 4.6 && item.price <= giftLimit).slice(0, 8)
    : products.filter((item) => section === 'offers' ? !!item.oldPrice && item.oldPrice > item.price : item.rating >= 4.7).sort((a, b) => b.rating - a.rating).slice(0, 8);
  const totalSaving = sectionProducts.reduce((sum, item) => sum + Math.max(0, (item.oldPrice ?? item.price) - item.price), 0);
  const comparedProducts = compareIds.map((id) => id ? products.find((item) => item.id === id) ?? null : null);
  const selectedComparedProducts = comparedProducts.filter((item): item is Product => !!item);
  const compareCount = selectedComparedProducts.length;
  const animatedPageStyle = { opacity: pageEntrance, transform: [{ translateY: pageEntrance.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }] };
  const collections = [
    { id: 'fashion', title: 'Yeni mövsüm', text: 'Geyim və aksesuarlar', icon: 'shirt-outline', color: '#FFE5F1' },
    { id: 'electronics', title: 'Ağıllı həyat', text: 'Texnologiya seçimləri', icon: 'phone-portrait-outline', color: '#E5F0FF' },
    { id: 'home', title: 'Rahat ev', text: 'İnteryer və dekor', icon: 'home-outline', color: '#DFF8F2' },
    { id: 'sports', title: 'Aktiv gün', text: 'İdman kolleksiyası', icon: 'fitness-outline', color: '#FFF1D6' },
  ];
  if (section === 'collections' && selectedCollection) { const active = collections.find((item) => item.id === selectedCollection)!; const items = products.filter((item) => item.category === selectedCollection); return <Animated.View style={[styles.sectionPage, animatedPageStyle]}><TouchableOpacity style={styles.collectionBack} onPress={() => setSelectedCollection(null)}><Ionicons name="arrow-back" size={18} color={colors.primary} /><Text style={styles.collectionBackText}>Bütün kolleksiyalar</Text></TouchableOpacity><View style={[styles.collectionHero, { backgroundColor: active.color }]}><View><Text style={styles.collectionHeroEyebrow}>SHOPORA KOLLEKSİYASI</Text><Text style={styles.collectionHeroTitle}>{active.title}</Text><Text style={styles.collectionHeroText}>{active.text} · {items.length} məhsul</Text></View><View style={styles.collectionHeroIcon}><Ionicons name={active.icon as never} size={28} color={colors.primary} /></View></View><View style={styles.sectionHead}><View><Text style={styles.sectionEyebrow}>KOLLEKSİYA MƏHSULLARI</Text><Text style={styles.sectionTitle}>{items.length} seçim</Text></View></View><View style={styles.suggestionGrid}>{items.map((item) => <SuggestionCard key={`collection-${item.id}`} product={item} />)}</View></Animated.View>; }
  if (section === 'collections') return <Animated.View style={[styles.sectionPage, animatedPageStyle]}><SectionIntro {...config} /><View style={styles.collectionList}>{collections.map((item) => { const items = products.filter((product) => product.category === item.id); return <TouchableOpacity key={item.title} activeOpacity={.82} style={[styles.collectionWideCard, { backgroundColor: item.color }]} onPress={() => setSelectedCollection(item.id)}><View style={styles.collectionPreview}>{items.slice(0, 3).map((product, index) => <Image key={product.id} source={{ uri: product.image }} style={[styles.collectionPreviewImage, { marginLeft: index ? -13 : 0, zIndex: 3 - index }]} />)}</View><View style={styles.collectionWideCopy}><Text style={styles.collectionWideTitle}>{item.title}</Text><Text style={styles.collectionWideText}>{item.text}</Text><Text style={styles.collectionWideCount}>{items.length} məhsul</Text></View><View style={styles.collectionOpen}><Ionicons name="arrow-forward" size={18} color={colors.white} /></View></TouchableOpacity>; })}</View></Animated.View>;
  return <Animated.View style={[styles.sectionPage, animatedPageStyle]}>
    <SectionIntro {...config} />
    {section === 'alerts' && <View style={styles.alertControl}><View style={styles.alertControlIcon}><Ionicons name="notifications" size={20} color={colors.white} /></View><View style={styles.alertControlCopy}><Text style={styles.alertControlTitle}>{alertIds.length ? `${alertIds.length} məhsul izlənir` : 'Qiymət izləmə hazırdır'}</Text><Text style={styles.alertControlText}>Seçilmiş məhsulların qiyməti dəyişəndə burada görünəcək</Text></View><TouchableOpacity style={styles.alertSync} onPress={() => { updateAlerts([...new Set([...alertIds, ...wishlist])]); showToast('Seçilmişlər qiymət izləməsinə əlavə edildi'); }}><Ionicons name="refresh" size={18} color="#F59E0B" /></TouchableOpacity></View>}
    {(section === 'offers' || section === 'discounts') && <View style={styles.savingBanner}><View style={styles.savingIcon}><Ionicons name="wallet-outline" size={21} color={colors.white} /></View><View style={styles.savingCopy}><Text style={styles.savingLabel}>ÜMUMİ QƏNAƏT İMKANI</Text><Text style={styles.savingAmount}>₼{totalSaving.toFixed(2)}</Text></View><Ionicons name="trending-down" size={25} color={colors.success} /></View>}
    {section === 'inCart' && <TouchableOpacity style={styles.cartShortcut} onPress={() => router.push('/cart')}><View><Text style={styles.cartShortcutTitle}>Səbətin hazırdır</Text><Text style={styles.cartShortcutText}>{cart.length} məhsul · sifarişi tamamlamağa keç</Text></View><View style={styles.cartShortcutArrow}><Ionicons name="arrow-forward" size={18} color={colors.white} /></View></TouchableOpacity>}
    {section === 'gifts' && <View style={styles.budgetPanel}><Text style={styles.budgetTitle}>Büdcəni seç</Text><View style={styles.budgetRow}>{([['all', 'Hamısı'], ['50', '50₼-dək'], ['100', '100₼-dək'], ['150', '150₼-dək']] as const).map(([id, label]) => <TouchableOpacity key={id} onPress={() => setGiftBudget(id)} style={[styles.budgetChip, giftBudget === id && styles.budgetChipActive]}><Text style={[styles.budgetChipText, giftBudget === id && styles.budgetChipTextActive]}>{label}</Text></TouchableOpacity>)}</View></View>}
    {section === 'compare' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.compareCategories}>{(['electronics', 'fashion', 'home', 'sports'] as const).map((id) => <TouchableOpacity key={id} onPress={() => { setCompareCategory(id); setCompareIds([null, null, null]); setCompareTarget(null); }} style={[styles.compareCategoryChip, compareCategory === id && styles.compareCategoryChipActive]}><Ionicons name={id === 'electronics' ? 'phone-portrait-outline' : id === 'fashion' ? 'shirt-outline' : id === 'home' ? 'home-outline' : 'fitness-outline'} size={14} color={compareCategory === id ? colors.white : '#1677D2'} /><Text style={[styles.compareCategoryText, compareCategory === id && styles.compareCategoryTextActive]}>{categoryLabels[id]}</Text></TouchableOpacity>)}</ScrollView>}
    {section === 'compare' && <View style={styles.comparePanel}>
      <View style={styles.comparePanelHead}><View><Text style={styles.compareTitle}>Müqayisə masası</Text><Text style={styles.compareHint}>{compareCount ? `${categoryLabels[selectedComparedProducts[0]?.category]} kateqoriyası · ${compareCount}/3 seçilib` : '“+” xanasını seç, sonra məhsula toxun'}</Text></View>{compareCount ? <TouchableOpacity style={styles.compareClearButton} onPress={() => { setCompareIds([null, null, null]); setCompareTarget(null); }}><Text style={styles.compareClear}>Təmizlə</Text></TouchableOpacity> : <Text style={styles.compareCount}>0/3</Text>}</View>
      <View style={styles.compareSlots}><View style={styles.compareSlotLabelSpacer}><View style={styles.compareSlotLabelIcon}><Ionicons name="git-compare-outline" size={17} color="#1677D2" /></View><Text style={styles.compareSlotLabelText}>MƏHSUL</Text></View>{[0, 1, 2].map((index) => { const item = comparedProducts[index]; return <TouchableOpacity activeOpacity={item ? 1 : .72} onPress={() => { if (!item) setCompareTarget(index); }} key={`slot-${index}`} style={[styles.compareSlot, item && styles.compareSlotFilled, compareTarget === index && styles.compareSlotTargeted]}>{item ? <><Image fadeDuration={0} source={{ uri: item.image }} style={styles.compareSlotImage} /><Text numberOfLines={2} style={styles.compareSlotName}>{item.name}</Text><TouchableOpacity style={styles.compareSlotRemove} onPress={(event) => { event.stopPropagation(); toggleCompare(item.id); }}><Ionicons name="close" size={13} color={colors.white} /></TouchableOpacity></> : <><View style={[styles.compareSlotAdd, compareTarget === index && styles.compareSlotAddActive]}><Ionicons name={compareTarget === index ? 'checkmark' : 'add'} size={18} color={compareTarget === index ? colors.white : '#1677D2'} /></View><Text style={[styles.compareSlotText, compareTarget === index && styles.compareSlotTextActive]}>{compareTarget === index ? 'Məhsul seç' : `Seçim ${index + 1}`}</Text></>}</TouchableOpacity>; })}</View>
      {compareCount >= 2 ? <View style={[styles.compareTable, styles.compareTableRows]}>{[
        ['Qiymət', (item: Product) => `₼${item.price.toFixed(2)}`],
        ['Reytinq', (item: Product) => `★ ${item.rating}`],
        ['Rəylər', (item: Product) => String(item.reviews)],
        ['Endirim', (item: Product) => item.oldPrice ? `${Math.round((1 - item.price / item.oldPrice) * 100)}%` : '—'],
        ['Rəng', (item: Product) => `${item.colors.length} seçim`],
      ].map(([label, format]) => <View key={label as string} style={styles.compareRow}><Text style={styles.compareRowLabel}>{label as string}</Text>{[0, 1, 2].map((index) => { const item = comparedProducts[index]; return <Text key={`${label}-${index}`} numberOfLines={1} adjustsFontSizeToFit style={[styles.compareRowValue, !item && styles.compareRowEmpty]}>{item ? (format as (product: Product) => string)(item) : '—'}</Text>; })}</View>)}</View> : <View style={styles.compareGuide}><Ionicons name="git-compare-outline" size={20} color="#1677D2" /><Text style={styles.compareGuideText}>Cədvəlin açılması üçün ən azı 2 məhsul seç</Text></View>}
    </View>}
    <View style={styles.sectionHead}><View><Text style={styles.sectionEyebrow}>{section === 'visited' ? 'YENİDƏN BAX' : section === 'alerts' ? 'İZLƏNƏN MƏHSULLAR' : section === 'compare' ? 'SEÇİM ÜÇÜN MƏHSULLAR' : config.eyebrow}</Text><Text style={styles.sectionTitle}>{sectionProducts.length} məhsul</Text></View>{section === 'visited' && visitedIds.length > 0 && <TouchableOpacity onPress={() => { updateVisited([]); showToast('Baxış tarixçəsi təmizləndi'); }}><Text style={styles.clearHistory}>Hamısını sil</Text></TouchableOpacity>}</View>
    {sectionProducts.length ? <View style={styles.suggestionGrid}>{sectionProducts.map((item) => section === 'compare' ? <TouchableOpacity key={`compare-${item.id}`} activeOpacity={.82} style={[styles.comparePick, compareIds.includes(item.id) && styles.comparePickActive]} onPress={() => toggleCompare(item.id)}><Image fadeDuration={0} source={{ uri: item.image }} style={styles.comparePickImage} /><View style={styles.comparePickBody}><Text numberOfLines={2} style={styles.comparePickName}>{item.name}</Text><Text style={styles.comparePickPrice}>₼{item.price.toFixed(2)}</Text></View><View style={[styles.compareCheck, compareIds.includes(item.id) && styles.compareCheckActive]}>{compareIds.includes(item.id) && <Ionicons name="checkmark" size={15} color={colors.white} />}</View></TouchableOpacity> : <SuggestionCard key={`${section}-${item.id}`} product={item} onRemove={section === 'visited' ? () => updateVisited(visitedIds.filter((id) => id !== item.id)) : section === 'alerts' ? () => { updateAlerts(alertIds.filter((id) => id !== item.id)); showToast('Qiymət izləməsindən çıxarıldı'); } : undefined} />)}</View> : <View style={styles.sectionEmpty}><Ionicons name={config.icon} size={34} color={config.color} /><Text style={styles.sectionEmptyTitle}>Bu bölmə hələ boşdur</Text><Text style={styles.sectionEmptyText}>{section === 'alerts' ? 'Seçilmiş məhsulları yuxarıdakı düymə ilə qiymət izləməsinə əlavə et.' : section === 'inCart' ? 'Seçilmiş məhsullardan birini səbətə əlavə et.' : 'Uyğun məhsullar əlavə olunduqca burada görünəcək.'}</Text></View>}
  </Animated.View>;
}

function SectionIntro({ eyebrow, title, text, icon, color }: { eyebrow: string; title: string; text: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => { const animation = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 1250, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 1250, useNativeDriver: true })])); animation.start(); return () => animation.stop(); }, [pulse]);
  return <View style={styles.sectionIntro}><Animated.View pointerEvents="none" style={[styles.sectionIntroOrb, { backgroundColor: `${color}16`, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [.45, .9] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [.9, 1.15] }) }] }]} /><Animated.View style={[styles.sectionIntroIcon, { backgroundColor: `${color}18`, transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }, { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '3deg'] }) }] }]}><Ionicons name={icon} size={27} color={color} /></Animated.View><View style={styles.sectionIntroCopy}><Text style={[styles.sectionIntroEyebrow, { color }]}>{eyebrow}</Text><Text style={styles.sectionIntroTitle}>{title}</Text><Text style={styles.sectionIntroText}>{text}</Text></View><View style={[styles.sectionIntroAccent, { backgroundColor: color }]} /></View>;
}

function FavoriteItem({ product, selectionMode, selected, inCart, onSelect }: { product: Product; selectionMode: boolean; selected: boolean; inCart: boolean; onSelect: () => void }) {
  const { toggleWishlist, addToCart } = useShop(); const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return <TouchableOpacity activeOpacity={0.9} style={[styles.item, selected && styles.itemSelected]} onPress={() => selectionMode ? onSelect() : router.push(`/product/${product.id}`)}><View style={styles.imageWrap}><Image source={{ uri: product.image }} fadeDuration={0} style={styles.image} />{discount > 0 && <View style={styles.sale}><Text style={styles.saleText}>−{discount}%</Text></View>}{selectionMode && <View style={[styles.itemCheckbox, selected && styles.checkboxActive]}>{selected && <Ionicons name="checkmark" size={15} color={colors.white} />}</View>}</View><View style={styles.itemBody}><View><Text style={styles.category}>{categoryLabels[product.category]?.toUpperCase()}</Text><Text style={styles.name} numberOfLines={2}>{product.name}</Text><View style={styles.rating}><Ionicons name="star" size={13} color={colors.warning} /><Text style={styles.ratingText}>{product.rating} <Text style={styles.reviews}>({product.reviews} rəy)</Text></Text></View><View style={styles.delivery}><Ionicons name="flash" size={12} color={colors.success} /><Text style={styles.deliveryText}>Sürətli çatdırılma</Text></View></View><View style={styles.itemBottom}><View><View style={styles.priceRow}><Text style={styles.price}>₼{product.price.toFixed(2)}</Text>{product.oldPrice && <Text style={styles.oldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}</View>{discount > 0 && <Text style={styles.saving}>₼{((product.oldPrice ?? product.price) - product.price).toFixed(2)} qənaət</Text>}</View>{!selectionMode && <TouchableOpacity style={[styles.addButton, inCart && styles.inCartButton]} onPress={(event) => { event.stopPropagation(); if (inCart) router.push('/cart'); else addToCart(product); }}><Ionicons name={inCart ? 'checkmark' : 'bag-add-outline'} size={18} color={inCart ? colors.success : colors.white} /><Text style={[styles.addText, inCart && styles.inCartText]}>{inCart ? 'Səbətdə' : 'Əlavə et'}</Text></TouchableOpacity>}</View></View>{!selectionMode && <TouchableOpacity style={styles.removeButton} onPress={(event) => { event.stopPropagation(); toggleWishlist(product.id); }}><Ionicons name="heart" size={20} color={colors.pink} /></TouchableOpacity>}</TouchableOpacity>;
}

function SuggestionCard({ product, onRemove }: { product: Product; onRemove?: () => void }) {
  const { toggleWishlist, wishlist, addToCart, cart } = useShop();
  const liked = wishlist.includes(product.id);
  const inCart = cart.some((item) => item.id === product.id);
  return <TouchableOpacity activeOpacity={.86} style={styles.suggestion} onPress={() => router.push(`/product/${product.id}`)}><View style={styles.suggestionImageWrap}><Image source={{ uri: product.image }} style={styles.suggestionImage} /><TouchableOpacity accessibilityLabel={onRemove ? 'Siyahıdan çıxar' : liked ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et'} style={styles.suggestionHeart} onPress={(event) => { event.stopPropagation(); onRemove ? onRemove() : toggleWishlist(product.id); }}><Ionicons name={onRemove ? 'close' : liked ? 'heart' : 'heart-outline'} size={18} color={onRemove ? colors.muted : liked ? colors.pink : colors.primary} /></TouchableOpacity></View><Text style={[styles.suggestionName, { minHeight: 28, lineHeight: 14 }]} numberOfLines={2}>{product.name}</Text><View style={styles.suggestionBottom}><View><Text style={styles.suggestionPrice}>₼{product.price.toFixed(2)}</Text><View style={styles.miniRating}><Ionicons name="star" size={10} color={colors.warning} /><Text style={styles.miniRatingText}>{product.rating} · {product.reviews}</Text></View></View><TouchableOpacity accessibilityLabel={inCart ? 'Səbətə keç' : 'Səbətə əlavə et'} style={[styles.suggestionAdd, inCart && styles.suggestionAddDone]} onPress={(event) => { event.stopPropagation(); if (inCart) router.push('/cart'); else addToCart(product); }}><Ionicons name={inCart ? 'arrow-forward' : 'bag-add-outline'} size={17} color={inCart ? colors.success : colors.white} /></TouchableOpacity></View></TouchableOpacity>;
}
function EmptyWishlist() {
  const iconMotion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(iconMotion, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(iconMotion, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [iconMotion]);
  return <View style={styles.empty}>
    <Animated.View style={[styles.emptyArt, { transform: [
      { scale: iconMotion.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }) },
    ] }]}><View style={styles.emptyGlow} /><Ionicons name="heart" size={48} color={colors.pink} /><View style={styles.emptySpark}><Ionicons name="sparkles" size={16} color={colors.white} /></View></Animated.View>
    <Text style={styles.emptyTitle}>Seçimlərin səni gözləyir</Text><Text style={styles.emptyText}>Bəyəndiyin məhsullardakı ürək işarəsinə toxun, sonra onları burada asanlıqla tap.</Text><TouchableOpacity style={styles.discover} onPress={() => router.replace('/')}><Ionicons name="compass-outline" size={19} color={colors.white} /><Text style={styles.discoverText}>Məhsulları kəşf et</Text></TouchableOpacity>
  </View>;
}

const styles = StyleSheet.create({
  wishlistStats:{minHeight:68,borderRadius:20,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,paddingHorizontal:11,marginBottom:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  wishlistStat:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
  wishlistStatIcon:{width:33,height:33,borderRadius:11,alignItems:'center',justifyContent:'center'},
  wishlistStatValue:{fontSize:12,color:colors.text,fontWeight:'900'},
  wishlistStatLabel:{fontSize:7,color:colors.muted,fontWeight:'700',marginTop:2},
  wishlistStatDivider:{width:1,height:31,backgroundColor:colors.border},
  compareCategories:{paddingBottom:10,gap:7},
  compareCategoryChip:{height:38,paddingHorizontal:12,borderRadius:19,borderWidth:1,borderColor:'#CFE4FA',backgroundColor:colors.white,flexDirection:'row',alignItems:'center',gap:6},
  compareCategoryChipActive:{backgroundColor:'#1677D2',borderColor:'#1677D2'},
  compareCategoryText:{fontSize:9,color:'#1677D2',fontWeight:'900'},
  compareCategoryTextActive:{color:colors.white},
  collectionList:{gap:11},
  collectionWideCard:{minHeight:116,borderRadius:22,padding:13,flexDirection:'row',alignItems:'center',overflow:'hidden'},
  collectionPreview:{width:102,flexDirection:'row',alignItems:'center'},
  collectionPreviewImage:{width:54,height:72,borderRadius:13,borderWidth:3,borderColor:colors.white},
  collectionWideCopy:{flex:1,paddingHorizontal:10},
  collectionWideTitle:{fontSize:15,color:colors.text,fontWeight:'900'},
  collectionWideText:{fontSize:9,color:colors.muted,marginTop:4},
  collectionWideCount:{fontSize:9,color:colors.primary,fontWeight:'900',marginTop:8},
  collectionOpen:{width:36,height:36,borderRadius:13,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},
  collectionHero:{minHeight:125,borderRadius:24,padding:17,marginBottom:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  collectionHeroEyebrow:{fontSize:7,color:colors.primary,fontWeight:'900',letterSpacing:1.2},
  collectionHeroTitle:{fontSize:21,color:colors.text,fontWeight:'900',marginTop:5},
  collectionHeroText:{fontSize:9,color:colors.muted,fontWeight:'700',marginTop:7},
  collectionHeroIcon:{width:58,height:58,borderRadius:19,backgroundColor:'rgba(255,255,255,.8)',alignItems:'center',justifyContent:'center'},
  compareClearButton:{height:31,paddingHorizontal:10,borderRadius:10,backgroundColor:'#FFF0F3',alignItems:'center',justifyContent:'center'},
  compareClear:{fontSize:9,color:colors.danger,fontWeight:'900'},
  compareSlots:{flexDirection:'row',marginTop:13,alignItems:'stretch'},
  compareSlotLabelSpacer:{width:62,alignItems:'center',justifyContent:'center',paddingRight:7},
  compareSlotLabelIcon:{width:36,height:36,borderRadius:12,backgroundColor:'#DCEEFF',alignItems:'center',justifyContent:'center'},
  compareSlotLabelText:{fontSize:7,color:'#52708D',fontWeight:'900',letterSpacing:.7,marginTop:7},
  compareSlot:{flex:1,minWidth:0,height:126,marginHorizontal:3.5,borderRadius:15,borderWidth:1.5,borderStyle:'dashed',borderColor:'#B9CDE0',backgroundColor:'rgba(255,255,255,.55)',alignItems:'center',justifyContent:'center',padding:5},
  compareSlotFilled:{borderStyle:'solid',borderColor:'#8CBCE9',backgroundColor:colors.white},
  compareSlotTargeted:{borderStyle:'solid',borderColor:'#1677D2',backgroundColor:'#F4F9FF',borderWidth:2},
  compareSlotImage:{width:'100%',height:78,borderRadius:11},
  compareSlotName:{width:'100%',height:29,fontSize:8,lineHeight:11,color:colors.text,fontWeight:'900',textAlign:'center',marginTop:6},
  compareSlotRemove:{position:'absolute',right:4,top:4,width:21,height:21,borderRadius:8,backgroundColor:'rgba(35,25,70,.78)',alignItems:'center',justifyContent:'center'},
  compareSlotAdd:{width:34,height:34,borderRadius:11,backgroundColor:'#E1EFFC',alignItems:'center',justifyContent:'center'},
  compareSlotAddActive:{backgroundColor:'#1677D2'},
  compareSlotText:{fontSize:7,color:'#7B91A8',fontWeight:'800',marginTop:4},
  compareSlotTextActive:{color:'#1677D2'},
  compareGuide:{minHeight:48,marginTop:11,borderRadius:13,backgroundColor:'rgba(255,255,255,.72)',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
  compareGuideText:{fontSize:8,color:'#52708D',fontWeight:'800'},
  compareRow:{minHeight:38,flexDirection:'row',alignItems:'center',borderTopWidth:1,borderTopColor:'#DFEBF6'},
  compareRowLabel:{width:62,fontSize:8,color:colors.muted,fontWeight:'800'},
  compareRowValue:{flex:1,minWidth:0,fontSize:8,color:colors.text,fontWeight:'900',textAlign:'center',paddingHorizontal:2},
  compareRowEmpty:{color:'#A7B6C5'},
  compareTableRows:{flexDirection:'column',gap:0,overflow:'hidden',borderRadius:13,backgroundColor:'rgba(255,255,255,.68)'},
  safe:{flex:1,backgroundColor:'#F8F7FC'},content:{paddingHorizontal:12,paddingTop:8,paddingBottom:110},topNavShell:{marginHorizontal:-12,borderBottomWidth:1,borderBottomColor:'#E8E3F0',backgroundColor:colors.white,shadowColor:'#25154F',shadowOpacity:.06,shadowRadius:8,elevation:2},topNav:{paddingHorizontal:14,gap:8,paddingTop:12,paddingBottom:9},topTab:{width:84,height:72,borderRadius:15,alignItems:'center',justifyContent:'flex-end',paddingHorizontal:6,paddingTop:22,paddingBottom:7,borderWidth:1},topTabActive:{shadowOpacity:.22,shadowRadius:9,shadowOffset:{width:0,height:4},elevation:5,transform:[{translateY:-1}]},topTabIcon:{position:'absolute',top:-9,width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',borderWidth:2.5,borderColor:colors.white,shadowColor:'#25154F',shadowOpacity:.11,shadowRadius:5,elevation:3},topTabIconActive:{transform:[{scale:1.05}]},topTabText:{width:'100%',minHeight:25,fontSize:9,lineHeight:11,color:'#2D2340',fontWeight:'900',textAlign:'center',textAlignVertical:'center'},topTabTextActive:{color:colors.white,fontWeight:'900'},navIndicator:{height:3,width:80,borderRadius:2,backgroundColor:colors.primary,marginLeft:8},compactHead:{height:63,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},compactEyebrow:{fontSize:7,color:colors.primary,fontWeight:'900',letterSpacing:1.4},compactTitle:{fontSize:20,color:colors.text,fontWeight:'900',marginTop:3},compactAction:{width:40,height:40,borderRadius:14,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center'},loadingPanel:{height:74,alignItems:'center',justifyContent:'center',backgroundColor:colors.white,borderRadius:18,marginBottom:10},searchWrap:{height:50,borderRadius:25,backgroundColor:colors.white,borderWidth:1,borderColor:'#DDD8E5',paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:9},search:{flex:1,fontSize:13,color:colors.text},chips:{paddingVertical:13,gap:8},chip:{paddingHorizontal:15,paddingVertical:9,borderRadius:13,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border},chipActive:{backgroundColor:'#3C206F',borderColor:'#3C206F'},chipText:{color:colors.muted,fontSize:11,fontWeight:'800'},chipTextActive:{color:colors.white},toolbar:{height:38,flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10},toolbarActions:{flexDirection:'row',gap:7},toolButton:{height:34,paddingHorizontal:10,borderRadius:11,backgroundColor:'#EEEAFE',flexDirection:'row',alignItems:'center',gap:5},toolText:{fontSize:9,color:colors.primary,fontWeight:'800'},resultText:{fontSize:11,color:colors.muted,fontWeight:'700'},selectAll:{flexDirection:'row',alignItems:'center',gap:8},checkbox:{width:21,height:21,borderRadius:7,borderWidth:1.5,borderColor:'#B9B0D1',alignItems:'center',justifyContent:'center',backgroundColor:colors.white},checkboxActive:{backgroundColor:colors.primary,borderColor:colors.primary},toolbarText:{fontSize:11,color:colors.text,fontWeight:'800'},cancelText:{fontSize:11,color:colors.primary,fontWeight:'900'},sortMenu:{backgroundColor:colors.white,borderRadius:18,padding:7,marginBottom:12,borderWidth:1,borderColor:colors.border,shadowColor:'#24134F',shadowOpacity:.1,shadowRadius:12,elevation:4},sortOption:{height:42,paddingHorizontal:11,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sortText:{fontSize:12,color:colors.muted,fontWeight:'700'},sortTextActive:{color:colors.primary,fontWeight:'900'},item:{minHeight:158,borderRadius:18,backgroundColor:colors.white,borderWidth:1,borderColor:'#E7E1F1',marginBottom:13,padding:9,flexDirection:'row',shadowColor:'#25164D',shadowOpacity:.06,shadowRadius:9,elevation:2},itemSelected:{borderColor:colors.primary,backgroundColor:'#FBFAFF'},imageWrap:{width:108,height:138,borderRadius:14,overflow:'hidden',backgroundColor:'#EEEAF7'},image:{width:'100%',height:'100%'},sale:{position:'absolute',left:7,bottom:7,paddingHorizontal:7,paddingVertical:4,borderRadius:8,backgroundColor:colors.pink},saleText:{fontSize:9,fontWeight:'900',color:colors.white},itemCheckbox:{position:'absolute',left:8,top:8,width:24,height:24,borderRadius:8,backgroundColor:'rgba(255,255,255,.94)',borderWidth:1.5,borderColor:'#B9B0D1',alignItems:'center',justifyContent:'center'},itemBody:{flex:1,paddingLeft:12,justifyContent:'space-between'},category:{fontSize:7,color:colors.primary,fontWeight:'900',letterSpacing:1.1},name:{fontSize:13,lineHeight:17,color:colors.text,fontWeight:'900',marginTop:4,paddingRight:22},rating:{flexDirection:'row',alignItems:'center',gap:4,marginTop:6},ratingText:{fontSize:10,color:colors.text,fontWeight:'800'},reviews:{color:colors.muted,fontWeight:'600'},delivery:{flexDirection:'row',gap:4,alignItems:'center',marginTop:5},deliveryText:{fontSize:8,color:colors.success,fontWeight:'800'},itemBottom:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'},priceRow:{flexDirection:'row',alignItems:'baseline',gap:5},price:{fontSize:16,color:'#3C206F',fontWeight:'900'},oldPrice:{fontSize:9,color:colors.muted,textDecorationLine:'line-through'},saving:{fontSize:7,color:colors.success,fontWeight:'800',marginTop:2},addButton:{height:35,paddingHorizontal:10,borderRadius:11,backgroundColor:'#3C206F',flexDirection:'row',alignItems:'center',gap:5},addText:{fontSize:9,color:colors.white,fontWeight:'900'},inCartButton:{backgroundColor:'#E7F8F3'},inCartText:{color:colors.success},removeButton:{position:'absolute',right:10,top:10,width:34,height:34,borderRadius:12,backgroundColor:'#FFF0F7',alignItems:'center',justifyContent:'center'},tip:{marginTop:4,borderRadius:18,padding:14,backgroundColor:'#EEEAFE',borderWidth:1,borderColor:'#DDD6FF',flexDirection:'row',alignItems:'center'},tipIcon:{width:43,height:43,borderRadius:15,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},tipCopy:{flex:1,paddingHorizontal:11},tipTitle:{fontSize:11,color:colors.text,fontWeight:'900'},tipText:{fontSize:8,color:colors.muted,marginTop:3},recommend:{marginTop:22},sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},sectionEyebrow:{fontSize:8,color:colors.pink,fontWeight:'900',letterSpacing:1.4},sectionTitle:{fontSize:18,color:colors.text,fontWeight:'900',marginTop:3},seeAllText:{fontSize:10,color:colors.primary,fontWeight:'900'},suggestionGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:11},suggestion:{width:'48.5%',borderRadius:17,backgroundColor:colors.white,padding:8,borderWidth:1,borderColor:colors.border},suggestionImageWrap:{height:190,borderRadius:13,overflow:'hidden',backgroundColor:'#EEEAF7'},suggestionImage:{width:'100%',height:'100%'},suggestionHeart:{position:'absolute',right:7,top:7,width:32,height:32,borderRadius:11,backgroundColor:'rgba(255,255,255,.94)',alignItems:'center',justifyContent:'center'},suggestionName:{fontSize:10,color:colors.text,fontWeight:'800',marginTop:8},suggestionBottom:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:6},suggestionPrice:{fontSize:13,color:colors.primary,fontWeight:'900'},miniRating:{flexDirection:'row',alignItems:'center',gap:2},miniRatingText:{fontSize:9,color:colors.muted,fontWeight:'700'},bulkBar:{marginHorizontal:13,marginBottom:3,minHeight:67,borderRadius:22,backgroundColor:'#24154D',paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:10,shadowColor:'#24154D',shadowOpacity:.25,shadowRadius:13,elevation:8},bulkCount:{fontSize:11,color:colors.white,fontWeight:'900'},bulkSub:{fontSize:8,color:'rgba(255,255,255,.55)',marginTop:2},bulkDelete:{marginLeft:'auto',width:39,height:39,borderRadius:13,backgroundColor:'#FFF0F3',alignItems:'center',justifyContent:'center'},bulkAdd:{height:40,paddingHorizontal:13,borderRadius:13,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',gap:6},bulkAddText:{fontSize:10,color:colors.white,fontWeight:'900'},empty:{alignItems:'center',paddingVertical:42},emptyArt:{width:108,height:108,borderRadius:38,backgroundColor:'#FFF0F7',alignItems:'center',justifyContent:'center',marginTop:13},emptyGlow:{position:'absolute',width:72,height:72,borderRadius:36,backgroundColor:'#FFD2E7'},emptySpark:{position:'absolute',right:4,top:4,width:34,height:34,borderRadius:12,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},emptyTitle:{fontSize:20,color:colors.text,fontWeight:'900',marginTop:19},emptyText:{fontSize:11,lineHeight:17,color:colors.muted,textAlign:'center',maxWidth:295,marginTop:7},discover:{height:46,paddingHorizontal:20,borderRadius:15,backgroundColor:'#3C206F',flexDirection:'row',alignItems:'center',gap:8,marginTop:18},discoverText:{fontSize:12,color:colors.white,fontWeight:'900'},noResult:{alignItems:'center',paddingVertical:40},noResultTitle:{fontSize:15,color:colors.text,fontWeight:'900',marginTop:10},noResultText:{fontSize:10,color:colors.muted,marginTop:5}
  ,topTabSlot:{width:84,alignItems:'center',paddingBottom:4},activeUnderline:{position:'absolute',height:3,width:52,borderRadius:3,bottom:0},loadingPage:{height:480,alignItems:'center',justifyContent:'center',backgroundColor:'#F8F7FC'},sectionPage:{paddingTop:14},sectionIntro:{position:'relative',overflow:'hidden',minHeight:104,borderRadius:21,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,padding:14,flexDirection:'row',alignItems:'center',marginBottom:16,shadowColor:'#261650',shadowOpacity:.06,shadowRadius:10,elevation:2},sectionIntroIcon:{zIndex:2,width:58,height:58,borderRadius:19,alignItems:'center',justifyContent:'center',marginRight:12},sectionIntroOrb:{position:'absolute',width:92,height:92,borderRadius:46,left:-18,top:6},sectionIntroAccent:{position:'absolute',right:0,top:19,width:4,height:66,borderTopLeftRadius:4,borderBottomLeftRadius:4},sectionIntroCopy:{flex:1,zIndex:2},sectionIntroEyebrow:{fontSize:8,fontWeight:'900',letterSpacing:1.4},sectionIntroTitle:{fontSize:17,color:colors.text,fontWeight:'900',marginTop:3},sectionIntroText:{fontSize:9,lineHeight:14,color:colors.muted,marginTop:4},collectionGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:11},collectionCard:{width:'48.5%',height:174,borderRadius:21,padding:15,overflow:'hidden'},collectionIcon:{width:48,height:48,borderRadius:16,backgroundColor:'rgba(255,255,255,.8)',alignItems:'center',justifyContent:'center'},collectionTitle:{fontSize:15,color:colors.text,fontWeight:'900',marginTop:15},collectionText:{fontSize:9,color:colors.muted,marginTop:4},collectionArrow:{position:'absolute',right:13,bottom:13},collectionBack:{height:40,alignSelf:'flex-start',paddingHorizontal:12,borderRadius:13,backgroundColor:colors.secondary,flexDirection:'row',alignItems:'center',gap:6,marginBottom:10},collectionBackText:{fontSize:10,color:colors.primary,fontWeight:'900'},alertControl:{minHeight:72,borderRadius:19,backgroundColor:'#FFF6DF',borderWidth:1,borderColor:'#FFE1A0',padding:12,flexDirection:'row',alignItems:'center',marginBottom:16},alertControlIcon:{width:43,height:43,borderRadius:14,backgroundColor:'#F59E0B',alignItems:'center',justifyContent:'center'},alertControlCopy:{flex:1,paddingHorizontal:10},alertControlTitle:{fontSize:11,color:colors.text,fontWeight:'900'},alertControlText:{fontSize:8,color:colors.muted,marginTop:3},alertSync:{width:38,height:38,borderRadius:13,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},savingBanner:{minHeight:76,borderRadius:20,padding:13,marginBottom:16,backgroundColor:'#E9F9F2',borderWidth:1,borderColor:'#C7EFDE',flexDirection:'row',alignItems:'center'},savingIcon:{width:45,height:45,borderRadius:15,backgroundColor:colors.success,alignItems:'center',justifyContent:'center'},savingCopy:{flex:1,paddingHorizontal:11},savingLabel:{fontSize:7,color:colors.success,fontWeight:'900',letterSpacing:1},savingAmount:{fontSize:20,color:colors.text,fontWeight:'900',marginTop:3},cartShortcut:{minHeight:76,borderRadius:20,padding:15,marginBottom:16,backgroundColor:'#ECE8FF',borderWidth:1,borderColor:'#DCD4FF',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},cartShortcutTitle:{fontSize:14,color:colors.text,fontWeight:'900'},cartShortcutText:{fontSize:9,color:colors.muted,fontWeight:'700',marginTop:5},cartShortcutArrow:{width:38,height:38,borderRadius:13,backgroundColor:'#6D4AFF',alignItems:'center',justifyContent:'center'},budgetPanel:{borderRadius:19,padding:13,marginBottom:16,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border},budgetTitle:{fontSize:12,color:colors.text,fontWeight:'900',marginBottom:10},budgetRow:{flexDirection:'row',flexWrap:'wrap',gap:7},budgetChip:{height:34,paddingHorizontal:12,borderRadius:17,backgroundColor:'#FFF7E5',borderWidth:1,borderColor:'#F8DEAD',alignItems:'center',justifyContent:'center'},budgetChipActive:{backgroundColor:'#D48A00',borderColor:'#D48A00'},budgetChipText:{fontSize:9,color:'#986300',fontWeight:'800'},budgetChipTextActive:{color:colors.white},comparePanel:{borderRadius:20,padding:13,marginBottom:16,backgroundColor:'#EAF4FF',borderWidth:1,borderColor:'#CFE4FA'},comparePanelHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},compareTitle:{fontSize:13,color:colors.text,fontWeight:'900'},compareHint:{fontSize:8,color:colors.muted,marginTop:3},compareCount:{fontSize:13,color:'#1677D2',fontWeight:'900'},compareTable:{flexDirection:'row',gap:6,marginTop:13},compareColumn:{flex:1,minWidth:0,borderRadius:14,padding:7,backgroundColor:colors.white,alignItems:'center'},compareImage:{width:58,height:58,borderRadius:10},compareName:{fontSize:8,lineHeight:11,color:colors.text,fontWeight:'800',textAlign:'center',marginTop:6,minHeight:22},comparePrice:{fontSize:11,color:colors.primary,fontWeight:'900',marginTop:5},compareStat:{fontSize:8,color:colors.muted,fontWeight:'700',marginTop:3},compareRemove:{fontSize:8,color:colors.danger,fontWeight:'900',marginTop:7},comparePick:{width:'48.5%',minHeight:87,borderRadius:17,padding:8,backgroundColor:colors.white,borderWidth:1.5,borderColor:colors.border,flexDirection:'row',alignItems:'center'},comparePickActive:{borderColor:'#1677D2',backgroundColor:'#F4F9FF'},comparePickImage:{width:55,height:69,borderRadius:11},comparePickBody:{flex:1,paddingHorizontal:8},comparePickName:{fontSize:9,lineHeight:12,color:colors.text,fontWeight:'800'},comparePickPrice:{fontSize:11,color:colors.primary,fontWeight:'900',marginTop:6},compareCheck:{position:'absolute',right:7,top:7,width:21,height:21,borderRadius:8,borderWidth:1.5,borderColor:'#B7CBE0',backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},compareCheckActive:{backgroundColor:'#1677D2',borderColor:'#1677D2'},clearHistory:{color:colors.danger,fontSize:10,fontWeight:'900',paddingVertical:8},sectionEmpty:{minHeight:270,alignItems:'center',justifyContent:'center'},sectionEmptyTitle:{fontSize:16,color:colors.text,fontWeight:'900',marginTop:11},sectionEmptyText:{fontSize:10,lineHeight:15,color:colors.muted,marginTop:5,textAlign:'center',maxWidth:280},suggestionAdd:{width:34,height:34,borderRadius:11,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},suggestionAddDone:{backgroundColor:'#E4F8F1'},categorySection:{marginHorizontal:-12,marginTop:2,marginBottom:5},categoryHead:{paddingHorizontal:14,marginBottom:8,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},categoryHeading:{fontSize:15,color:colors.text,fontWeight:'900'},categoryHint:{fontSize:9,color:colors.muted,fontWeight:'700'},categoryChips:{paddingHorizontal:14,paddingTop:5,paddingBottom:7,gap:8},categoryPill:{height:44,paddingHorizontal:13,borderRadius:22,borderWidth:1,flexDirection:'row',alignItems:'center',gap:7,shadowColor:'#25154F',shadowOpacity:.05,shadowRadius:5,elevation:1},categoryPillActive:{shadowOpacity:.18,shadowRadius:8,elevation:4,transform:[{translateY:-1}]},categoryPillText:{fontSize:10,color:colors.text,fontWeight:'800',maxWidth:100},categoryPillTextActive:{color:colors.white,fontWeight:'900'},categoryPillCount:{minWidth:22,height:22,borderRadius:11,paddingHorizontal:5,backgroundColor:'#F0EDF5',alignItems:'center',justifyContent:'center'},categoryPillCountActive:{backgroundColor:'rgba(255,255,255,.2)'},categoryPillCountText:{fontSize:8,color:colors.text,fontWeight:'900'},categoryPillCountTextActive:{color:colors.white}
});
