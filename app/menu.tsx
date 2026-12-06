import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { products } from '@/data/products';
import { useShop } from '@/context/ShopContext';
import { openProductCamera } from '@/utils/productCamera';
import { translate } from '@/constants/i18n';

type CatalogId = 'special' | 'women' | 'men' | 'family' | 'home' | 'market' | 'beauty' | 'accessory' | 'electronics' | 'sports' | 'books' | 'auto';
type ProductCategory = 'fashion' | 'home' | 'electronics' | 'sports';
type IconName = React.ComponentProps<typeof Ionicons>['name'];
type CatalogItem = { id: CatalogId; title: string; productCategory: ProductCategory; imageIndex: number; icon: IconName };

const cardColors = ['#FFF1E8', '#F0ECFF', '#EAF8F4', '#FFF5D9', '#EAF4FF', '#FFEAF1'];

const catalogItems: CatalogItem[] = [
  { id: 'women', title: 'Qadın', productCategory: 'fashion', imageIndex: 4, icon: 'woman-outline' },
  { id: 'men', title: 'Kişi', productCategory: 'fashion', imageIndex: 18, icon: 'man-outline' },
  { id: 'family', title: 'Ana və uşaq', productCategory: 'fashion', imageIndex: 31, icon: 'happy-outline' },
  { id: 'home', title: 'Ev və mebel', productCategory: 'home', imageIndex: 8, icon: 'home-outline' },
  { id: 'market', title: 'Supermarket', productCategory: 'home', imageIndex: 21, icon: 'basket-outline' },
  { id: 'beauty', title: 'Kosmetika', productCategory: 'fashion', imageIndex: 42, icon: 'sparkles-outline' },
  { id: 'accessory', title: 'Saat və aksesuar', productCategory: 'fashion', imageIndex: 2, icon: 'watch-outline' },
  { id: 'electronics', title: 'Elektronika', productCategory: 'electronics', imageIndex: 1, icon: 'phone-portrait-outline' },
  { id: 'sports', title: 'İdman və outdoor', productCategory: 'sports', imageIndex: 5, icon: 'football-outline' },
  { id: 'books', title: 'Kitab, dəftər və hobbi', productCategory: 'home', imageIndex: 53, icon: 'book-outline' },
  { id: 'auto', title: 'Avtomobil və motosiklet', productCategory: 'electronics', imageIndex: 72, icon: 'car-sport-outline' },
];

const topTabs: { id: CatalogId; title: string }[] = [{ id: 'special', title: 'Sənə özəl' }, ...catalogItems.map(({ id, title }) => ({ id, title }))];

const detailMeta: Record<Exclude<CatalogId, 'special'>, { subtitle: string; accent: string }> = {
  women: { subtitle: 'Yeni mövsüm geyimləri, ayaqqabılar və aksesuarlar', accent: '#FF4FA3' },
  men: { subtitle: 'Gündəlik və klassik üslub üçün seçilmiş məhsullar', accent: '#2585E8' },
  family: { subtitle: 'Ana və uşaqlar üçün rahat, etibarlı seçimlər', accent: '#F59E0B' },
  home: { subtitle: 'Evinin hər guşəsi üçün zövqlü və praktik məhsullar', accent: '#00A98F' },
  market: { subtitle: 'Gündəlik ehtiyacların rahat və sürətli alış-verişi', accent: '#F27A1A' },
  beauty: { subtitle: 'Baxım, makiyaj və gözəllik üçün seçilənlər', accent: '#D946EF' },
  accessory: { subtitle: 'Görünüşünü tamamlayan saat və aksesuarlar', accent: '#7C5CFF' },
  electronics: { subtitle: 'Texnologiya, ağıllı cihazlar və aksessuarlar', accent: '#00A1E4' },
  sports: { subtitle: 'Aktiv həyat, məşq və outdoor üçün lazım olanlar', accent: '#10A875' },
  books: { subtitle: 'Oxu, yaradıcılıq, məktəb və hobbi məhsulları', accent: '#8B5E3C' },
  auto: { subtitle: 'Avtomobil və motosiklet üçün faydalı aksesuarlar', accent: '#475569' },
};

