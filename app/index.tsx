import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Image, LayoutAnimation, Platform, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LocalizedText as Text } from '@/components/Localized';
import { BottomNavigation } from '@/components/BottomNavigation';
import { colors } from '@/constants/colors';
import { products } from '@/data/products';
import { useShop } from '@/context/ShopContext';
import { CartItem, Product } from '@/types/product';
import { reportNavigationScroll, subscribeNavigationScrollTop } from '@/utils/navigationMotion';
import { openProductCamera } from '@/utils/productCamera';
import { translate } from '@/constants/i18n';

const categoryTabs = [
  { id: 'all', name: 'Sənə özəl', filter: 'all', color: '#6D4AFF' }, { id: 'women', name: 'Qadın', filter: 'fashion', color: '#EC4899' },
  { id: 'men', name: 'Kişi', filter: 'sports', color: '#3B82F6' }, { id: 'offers', name: 'Üstünlüklər 🛍️', filter: 'offers', color: '#F27A1A' },
  { id: 'beauty', name: 'Kosmetika', filter: 'fashion', color: '#F43F5E' }, { id: 'home', name: 'Ev & Yaşam', filter: 'home', color: '#14B8A6' },
  { id: 'market', name: 'Supermarket', filter: 'home', color: '#22C55E' }, { id: 'kids', name: 'Ana & Uşaq', filter: 'fashion', color: '#A855F7' },
  { id: 'fashion', name: 'Moda', filter: 'fashion', color: '#8B5CF6' }, { id: 'books', name: 'Kitab & Dəftərxana', filter: 'home', color: '#D97706' },
  { id: 'hobby', name: 'Hobbi & Musiqi', filter: 'electronics', color: '#6366F1' }, { id: 'electronics', name: 'Elektronika', filter: 'electronics', color: '#0891B2' },
  { id: 'accessories', name: 'Saat & Aksesuar', filter: 'electronics', color: '#CA8A04' }, { id: 'outdoor', name: 'İdman & Outdoor', filter: 'sports', color: '#16A34A' },
  { id: 'shoes', name: 'Ayaqqabı & Çanta', filter: 'fashion', color: '#E11D48' },
] as const;

const campaigns = [
  { eyebrow: 'SHOPORA PLUS', title: '300 ₼-dək fürsət', text: 'Seçilmiş məhsullarda xüsusi qiymətlər', value: '300 ₼', icon: 'gift-outline', offer: 'personal', accent: '#8B5CF6', shade: '#25104FA8', image: require('../assets/campaigns/shopora-plus-wide.jpg') },
  { eyebrow: 'YENİ TƏKLİF', title: 'Alış-verişinə bonus', text: 'Kartla ödə, əlavə üstünlük qazan', value: '+15%', icon: 'card-outline', offer: 'brands', accent: '#2563EB', shade: '#101C58A8', image: require('../assets/campaigns/payment-bonus-wide.jpg') },
  { eyebrow: 'SÜRƏTLİ ÇATDIRILMA', title: '30 dəqiqəyə qapında', text: 'Gündəlik ehtiyacların indi daha yaxın', value: '30 DƏQ', icon: 'rocket-outline', offer: 'shipping', accent: '#0D9488', shade: '#073F43A8', image: require('../assets/campaigns/fast-market-wide.jpg') },
  { eyebrow: 'HƏFTƏNİN FÜRSƏTİ', title: 'Sevdiklərin daha sərfəli', text: 'Seçilmiş məhsullarda 40%-dək endirim', value: '40%', icon: 'pricetag-outline', offer: 'discount', accent: '#DB2777', shade: '#591238A8', image: require('../assets/campaigns/fashion-sale-wide.jpg') },
  { eyebrow: 'YENİLƏNMƏ VAXTI', title: 'Kuponlarını indi seç', text: 'Sənə özəl kampaniyaları qaçırma', value: 'KUPON', icon: 'ticket-outline', offer: 'coupon', accent: '#F97316', shade: '#64230EA8', image: require('../assets/campaigns/coupons-wide.jpg') },
  { eyebrow: 'SHOPORA CLUB', title: 'Hər alışda daha çox qazan', text: 'Üzvlərə özəl hədiyyələr və bonuslar', value: '2X', icon: 'sparkles-outline', offer: 'popular', accent: '#7C3AED', shade: '#21105AA8', image: require('../assets/campaigns/shopora-club-wide.jpg') },
] as const;
const loopedCampaigns = [campaigns[campaigns.length - 1], ...campaigns, campaigns[0]] as const;

const productImageFallbacks: Record<Product['category'], string> = {
  electronics: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&h=900&auto=format&fit=crop&q=88',
  fashion: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&h=900&auto=format&fit=crop&q=88',
  home: 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=900&h=900&auto=format&fit=crop&q=88',
  sports: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=900&h=900&auto=format&fit=crop&q=88',
};

const cardImageUrl = (uri: string) => uri
  .replace(/([?&])w=\d+/, '$1w=420')
  .replace(/([?&])h=\d+/, '$1h=520')
  .replace(/([?&])q=\d+/, '$1q=74');

