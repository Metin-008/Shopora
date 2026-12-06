import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, ImageSourcePropType, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { products } from '@/data/products';

type OfferId = 'personal' | 'brands' | 'flash' | 'discount' | 'popular' | 'coupon' | 'shipping' | 'drops';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const topTabs = [
  { id: 'special', title: 'Sənə özəl' }, { id: 'women', title: 'Qadın' }, { id: 'men', title: 'Kişi' },
  { id: 'family', title: 'Ana və uşaq' }, { id: 'home', title: 'Ev və mebel' },
  { id: 'market', title: 'Supermarket' }, { id: 'beauty', title: 'Kosmetika' }, { id: 'accessory', title: 'Saat və aksesuar' },
  { id: 'electronics', title: 'Elektronika' }, { id: 'sports', title: 'İdman və outdoor' }, { id: 'books', title: 'Kitab və hobbi' }, { id: 'auto', title: 'Avtomobil' },
];

const offers: { id: OfferId; title: string; icon: IconName; badge?: string }[] = [
  { id: 'personal', title: 'Sənə özəl kateqoriyalar', icon: 'sparkles', badge: 'YENİ' },
  { id: 'brands', title: 'Sənə özəl markalar', icon: 'ribbon-outline' },
  { id: 'flash', title: 'Flaş məhsullar', icon: 'flash' },
  { id: 'discount', title: 'Endirimli məhsullar', icon: 'pricetag' },
  { id: 'popular', title: 'Çox satılanlar', icon: 'flame' },
  { id: 'coupon', title: 'Kuponlu məhsullar', icon: 'ticket' },
  { id: 'shipping', title: 'Pulsuz çatdırılma', icon: 'cube' },
  { id: 'drops', title: 'Bu gün qiyməti düşənlər', icon: 'trending-down' },
];

const labels: Record<OfferId, string[]> = {
  personal: ['Mətbəx və süfrə', 'Dəriyə qulluq', 'Üst geyim', 'Bağ və həyət', 'Ev tekstili', 'Kiçik məişət texnikası', 'Mebel', 'Hobbi və əyləncə', 'Trikotaj', 'Sweatshirt', 'Ev dekorasiyası', 'Makiyaj'],
  brands: ['Qadın geyimi', 'Kişi geyimi', 'Mebel', 'Supermarket', 'Elektronika', 'İdman və outdoor', 'Ana və uşaq', 'Kosmetika', 'Ev məhsulları', 'Kitab və dəftər', 'Ayaqqabı və çanta', 'Avtomobil'],
  flash: ['Qadın geyimi', 'Kişi geyimi', 'Mebel', 'Supermarket', 'Elektronika', 'İdman və outdoor', 'Ana və uşaq', 'Kosmetika', 'Ev məhsulları', 'Hobbi və kitab', 'Ayaqqabı və çanta', 'Avtomobil'],
  discount: ['Yeni endirimlər', 'Moda fürsətləri', 'Ev fürsətləri', 'Texnologiya', 'Baxım məhsulları', 'İdman', 'Uşaq məhsulları', 'Mətbəx', 'Aksesuar', 'Kitablar', 'Ayaqqabı', 'Avtomobil'],
  popular: ['Ən çox seçilən moda', 'Populyar elektronika', 'Ev üçün seçilənlər', 'Baxım favoritləri', 'Uşaq favoritləri', 'İdman favoritləri', 'Mətbəx favoritləri', 'Çanta və ayaqqabı', 'Aksesuarlar', 'Hobbi', 'Supermarket', 'Avtomobil'],
  coupon: ['Kuponlu geyim', 'Kuponlu elektronika', 'Kuponlu ev məhsulu', 'Kuponlu kosmetika', 'Kuponlu idman', 'Kuponlu uşaq məhsulu', 'Kuponlu ayaqqabı', 'Kuponlu çanta', 'Kuponlu mətbəx', 'Kuponlu kitab', 'Kuponlu market', 'Kuponlu aksesuar'],
  shipping: ['Geyim', 'Elektronika', 'Mebel', 'Kosmetika', 'İdman', 'Ana və uşaq', 'Ev məhsulları', 'Kitab və hobbi', 'Ayaqqabı', 'Çanta', 'Supermarket', 'Avtomobil'],
  drops: ['Bu gün enən moda', 'Bu gün enən elektronika', 'Bu gün enən mebel', 'Bu gün enən kosmetika', 'Bu gün enən idman', 'Bu gün enən uşaq', 'Bu gün enən ev məhsulu', 'Bu gün enən kitab', 'Bu gün enən ayaqqabı', 'Bu gün enən çanta', 'Bu gün enən market', 'Bu gün enən aksesuar'],
};