const detailSubcategories: Partial<Record<CatalogId, string[]>> = {
  women: ['Yeni gələnlər', 'Geyim', 'Ayaqqabı', 'Çanta', 'Aksesuar', 'Alt geyim', 'Premium'],
  men: ['Yeni gələnlər', 'Köynək', 'Şalvar', 'Ayaqqabı', 'Gödəkçə', 'Saat', 'İdman üslubu'],
  family: ['Körpə geyimi', 'Uşaq geyimi', 'Oyuncaq', 'Uşaq otağı', 'Qidalanma', 'Məktəb', 'Ana üçün'],
  home: ['Mətbəx və süfrə', 'Hamam', 'Bağ və həyət', 'Ev tekstili', 'Dekorasiya', 'İşıqlandırma', 'Mebel', 'Məişət əşyaları'],
  market: ['Meyvə və tərəvəz', 'Səhər yeməyi', 'İçkilər', 'Qəlyanaltı', 'Təmizlik', 'Şəxsi qulluq', 'Ev ehtiyacları'],
  beauty: ['Makiyaj', 'Dəriyə qulluq', 'Saç baxımı', 'Ətir', 'Dırnaq', 'Bədən baxımı', 'Gözəllik cihazları'],
  accessory: ['Qadın saatı', 'Kişi saatı', 'Günəş eynəyi', 'Zinət əşyaları', 'Kəmər', 'Pulqabı', 'Papaq'],
  electronics: ['Telefon', 'Kompüter', 'TV və səs', 'Qulaqlıq', 'Ağıllı saat', 'Məişət texnikası', 'Oyun'],
  sports: ['Fitnes', 'Qaçış', 'Futbol', 'Outdoor', 'Velosiped', 'Yoga', 'İdman geyimi'],
  books: ['Bədii ədəbiyyat', 'Uşaq kitabları', 'Dərs vəsaiti', 'Dəftər və qələm', 'Rəsm', 'Musiqi', 'Hobbi dəstləri'],
  auto: ['Avtomobil aksesuarı', 'Telefon tutacağı', 'Təmizlik və baxım', 'Elektronika', 'Motosiklet', 'Ehtiyat hissəsi', 'Səyahət'],
};

const subcategories: Record<ProductCategory, string[]> = {
  home: ['Mətbəx və süfrə', 'Hamam', 'Bağ və həyət', 'Ev tekstili', 'Ev dekorasiyası', 'İşıqlandırma', 'Mebel', 'Məişət əşyaları', 'Təmir və tikinti'],
  fashion: ['Yeni gələnlər', 'Geyim', 'Ayaqqabı', 'Çanta', 'Aksesuar', 'Saat', 'Alt geyim', 'Premium'],
  electronics: ['Telefon', 'Kompüter', 'TV və səs', 'Qulaqlıq', 'Ağıllı saat', 'Məişət texnikası', 'Oyun'],
  sports: ['Fitnes', 'Qaçış', 'Futbol', 'Outdoor', 'Velosiped', 'Yoga', 'İdman geyimi'],
};

const categoryLabels: Record<ProductCategory, string[]> = {
  home: ['Qazan dəsti', 'Yemək dəsti', 'Çəngəl-bıçaq', 'Saxlama qabı', 'Qəhvə fincanı', 'Stəkan', 'Tava', 'Boşqab', 'Servis sinisi', 'Ədviyyat qabı', 'Səhər yeməyi dəsti', 'Soba qabı'],
  fashion: ['Yeni sezon', 'Gündəlik geyim', 'İdman ayaqqabısı', 'Şəhər çantası', 'Köynək', 'Gödəkçə', 'Günəş eynəyi', 'Aksesuar', 'Premium seçim'],
  electronics: ['Simsiz qulaqlıq', 'Ağıllı saat', 'Dinamik', 'Powerbank', 'Planşet', 'Telefon aksesuarı', 'Oyun cihazı', 'Ağıllı ev', 'Kabel və adapter'],
  sports: ['Yoga matı', 'Fitnes çantası', 'Su butulkası', 'Qaçış ayaqqabısı', 'Məşq dəsti', 'Futbol', 'Outdoor', 'Velosiped', 'Fitnes aləti'],
};

const productPool = (category: ProductCategory) => products.filter((item) => item.category === category);
const imageFor = (category: ProductCategory, index: number) => {
  const pool = productPool(category);
  return pool[index % pool.length]?.image;
};

