import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { findProduct } from '@/data/products';
import { translate } from '@/constants/i18n';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const { addToCart, wishlist, toggleWishlist, language } = useShop();
  const [selectedColor, setSelectedColor] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const galleryRef = useRef<FlatList<string>>(null);
  const { width } = useWindowDimensions();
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
  if (!product) return <SafeAreaView style={styles.center}><Text>{translate(language,'productNotFound')}</Text><TouchableOpacity onPress={() => router.back()}><Text style={styles.link}>{translate(language,'back')}</Text></TouchableOpacity></SafeAreaView>;
  const liked = wishlist.includes(product.id);
  const activeVariant = product.variants?.[selectedColor];
  const gallery = activeVariant?.images?.length ? activeVariant.images : product.images?.length ? product.images : [product.image];
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const selectImage = (index: number) => {
    const safeIndex = Math.min(index, gallery.length - 1);
    setActiveImage(safeIndex);
    galleryRef.current?.scrollToIndex({ index: safeIndex, animated: true });
  };
  const finishSwipe = (event: NativeSyntheticEvent<NativeScrollEvent>) => setActiveImage(Math.round(event.nativeEvent.contentOffset.x / width));
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imageWrap}>
          <FlatList key={`gallery-${selectedColor}`} ref={galleryRef} data={gallery} keyExtractor={(item, index) => `${item}-${index}`} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={finishSwipe} getItemLayout={(_, index) => ({ length: width, offset: width * index, index })} renderItem={({ item }) => <View style={[styles.slide, { width }]}><Image source={{ uri: item }} fadeDuration={0} resizeMode="cover" style={styles.image} /></View>} />
          <TouchableOpacity style={[styles.topButton, styles.back]} onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
          <TouchableOpacity style={[styles.topButton, styles.like]} onPress={() => toggleWishlist(product.id)}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={22} color={liked ? colors.primary : colors.text} /></TouchableOpacity>
          {discount > 0 && <View style={styles.discountBadge}><Ionicons name="flash" size={12} color={colors.white} /><Text style={styles.discountBadgeText}>-{discount}%</Text></View>}
          <View style={styles.imageCounter}><Ionicons name="images-outline" size={13} color={colors.white} /><Text style={styles.imageCounterText}>{activeImage + 1}/{gallery.length}</Text></View>
        </View>
        <View style={styles.galleryArea}><View style={styles.pagination}>{gallery.map((_, index) => <View key={index} style={[styles.pageDot, activeImage === index && styles.pageDotActive]} />)}</View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>{gallery.map((item, index) => <TouchableOpacity key={`${item}-thumb`} activeOpacity={0.75} onPress={() => selectImage(index)} style={[styles.thumbnailWrap, activeImage === index && styles.thumbnailActive]}><Image source={{ uri: item }} resizeMode="cover" style={styles.thumbnail} />{activeImage === index && <View style={styles.thumbnailCheck}><Ionicons name="checkmark" size={10} color={colors.white} /></View>}</TouchableOpacity>)}</ScrollView><Text style={styles.swipeHint}><Ionicons name="swap-horizontal" size={14} color={colors.primary} /> Şəkilləri sağa-sola sürüşdür</Text></View>
        <View style={styles.body}>
          <Text style={styles.category}>{product.category.toUpperCase()}</Text>
          <Text style={styles.name}>{product.name}</Text>
          <View style={styles.rating}><Ionicons name="star" size={17} color={colors.warning} /><Text style={styles.ratingText}>{product.rating}</Text><Text style={styles.reviews}>({product.reviews} rəy)</Text></View>
          <View style={styles.divider} />
          <Text style={styles.label}>{translate(language,'aboutProduct')}</Text><Text style={styles.description}>{product.description}</Text>
          <Text style={styles.label}>{translate(language,'colorChoice')}</Text>
          <View style={styles.colors}>{product.colors.map((color, index) => <TouchableOpacity key={`${color}-${index}`} onPress={() => { setSelectedColor(index); setActiveImage(0); }} style={[styles.colorOuter, selectedColor === index && styles.colorSelected]}><View style={[styles.color, { backgroundColor: color }]} />{selectedColor === index && <View style={styles.colorCheck}><Ionicons name="checkmark" size={10} color={color.toLowerCase() === '#ffffff' ? colors.text : colors.white} /></View>}</TouchableOpacity>)}</View>
          <Text style={styles.variantHint}>{gallery.length} şəkil · seçilmiş rəng variantı</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <View><Text style={styles.priceLabel}>{translate(language,'price')}</Text><View style={styles.footerPriceRow}><Text style={styles.price}>₼{product.price.toFixed(2)}</Text>{product.oldPrice && <Text style={styles.oldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}</View></View>
        <TouchableOpacity style={styles.cartButton} onPress={() => { addToCart(product); router.push('/cart'); }}><Ionicons name="bag-add-outline" size={21} color={colors.white} /><Text style={styles.cartText}>{translate(language,'addCart')}</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' }, link: { color: colors.primary, marginTop: 12, fontWeight: '700' },
  imageWrap: { height: 410, backgroundColor: '#EEEBFA', borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden' }, slide: { height: 410, backgroundColor: '#EEEBFA' }, image: { width: '100%', height: '100%' }, topButton: { position: 'absolute', top: 14, width: 47, height: 47, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.94)', alignItems: 'center', justifyContent: 'center', shadowColor: '#211B4F', shadowOpacity: 0.13, shadowRadius: 9, elevation: 4 }, back: { left: 18 }, like: { right: 18 }, discountBadge: { position: 'absolute', left: 18, bottom: 18, height: 31, paddingHorizontal: 10, borderRadius: 11, backgroundColor: colors.pink, flexDirection: 'row', alignItems: 'center', gap: 4 }, discountBadgeText: { color: colors.white, fontWeight: '900', fontSize: 11 }, imageCounter: { position: 'absolute', right: 18, bottom: 18, height: 31, paddingHorizontal: 10, borderRadius: 11, backgroundColor: 'rgba(23,19,41,.72)', flexDirection: 'row', alignItems: 'center', gap: 5 }, imageCounterText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  galleryArea: { paddingTop: 11 }, pagination: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginBottom: 11 }, pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D5CFE7' }, pageDotActive: { width: 22, backgroundColor: colors.primary }, thumbnails: { paddingHorizontal: 18, gap: 9 }, thumbnailWrap: { width: 66, height: 66, borderRadius: 17, padding: 3, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }, thumbnailActive: { borderWidth: 2, borderColor: colors.primary }, thumbnail: { width: '100%', height: '100%', borderRadius: 13 }, thumbnailCheck: { position: 'absolute', right: 3, bottom: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, swipeHint: { color: colors.muted, fontSize: 9, textAlign: 'center', marginTop: 9 },
  body: { padding: 22, paddingTop: 20 }, category: { color: colors.primary, fontWeight: '900', fontSize: 10, letterSpacing: 1.5, backgroundColor: colors.secondary, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 }, name: { color: colors.text, fontWeight: '900', fontSize: 29, marginTop: 11, letterSpacing: -0.7 }, rating: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 5 }, ratingText: { fontWeight: '900', color: colors.text }, reviews: { color: colors.muted, fontSize: 12 }, divider: { height: 1, backgroundColor: colors.border, marginVertical: 21 }, label: { color: colors.text, fontSize: 16, fontWeight: '900', marginBottom: 9 }, description: { color: colors.muted, fontSize: 14, lineHeight: 23, marginBottom: 23 }, colors: { flexDirection: 'row', gap: 11 }, colorOuter: { width: 45, height: 45, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, colorSelected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.secondary }, color: { width: 30, height: 30, borderRadius: 11, borderWidth: 1, borderColor: '#DDD' }, colorCheck: { position: 'absolute', alignItems: 'center', justifyContent: 'center' }, variantHint: { color: colors.muted, fontSize: 9, fontWeight: '700', marginTop: 9 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 13, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.white }, priceLabel: { fontSize: 10, color: colors.muted }, footerPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7 }, price: { fontSize: 23, fontWeight: '900', color: colors.primary, marginTop: 2 }, oldPrice: { color: colors.muted, fontSize: 11, textDecorationLine: 'line-through' }, cartButton: { height: 56, paddingHorizontal: 24, borderRadius: 18, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 9, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 }, cartText: { color: colors.white, fontWeight: '900', fontSize: 13 },
});
