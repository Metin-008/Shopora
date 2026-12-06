import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, FlatList, Image, LayoutAnimation, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Share, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LocalizedAlert as Alert } from '@/components/LocalizedAlert';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { translate } from '@/constants/i18n';
import { useShop } from '@/context/ShopContext';
import { findProduct } from '@/data/products';

const categoryNames: Record<string, string> = { electronics: 'Elektronika', fashion: 'Moda', home: 'Ev və yaşam', sports: 'İdman' };

function useFlashClock(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [active]);
  return useMemo(() => { const end = new Date(now); end.setHours(23, 59, 59, 999); const seconds = Math.max(0, Math.floor((end.getTime() - now) / 1000)); return [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map((part) => String(part).padStart(2, '0')); }, [now]);
}

function GalleryImage({ uri }: { uri: string }) {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  return <View style={styles.galleryImageWrap}>
    {loading && !failed && <View style={styles.imageLoading}><ActivityIndicator size="small" color={colors.primary} /><Text style={styles.imageLoadingText}>Şəkil hazırlanır...</Text></View>}
    {failed ? <View style={styles.imageFallback}><Ionicons name="image-outline" size={38} color={colors.muted} /><Text style={styles.imageFallbackTitle}>Şəkil yüklənmədi</Text><Text style={styles.imageFallbackText}>İnternet bağlantısını yoxlayıb yenidən cəhd et.</Text></View> : <Image source={{ uri }} resizeMode="contain" style={styles.image} fadeDuration={120} onLoadStart={() => setLoading(true)} onLoadEnd={() => setLoading(false)} onError={() => { setLoading(false); setFailed(true); }} />}
  </View>;
}

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const { addToCart, changeQuantity, cart, wishlist, toggleWishlist, language, cartCount, showToast } = useShop();
  const [selectedColor, setSelectedColor] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [savedReview, setSavedReview] = useState<{ rating: number; text: string } | null>(null);
  const { width } = useWindowDimensions();
  const clock = useFlashClock(!!product?.isFlash);
  const addPulse = useRef(new Animated.Value(1)).current;
  const buyPulse = useRef(new Animated.Value(1)).current;
  const cartPulse = useRef(new Animated.Value(1)).current;
  const heartPulse = useRef(new Animated.Value(1)).current;
  const buying = useRef(false);
  const galleryRef = useRef<FlatList<string>>(null);
  const galleryX = useRef(new Animated.Value(0)).current;
  const pageScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const reviewY = useRef(0);

  useEffect(() => {
    if (!product) return;
    Promise.all([AsyncStorage.getItem('@shopora/history-enabled'), AsyncStorage.getItem('@shopora/view-history-v2')]).then(([enabled, saved]) => {
      if (enabled === 'false') return;
      const current = saved ? JSON.parse(saved) as { productId: string; viewedAt: string; count: number }[] : [];
      const previous = current.find((item) => item.productId === product.id);
      const next = [{ productId: product.id, viewedAt: new Date().toISOString(), count: (previous?.count || 0) + 1 }, ...current.filter((item) => item.productId !== product.id)].slice(0, 50);
      return AsyncStorage.setItem('@shopora/view-history-v2', JSON.stringify(next));
    }).catch(() => undefined);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const variant = product.variants?.[selectedColor];
    const images = variant?.images?.length ? variant.images : product.images?.length ? product.images : [product.image];
    images.slice(0, 3).forEach((uri) => Image.prefetch(uri).catch(() => undefined));
  }, [product, selectedColor]);

  useEffect(() => {
    if (!product) return;
    AsyncStorage.getItem(`@shopora/product-review/${product.id}`).then((saved) => {
      if (!saved) return;
      const review = JSON.parse(saved) as { rating: number; text: string };
      setSavedReview(review); setReviewRating(review.rating); setReviewText(review.text);
    }).catch(() => undefined);
  }, [product]);

  if (!product) return <SafeAreaView style={styles.center}><Text>{translate(language, 'productNotFound')}</Text><TouchableOpacity onPress={() => router.back()}><Text style={styles.link}>{translate(language, 'back')}</Text></TouchableOpacity></SafeAreaView>;

  const liked = wishlist.includes(product.id);
  const variant = product.variants?.[selectedColor];
  const gallery = variant?.images?.length ? variant.images : product.images?.length ? product.images : [product.image];
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const quantity = cart.find((item) => item.id === product.id)?.quantity ?? 0;
  const finishSwipe = (event: NativeSyntheticEvent<NativeScrollEvent>) => setActiveImage(Math.round(event.nativeEvent.contentOffset.x / width));
  const showImage = (index: number) => {
    setActiveImage(index);
    galleryRef.current?.scrollToIndex({ index, animated: true });
  };
  const pulse = (value: Animated.Value) => { value.setValue(.9); Animated.spring(value, { toValue: 1, damping: 17, stiffness: 290, mass: .7, useNativeDriver: true }).start(); };
  const openCart = () => {
    Animated.sequence([
      Animated.timing(cartPulse, { toValue: .82, duration: 40, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(cartPulse, { toValue: 1, damping: 12, stiffness: 410, mass: .5, useNativeDriver: true }),
    ]).start();
    setTimeout(() => router.push('/cart'), 45);
  };
  const toggleFavorite = () => {
    toggleWishlist(product.id);
    heartPulse.setValue(.72);
    Animated.sequence([
      Animated.spring(heartPulse, { toValue: 1.24, damping: 9, stiffness: 440, mass: .45, useNativeDriver: true }),
      Animated.spring(heartPulse, { toValue: 1, damping: 12, stiffness: 330, mass: .5, useNativeDriver: true }),
    ]).start();
  };
  const add = () => {
    pulse(addPulse);
    LayoutAnimation.configureNext({ duration: 190, update: { type: LayoutAnimation.Types.easeInEaseOut }, create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity } });
    if (quantity) changeQuantity(product.id, 1); else addToCart(product);
    showToast(`${product.name} səbətə əlavə edildi`, 'cart');
  };
  const removeOne = () => {
    pulse(addPulse);
    LayoutAnimation.configureNext({ duration: 190, update: { type: LayoutAnimation.Types.easeInEaseOut }, delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity } });
    changeQuantity(product.id, -1);
  };
  const buyNow = () => {
    if (buying.current) return;
    buying.current = true;
    if (!quantity) addToCart(product);
    Animated.sequence([
      Animated.timing(buyPulse, { toValue: .92, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(buyPulse, { toValue: 1, damping: 15, stiffness: 240, mass: .7, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) { buying.current = false; return; }
      setTimeout(() => { buying.current = false; router.push({ pathname: '/checkout', params: { ids: product.id, discount: '0' } }); }, 110);
    });
  };
  const submitReview = () => {
    if (!reviewRating) { showToast('Rəy üçün ulduz seç'); return; }
    const review = { rating: reviewRating, text: reviewText.trim() };
    setSavedReview(review);
    AsyncStorage.setItem(`@shopora/product-review/${product.id}`, JSON.stringify(review)).catch(() => undefined);
    showToast('Dəyərləndirmən əlavə edildi');
  };

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerButton} onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color={colors.text} /></TouchableOpacity>
      <TouchableOpacity style={styles.search} onPress={() => router.push('/search')}><Ionicons name="search" size={19} color={colors.primary} /><Text numberOfLines={1} style={styles.searchText}>Marka, məhsul və ya kateqoriya axtar</Text><Ionicons name="scan-outline" size={21} color={colors.primary} /></TouchableOpacity>
      <TouchableOpacity style={styles.headerButton} activeOpacity={1} onPress={openCart}><Animated.View style={{ transform: [{ scale: cartPulse }] }}><Ionicons name="bag-handle-outline" size={24} color={colors.text} />{cartCount > 0 && <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text></View>}</Animated.View></TouchableOpacity>
      <TouchableOpacity style={styles.share} onPress={() => Share.share({ message: `${product.name} — ₼${product.price.toFixed(2)}` })}><Ionicons name="share-social-outline" size={23} color={colors.text} /></TouchableOpacity>
    </View>

    <ScrollView ref={pageScrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.hero}>
        <FlatList ref={galleryRef} data={gallery} key={`gallery-${selectedColor}`} keyExtractor={(item, index) => `${item}-${index}`} horizontal pagingEnabled decelerationRate="fast" initialNumToRender={1} maxToRenderPerBatch={2} windowSize={3} showsHorizontalScrollIndicator={false} onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: galleryX } } }], { useNativeDriver: false })} scrollEventThrottle={16} onMomentumScrollEnd={finishSwipe} getItemLayout={(_, index) => ({ length: width, offset: width * index, index })} onScrollToIndexFailed={({ index }) => galleryRef.current?.scrollToOffset({ offset: index * width, animated: true })} renderItem={({ item }) => <View style={[styles.slide, { width }]}><GalleryImage uri={item} /></View>} />
        <TouchableOpacity accessibilityLabel={liked ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et'} activeOpacity={1} style={[styles.like, liked && styles.likeActive]} onPress={toggleFavorite}><Animated.View style={{ transform: [{ scale: heartPulse }, { rotate: heartPulse.interpolate({ inputRange: [.72, 1, 1.24], outputRange: ['-10deg', '0deg', '8deg'] }) }] }}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={25} color={liked ? colors.pink : colors.text} /></Animated.View></TouchableOpacity>
        {!!discount && <View style={styles.discount}><Text style={styles.discountText}>−{discount}%</Text></View>}
        {gallery.length > 1 && <View style={styles.pagination}>{gallery.map((_, index) => {
          const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
          return <TouchableOpacity key={index} hitSlop={7} onPress={() => showImage(index)}><Animated.View style={[styles.dot, { opacity: galleryX.interpolate({ inputRange, outputRange: [.42, 1, .42], extrapolate: 'clamp' }), transform: [{ scaleX: galleryX.interpolate({ inputRange, outputRange: [1, 2.35, 1], extrapolate: 'clamp' }) }] }]} /></TouchableOpacity>;
        })}</View>}
      </View>

      {product.isFlash && <View style={styles.flash}><View style={styles.flashMark}><Ionicons name="flash" size={27} color={colors.white} /></View><View style={styles.flashCopy}><Text style={styles.flashTitle}>Flaş məhsul</Text><Text style={styles.flashSub}>Fürsət bitmədən səbətə əlavə et</Text></View><View style={styles.clock}>{clock.map((part, index) => <View key={index} style={styles.clockPart}><Text style={styles.clockText}>{part}</Text></View>)}</View></View>}

      <View style={styles.body}>
        <View style={styles.categoryRow}><Ionicons name="ribbon-outline" size={17} color={colors.primary} /><Text style={styles.category}>{categoryNames[product.category] ?? product.category}</Text><View style={styles.stock}><View style={styles.stockDot} /><Text style={styles.stockText}>Stokda var</Text></View>{product.reviews > 100 && <View style={styles.best}><Text style={styles.bestText}>Çox seçilən</Text></View>}</View>
        <Text style={styles.name}>{product.name}</Text>
        <View style={[styles.priceCard, { marginTop: 12, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: '#FAF9FC' }]}><View><View style={styles.priceLine}><Text style={[styles.detailPrice, { fontSize: 19 }]}>₼{product.price.toFixed(2)}</Text>{product.oldPrice && <Text style={[styles.detailOldPrice, { fontSize: 9 }]}>₼{product.oldPrice.toFixed(2)}</Text>}{discount > 0 && <View style={[styles.savingBadge, { paddingVertical: 3 }]}><Text style={styles.savingBadgeText}>₼{((product.oldPrice ?? product.price) - product.price).toFixed(2)} qənaət</Text></View>}</View><Text style={[styles.installment, { fontSize: 8, marginTop: 3 }]}>3 aya böl · ayda ₼{(product.price / 3).toFixed(2)}-dən</Text></View><View style={styles.securePrice}><Ionicons name="shield-checkmark" size={16} color={colors.success} /><Text style={styles.securePriceText}>Qorunan alış</Text></View></View>
        <TouchableOpacity activeOpacity={.75} onPress={() => pageScrollRef.current?.scrollTo({ y: Math.max(0, reviewY.current - 16), animated: true })} style={styles.rating}><View style={styles.ratingScore}><Text style={styles.ratingValue}>{product.rating}</Text><Ionicons name="star" size={15} color={colors.warning} /></View><Text style={styles.reviews}>{product.reviews} rəy</Text><View style={styles.ratingSpacer} /><Text style={styles.ratingLink}>Rəyləri oxu</Text><Ionicons name="chevron-forward" size={16} color={colors.primary} /></TouchableOpacity>
        <View style={styles.favoriteLine}><Ionicons name="heart" size={19} color={colors.pink} /><Text style={styles.favoriteText}>{Math.max(24, Math.round(product.reviews * 1.8))} nəfər seçilmişlərə əlavə edib</Text></View>
        <View style={styles.benefits}><View style={styles.benefit}><View style={styles.benefitIcon}><Ionicons name="car-outline" size={18} color={colors.success} /></View><View><Text style={styles.benefitTitle}>Sürətli çatdırılma</Text><Text style={styles.benefitText}>1–3 iş günü ərzində</Text></View></View><View style={styles.benefitLine} /><View style={styles.benefit}><View style={styles.benefitIcon}><Ionicons name="refresh-outline" size={18} color={colors.primary} /></View><View><Text style={styles.benefitTitle}>Asan qaytarma</Text><Text style={styles.benefitText}>14 gün ərzində pulsuz</Text></View></View></View>
        <TouchableOpacity activeOpacity={.78} onPress={() => Alert.alert('Shopora Alıcı Qoruması', 'Ödəniş məlumatların şifrələnərək qorunur. Sifariş çatmasa, zədələnmiş gəlsə və ya məhsul təsvirə uyğun olmasa, dəstək komandası qaytarılma prosesində sənə kömək edir.', [{ text: 'Başa düşdüm' }])} style={[styles.protection, { minHeight: 58, borderRadius: 15, paddingVertical: 9 }]}><View style={[styles.protectionMark, { width: 34, height: 34, borderRadius: 11 }]}><Ionicons name="lock-closed" size={16} color={colors.white} /></View><View style={styles.protectionCopy}><Text style={styles.protectionTitle}>Alıcı Qoruması</Text><Text style={styles.protectionText}>Ödəniş və qaytarılma dəstəyi haqqında ətraflı bax</Text></View><Ionicons name="chevron-forward" size={18} color={colors.primary} /></TouchableOpacity>
        <View style={styles.divider} />
        <Text style={styles.label}>{translate(language, 'colorChoice')}</Text>
        <View style={styles.colors}>{product.colors.map((color, index) => <TouchableOpacity key={`${color}-${index}`} onPress={() => { setSelectedColor(index); setActiveImage(0); galleryX.setValue(0); }} style={[styles.colorOuter, selectedColor === index && styles.colorSelected]}><View style={[styles.color, { backgroundColor: color }]} />{selectedColor === index && <Ionicons name="checkmark" size={14} color={color.toLowerCase() === '#ffffff' ? colors.text : colors.white} style={styles.colorCheck} />}</TouchableOpacity>)}</View>
        <Text style={styles.label}>Məhsul haqqında</Text><View style={styles.descriptionCard}><Text style={styles.description}>{product.description}</Text><View style={styles.descriptionMeta}><Ionicons name="shield-checkmark-outline" size={17} color={colors.success} /><Text style={styles.descriptionMetaText}>Keyfiyyəti yoxlanılıb · Orijinallıq zəmanəti</Text></View></View>
        <View onLayout={(event) => { reviewY.current = 430 + (product.isFlash ? 92 : 0) + event.nativeEvent.layout.y; }} style={styles.reviewSection}><View style={styles.reviewHead}><View><Text style={styles.reviewEyebrow}>ALICI TƏCRÜBƏSİ</Text><Text style={styles.reviewTitle}>Sən necə qiymətləndirərdin?</Text></View>{savedReview && <View style={styles.savedBadge}><Ionicons name="checkmark-circle" size={15} color={colors.success} /><Text style={styles.savedBadgeText}>Rəyin saxlanılıb</Text></View>}</View><Text style={styles.reviewHint}>Ulduz seçərək digər alıcılara qərar verməkdə kömək et.</Text><View style={styles.reviewStars}>{[1,2,3,4,5].map((star) => <TouchableOpacity key={star} activeOpacity={.7} onPress={() => setReviewRating(star)} style={[styles.reviewStar, star <= reviewRating && styles.reviewStarActive]}><Ionicons name={star <= reviewRating ? 'star' : 'star-outline'} size={28} color={star <= reviewRating ? colors.warning : '#AAA3B8'} /></TouchableOpacity>)}</View><Text style={styles.reviewRatingText}>{reviewRating ? ['','Bəyənmədim','Gözlədiyimdən zəifdir','Normaldır','Çox yaxşıdır','Möhtəşəmdir!'][reviewRating] : 'Qiymət vermək üçün ulduz seç'}</Text><TextInput value={reviewText} onChangeText={setReviewText} multiline maxLength={280} placeholder="Məhsulun keyfiyyəti, görünüşü və istifadəsi barədə yaz..." placeholderTextColor="#9B94AA" style={styles.reviewInput} /><View style={styles.reviewBottom}><Text style={styles.reviewCount}>{reviewText.length}/280 simvol</Text><TouchableOpacity activeOpacity={.82} style={[styles.reviewButton, !reviewRating && styles.reviewButtonDisabled]} onPress={submitReview}><Ionicons name="send" size={16} color={colors.white} /><Text style={styles.reviewButtonText}>{savedReview ? 'Rəyimi yenilə' : 'Rəyi paylaş'}</Text></TouchableOpacity></View></View>
      </View>
    </ScrollView>

    <View style={styles.footer}><View style={styles.priceBlock}>{product.oldPrice && <Text style={styles.oldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}<Text style={styles.price}>₼{product.price.toFixed(2)}</Text></View><Animated.View style={{ transform: [{ scale: buyPulse }] }}><TouchableOpacity style={styles.buyNow} onPress={buyNow}><Ionicons name="card-outline" size={18} color={colors.primary} /><Text style={styles.buyNowText}>İndi al</Text></TouchableOpacity></Animated.View>{quantity > 0 ? <Animated.View style={[styles.quantityControl, { opacity: addPulse, transform: [{ translateY: addPulse.interpolate({ inputRange: [.9, 1], outputRange: [8, 0], extrapolate: 'clamp' }) }, { scale: addPulse }] }]}><TouchableOpacity style={[styles.quantityButton, quantity === 1 && styles.quantityDelete]} onPress={removeOne}><Ionicons name={quantity === 1 ? 'trash-outline' : 'remove'} size={quantity === 1 ? 15 : 18} color={quantity === 1 ? colors.danger : colors.primary} /></TouchableOpacity><Text style={styles.quantityText}>{quantity}</Text><TouchableOpacity style={styles.quantityPlus} onPress={add}><Ionicons name="add" size={20} color={colors.white} /></TouchableOpacity></Animated.View> : <Animated.View style={[styles.cartButtonWrap, { transform: [{ scale: addPulse }] }]}><TouchableOpacity style={styles.cartButton} onPress={add}><Ionicons name="bag-add-outline" size={21} color={colors.white} /><Text style={styles.cartText}>{translate(language, 'addCart')}</Text><View style={styles.addCircle}><Ionicons name="add" size={16} color={colors.primary} /></View></TouchableOpacity></Animated.View>}</View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.white},center:{flex:1,alignItems:'center',justifyContent:'center'},link:{color:colors.primary,marginTop:12,fontWeight:'700'},header:{height:68,paddingHorizontal:10,flexDirection:'row',alignItems:'center',gap:7,backgroundColor:colors.white,borderBottomWidth:1,borderBottomColor:colors.border},headerButton:{width:40,height:44,alignItems:'center',justifyContent:'center'},share:{width:32,height:44,alignItems:'center',justifyContent:'center'},search:{flex:1,height:45,borderRadius:24,backgroundColor:'#F4F1FA',paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:8},searchText:{flex:1,color:colors.muted,fontSize:11},cartBadge:{position:'absolute',right:-7,top:-6,minWidth:18,height:18,borderRadius:9,backgroundColor:colors.pink,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:colors.white},cartBadgeText:{color:colors.white,fontSize:8,fontWeight:'900'},scrollContent:{paddingBottom:30},hero:{height:430,backgroundColor:'#FAF9FD'},slide:{height:430,backgroundColor:'#FAF9FD'},galleryImageWrap:{width:'100%',height:'100%'},image:{width:'100%',height:'100%'},imageLoading:{position:'absolute',left:0,right:0,top:0,bottom:0,alignItems:'center',justifyContent:'center',gap:9,backgroundColor:'#F7F5FB'},imageLoadingText:{fontSize:9,color:colors.muted,fontWeight:'700'},imageFallback:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:30,backgroundColor:'#F7F5FB'},imageFallbackTitle:{fontSize:13,color:colors.text,fontWeight:'900',marginTop:10},imageFallbackText:{fontSize:9,lineHeight:14,color:colors.muted,textAlign:'center',marginTop:4},like:{position:'absolute',right:12,top:14,width:46,height:46,borderRadius:16,backgroundColor:'rgba(255,255,255,.94)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',alignItems:'center',justifyContent:'center',shadowColor:'#241657',shadowOpacity:.14,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:6},likeActive:{backgroundColor:'#FFF0F7',borderColor:'#FFD1E5'},discount:{position:'absolute',left:17,bottom:22,borderRadius:12,paddingHorizontal:11,paddingVertical:7,backgroundColor:colors.pink},discountText:{color:colors.white,fontWeight:'900',fontSize:12},pagination:{position:'absolute',bottom:18,alignSelf:'center',flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'rgba(23,19,41,.28)',borderRadius:18,paddingHorizontal:14,paddingVertical:9},dot:{width:8,height:8,borderRadius:4,backgroundColor:colors.white},flash:{minHeight:92,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',paddingHorizontal:16},flashMark:{width:44,alignItems:'center'},flashCopy:{flex:1},flashTitle:{color:colors.white,fontSize:18,fontWeight:'900'},flashSub:{color:'rgba(255,255,255,.75)',fontSize:10,marginTop:3},clock:{flexDirection:'row',gap:4},clockPart:{minWidth:34,height:37,borderRadius:9,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},clockText:{color:colors.primary,fontSize:14,fontWeight:'900'},body:{padding:20},categoryRow:{flexDirection:'row',alignItems:'center',gap:6},category:{color:colors.muted,fontSize:11,fontWeight:'700'},stock:{flexDirection:'row',alignItems:'center',gap:4,marginLeft:5},stockDot:{width:6,height:6,borderRadius:3,backgroundColor:colors.success},stockText:{fontSize:8.5,color:colors.success,fontWeight:'900'},best:{marginLeft:'auto',borderRadius:10,backgroundColor:colors.secondary,paddingHorizontal:9,paddingVertical:6},bestText:{color:colors.primary,fontWeight:'900',fontSize:9},name:{color:'#211832',fontSize:23,fontWeight:'900',lineHeight:30,marginTop:17},priceCard:{marginTop:14,borderRadius:17,padding:13,backgroundColor:'#F8F6FC',borderWidth:1,borderColor:'#EAE4F1',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},priceLine:{flexDirection:'row',alignItems:'baseline',gap:7},detailPrice:{fontSize:23,color:colors.primary,fontWeight:'900'},detailOldPrice:{fontSize:10,color:colors.muted,textDecorationLine:'line-through'},savingBadge:{paddingHorizontal:7,paddingVertical:4,borderRadius:8,backgroundColor:'#E5F8F1'},savingBadgeText:{fontSize:7.5,color:colors.success,fontWeight:'900'},installment:{fontSize:8.5,color:colors.muted,marginTop:4},securePrice:{alignItems:'center',gap:3},securePriceText:{fontSize:7,color:colors.success,fontWeight:'900'},rating:{flexDirection:'row',alignItems:'center',marginTop:11,gap:7,paddingVertical:10,paddingHorizontal:11,borderRadius:14,backgroundColor:'#F8F6FC'},ratingScore:{flexDirection:'row',alignItems:'center',gap:4},ratingValue:{color:'#211832',fontWeight:'900',fontSize:13},reviews:{color:colors.muted,fontSize:10},ratingSpacer:{flex:1},ratingLink:{color:colors.primary,fontSize:10,fontWeight:'900'},favoriteLine:{flexDirection:'row',alignItems:'center',gap:7,marginTop:14},favoriteText:{color:'#4A4257',fontSize:11,fontWeight:'700'},benefits:{marginTop:17,minHeight:68,borderRadius:17,backgroundColor:'#F7FBFA',borderWidth:1,borderColor:'#DDF0EA',flexDirection:'row',alignItems:'center',paddingHorizontal:11},benefit:{flex:1,flexDirection:'row',alignItems:'center',gap:8},benefitIcon:{width:34,height:34,borderRadius:11,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},benefitTitle:{fontSize:9,color:'#282033',fontWeight:'900'},benefitText:{fontSize:7.5,color:colors.muted,marginTop:2},benefitLine:{width:1,height:35,backgroundColor:'#DDE8E4',marginHorizontal:8},protection:{marginTop:10,minHeight:70,borderRadius:17,backgroundColor:'#F2EEFF',borderWidth:1,borderColor:'#E1D8FF',padding:11,flexDirection:'row',alignItems:'center',gap:10},protectionMark:{width:38,height:38,borderRadius:13,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},protectionCopy:{flex:1},protectionTitle:{fontSize:10,color:colors.text,fontWeight:'900'},protectionText:{fontSize:8,lineHeight:12,color:colors.muted,marginTop:3},divider:{height:1,backgroundColor:colors.border,marginVertical:20},label:{color:'#211832',fontWeight:'900',fontSize:15,marginBottom:10,marginTop:3},descriptionCard:{borderRadius:17,backgroundColor:'#F8F6FC',padding:15,borderWidth:1,borderColor:'#ECE7F2'},description:{color:'#5E566A',fontSize:13,lineHeight:21},descriptionMeta:{marginTop:13,paddingTop:11,borderTopWidth:1,borderTopColor:'#E5DFEC',flexDirection:'row',alignItems:'center',gap:7},descriptionMetaText:{fontSize:9,color:colors.success,fontWeight:'800'},colors:{flexDirection:'row',gap:11,marginBottom:22},colorOuter:{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:colors.border},colorSelected:{borderWidth:2,borderColor:colors.primary,backgroundColor:colors.secondary},color:{width:30,height:30,borderRadius:10,borderWidth:1,borderColor:'#DDD'},colorCheck:{position:'absolute'},reviewSection:{marginTop:24,borderRadius:22,backgroundColor:colors.white,padding:16,borderWidth:1,borderColor:'#E7E1F0',shadowColor:'#2D1B54',shadowOpacity:.07,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:3},reviewHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},reviewEyebrow:{fontSize:7.5,color:colors.primary,fontWeight:'900',letterSpacing:1.2},reviewTitle:{fontSize:18,color:'#211832',fontWeight:'900',marginTop:3},reviewHint:{fontSize:10,lineHeight:15,color:colors.muted,marginTop:8},savedBadge:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:6,borderRadius:10,backgroundColor:'#E9F8F3'},savedBadgeText:{fontSize:7.5,color:colors.success,fontWeight:'900'},reviewStars:{flexDirection:'row',justifyContent:'space-between',marginTop:16},reviewStar:{width:48,height:46,borderRadius:14,backgroundColor:'#F6F3FA',alignItems:'center',justifyContent:'center'},reviewStarActive:{backgroundColor:'#FFF6DA',borderWidth:1,borderColor:'#FFE08A'},reviewRatingText:{fontSize:10,color:colors.primary,fontWeight:'900',textAlign:'center',marginTop:8},reviewInput:{minHeight:92,maxHeight:150,borderRadius:15,backgroundColor:'#F8F6FC',borderWidth:1,borderColor:'#E6E0ED',marginTop:13,paddingHorizontal:13,paddingTop:12,paddingBottom:12,color:colors.text,fontSize:12,textAlignVertical:'top'},reviewBottom:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:10},reviewCount:{fontSize:8,color:colors.muted},reviewButton:{height:42,paddingHorizontal:15,borderRadius:13,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',gap:7},reviewButtonDisabled:{opacity:.48},reviewButtonText:{fontSize:10,color:colors.white,fontWeight:'900'},footer:{minHeight:80,paddingHorizontal:14,paddingTop:10,flexDirection:'row',alignItems:'center',gap:9,borderTopWidth:1,borderTopColor:colors.border,backgroundColor:colors.white},priceBlock:{minWidth:92},price:{color:colors.primary,fontSize:19,fontWeight:'900'},oldPrice:{color:colors.muted,fontSize:10,textDecorationLine:'line-through'},buyNow:{height:55,minWidth:72,borderRadius:16,borderWidth:1.5,borderColor:colors.primary,alignItems:'center',justifyContent:'center'},buyNowText:{color:colors.primary,fontSize:9,fontWeight:'900',marginTop:2},cartButtonWrap:{flex:1},cartButton:{height:55,borderRadius:16,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},cartText:{color:colors.white,fontWeight:'900',fontSize:12},addCircle:{width:23,height:23,borderRadius:8,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},quantityControl:{flex:1,height:55,borderRadius:16,borderWidth:1.5,borderColor:`${colors.primary}38`,backgroundColor:colors.secondary,flexDirection:'row',alignItems:'center',padding:4},quantityButton:{width:43,height:45,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:colors.white},quantityDelete:{backgroundColor:'#FFF0F2'},quantityText:{flex:1,textAlign:'center',color:colors.primary,fontSize:15,fontWeight:'900'},quantityPlus:{width:43,height:45,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:colors.primary},
});