export default function MenuScreen() {
  const { width } = useWindowDimensions();
  const { showToast, language } = useShop();
  const [query, setQuery] = useState('');
  const transition = useRef(new Animated.Value(0)).current;
  const normalized = query.trim().toLocaleLowerCase('az');
  const visibleCategories = useMemo(() => catalogItems.filter((item) => !normalized || item.title.toLocaleLowerCase('az').includes(normalized)), [normalized]);

  useEffect(() => {
    transition.setValue(0);
    Animated.timing(transition, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [transition]);

  const selectCategory = (id: CatalogId) => {
    if (id === 'special') { setQuery(''); return; }
    router.push(`/categories/${id}`);
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={styles.header}>
      <TouchableOpacity accessibilityLabel={translate(language, 'back')} style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={25} color={colors.primary} /></TouchableOpacity>
      <View style={styles.search}><Ionicons name="search" size={21} color={colors.primary} /><TextInput value={query} onChangeText={setQuery} placeholder={translate(language, 'catalogSearch')} placeholderTextColor="#8F899F" style={styles.searchInput} />{query ? <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={20} color="#A6A2AA" /></TouchableOpacity> : <TouchableOpacity accessibilityLabel={translate(language, 'cameraSearch')} onPress={() => openProductCamera(showToast)}><Ionicons name="camera-outline" size={23} color={colors.primary} /></TouchableOpacity>}</View>
    </View>
    <Animated.View style={[styles.flex, { opacity: transition, transform: [{ translateX: transition.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }] }]}><CategoryHome items={visibleCategories} selectCategory={selectCategory} cardWidth={(width - 42) / 2} /></Animated.View>
    <BottomNavigation />
  </SafeAreaView>;
}

function CategoryHome({ items, selectCategory, cardWidth }: { items: CatalogItem[]; selectCategory: (id: CatalogId) => void; cardWidth: number }) {
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(float, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(float, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    loop.start(); return () => loop.stop();
  }, [float]);
  return <ScrollView style={styles.flex} contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
    <TouchableOpacity activeOpacity={.88} style={styles.specialBanner} onPress={() => router.push('/special-categories')}><View style={styles.bannerOrbOne} /><View style={styles.bannerOrbTwo} /><View style={styles.bannerCopy}><Text style={styles.specialTitle}>Sənə özəl kateqoriyalar</Text><Text style={styles.specialText}>Maraqlandığın kateqoriyalar və xüsusi fürsətlər</Text><View style={styles.bannerAction}><Text style={styles.bannerActionText}>İndi kəşf et</Text><Ionicons name="chevron-forward" size={14} color="#A93D14" /></View></View><Animated.View style={[styles.discountIcon, { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [-3, 4] }) }, { rotate: '-8deg' }] }]}><Ionicons name="pricetag" size={38} color={colors.white} /><Text style={styles.percent}>%</Text></Animated.View></TouchableOpacity>
    <View style={styles.sectionHead}><View><Text style={styles.sectionKicker}>SHOPORA KATALOQU</Text><Text style={styles.sectionTitle}>Bütün kateqoriyalar</Text></View><View style={styles.sectionCount}><Text style={styles.sectionCountText}>{items.length}</Text></View></View>
    {items.length ? <View style={styles.categoryGrid}>{items.map((item, index) => <CategoryTile key={item.id} item={item} index={index} width={cardWidth} onPress={() => selectCategory(item.id)} />)}</View> : <View style={styles.empty}><Ionicons name="search-outline" size={38} color={colors.primary} /><Text style={styles.emptyTitle}>Kateqoriya tapılmadı</Text><Text style={styles.emptyText}>Başqa söz yazaraq yenidən axtar.</Text></View>}
  </ScrollView>;
}