const shelfDefinitions = [
  { id: 'personal', eyebrow: 'SƏNİN ÜÇÜN', title: 'Sənə özəl məhsullar', subtitle: 'Seçimlərinə uyğun', icon: 'sparkles', color: colors.primary, background: '#F7F4FF' },
  { id: 'discover', eyebrow: 'KƏŞF ET', title: 'Kəşf etməyə davam et', subtitle: 'Bunlar da xoşuna gələ bilər', icon: 'compass', color: '#8B5CF6', background: '#FBF9FF' },
  { id: 'discounts', eyebrow: 'FÜRSƏT', title: 'Endirimdəkilər', subtitle: 'Qaçırılmayacaq qiymətlər', icon: 'pricetag', color: colors.pink, background: '#FFF5FA', discounted: true },
  { id: 'new', eyebrow: 'YENİ', title: 'Yeni gələnlər', subtitle: 'Kataloqa təzə əlavə olunanlar', icon: 'diamond', color: '#7C3AED', background: '#F8F5FF' },
  { id: 'popular', eyebrow: 'TREND', title: 'Bu həftə çox sevilənlər', subtitle: 'Shopora-da trend olanlar', icon: 'flame', color: '#F97316', background: '#FFF8F1' },
  { id: 'budget', eyebrow: 'BÜDCƏYƏ UYĞUN', title: '50 ₼-dək seçimlər', subtitle: 'Kiçik qiymət, böyük sevinc', icon: 'wallet', color: '#059669', background: '#F1FBF7', maxPrice: 50 },
  { id: 'top-rated', eyebrow: '4.7+ REYTİNQ', title: 'Müştərilərin favoritləri', subtitle: 'Yüksək qiymətləndirilən məhsullar', icon: 'star', color: '#D97706', background: '#FFFAEE', minRating: 4.7 },
  { id: 'electronics', eyebrow: 'SMART SEÇİM', title: 'Texnologiya dünyası', subtitle: 'Günün ağıllı seçimləri', icon: 'phone-portrait', color: '#0284C7', background: '#F1F9FF', category: 'electronics' },
  { id: 'fashion', eyebrow: 'YENİ STİL', title: 'Stilini tamamla', subtitle: 'Sənə yaraşan yeniliklər', icon: 'shirt', color: '#DB2777', background: '#FFF3F8', category: 'fashion' },
  { id: 'home', eyebrow: 'EV & YAŞAM', title: 'Evin üçün gözəl seçimlər', subtitle: 'Rahat və zövqlü məkanlar', icon: 'home', color: '#0D9488', background: '#F0FCFA', category: 'home' },
  { id: 'sports', eyebrow: 'AKTİV HƏYAT', title: 'Hərəkətə başla', subtitle: 'Aktiv həyat üçün seçilənlər', icon: 'fitness', color: '#16A34A', background: '#F3FBF2', category: 'sports' },
  { id: 'weekend', eyebrow: 'HƏFTƏSONU', title: 'Həftəsonu fürsətləri', subtitle: 'Seçilmiş məhsullarda xüsusi qiymət', icon: 'sunny', color: '#EA580C', background: '#FFF7ED', discounted: true },
  { id: 'gifts', eyebrow: 'HƏDİYYƏ FİKRİ', title: 'Sevdiklərini sevindir', subtitle: 'Hər zövqə uyğun seçimlər', icon: 'gift', color: '#E11D48', background: '#FFF4F6' },
  { id: 'last-chance', eyebrow: 'SON ŞANS', title: 'Bitmədən götür', subtitle: 'Ən sərfəli məhsullar burada', icon: 'time', color: '#6D28D9', background: '#F6F2FF', discounted: true },
] as const;

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedTab, setSelectedTab] = useState('all');
  const [campaignIndex, setCampaignIndex] = useState(0);
  const { addToCart, changeQuantity, cart, notifications, wishlist, toggleWishlist, showToast, language } = useShop();
  const bell = useRef(new Animated.Value(0)).current;
  const campaignList = useRef<FlatList<(typeof campaigns)[number]>>(null);
  const pageList = useRef<FlatList<any>>(null);
  const campaignIndexRef = useRef(0);
  const campaignRawIndexRef = useRef(1);
  const campaignScrollX = useRef(new Animated.Value(0)).current;
  const carouselPausedUntil = useRef(0);
  const pullReveal = useRef(new Animated.Value(0)).current;
  const pullAmount = useRef(0);
  const pullOpen = useRef(false);
  const contentTransition = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const campaignWidth = width;

  useEffect(() => { campaignScrollX.setValue(campaignWidth); }, [campaignScrollX, campaignWidth]);
  useEffect(() => { const subscription = subscribeNavigationScrollTop('/', () => pageList.current?.scrollToOffset({ offset: 0, animated: true })); return () => subscription.remove(); }, []);

  useEffect(() => {
    Animated.sequence([
      Animated.delay(500), Animated.timing(bell, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(bell, { toValue: 0, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [bell]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (Date.now() < carouselPausedUntil.current) return;
      const nextRaw = Math.min(campaignRawIndexRef.current + 1, campaigns.length + 1);
      campaignList.current?.scrollToIndex({ index: nextRaw, animated: true });
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => products.filter((item) => {
    const matchesCategory = category === 'all' || (category === 'offers' ? Boolean(item.oldPrice) : item.category === category);
    return matchesCategory && item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  }).slice(0, 18), [category, query]);
  const shelves = useMemo(() => shelfDefinitions.map((shelf, shelfIndex) => {
    let items = filtered;
    if ('category' in shelf && shelf.category) items = products.filter((item) => item.category === shelf.category);
    if ('discounted' in shelf && shelf.discounted) items = products.filter((item) => Boolean(item.oldPrice));
    if ('maxPrice' in shelf && shelf.maxPrice) items = products.filter((item) => item.price <= shelf.maxPrice);
    if ('minRating' in shelf && shelf.minRating) items = products.filter((item) => item.rating >= shelf.minRating);
    const offset = (shelfIndex * 7) % Math.max(1, items.length);
    return { ...shelf, products: [...items.slice(offset), ...items.slice(0, offset)].slice(0, 12) };
  }).filter((shelf) => shelf.products.length > 0), [filtered]);
  useEffect(() => {
    const giftShelf = shelves.find((shelf) => shelf.id === 'gifts');
    giftShelf?.products.slice(0, 6).forEach((item) => Image.prefetch(cardImageUrl(item.image)).catch(() => undefined));
  }, [shelves]);
  const unreadNotifications = notifications.filter((item) => !item.read).length;

  const changeCategory = (tabId: string, filter: string) => {
    Animated.timing(contentTransition, { toValue: 0, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
      setSelectedTab(tabId);
      setCategory(filter);
      contentTransition.setValue(0);
      Animated.spring(contentTransition, { toValue: 1, damping: 18, stiffness: 190, mass: .8, useNativeDriver: true }).start();
    });
  };

  const updateCampaignIndex = (offset: number) => {
    campaignScrollX.setValue(offset);
    const raw = Math.max(0, Math.min(campaigns.length + 1, Math.round(offset / campaignWidth)));
    campaignRawIndexRef.current = raw;
    const next = (raw - 1 + campaigns.length) % campaigns.length;
    if (next === campaignIndexRef.current) return;
    campaignIndexRef.current = next;
    setCampaignIndex(next);
  };

  const finishCampaignScroll = (offset: number) => {
    updateCampaignIndex(offset);
    const raw = campaignRawIndexRef.current;
    if (raw !== 0 && raw !== campaigns.length + 1) return;
    const target = raw === 0 ? campaigns.length : 1;
    const actual = raw === 0 ? campaigns.length - 1 : 0;
    requestAnimationFrame(() => {
      campaignList.current?.scrollToOffset({ offset: target * campaignWidth, animated: false });
      campaignRawIndexRef.current = target;
      campaignIndexRef.current = actual;
      campaignScrollX.setValue(target * campaignWidth);
      setCampaignIndex(actual);
    });
  };

  const handlePagePull = (offset: number) => {
    if (offset < 0 && !pullOpen.current) {
      const progress = Math.min(1, -offset / 46);
      pullAmount.current = progress;
      pullReveal.setValue(progress);
    } else if (offset > 80 && pullOpen.current) {
      pullOpen.current = false;
      Animated.timing(pullReveal, { toValue: 0, duration: 140, useNativeDriver: false }).start();
    }
  };

  const finishPagePull = (offset: number) => {
    if (offset >= 0 || pullOpen.current) return;
    pullOpen.current = pullAmount.current > 0;
    Animated.timing(pullReveal, { toValue: pullOpen.current ? 1 : 0, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={styles.topBar}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={translate(language, 'openSections')} style={styles.iconButton} onPress={() => router.push('/menu')}><Ionicons name="menu" size={27} color={colors.text} /></TouchableOpacity>
      <TouchableOpacity style={styles.search} activeOpacity={0.82} onPress={() => router.push('/search')}><Ionicons name="search" size={22} color={colors.primary} /><Text numberOfLines={1} style={styles.searchPlaceholder}>{translate(language, 'catalogSearch')}</Text><TouchableOpacity accessibilityLabel={translate(language, 'cameraSearch')} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }} onPress={(event) => { event.stopPropagation(); openProductCamera(showToast); }}><Ionicons name="camera-outline" size={22} color={colors.text} /></TouchableOpacity></TouchableOpacity>
      <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/account/messages')}><Ionicons name="mail-outline" size={25} color={colors.text} /></TouchableOpacity>
      <Animated.View style={{ transform: [{ rotate: bell.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-12deg', '0deg', '12deg'] }) }] }}><TouchableOpacity style={styles.iconButton} onPress={() => router.push('/account/notifications')}><Ionicons name="notifications-outline" size={26} color={colors.text} />{unreadNotifications > 0 && <View style={styles.notificationBadge}><Text style={styles.notificationBadgeText}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</Text></View>}</TouchableOpacity></Animated.View>
    </View>
    <FlatList ref={pageList} data={shelves} keyExtractor={(item) => item.id} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.list, { paddingBottom: 92 + insets.bottom }]} scrollIndicatorInsets={{ bottom: 76 + insets.bottom }} bounces alwaysBounceVertical overScrollMode="always" onScroll={(event) => { const y = event.nativeEvent.contentOffset.y; handlePagePull(y); reportNavigationScroll(y); }} onScrollEndDrag={(event) => finishPagePull(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16} initialNumToRender={3} maxToRenderPerBatch={2} updateCellsBatchingPeriod={24} windowSize={4} removeClippedSubviews={Platform.OS === "android"} renderItem={({ item, index }) => <Animated.View style={{ opacity: contentTransition, transform: [{ translateY: contentTransition.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}><ProductShelf shelf={item} shelfIndex={index} cart={cart} wishlist={wishlist} onToggleWishlist={toggleWishlist} onAdd={addToCart} onChangeQuantity={changeQuantity} /></Animated.View>}
      ListHeaderComponent={<View>
        <Animated.View style={[styles.pullTabs, { height: pullReveal.interpolate({ inputRange: [0, 1], outputRange: [0, 64] }), opacity: pullReveal }]}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{categoryTabs.map((tab) => <CategoryTab key={tab.id} tab={tab} active={selectedTab === tab.id} onPress={() => changeCategory(tab.id, tab.filter)} />)}</ScrollView></Animated.View>
        <FlatList ref={campaignList} style={styles.campaignList} data={loopedCampaigns} initialScrollIndex={1} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(item, index) => `${item.title}-${index}`} snapToInterval={campaignWidth} decelerationRate="fast" disableIntervalMomentum getItemLayout={(_, index) => ({ length: campaignWidth, offset: campaignWidth * index, index })} onScrollBeginDrag={() => { carouselPausedUntil.current = Date.now() + 7000; }} onScroll={(event) => updateCampaignIndex(event.nativeEvent.contentOffset.x)} onMomentumScrollEnd={(event) => finishCampaignScroll(event.nativeEvent.contentOffset.x)} scrollEventThrottle={16} initialNumToRender={3} maxToRenderPerBatch={2} updateCellsBatchingPeriod={24} windowSize={4} removeClippedSubviews={Platform.OS === "android"} renderItem={({ item, index }) => { const actualIndex = (index - 1 + campaigns.length) % campaigns.length; return <CampaignSlide item={item} index={actualIndex} width={campaignWidth} active={campaignIndex === actualIndex} onPress={() => router.push({ pathname: '/special-categories', params: { offer: item.offer } })} />; }} />
        <View style={styles.dots}>{campaigns.map((_, index) => <CarouselDot key={index} index={index} scrollX={campaignScrollX} width={campaignWidth} />)}</View>
      </View>}
      ListEmptyComponent={<View style={styles.empty}><Ionicons name="search-outline" size={42} color={colors.primary} /><Text style={styles.emptyTitle}>Məhsul tapılmadı</Text><Text style={styles.emptyText}>Axtarışı və ya kateqoriyanı dəyişməyə çalış.</Text></View>}
    />
    <BottomNavigation />
  </SafeAreaView>;
}

function CategoryTab({ tab, active, onPress }: { tab: (typeof categoryTabs)[number]; active: boolean; onPress: () => void }) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: active ? 1 : 0, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [active, progress]);
  return <Animated.View style={[styles.tab, { backgroundColor: progress.interpolate({ inputRange: [0, 1], outputRange: [colors.white, tab.color] }), borderColor: progress.interpolate({ inputRange: [0, 1], outputRange: [`${tab.color}55`, tab.color] }), shadowColor: tab.color, shadowOpacity: active ? .3 : .08, shadowRadius: active ? 9 : 3, elevation: active ? 5 : 1, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [.98, 1.055] }) }] }]}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={.76} onPress={onPress} style={styles.tabTouch}><Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.name}</Text></TouchableOpacity>
  </Animated.View>;
}

function ProductShelf({ shelf, shelfIndex, cart, wishlist, onToggleWishlist, onAdd, onChangeQuantity }: { shelf: (typeof shelfDefinitions)[number] & { products: Product[] }; shelfIndex: number; cart: CartItem[]; wishlist: string[]; onToggleWishlist: (id: string) => void; onAdd: (product: Product) => void; onChangeQuantity: (id: string, delta: number) => void }) {
  return <View style={[styles.shelf, { backgroundColor: shelf.background }]}>
    <View pointerEvents="none" style={[styles.shelfGlow, { backgroundColor: `${shelf.color}10` }]} />
    <View style={styles.shelfHeader}>
      <View style={styles.shelfTitleWrap}><View style={[styles.shelfIcon, { backgroundColor: `${shelf.color}18`, borderColor: `${shelf.color}2A` }]}><Ionicons name={shelf.icon} size={18} color={shelf.color} /></View><View style={styles.shelfCopy}><Text style={[styles.shelfEyebrow, { color: shelf.color }]}>{shelf.eyebrow}</Text><Text style={styles.shelfTitle}>{shelf.title}</Text><Text style={styles.shelfSubtitle}>{shelf.subtitle}</Text></View></View>
      <TouchableOpacity style={styles.seeAll} activeOpacity={.72} onPress={() => router.push({ pathname: '/category-results', params: { section: shelf.title, category: 'category' in shelf ? shelf.category : '', discounted: 'discounted' in shelf && shelf.discounted ? '1' : '', maxPrice: 'maxPrice' in shelf ? String(shelf.maxPrice) : '', minRating: 'minRating' in shelf ? String(shelf.minRating) : '' } })}><Text style={[styles.seeAllText, { color: shelf.color }]}>Hamısı</Text><Ionicons name="chevron-forward" size={16} color={shelf.color} /></TouchableOpacity>
    </View>
    <FlatList horizontal data={shelf.products} keyExtractor={(item) => `${shelf.id}-${item.id}`} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRail} initialNumToRender={3} maxToRenderPerBatch={3} updateCellsBatchingPeriod={20} windowSize={3} removeClippedSubviews={Platform.OS === "android"} getItemLayout={(_, itemIndex) => ({ length: 170, offset: 170 * itemIndex, index: itemIndex })} snapToInterval={170} decelerationRate="fast" renderItem={({ item, index }) => <ShelfProductCard product={item} index={index + shelfIndex} quantity={cart.find((cartItem) => cartItem.id === item.id)?.quantity ?? 0} liked={wishlist.includes(item.id)} color={shelf.color} onToggleWishlist={() => onToggleWishlist(item.id)} onAdd={() => onAdd(item)} onChangeQuantity={(delta) => onChangeQuantity(item.id, delta)} />} />
  </View>;
}

const ShelfProductCard = memo(function ShelfProductCard({ product, index, quantity, liked, color, onToggleWishlist, onAdd, onChangeQuantity }: { product: Product; index: number; quantity: number; liked: boolean; color: string; onToggleWishlist: () => void; onAdd: () => void; onChangeQuantity: (delta: number) => void }) {
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const heart = useRef(new Animated.Value(1)).current;
  const addPulse = useRef(new Animated.Value(1)).current;
  const [imageUri, setImageUri] = useState(() => cardImageUrl(product.image));
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 150, delay: Math.min(index, 3) * 12, useNativeDriver: true }).start(); }, [appear, index]);
  useEffect(() => { setImageUri(cardImageUrl(product.image)); }, [product.image]);
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const animatePress = (toValue: number) => Animated.spring(press, { toValue, damping: 15, stiffness: 320, mass: .45, useNativeDriver: true }).start();
  const handleFavorite = () => {
    heart.setValue(.72);
    Animated.sequence([Animated.spring(heart, { toValue: 1.32, damping: 10, stiffness: 560, useNativeDriver: true }), Animated.spring(heart, { toValue: 1, damping: 13, stiffness: 500, useNativeDriver: true })]).start();
    onToggleWishlist();
  };
  const handleAdd = () => {
    addPulse.setValue(.78);
    Animated.spring(addPulse, { toValue: 1, damping: 12, stiffness: 620, useNativeDriver: true }).start();
    if (quantity === 0) onAdd(); else onChangeQuantity(1);
  };
  const handleMinus = () => {
    addPulse.setValue(.82);
    Animated.spring(addPulse, { toValue: 1, damping: 12, stiffness: 620, useNativeDriver: true }).start();
    LayoutAnimation.configureNext({ duration: 95, update: { type: LayoutAnimation.Types.easeInEaseOut }, delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity } });
    onChangeQuantity(-1);
  };
  return <Animated.View style={[styles.shelfCardOuter, { opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: press }] }]}><TouchableOpacity activeOpacity={.94} style={styles.shelfCard} onPress={() => router.push(`/product/${product.id}`)} onPressIn={() => animatePress(.965)} onPressOut={() => animatePress(1)}>
    <View style={styles.shelfImageWrap}><Image source={{ uri: imageUri }} style={styles.shelfImage} resizeMode="cover" fadeDuration={40} onError={() => { const fallback = cardImageUrl(productImageFallbacks[product.category]); if (imageUri !== fallback) setImageUri(fallback); }} />
      {discount > 0 && <View style={[styles.discountBadge, { backgroundColor: color }]}><Text style={styles.discountBadgeText}>-{discount}%</Text></View>}
      <TouchableOpacity style={styles.favoriteButton} activeOpacity={1} onPress={(event) => { event.stopPropagation(); handleFavorite(); }}><Animated.View style={{ transform: [{ scale: heart }] }}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? colors.pink : colors.text} /></Animated.View>{liked && <View style={styles.heartSpark} />}</TouchableOpacity>
      <View style={[styles.cardRibbon, { backgroundColor: `${color}E8` }]}><Ionicons name="flash" size={11} color={colors.white} /><Text style={styles.cardRibbonText}>{product.oldPrice ? 'SƏRFƏLİ QİYMƏT' : 'SEÇİLƏN MƏHSUL'}</Text></View>
    </View>
    <View style={styles.shelfCardBody}><Text numberOfLines={2} style={styles.shelfProductName}>{product.name}</Text><View style={styles.shelfRating}><Ionicons name="star" size={13} color={colors.warning} /><Text style={styles.shelfRatingText}>{product.rating}</Text><Text style={styles.shelfReview}>({product.reviews})</Text></View>
      <View style={styles.shelfPriceRow}><View style={styles.priceBlock}><Text style={[styles.shelfPrice, { color }]}>₼{product.price.toFixed(2)}</Text>{product.oldPrice && <Text style={styles.shelfOldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}</View>{quantity > 0 ? <Animated.View style={[styles.quantityControl, { borderColor: `${color}38`, transform: [{ translateY: addPulse.interpolate({ inputRange: [.78, 1], outputRange: [22, 0], extrapolate: 'clamp' }) }, { scale: addPulse }] }]}><TouchableOpacity activeOpacity={.65} style={[styles.quantityButton, { backgroundColor: quantity === 1 ? '#FFF0F2' : `${color}12` }]} onPress={(event) => { event.stopPropagation(); handleMinus(); }}><Ionicons name={quantity === 1 ? 'trash-outline' : 'remove'} size={quantity === 1 ? 14 : 17} color={quantity === 1 ? colors.danger : color} /></TouchableOpacity><View style={styles.quantityValue}><Text style={[styles.quantityText, { color }]}>{quantity}</Text></View><TouchableOpacity activeOpacity={.7} style={[styles.quantityButton, styles.quantityPlus, { backgroundColor: color }]} onPress={(event) => { event.stopPropagation(); handleAdd(); }}><Ionicons name="add" size={17} color={colors.white} /></TouchableOpacity></Animated.View> : <Animated.View style={[styles.quickAddSlot, { transform: [{ scale: addPulse }] }]}><TouchableOpacity style={[styles.quickAdd, { backgroundColor: color }]} onPress={(event) => { event.stopPropagation(); handleAdd(); }}><Ionicons name="add" size={20} color={colors.white} /></TouchableOpacity></Animated.View>}</View>
    </View>
  </TouchableOpacity></Animated.View>;
}, (previous, next) => previous.product.id === next.product.id && previous.product.image === next.product.image && previous.quantity === next.quantity && previous.liked === next.liked && previous.color === next.color);