const offerColors: Record<OfferId, string> = { personal: '#F27A1A', brands: '#8B5CF6', flash: '#EF4444', discount: '#F27A1A', popular: '#E5484D', coupon: '#7C5CFF', shipping: '#00A98F', drops: '#E97818' };
const specialSources: Record<OfferId, ImageSourcePropType> = {
  personal: require('../assets/special-categories/personal.jpeg'),
  brands: require('../assets/special-categories/brands.jpeg'), flash: require('../assets/special-categories/flash.jpeg'),
  discount: require('../assets/special-categories/discount.jpeg'), popular: require('../assets/special-categories/popular.jpeg'),
  coupon: require('../assets/special-categories/coupon.jpeg'), shipping: require('../assets/special-categories/shipping.jpeg'),
  drops: require('../assets/special-categories/drops.jpeg'),
};

const categoryForLabel = (label: string) => {
  const value = label.toLocaleLowerCase('az');
  if (['elektronika', 'texnologiya', 'məişət texnikası', 'avtomobil'].some((term) => value.includes(term))) return 'electronics';
  if (['mebel', 'ev ', 'mətbəx', 'süfrə', 'bağ', 'tekstil', 'dekor', 'kitab', 'dəftər', 'hobbi', 'market', 'supermarket'].some((term) => value.includes(term))) return 'home';
  if (['idman', 'outdoor'].some((term) => value.includes(term))) return 'sports';
  return 'fashion';
};