function CategoryDetail({ active, current, currentCategory, activeSub, setActiveSub, visibleProducts, selectCategory, productWidth }: { active: Exclude<CatalogId, 'special'>; current: CatalogItem; currentCategory: ProductCategory; activeSub: number; setActiveSub: (index: number) => void; visibleProducts: typeof products; selectCategory: (id: CatalogId) => void; productWidth: number }) {
  const labels = categoryLabels[currentCategory];
  const meta = detailMeta[active];
  const sections = detailSubcategories[active] ?? subcategories[currentCategory];
  const detailScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { requestAnimationFrame(() => detailScroll.current?.scrollTo({ y: 0, animated: false })); }, [active]);
  return <View style={styles.flex}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{topTabs.map((tab) => <TouchableOpacity key={tab.id} style={[styles.tab, active === tab.id && styles.tabActive]} onPress={() => selectCategory(tab.id)}><Text style={[styles.tabText, active === tab.id && styles.tabTextActive]}>{tab.title}</Text></TouchableOpacity>)}</ScrollView>
    <ScrollView ref={detailScroll} style={styles.detailScroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.detailContent}>
      <View style={[styles.detailHero, { backgroundColor: `${meta.accent}12`, borderColor: `${meta.accent}2E` }]}><View style={[styles.detailHeroIcon, { backgroundColor: meta.accent }]}><Ionicons name={current.icon} size={25} color={colors.white} /></View><View style={styles.detailHeroCopy}><Text style={styles.detailEyebrow}>SHOPORA KATEQORİYASI</Text><Text style={styles.detailHeroTitle}>{current.title}</Text><Text style={styles.detailHeroText}>{meta.subtitle}</Text></View><View style={[styles.detailCount, { backgroundColor: `${meta.accent}18` }]}><Text style={[styles.detailCountValue, { color: meta.accent }]}>{visibleProducts.length}</Text><Text style={styles.detailCountLabel}>seçim</Text></View></View>
      <View style={styles.detailBody}>
        <View style={styles.subColumn}>{sections.map((item, index) => <TouchableOpacity key={item} activeOpacity={.75} style={[styles.subItem, activeSub === index && styles.subItemActive]} onPress={() => setActiveSub(index)}>{activeSub === index && <View style={[styles.subAccent, { backgroundColor: meta.accent }]} />}<Text style={[styles.subText, activeSub === index && styles.subTextActive, activeSub === index && { color: meta.accent }]}>{item}</Text>{activeSub === index && <Ionicons name="chevron-forward" size={13} color={meta.accent} />}</TouchableOpacity>)}</View>
        <View style={styles.productGrid}>{visibleProducts.map((item, index) => <ProductTile key={`${activeSub}-${item.id}`} item={item} label={labels[index % labels.length]} index={index} width={productWidth} />)}{!visibleProducts.length && <View style={styles.noProduct}><Text style={styles.emptyTitle}>Məhsul tapılmadı</Text></View>}</View>
      </View>
    </ScrollView>
  </View>;
}

function CategoryTile({ item, index, width, onPress }: { item: CatalogItem; index: number; width: number; onPress: () => void }) {
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 420, delay: Math.min(index, 8) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [appear, index]);
  const animatePress = (toValue: number) => Animated.spring(press, { toValue, friction: 7, tension: 180, useNativeDriver: true }).start();
  return <Animated.View style={[styles.categoryTileOuter, { width, opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: press }] }]}><TouchableOpacity activeOpacity={1} style={[styles.categoryTile, { backgroundColor: cardColors[index % cardColors.length] }]} onPress={onPress} onPressIn={() => animatePress(.96)} onPressOut={() => animatePress(1)}><SmartImage uri={imageFor(item.productCategory, item.imageIndex)} style={styles.categoryImage} resizeMode="cover" /><View style={[styles.categoryCopyPanel, { backgroundColor: cardColors[index % cardColors.length] }]} /><View style={styles.categoryGlow} /><View style={styles.categoryIcon}><Ionicons name={item.icon} size={17} color={colors.primary} /></View><Text numberOfLines={3} style={styles.categoryName}>{item.title}</Text><View style={styles.categoryArrow}><Ionicons name="arrow-forward" size={13} color="#FFFFFF" /></View></TouchableOpacity></Animated.View>;
}

function ProductTile({ item, label, index, width }: { item: (typeof products)[number]; label: string; index: number; width: number }) {
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 340, delay: Math.min(index, 9) * 35, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [appear, index]);
  const animatePress = (toValue: number) => Animated.spring(press, { toValue, friction: 7, useNativeDriver: true }).start();
  return <Animated.View style={[styles.productTile, { width, opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: press }] }]}><TouchableOpacity activeOpacity={1} style={styles.productTouch} onPress={() => router.push(`/product/${item.id}`)} onPressIn={() => animatePress(.94)} onPressOut={() => animatePress(1)}><View style={styles.productImageWrap}><SmartImage uri={item.image} style={styles.productImage} />{item.oldPrice && <View style={styles.saleBadge}><Text style={styles.saleBadgeText}>ENDİRİM</Text></View>}<View style={styles.productOpen}><Ionicons name="arrow-up-outline" size={10} color={colors.white} /></View></View><Text numberOfLines={2} style={styles.productLabel}>{label}</Text></TouchableOpacity></Animated.View>;
}