function CampaignSlide({ item, index, width, active, onPress }: { item: (typeof campaigns)[number]; index: number; width: number; active: boolean; onPress: () => void }) {
  const reveal = useRef(new Animated.Value(active ? 1 : 0)).current;
  const counter = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    reveal.stopAnimation();
    counter.stopAnimation();
    if (!active) {
      Animated.timing(reveal, { toValue: 0, duration: 150, useNativeDriver: true }).start();
      counter.setValue(0);
      return;
    }
    reveal.setValue(.25);
    counter.setValue(0);
    Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: 330, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(counter, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.delay(950),
        Animated.timing(counter, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, [active, counter, reveal]);

  useEffect(() => {
    if (!active) { float.stopAnimation(); float.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1150, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1150, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [active, float]);

  return <View style={{ width }}><TouchableOpacity activeOpacity={0.9} style={[styles.banner, index % 2 === 1 && styles.bannerAlt]} onPress={onPress}>
    <Image source={item.image} resizeMode="cover" style={styles.bannerBackground} />
    <View pointerEvents="none" style={[styles.bannerShade, { backgroundColor: item.shade }]} />
    <View pointerEvents="none" style={[styles.bannerFrame, { borderColor: `${item.accent}88` }]} />
    <Animated.View style={[styles.bannerCopy, { opacity: reveal, transform: [{ translateX: reveal.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }, { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5] }) }] }]}><View style={[styles.bannerPill, { backgroundColor: `${item.accent}E8` }]}><Text style={styles.bannerPillText}>{item.eyebrow}</Text></View><Text style={styles.bannerTitle}>{item.title}</Text><Text style={styles.bannerText}>{item.text}</Text></Animated.View>
    <Animated.View style={[styles.bannerBubble, { backgroundColor: `${item.accent}E8`, shadowColor: item.accent, opacity: reveal, transform: [{ translateX: reveal.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }, { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }, { rotate: reveal.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '7deg'] }) }, { scale: reveal.interpolate({ inputRange: [0, 1], outputRange: [.78, 1] }) }] }]}><Ionicons name={item.icon} size={22} color={colors.white} /><Text style={styles.bannerValue}>{item.value}</Text></Animated.View>
    <Animated.View style={[styles.bannerCounter, { opacity: counter, transform: [{ translateY: counter.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }] }]}><Text style={styles.bannerCounterText}>{index + 1}/{campaigns.length}</Text></Animated.View>
  </TouchableOpacity></View>;
}