export default function SpecialCategoriesScreen() {
  const { width } = useWindowDimensions();
  const { offer } = useLocalSearchParams<{ offer?: string }>();
  const initialOffer = offers.some((item) => item.id === offer) ? offer as OfferId : 'personal';
  const [active, setActive] = useState<OfferId>(initialOffer);
  const [query, setQuery] = useState('');
  const enter = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(32)).current;
  const direction = useRef(1);
  const changing = useRef(false);
  const content = labels[active];
  const normalized = query.trim().toLocaleLowerCase('az');
  const visible = useMemo(() => content.filter((item) => !normalized || item.toLocaleLowerCase('az').includes(normalized)), [content, normalized]);
  const sidebarWidth = 132;
  const tileWidth = Math.floor((width - sidebarWidth - 32 - 14) / 3);
  const accent = offerColors[active];

  useEffect(() => {
    if (offers.some((item) => item.id === offer) && offer !== active) {
      setQuery('');
      setActive(offer as OfferId);
    }
  }, [offer]);

  useEffect(() => {
    enter.setValue(0);
    slide.setValue(direction.current * 32);
    Animated.parallel([
      Animated.timing(enter, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(() => { changing.current = false; });
  }, [active, enter, slide]);

  const changeOffer = (next: OfferId) => {
    if (next === active || changing.current) return;
    changing.current = true;
    direction.current = offers.findIndex((item) => item.id === next) >= offers.findIndex((item) => item.id === active) ? 1 : -1;
    Animated.parallel([
      Animated.timing(enter, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(slide, { toValue: direction.current * -32, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => { setQuery(''); setActive(next); });
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={styles.header}><TouchableOpacity style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#F27A1A" /></TouchableOpacity><View style={styles.search}><Ionicons name="search" size={20} color="#F27A1A" /><TextInput value={query} onChangeText={setQuery} placeholder="Marka, məhsul və ya kateqoriya axtar" placeholderTextColor="#8F899F" style={styles.searchInput} />{query ? <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={19} color={colors.muted} /></TouchableOpacity> : <Ionicons name="scan-outline" size={22} color="#F27A1A" />}</View></View>
    <View style={styles.tabsShell}><ScrollView horizontal bounces={false} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{topTabs.map((tab) => <TouchableOpacity key={tab.id} style={[styles.tab, tab.id === 'special' && styles.tabActive]} onPress={() => tab.id === 'special' ? undefined : router.replace(`/categories/${tab.id}`)}><Text style={[styles.tabText, tab.id === 'special' && styles.tabTextActive]}>{tab.title}</Text></TouchableOpacity>)}</ScrollView></View>
    <ScrollView style={styles.flex} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.hero}><View style={styles.heroIcon}><Ionicons name="sparkles" size={24} color={colors.white} /></View><View style={styles.heroCopy}><Text style={styles.eyebrow}>SHOPORA SƏNƏ ÖZƏL</Text><Text style={styles.heroTitle}>Sənə özəl seçimlər</Text><Text style={styles.heroText}>Endirim, kupon və maraqlarına uyğun kateqoriyalar bir yerdə</Text></View><View style={styles.heroCount}><Text style={styles.heroCountValue}>{visible.length}</Text><Text style={styles.heroCountText}>seçim</Text></View></View>
      <View style={[styles.body, { alignItems: 'stretch', position: 'relative' }]}><View pointerEvents="none" style={{ position: 'absolute', left: sidebarWidth - 1, top: 0, bottom: 0, width: 1, backgroundColor: colors.border, zIndex: 5 }} /><View style={[styles.sidebar, { width: sidebarWidth, alignSelf: 'stretch', borderRightWidth: 0 }]}>{offers.map((offer, index) => <OfferButton key={offer.id} offer={offer} active={offer.id === active} color={offerColors[offer.id]} index={index} onPress={() => changeOffer(offer.id)} />)}</View><Animated.View style={[styles.products, { opacity: enter, transform: [{ translateX: slide }] }]}><View style={[styles.productsHead, { minHeight: 46 }]}><View><Text style={[styles.productsKicker, { color: accent }]}>SEÇİLMİŞ BÖLMƏ</Text><Text numberOfLines={1} style={styles.productsTitle}>{offers.find((item) => item.id === active)?.title}</Text></View><View style={[styles.count, { backgroundColor: `${accent}15` }]}><Text style={[styles.countText, { color: accent }]}>{visible.length}</Text></View></View><View style={[styles.grid, { paddingTop: 2 }]}>{visible.map((label, index) => <SpecialTile key={`${active}-${label}`} label={label} index={index} width={tileWidth} color={accent} offer={active} />)}</View>{!visible.length && <View style={styles.empty}><Ionicons name="search-outline" size={34} color={accent} /><Text style={styles.emptyTitle}>Nəticə tapılmadı</Text></View>}</Animated.View></View>
    </ScrollView>
    <BottomNavigation />
  </SafeAreaView>;
}

function OfferButton({ offer, active, color, index, onPress }: { offer: (typeof offers)[number]; active: boolean; color: string; index: number; onPress: () => void }) {
  return <TouchableOpacity activeOpacity={.75} onPress={onPress} style={[styles.offer, active && { backgroundColor: '#FFFFFF', borderColor: `${color}35` }]}>{active && <View style={[styles.offerAccent, { backgroundColor: color }]} />}<View style={[styles.offerIcon, active && { backgroundColor: color }]}><Ionicons name={offer.icon} size={15} color={active ? colors.white : '#8D8798'} /></View><View style={styles.offerCopy}>{offer.badge && <View style={styles.newBadge}><Text style={styles.newBadgeText}>{offer.badge}</Text></View>}<Text numberOfLines={3} style={[styles.offerText, active && { color }]}>{offer.title}</Text><Text style={[styles.offerAmount, active && { color }]}>{labels[offer.id].length} seçim</Text></View><Ionicons name="chevron-forward" size={11} color={active ? color : '#B8B2C2'} /></TouchableOpacity>;
}

function SpecialTile({ label, index, width, color, offer }: { label: string; index: number; width: number; color: string; offer: OfferId }) {
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const item = products[(index * 7 + offers.findIndex((entry) => entry.id === offer) * 3) % products.length];
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 220, delay: Math.min(index, 7) * 15, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [appear, index]);
  const scale = (toValue: number) => Animated.spring(press, { toValue, friction: 8, tension: 190, useNativeDriver: true }).start();
  return <Animated.View style={{ width, opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: press }] }}><TouchableOpacity activeOpacity={1} style={styles.tile} onPress={() => router.push({ pathname: '/category-results', params: { query: label, category: categoryForLabel(label), preview: item.image } })} onPressIn={() => scale(.95)} onPressOut={() => scale(1)}><View style={styles.imageWrap}><SpecialReferenceCrop source={specialSources[offer]} index={index} width={width - 8} /><View style={[styles.open, { backgroundColor: color }]}><Ionicons name="arrow-forward" size={12} color={colors.white} /></View></View><Text numberOfLines={3} style={styles.tileLabel}>{label}</Text></TouchableOpacity></Animated.View>;
}

function SpecialReferenceCrop({ source, index, width }: { source: ImageSourcePropType; index: number; width: number }) {
  const scale = width / 130;
  const x = (index % 3) * 130;
  const y = Math.floor(index / 3) * 150;
  return <View style={styles.referenceCrop}><Image source={source} resizeMode="stretch" style={{ position: 'absolute', width: 390 * scale, height: 600 * scale, left: -x * scale, top: -y * scale }} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FBFAFE' }, flex: { flex: 1 },
  header: { height: 70, backgroundColor: colors.white, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: colors.border }, back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFF1E8', alignItems: 'center', justifyContent: 'center' }, search: { flex: 1, height: 47, borderRadius: 24, backgroundColor: '#F5F3FA', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }, searchInput: { flex: 1, height: '100%', color: colors.text, fontSize: 12 },
  tabsShell: { height: 58, justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border }, tabs: { height: 58, alignItems: 'center', gap: 8, paddingHorizontal: 10 }, tab: { height: 39, borderRadius: 21, paddingHorizontal: 17, borderWidth: 1, borderColor: '#E3C9AC', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }, tabActive: { backgroundColor: '#F27A1A', borderColor: '#F27A1A', shadowColor: '#F27A1A', shadowOpacity: .22, shadowRadius: 8, elevation: 3 }, tabText: { color: colors.text, fontSize: 10, fontWeight: '700' }, tabTextActive: { color: colors.white, fontWeight: '900' },
  content: { paddingBottom: 110 }, hero: { minHeight: 96, margin: 10, borderRadius: 21, padding: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF1E8', borderWidth: 1, borderColor: '#FFD7BD' }, heroIcon: { width: 51, height: 51, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F27A1A' }, heroCopy: { flex: 1, paddingHorizontal: 10 }, eyebrow: { color: '#A65A24', fontSize: 6, fontWeight: '900', letterSpacing: 1 }, heroTitle: { color: colors.text, fontSize: 17, fontWeight: '900', marginTop: 4 }, heroText: { color: colors.muted, fontSize: 8, lineHeight: 12, marginTop: 4 }, heroCount: { width: 47, height: 49, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE0C8' }, heroCountValue: { color: '#F27A1A', fontSize: 15, fontWeight: '900' }, heroCountText: { color: colors.muted, fontSize: 7 },
  body: { flexDirection: 'row', alignItems: 'flex-start' }, sidebar: { paddingHorizontal: 6, paddingVertical: 7, backgroundColor: '#F1EEF8', borderRightWidth: 1, borderRightColor: colors.border }, offer: { minHeight: 69, marginBottom: 5, borderRadius: 14, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 7, flexDirection: 'row', gap: 6, alignItems: 'center' }, offerAccent: { position: 'absolute', left: -6, top: 9, bottom: 9, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 }, offerIcon: { width: 27, height: 27, borderRadius: 9, backgroundColor: '#E2DDEA', alignItems: 'center', justifyContent: 'center' }, offerCopy: { flex: 1 }, offerText: { color: '#514B61', fontSize: 8, lineHeight: 11, fontWeight: '800' }, offerAmount: { color: '#9A94AA', fontSize: 6, marginTop: 3, fontWeight: '700' }, newBadge: { alignSelf: 'flex-start', borderRadius: 5, backgroundColor: '#D71920', paddingHorizontal: 4, paddingVertical: 2, marginBottom: 3 }, newBadgeText: { color: colors.white, fontSize: 5, fontWeight: '900' },
  products: { flex: 1 }, productsHead: { minHeight: 58, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, productsKicker: { fontSize: 6, fontWeight: '900', letterSpacing: .7 }, productsTitle: { color: colors.text, fontSize: 12, fontWeight: '900', marginTop: 4, maxWidth: 155 }, count: { minWidth: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, countText: { fontSize: 10, fontWeight: '900' }, grid: { paddingHorizontal: 9, paddingTop: 9, flexDirection: 'row', flexWrap: 'wrap', columnGap: 7, rowGap: 15 }, tile: { width: '100%', alignItems: 'center' }, imageWrap: { width: '100%', aspectRatio: .84, borderRadius: 14, padding: 3, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', shadowColor: '#47386F', shadowOpacity: .13, shadowRadius: 7, shadowOffset: { width: 0, height: 4 }, elevation: 4 }, image: { width: '100%', height: '100%', borderRadius: 11 }, referenceCrop: { width: '100%', height: '100%', borderRadius: 11, overflow: 'hidden', backgroundColor: colors.white }, promoBadge: { position: 'absolute', right: 5, top: 5, width: 24, height: 24, borderRadius: 9, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' }, open: { position: 'absolute', right: 5, bottom: 5, width: 21, height: 21, borderRadius: 7, alignItems: 'center', justifyContent: 'center' }, tileLabel: { color: colors.text, fontSize: 8, lineHeight: 11, fontWeight: '800', textAlign: 'center', marginTop: 6, minHeight: 23 }, empty: { minHeight: 280, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: colors.text, fontSize: 13, fontWeight: '900', marginTop: 8 },
});