function SmartImage({ uri, style, resizeMode = 'cover' }: { uri?: string; style: object; resizeMode?: 'cover' | 'contain' }) {
  const [loading, setLoading] = useState(true);
  return <View style={[style, styles.smartImageShell]}>{loading && <ActivityIndicator style={styles.imageLoader} size="small" color="#7C5CFF" />}<Image source={{ uri }} style={styles.smartImage} resizeMode={resizeMode} onLoadEnd={() => setLoading(false)} fadeDuration={220} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FBFAFE' }, flex: { flex: 1 },
  header: { height: 76, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EEEAF7', shadowColor: '#6D4AFF', shadowOpacity: .07, shadowRadius: 10, elevation: 3, zIndex: 4 },
  back: { width: 43, height: 43, borderRadius: 15, backgroundColor: '#F4F1FF', alignItems: 'center', justifyContent: 'center' },
  search: { flex: 1, height: 51, borderRadius: 26, backgroundColor: '#F6F4FA', borderWidth: 1, borderColor: '#ECE7F6', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, color: '#28262B', fontSize: 13, height: '100%' },
  homeContent: { paddingHorizontal: 15, paddingTop: 11, paddingBottom: 112 },
  specialBanner: { minHeight: 116, borderRadius: 24, backgroundColor: '#FFD7CA', borderWidth: 1, borderColor: '#FFC3B2', paddingHorizontal: 18, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden', shadowColor: '#E86F3A', shadowOpacity: .18, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 5 },
  bannerCopy: { flex: 1, zIndex: 2 }, bannerPill: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,.18)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5 }, bannerPillText: { color: '#FFFFFF', fontSize: 7, fontWeight: '900', letterSpacing: 1 }, bannerOrbOne: { position: 'absolute', width: 155, height: 155, borderRadius: 78, right: -63, top: -73, backgroundColor: 'rgba(255,137,78,.24)' }, bannerOrbTwo: { position: 'absolute', width: 90, height: 90, borderRadius: 45, left: -38, bottom: -55, backgroundColor: 'rgba(255,255,255,.32)' },
  specialTitle: { color: '#2A2020', fontSize: 17, fontWeight: '900' }, specialText: { color: '#735C58', fontSize: 9, marginTop: 6 }, bannerAction: { alignSelf: 'flex-start', marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 2 }, bannerActionText: { color: '#A93D14', fontSize: 9, fontWeight: '900' },
  discountIcon: { width: 70, height: 70, borderRadius: 24, backgroundColor: '#F26B21', borderWidth: 1, borderColor: 'rgba(255,255,255,.55)', alignItems: 'center', justifyContent: 'center', zIndex: 2, shadowColor: '#A83D12', shadowOpacity: .2, shadowRadius: 10, elevation: 5 },
  percent: { position: 'absolute', color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  sectionHead: { marginTop: 23, marginBottom: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, sectionKicker: { color: '#6D4AFF', fontSize: 7, fontWeight: '900', letterSpacing: 1.25, marginBottom: 4 }, sectionTitle: { color: '#171329', fontSize: 20, fontWeight: '900', letterSpacing: -.35 }, sectionCount: { minWidth: 30, height: 30, borderRadius: 11, backgroundColor: '#F0ECFF', alignItems: 'center', justifyContent: 'center' }, sectionCountText: { color: '#6D4AFF', fontSize: 10, fontWeight: '900' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  categoryTileOuter: { height: 138, borderRadius: 21, shadowColor: '#32265E', shadowOpacity: .12, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  categoryTile: { width: '100%', height: '100%', borderRadius: 21, borderWidth: 1, borderColor: 'rgba(109,74,255,.08)', overflow: 'hidden' },
  categoryCopyPanel: { position: 'absolute', zIndex: 2, left: 0, top: 0, bottom: 0, width: '56%', borderTopRightRadius: 28, borderBottomRightRadius: 28, borderRightWidth: 1, borderRightColor: 'rgba(109,74,255,.08)' },
  categoryIcon: { position: 'absolute', zIndex: 4, left: 11, top: 10, width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.82)', borderWidth: 1, borderColor: 'rgba(109,74,255,.14)', alignItems: 'center', justifyContent: 'center' },
  categoryName: { position: 'absolute', zIndex: 4, left: 11, top: 47, color: '#171329', fontSize: 11, lineHeight: 14, fontWeight: '900', width: '43%' },
  categoryImage: { position: 'absolute', zIndex: 1, right: 0, top: 0, bottom: 0, width: '53%', height: '100%', backgroundColor: '#F7F5FB' },
  categoryGlow: { position: 'absolute', zIndex: 3, width: 80, height: 80, borderRadius: 40, left: -32, bottom: -42, backgroundColor: 'rgba(255,255,255,.38)' },
  categoryArrow: { position: 'absolute', left: 11, bottom: 10, width: 26, height: 26, borderRadius: 9, backgroundColor: '#6D4AFF', alignItems: 'center', justifyContent: 'center', zIndex: 4 },
  tileShade: { position: 'absolute', left: '43%', top: 0, bottom: 0, width: 48, backgroundColor: 'rgba(233,232,233,.22)' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 }, emptyTitle: { color: '#27252A', fontSize: 15, fontWeight: '800', marginTop: 10 }, emptyText: { color: '#88848D', fontSize: 10, marginTop: 5 },
  tabs: { height: 64, alignItems: 'center', gap: 8, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#E7E1F5', backgroundColor: '#FFFFFF' },
  tab: { height: 37, borderRadius: 19, borderWidth: 1, borderColor: '#DCD4F3', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  tabActive: { backgroundColor: '#6D4AFF', borderColor: '#6D4AFF', shadowColor: '#6D4AFF', shadowOpacity: .25, shadowRadius: 7, elevation: 3 }, tabText: { color: '#494259', fontSize: 11, fontWeight: '700' }, tabTextActive: { color: '#FFFFFF', fontWeight: '900' },
  detailScroll: { flex: 1 }, detailContent: { paddingBottom: 112 },
  detailHero: { minHeight: 82, marginHorizontal: 10, marginTop: 8, marginBottom: 8, borderRadius: 19, borderWidth: 1, padding: 10, flexDirection: 'row', alignItems: 'center' },
  detailHeroIcon: { width: 43, height: 43, borderRadius: 15, alignItems: 'center', justifyContent: 'center', shadowColor: '#31236A', shadowOpacity: .18, shadowRadius: 8, elevation: 4 },
  detailHeroCopy: { flex: 1, paddingHorizontal: 11 }, detailEyebrow: { color: '#746F89', fontSize: 6, fontWeight: '900', letterSpacing: 1 }, detailHeroTitle: { color: '#171329', fontSize: 16, fontWeight: '900', marginTop: 4 }, detailHeroText: { color: '#746F89', fontSize: 8, lineHeight: 12, marginTop: 4 },
  detailCount: { minWidth: 40, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, detailCountValue: { fontSize: 13, fontWeight: '900' }, detailCountLabel: { color: '#746F89', fontSize: 6, fontWeight: '700', marginTop: 1 },
  detailBody: { flexDirection: 'row', alignItems: 'flex-start' },
  subColumn: { width: 126, backgroundColor: '#F4F1FB', alignSelf: 'stretch', borderRightWidth: 1, borderRightColor: '#E7E1F5' },
  subItem: { minHeight: 70, paddingHorizontal: 13, justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#FFFFFF' }, subItemActive: { backgroundColor: '#FFFFFF' },
  subAccent: { position: 'absolute', left: 0, top: 7, bottom: 7, width: 4, backgroundColor: '#6D4AFF', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  subText: { color: '#514B61', fontSize: 10, lineHeight: 15, fontWeight: '700' }, subTextActive: { color: '#6D4AFF', fontWeight: '900' },
  productGrid: { flex: 1, paddingHorizontal: 10, paddingTop: 10, flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 16 },
  productTile: { alignItems: 'center' }, productTouch: { width: '100%', alignItems: 'center' }, productImageWrap: { width: '100%', aspectRatio: .82, borderRadius: 15, borderWidth: 1, borderColor: '#E5DFF5', backgroundColor: '#FFFFFF', padding: 3, overflow: 'hidden', shadowColor: '#49388B', shadowOpacity: .10, shadowRadius: 7, elevation: 3 },
  productImage: { width: '100%', height: '100%', borderRadius: 12 }, productLabel: { color: '#37343A', fontSize: 9, lineHeight: 12, textAlign: 'center', fontWeight: '700', marginTop: 7, minHeight: 24 },
  saleBadge: { position: 'absolute', left: 6, top: 6, borderRadius: 7, backgroundColor: '#FF4FA3', paddingHorizontal: 5, paddingVertical: 3 }, saleBadgeText: { color: '#FFFFFF', fontSize: 5, fontWeight: '900', letterSpacing: .3 },
  productOpen: { position: 'absolute', right: 6, bottom: 6, width: 20, height: 20, borderRadius: 8, backgroundColor: '#6D4AFF', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  smartImageShell: { backgroundColor: '#F1EEF7', overflow: 'hidden' }, smartImage: { width: '100%', height: '100%' }, imageLoader: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  noProduct: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center' },
});