function CarouselDot({ index, scrollX, width }: { index: number; scrollX: Animated.Value; width: number }) {
  const last = campaigns.length - 1;
  const inputRange = index === 0 ? [0, width, width * 2, width * campaigns.length, width * (campaigns.length + 1)] : index === last ? [0, width, width * last, width * campaigns.length, width * (campaigns.length + 1)] : [width * index, width * (index + 1), width * (index + 2)];
  const widthOutput = index === 0 ? [5, 16, 5, 5, 16] : index === last ? [16, 5, 5, 16, 5] : [5, 16, 5];
  const opacityOutput = index === 0 ? [.62, 1, .62, .62, 1] : index === last ? [1, .62, .62, 1, .62] : [.62, 1, .62];
  const colorOutput = index === 0 ? ['#C9C1E8', colors.primary, '#C9C1E8', '#C9C1E8', colors.primary] : index === last ? [colors.primary, '#C9C1E8', '#C9C1E8', colors.primary, '#C9C1E8'] : ['#C9C1E8', colors.primary, '#C9C1E8'];
  return <Animated.View style={[styles.dot, { width: scrollX.interpolate({ inputRange, outputRange: widthOutput, extrapolate: 'clamp' }), backgroundColor: scrollX.interpolate({ inputRange, outputRange: colorOutput, extrapolate: 'clamp' }), opacity: scrollX.interpolate({ inputRange, outputRange: opacityOutput, extrapolate: 'clamp' }) }]} />;
}

