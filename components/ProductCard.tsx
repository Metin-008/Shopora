import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Animated, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';
import { useEffect, useRef } from 'react';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { Product } from '@/types/product';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { wishlist, toggleWishlist, addToCart } = useShop();
  const liked = wishlist.includes(product.id);
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 420, delay: Math.min(index, 5) * 70, useNativeDriver: true }).start();
  }, [appear, index]);

  return (
    <Animated.View style={[styles.animatedCard, { opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}><TouchableOpacity style={styles.card} activeOpacity={0.86} onPress={() => router.push(`/product/${product.id}`)}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image }} fadeDuration={0} resizeMode="cover" style={styles.image} />
        {product.oldPrice && <View style={[styles.sale, product.isFlash && styles.flashSale]}><Ionicons name={product.isFlash ? 'flash' : 'pricetag'} size={10} color={colors.white} /><Text style={styles.saleText}>{product.isFlash ? 'FLAŞ' : 'ENDİRİM'}</Text></View>}
        <TouchableOpacity style={styles.favorite} activeOpacity={0.65} onPress={(event) => { event.stopPropagation(); toggleWishlist(product.id); }}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? colors.primary : colors.text} />
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <Text numberOfLines={1} style={styles.name}>{product.name}</Text>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={13} color={colors.warning} />
          <Text style={styles.rating}>{product.rating} ({product.reviews})</Text>
        </View>
        <View style={styles.bottom}>
          <View>
            <Text style={styles.price}>₼{product.price.toFixed(2)}</Text>
            {product.oldPrice && <Text style={styles.oldPrice}>₼{product.oldPrice.toFixed(2)}</Text>}
          </View>
          <TouchableOpacity style={styles.add} activeOpacity={0.7} onPress={(event) => { event.stopPropagation(); addToCart(product); }}>
            <Ionicons name="add" size={22} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity></Animated.View>
  );
}

const styles = StyleSheet.create({
  animatedCard: { width: '48.3%', marginBottom: 17 },
  card: { width: '100%', backgroundColor: colors.surface, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, shadowColor: '#25145F', shadowOpacity: 0.09, shadowRadius: 13, shadowOffset: { width: 0, height: 7 }, elevation: 4 },
  imageWrap: { height: 184, backgroundColor: '#F0EEFA' },
  image: { width: '100%', height: '100%' },
  favorite: { position: 'absolute', right: 10, top: 10, width: 38, height: 38, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.94)', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 2 },
  sale: { position: 'absolute', left: 9, top: 10, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: colors.pink, borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 3 },
  flashSale: { backgroundColor: colors.primary },
  saleText: { color: colors.white, fontWeight: '800', fontSize: 9 },
  content: { padding: 13 },
  name: { color: colors.text, fontSize: 14, fontWeight: '800', marginBottom: 7 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rating: { fontSize: 11, color: colors.muted },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  price: { fontSize: 16, fontWeight: '900', color: colors.primary },
  oldPrice: { fontSize: 10, color: colors.muted, textDecorationLine: 'line-through', marginTop: 2 },
  add: { width: 38, height: 38, backgroundColor: colors.primary, borderRadius: 13, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 7, elevation: 4 },
});