function MarketplaceCard({ product, index, onAdd }: { product: Product; index: number; onAdd: () => void }) {
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(appear, { toValue: 1, duration: 430, delay: Math.min(index, 6) * 65, useNativeDriver: true }).start(); }, [appear, index]);
  const sold = product.reviews > 999 ? `${(product.reviews / 1000).toFixed(1)}B+` : `${product.reviews}+`;
  return <Animated.View style={{ opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}><TouchableOpacity activeOpacity={0.9} style={styles.productCard} onPress={() => router.push(`/product/${product.id}`)}>
    <View style={styles.productImageWrap}><Image source={{ uri: product.image }} style={styles.productImage} resizeMode="cover" /><View style={styles.bestBadge}><Text style={styles.bestBadgeText}>{product.oldPrice ? 'ƏN ÇOX SATAN' : 'SEÇİLƏN'}</Text></View>{product.oldPrice && <View style={styles.priceDrop}><Ionicons name="trending-down" size={12} color={colors.white} /><Text style={styles.priceDropText}>Qiymət düşdü</Text></View>}</View>
    <View style={styles.productInfo}><View style={styles.productTop}><View style={{ flex: 1 }}><Text numberOfLines={1} style={styles.productName}>{product.name}</Text><Text numberOfLines={2} style={styles.productSub}>Yüksək keyfiyyət · sürətli çatdırılma</Text></View><Ionicons name="ellipsis-vertical" size={21} color={colors.muted} /></View>
      <View style={styles.salesRow}><Text style={styles.rocket}>🚀</Text><Text style={styles.salesText}>3 gündə <Text style={styles.salesStrong}>{sold} məhsul</Text> satıldı!</Text></View>
      <View style={styles.ratingRow}><Text style={styles.rating}>{product.rating}</Text>{[0,1,2,3].map((star) => <Ionicons key={star} name="star" size={15} color={colors.warning} />)}<Ionicons name="star-half" size={15} color={colors.warning} /><Text style={styles.review}>({product.reviews})</Text></View>
      <View style={styles.shipping}><Ionicons name="cube-outline" size={16} color={colors.muted} /><Text style={styles.shippingText}>Çatdırılma pulsuz</Text></View>
      <View style={styles.cardBottom}><View><Text style={styles.price}>₼{product.price.toFixed(2)}</Text>{product.oldPrice && <Text style={styles.oldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}</View><TouchableOpacity style={styles.addButton} activeOpacity={0.75} onPress={(e) => { e.stopPropagation(); onAdd(); }}><Ionicons name="bag-add-outline" size={18} color={colors.white} /><Text style={styles.addText}>Səbətə əlavə et</Text></TouchableOpacity></View>
    </View>
  </TouchableOpacity></Animated.View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, topBar: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 6, paddingVertical: 8, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border }, iconButton: { width: 38, height: 45, alignItems: 'center', justifyContent: 'center' }, notificationBadge: { position: 'absolute', minWidth: 18, height: 18, borderRadius: 9, right: -1, top: 1, paddingHorizontal: 3, backgroundColor: colors.pink, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' }, notificationBadgeText: { color: colors.white, fontSize: 7, fontWeight: '900' }, search: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F2F0F8' }, searchPlaceholder: { flex: 1, color: '#9692A5', fontSize: 13 },
  list: { paddingBottom: 12 }, pullTabs: { overflow: 'hidden', backgroundColor: colors.white }, tabs: { height: 64, alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 10, backgroundColor: colors.white }, tab: { height: 40, borderRadius: 21, justifyContent: 'center', borderWidth: 1, backgroundColor: colors.white, shadowOffset: { width: 0, height: 4 } }, tabTouch: { height: 40, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, tabText: { color: colors.text, fontWeight: '700', fontSize: 13 }, tabTextActive: { color: colors.white, fontWeight: '900' },
  heartSpark: { position: 'absolute', right: 5, top: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFB4D8', borderWidth: 1, borderColor: colors.white }, priceBlock: { flexShrink: 1, paddingRight: 5 }, quantityControl: { position: 'absolute', right: 0, bottom: 0, width: 38, height: 100, borderRadius: 15, borderWidth: 1, backgroundColor: colors.white, padding: 3, flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', shadowColor: '#2B185B', shadowOpacity: .08, shadowRadius: 5, elevation: 2 }, quantityButton: { width: 30, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, quantityPlus: { shadowColor: '#2B185B', shadowOpacity: .18, shadowRadius: 4, elevation: 2 }, quantityValue: { width: 30, height: 25, alignItems: 'center', justifyContent: 'center' }, quantityText: { textAlign: 'center', fontSize: 12, fontWeight: '900' },
  shelf: { position: 'relative', overflow: 'hidden', paddingTop: 17, paddingBottom: 13, borderTopWidth: 1, borderTopColor: '#FFFFFFCC' }, shelfGlow: { position: 'absolute', width: 150, height: 150, borderRadius: 75, right: -58, top: -76 }, shelfHeader: { minHeight: 60, paddingHorizontal: 13, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, shelfTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }, shelfCopy: { flex: 1 }, shelfIcon: { width: 43, height: 43, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center', shadowColor: '#4C2882', shadowOpacity: .06, shadowRadius: 6, elevation: 1 }, shelfEyebrow: { fontSize: 7, fontWeight: '900', letterSpacing: 1.25, marginBottom: 2 }, shelfTitle: { color: colors.text, fontSize: 17, lineHeight: 20, fontWeight: '900' }, shelfSubtitle: { color: colors.muted, fontSize: 9, marginTop: 3 }, seeAll: { flexDirection: 'row', alignItems: 'center', marginLeft: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12, backgroundColor: '#FFFFFFB8', borderWidth: 1, borderColor: '#FFFFFF' }, seeAllText: { fontSize: 10, fontWeight: '900' }, productRail: { paddingHorizontal: 11, paddingBottom: 7, gap: 11 }, shelfCardOuter: { width: 160 }, shelfCard: { flex: 1, minHeight: 304, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.white, borderWidth: 1, borderColor: '#E9E4F4', shadowColor: '#352273', shadowOpacity: .11, shadowRadius: 11, shadowOffset: { width: 0, height: 6 }, elevation: 4 }, shelfImageWrap: { height: 188, backgroundColor: '#F0EEFA' }, shelfImage: { width: '100%', height: '100%' }, favoriteButton: { position: 'absolute', right: 8, top: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFFF2', borderWidth: 1, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: .12, shadowRadius: 5, elevation: 2 }, discountBadge: { position: 'absolute', left: 8, top: 8, minWidth: 39, height: 25, borderRadius: 9, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: .12, shadowRadius: 4, elevation: 2 }, discountBadgeText: { color: colors.white, fontSize: 9, fontWeight: '900' }, cardRibbon: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 25, flexDirection: 'row', gap: 3, alignItems: 'center', justifyContent: 'center' }, cardRibbonText: { color: colors.white, fontSize: 8, fontWeight: '900', letterSpacing: .2 }, shelfCardBody: { flex: 1, padding: 11 }, shelfProductName: { minHeight: 34, color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: '800' }, shelfRating: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 }, shelfRatingText: { color: colors.text, fontSize: 10, fontWeight: '800' }, shelfReview: { color: colors.muted, fontSize: 9 }, shelfPriceRow: { position: 'relative', minHeight: 38, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 5 }, shelfPrice: { fontSize: 15, fontWeight: '900' }, shelfOldPrice: { color: colors.muted, fontSize: 9, textDecorationLine: 'line-through', marginTop: 1 }, quickAddSlot: { marginLeft: 'auto' }, quickAdd: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#39206B', shadowOpacity: .18, shadowRadius: 5, elevation: 3 },
  shortcuts: { gap: 12, paddingHorizontal: 8, paddingTop: 14, paddingBottom: 16 }, shortcut: { width: 76, alignItems: 'center' }, shortcutIcon: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 }, shortcutBadge: { position: 'absolute', bottom: -5, paddingHorizontal: 7, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, shortcutBadgeText: { color: colors.white, fontSize: 8, fontWeight: '900' }, shortcutText: { fontSize: 10, fontWeight: '700', color: colors.text, marginTop: 10, width: 82, textAlign: 'center' },
  campaigns: {}, campaignList: { marginTop: 8 }, banner: { marginHorizontal: 8, height: 154, borderRadius: 21, backgroundColor: colors.secondary, borderWidth: 0, overflow: 'hidden', shadowColor: '#23144F', shadowOpacity: .2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 }, bannerAlt: { backgroundColor: '#E9E2FF' }, bannerBackground: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }, bannerShade: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '70%', borderTopRightRadius: 86, borderBottomRightRadius: 86 }, bannerFrame: { position: 'absolute', left: 4, right: 4, top: 4, bottom: 4, borderRadius: 17, borderWidth: 1 }, bannerCopy: { position: 'absolute', zIndex: 2, left: 17, top: 15, bottom: 15, width: '68%', paddingRight: 10, justifyContent: 'center' }, bannerPill: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderColor: '#FFFFFF55' }, bannerPillText: { color: colors.white, fontSize: 8, fontWeight: '900', letterSpacing: .75 }, bannerTitle: { fontSize: 18, lineHeight: 21, fontWeight: '900', color: colors.white, marginTop: 9, textShadowColor: '#00000077', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } }, bannerText: { fontSize: 10, lineHeight: 14, color: '#FFFFFFEE', marginTop: 4, textShadowColor: '#00000077', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } }, bannerBubble: { position: 'absolute', zIndex: 3, right: 16, top: 16, width: 62, height: 62, borderRadius: 21, borderWidth: 1, borderColor: '#FFFFFF66', alignItems: 'center', justifyContent: 'center', shadowOpacity: .4, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 6 }, bannerValue: { color: colors.white, fontSize: 13, fontWeight: '900', marginTop: 2 }, bannerCounter: { position: 'absolute', zIndex: 4, right: 10, bottom: 9, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 9, backgroundColor: '#171329CC' }, bannerCounterText: { color: colors.white, fontSize: 8, fontWeight: '900' }, dots: { height: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }, dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#C9C1E8' }, dotActive: { width: 16, backgroundColor: colors.primary },
  sectionRow: { marginTop: 6, marginBottom: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, kicker: { color: colors.primary, fontSize: 8, fontWeight: '900', letterSpacing: 1.4, marginBottom: 4 }, heading: { color: colors.text, fontSize: 18, fontWeight: '900' }, countPill: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, count: { color: colors.primary, fontSize: 9, fontWeight: '800' },
  productCard: { marginHorizontal: 8, marginBottom: 10, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', minHeight: 205, shadowColor: '#352273', shadowOpacity: .08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 }, productImageWrap: { width: '38%', minHeight: 205, backgroundColor: '#F2F0F8' }, productImage: { width: '100%', height: '100%' }, bestBadge: { position: 'absolute', left: 7, top: 8, backgroundColor: colors.primary, borderRadius: 9, paddingHorizontal: 6, paddingVertical: 5 }, bestBadgeText: { color: colors.white, fontSize: 7, fontWeight: '900' }, priceDrop: { position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 29, backgroundColor: colors.pink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }, priceDropText: { color: colors.white, fontWeight: '900', fontSize: 9 },
  productInfo: { flex: 1, padding: 12 }, productTop: { flexDirection: 'row' }, productName: { fontSize: 14, color: colors.text, fontWeight: '900' }, productSub: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 3 }, salesRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, rocket: { fontSize: 13 }, salesText: { color: colors.text, fontSize: 9, fontWeight: '600' }, salesStrong: { color: colors.primary, fontWeight: '900' }, ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 7 }, rating: { fontSize: 10, color: colors.muted, marginRight: 2 }, review: { fontSize: 9, color: colors.muted, marginLeft: 3 }, shipping: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }, shippingText: { color: colors.muted, fontSize: 9, fontWeight: '700' }, cardBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto' }, price: { color: colors.primary, fontSize: 17, fontWeight: '900' }, oldPrice: { color: colors.muted, fontSize: 9, textDecorationLine: 'line-through' }, addButton: { minHeight: 38, borderRadius: 12, backgroundColor: colors.primary, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }, addText: { color: colors.white, fontSize: 9, fontWeight: '900' }, empty: { alignItems: 'center', paddingVertical: 70 }, emptyTitle: { fontSize: 17, color: colors.text, fontWeight: '900', marginTop: 12 }, emptyText: { color: colors.muted, fontSize: 11, marginTop: 5 },
});
