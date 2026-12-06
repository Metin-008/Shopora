import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedAlert as Alert } from '@/components/LocalizedAlert';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavigation } from '@/components/BottomNavigation';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { products } from '@/data/products';
import { reportNavigationScroll, subscribeNavigationScrollTop } from '@/utils/navigationMotion';
import { CartItem } from '@/types/product';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function CartScreen() {
  const { cart, wishlist, changeQuantity, removeFromCart, clearCart, addToCart, toggleWishlist, showToast } = useShop();
  const [selected, setSelected] = useState<string[]>([]);
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const selectionReady = useRef(false);
  const emptyIconMotion = useRef(new Animated.Value(0)).current;
  const pageScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  useEffect(() => { const subscription = subscribeNavigationScrollTop('/cart', () => pageScroll.current?.scrollTo({ y: 0, animated: true })); return () => subscription.remove(); }, []);

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(emptyIconMotion, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(emptyIconMotion, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [emptyIconMotion]);

  useEffect(() => {
    const existing = cart.map((item) => item.id);
    if (existing.length && !selectionReady.current) { setSelected(existing); selectionReady.current = true; }
    else setSelected((current) => current.filter((id) => existing.includes(id)));
    if (!existing.length) selectionReady.current = false;
  }, [cart]);

  const selectedItems = useMemo(() => cart.filter((item) => selected.includes(item.id)), [cart, selected]);
  const subtotal = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const oldTotal = selectedItems.reduce((sum, item) => sum + (item.oldPrice ?? item.price) * item.quantity, 0);
  const productSavings = oldTotal - subtotal;
  const discountAmount = subtotal * discount;
  const shipping = subtotal === 0 || subtotal >= 100 ? 0 : 4.99;
  const total = subtotal - discountAmount + shipping;
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const suggestions = products.filter((item) => wishlist.includes(item.id) && !cart.some((cartItem) => cartItem.id === item.id));
  const allSelected = cart.length > 0 && selected.length === cart.length;

  const applyCoupon = () => {
    if (!coupon.trim()) { showToast('Kupon kodunu daxil et'); return; }
    if (coupon.trim().toUpperCase() === 'SHOPORA10') { setDiscount(0.1); showToast('SHOPORA10 — 10% endirim tətbiq edildi'); }
    else { setDiscount(0); showToast('Bu kupon kodu keçərli deyil'); }
  };
  const addSuggestion = (product: (typeof products)[number]) => {
    addToCart(product); setSelected((current) => [...new Set([...current, product.id])]);
  };
  const askClear = () => Alert.alert('Səbəti təmizlə', 'Səbətdəki bütün məhsullar silinsin?', [{ text: 'Ləğv et', style: 'cancel' }, { text: 'Hamısını sil', style: 'destructive', onPress: () => { clearCart(); setSelected([]); setDiscount(0); setCoupon(''); showToast('Səbət təmizləndi'); } }]);

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={styles.hero}>
      <View style={styles.orbOne} /><View style={styles.orbTwo} />
      <View style={styles.heroTop}><View><Text style={styles.eyebrow}>SHOPORA CHECKOUT</Text><Text style={styles.title}>Səbətim</Text><Text style={styles.heroSub}>{totalQuantity ? `${totalQuantity} məhsul alışa hazırdır` : 'Yeni seçimlər üçün hazırdır'}</Text></View><View style={styles.heroActions}><TouchableOpacity style={styles.heroButton} onPress={() => Share.share({ message: `Shopora səbətimdə ${totalQuantity} məhsul var.` })}><Ionicons name="share-social-outline" size={20} color={colors.white} /></TouchableOpacity>{cart.length > 0 && <TouchableOpacity style={styles.heroButton} onPress={askClear}><Ionicons name="trash-outline" size={20} color={colors.white} /></TouchableOpacity>}</View></View>
      {cart.length > 0 && <View style={styles.heroStats}><View style={styles.stat}><Text style={styles.statValue}>{selectedItems.length}</Text><Text style={styles.statLabel}>SEÇİLİB</Text></View><View style={styles.statLine} /><View style={styles.stat}><Text style={styles.statValue}>₼{subtotal.toFixed(0)}</Text><Text style={styles.statLabel}>MƏHSULLAR</Text></View><View style={styles.statLine} /><View style={styles.stat}><Text style={[styles.statValue, styles.green]}>{shipping === 0 ? '0₼' : '4.99₼'}</Text><Text style={styles.statLabel}>ÇATDIRILMA</Text></View></View>}
    </View>

    <ScrollView ref={pageScroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} onScroll={(event) => reportNavigationScroll(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16}>
      {cart.length === 0 ? <View style={styles.empty}>
        <Animated.View style={[styles.emptyArt, { transform: [{ scale: emptyIconMotion.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }) }] }]}><View style={styles.emptyGlow} /><Ionicons name="bag-handle" size={48} color={colors.primary} /><View style={styles.emptyBadge}><Ionicons name="sparkles" size={15} color={colors.white} /></View></Animated.View><Text style={styles.emptyTitle}>Səbətin hələ boşdur</Text><Text style={styles.emptyText}>Sevdiyin məhsulları kəşf et və alış-verişə başla.</Text><TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/')}><Text style={styles.primaryText}>Məhsulları kəşf et</Text><Ionicons name="arrow-forward" size={19} color={colors.white} /></TouchableOpacity><TouchableOpacity style={styles.wishlistLink} onPress={() => router.push('/wishlist')}><Ionicons name="heart-outline" size={17} color={colors.primary} /><Text style={styles.wishlistText}>Seçilmişlərimə bax</Text></TouchableOpacity>
      </View> : <>
        <View style={styles.toolbar}><TouchableOpacity style={styles.selectAll} onPress={() => setSelected(allSelected ? [] : cart.map((item) => item.id))}><View style={[styles.checkbox, allSelected && styles.checkboxActive]}>{allSelected && <Ionicons name="checkmark" size={14} color={colors.white} />}</View><Text style={styles.selectText}>Hamısını seç</Text></TouchableOpacity><View style={styles.securePill}><Ionicons name="shield-checkmark" size={14} color={colors.success} /><Text style={styles.secureText}>Qorunan alış</Text></View></View>

        <View style={[styles.shippingCard, subtotal >= 100 && styles.shippingDone]}><View style={styles.shippingIcon}><Ionicons name={subtotal >= 100 ? 'gift' : 'car-sport-outline'} size={22} color={subtotal >= 100 ? colors.white : colors.primary} /></View><View style={styles.shippingBody}><Text style={styles.shippingTitle}>{subtotal >= 100 ? 'Pulsuz çatdırılma aktivdir!' : `Pulsuz çatdırılmaya ₼${Math.max(0, 100 - subtotal).toFixed(2)} qaldı`}</Text><Text style={styles.shippingSub}>{subtotal >= 100 ? 'Bu sifariş üçün çatdırılma haqqı ödəmirsən' : '₼100 və üzəri sifarişlərdə çatdırılma bizdən'}</Text><View style={styles.progress}><View style={[styles.progressFill, { width: `${Math.min(100, subtotal)}%` }]} /></View></View></View>

        <Text style={styles.sectionTitle}>Səbətdəki məhsullar</Text>
        {cart.map((item) => <CartItemRow key={item.id} item={item} checked={selected.includes(item.id)} liked={wishlist.includes(item.id)} onToggle={() => setSelected((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])} onChangeQuantity={(delta) => changeQuantity(item.id, delta)} onRemove={() => removeFromCart(item.id)} onToggleFavorite={() => toggleWishlist(item.id)} />)}

        <View style={styles.couponCard}><View style={styles.couponHead}><View style={styles.couponMark}><Ionicons name="ticket-outline" size={22} color={colors.white} /></View><View><Text style={styles.couponTitle}>Endirim kuponun var?</Text><Text style={styles.couponSub}>Kodunu daxil et, endirimi dərhal qazan</Text></View></View><View style={[styles.couponInputWrap, discount > 0 && styles.couponSuccess]}><TextInput value={coupon} onChangeText={(value) => { setCoupon(value); if (discount) setDiscount(0); }} autoCapitalize="characters" autoCorrect={false} placeholder="Məs: SHOPORA10" placeholderTextColor={colors.muted} style={styles.couponInput} /><TouchableOpacity style={styles.applyButton} onPress={applyCoupon}><Text style={styles.applyText}>{discount ? 'Tətbiq edildi' : 'Tətbiq et'}</Text></TouchableOpacity></View>{discount > 0 && <Text style={styles.successText}><Ionicons name="checkmark-circle" size={13} /> 10% endirim hesablandı</Text>}</View>

        {suggestions.length > 0 && <><View style={styles.sectionHead}><Text style={styles.sectionTitle}>Seçilmişlərindən</Text><TouchableOpacity onPress={() => router.push('/wishlist')}><Text style={styles.seeAll}>Hamısına bax</Text></TouchableOpacity></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestions}>{suggestions.map((item) => <View key={item.id} style={styles.suggestion}><Image source={{ uri: item.image }} style={styles.suggestionImage} /><View style={styles.suggestionBody}><Text style={styles.suggestionName} numberOfLines={1}>{item.name}</Text><Text style={styles.suggestionPrice}>₼{item.price.toFixed(2)}</Text></View><TouchableOpacity style={styles.suggestionAdd} onPress={() => addSuggestion(item)}><Ionicons name="bag-add-outline" size={18} color={colors.white} /></TouchableOpacity></View>)}</ScrollView></>}

        <View style={styles.summary}><View style={styles.summaryGlow} /><View style={styles.summaryHead}><View><Text style={styles.summaryEyebrow}>SİFARİŞ XÜLASƏSİ</Text><Text style={styles.summaryTitle}>{selectedItems.length} məhsul seçilib</Text></View><View style={styles.summaryIcon}><Ionicons name="receipt-outline" size={21} color={colors.primary} /></View></View><SummaryRow label="Məhsullar" value={`₼${subtotal.toFixed(2)}`} />{productSavings > 0 && <SummaryRow label="Məhsul endirimi" value={`−₼${productSavings.toFixed(2)}`} green />}{discount > 0 && <SummaryRow label="Kupon endirimi" value={`−₼${discountAmount.toFixed(2)}`} green />}<SummaryRow label="Çatdırılma" value={shipping === 0 ? 'Pulsuz' : `₼${shipping.toFixed(2)}`} green={shipping === 0} /><View style={styles.divider} /><View style={styles.totalRow}><View><Text style={styles.totalLabel}>Yekun məbləğ</Text><Text style={styles.taxText}>Bütün vergilər daxildir</Text></View><Text style={styles.total}>₼{total.toFixed(2)}</Text></View>{productSavings + discountAmount > 0 && <View style={styles.savingPill}><Ionicons name="sparkles" size={14} color={colors.success} /><Text style={styles.savingText}>Bu sifarişdə ₼{(productSavings + discountAmount).toFixed(2)} qənaət edirsən</Text></View>}<TouchableOpacity disabled={!selectedItems.length} activeOpacity={0.85} style={[styles.checkout, !selectedItems.length && styles.disabled]} onPress={() => router.push({ pathname: '/checkout', params: { ids: selected.join(','), discount: String(discount) } })}><View><Text style={styles.checkoutText}>Ödənişə davam et</Text><Text style={styles.checkoutSub}>Təhlükəsiz checkout</Text></View><View style={styles.checkoutArrow}><Ionicons name="arrow-forward" size={19} color={colors.primary} /></View></TouchableOpacity><View style={styles.guarantee}><Ionicons name="lock-closed" size={12} color="rgba(255,255,255,.7)" /><Text style={styles.guaranteeText}>Məlumatların şifrələnərək qorunur</Text></View></View>
      </>}
    </ScrollView><BottomNavigation />
  </SafeAreaView>;
}

function SummaryRow({ label, value, green }: { label: string; value: string; green?: boolean }) { return <View style={styles.summaryRow}><Text style={styles.summaryLabel}>{label}</Text><Text style={[styles.summaryValue, green && styles.green]}>{value}</Text></View>; }

function CartItemRow({ item, checked, liked, onToggle, onChangeQuantity, onRemove, onToggleFavorite }: { item: CartItem; checked: boolean; liked: boolean; onToggle: () => void; onChangeQuantity: (delta: number) => void; onRemove: () => void; onToggleFavorite: () => void }) {
  const quantityMotion = useRef(new Animated.Value(1)).current;
  const exitMotion = useRef(new Animated.Value(1)).current;
  const pressMotion = useRef(new Animated.Value(1)).current;
  const removing = useRef(false);
  const opening = useRef(false);
  const pulseQuantity = (delta: number) => {
    quantityMotion.setValue(.78);
    Animated.spring(quantityMotion, { toValue: 1, damping: 12, stiffness: 620, useNativeDriver: true }).start();
    onChangeQuantity(delta);
  };
  const animateRemove = (after: () => void) => {
    if (removing.current) return;
    removing.current = true;
    Animated.timing(exitMotion, { toValue: 0, duration: 240, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (finished) after();
      else removing.current = false;
    });
  };
  const handleMinus = () => item.quantity === 1 ? animateRemove(onRemove) : pulseQuantity(-1);
  const openProduct = () => {
    if (opening.current || removing.current) return;
    opening.current = true;
    Animated.timing(pressMotion, { toValue: .97, duration: 45, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
      router.push(`/product/${item.id}`);
      pressMotion.setValue(1);
      opening.current = false;
    });
  };
  return <AnimatedTouchable activeOpacity={1} onPress={openProduct} style={[styles.item, checked && styles.itemSelected, { opacity: exitMotion, transform: [{ translateX: exitMotion.interpolate({ inputRange: [0, 1], outputRange: [42, 0] }) }, { scale: Animated.multiply(exitMotion.interpolate({ inputRange: [0, 1], outputRange: [.96, 1] }), pressMotion) }] }]}>
    <TouchableOpacity style={[styles.itemCheck, checked && styles.checkboxActive]} onPress={(event) => { event.stopPropagation(); onToggle(); }}>{checked && <Ionicons name="checkmark" size={13} color={colors.white} />}</TouchableOpacity>
    <TouchableOpacity activeOpacity={1} style={styles.imageWrap} onPress={(event) => { event.stopPropagation(); openProduct(); }}><Image source={{ uri: item.image }} fadeDuration={0} style={styles.image} />{item.oldPrice && <View style={styles.saleBadge}><Text style={styles.saleText}>−{Math.round((1 - item.price / item.oldPrice) * 100)}%</Text></View>}</TouchableOpacity>
    <View style={styles.info}><View><Text style={styles.category}>{item.category.toUpperCase()}</Text><Text style={styles.name} numberOfLines={2}>{item.name}</Text><View style={styles.deliveryHint}><Ionicons name="time-outline" size={12} color={colors.success} /><Text style={styles.deliveryText}>2–4 günə çatdırılma</Text></View></View><View style={styles.itemBottom}><View><Text style={styles.price}>₼{item.price.toFixed(2)}</Text>{item.oldPrice && <Text style={styles.oldPrice}>₼{item.oldPrice.toFixed(2)}</Text>}</View><Animated.View style={[styles.qty, { transform: [{ translateY: quantityMotion.interpolate({ inputRange: [.78, 1], outputRange: [9, 0] }) }, { scale: quantityMotion }] }]}><TouchableOpacity activeOpacity={.65} style={styles.qtyButton} onPress={(event) => { event.stopPropagation(); handleMinus(); }}><Ionicons name="remove" size={15} color={item.quantity === 1 ? colors.danger : colors.text} /></TouchableOpacity><Text style={styles.qtyText}>{item.quantity}</Text><TouchableOpacity activeOpacity={.7} style={[styles.qtyButton, styles.qtyPlus]} onPress={(event) => { event.stopPropagation(); pulseQuantity(1); }}><Ionicons name="add" size={15} color={colors.white} /></TouchableOpacity></Animated.View></View></View>
    <View style={styles.itemActions}><TouchableOpacity style={styles.iconButton} onPress={(event) => { event.stopPropagation(); onToggleFavorite(); }}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? colors.pink : colors.primary} /></TouchableOpacity><TouchableOpacity style={styles.iconButton} onPress={(event) => { event.stopPropagation(); animateRemove(onRemove); }}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity></View>
  </AnimatedTouchable>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},hero:{margin:14,marginBottom:5,minHeight:138,borderRadius:29,backgroundColor:'#241657',padding:20,overflow:'hidden',shadowColor:'#26145E',shadowOpacity:.25,shadowRadius:16,elevation:7},orbOne:{position:'absolute',width:170,height:170,borderRadius:85,backgroundColor:colors.primary,right:-55,top:-85,opacity:.8},orbTwo:{position:'absolute',width:100,height:100,borderRadius:50,backgroundColor:colors.pink,left:-48,bottom:-64,opacity:.35},heroTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},eyebrow:{color:'#BEB2FF',fontWeight:'900',fontSize:8,letterSpacing:1.7},title:{color:colors.white,fontWeight:'900',fontSize:29,marginTop:3},heroSub:{color:'rgba(255,255,255,.64)',fontSize:10,marginTop:3},heroActions:{flexDirection:'row',gap:8},heroButton:{width:40,height:40,borderRadius:14,backgroundColor:'rgba(255,255,255,.14)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.14)'},heroStats:{height:48,marginTop:17,borderRadius:16,backgroundColor:'rgba(255,255,255,.1)',flexDirection:'row',alignItems:'center',justifyContent:'space-around',paddingHorizontal:8},stat:{flex:1,alignItems:'center'},statValue:{color:colors.white,fontWeight:'900',fontSize:13},statLabel:{color:'rgba(255,255,255,.5)',fontSize:7,letterSpacing:.8,marginTop:3,fontWeight:'800'},statLine:{width:1,height:22,backgroundColor:'rgba(255,255,255,.16)'},content:{padding:15,paddingBottom:110,flexGrow:1},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},selectAll:{flexDirection:'row',alignItems:'center',gap:8},checkbox:{width:21,height:21,borderRadius:7,borderWidth:1.5,borderColor:'#B8ADD8',alignItems:'center',justifyContent:'center',backgroundColor:colors.white},checkboxActive:{backgroundColor:colors.primary,borderColor:colors.primary},selectText:{color:colors.text,fontWeight:'800',fontSize:12},securePill:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:9,paddingVertical:6,borderRadius:10,backgroundColor:'#E6F8F3'},secureText:{color:colors.success,fontWeight:'800',fontSize:9},shippingCard:{borderRadius:20,padding:13,backgroundColor:colors.white,borderWidth:1,borderColor:'#DDD5FF',flexDirection:'row',marginBottom:17},shippingDone:{backgroundColor:'#E7F9F4',borderColor:'#BAEDDF'},shippingIcon:{width:44,height:44,borderRadius:15,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center'},shippingBody:{flex:1,paddingLeft:11},shippingTitle:{color:colors.text,fontWeight:'900',fontSize:11},shippingSub:{color:colors.muted,fontSize:8,marginTop:3},progress:{height:5,borderRadius:4,backgroundColor:'#E6E1F1',marginTop:9,overflow:'hidden'},progressFill:{height:'100%',backgroundColor:colors.success,borderRadius:4},sectionTitle:{color:colors.text,fontWeight:'900',fontSize:17,marginBottom:11},item:{minHeight:148,borderRadius:24,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,marginBottom:13,padding:10,flexDirection:'row',shadowColor:'#21164B',shadowOpacity:.07,shadowRadius:12,elevation:3},itemSelected:{borderColor:'#CFC5FF',backgroundColor:'#FEFDFF'},itemCheck:{position:'absolute',zIndex:3,left:16,top:16,width:20,height:20,borderRadius:7,backgroundColor:'rgba(255,255,255,.94)',borderWidth:1.5,borderColor:'#B8ADD8',alignItems:'center',justifyContent:'center'},imageWrap:{width:100,height:128,borderRadius:18,overflow:'hidden',backgroundColor:colors.secondary},image:{width:'100%',height:'100%'},saleBadge:{position:'absolute',left:7,bottom:7,backgroundColor:colors.pink,borderRadius:8,paddingHorizontal:7,paddingVertical:4},saleText:{color:colors.white,fontWeight:'900',fontSize:8},info:{flex:1,paddingLeft:12,justifyContent:'space-between'},category:{color:colors.primary,fontWeight:'900',fontSize:7,letterSpacing:1},name:{color:colors.text,fontWeight:'900',fontSize:13,lineHeight:17,marginTop:4,paddingRight:24},deliveryHint:{flexDirection:'row',alignItems:'center',gap:4,marginTop:6},deliveryText:{color:colors.success,fontSize:8,fontWeight:'700'},itemBottom:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between'},price:{color:colors.primary,fontWeight:'900',fontSize:16},oldPrice:{color:colors.muted,textDecorationLine:'line-through',fontSize:9,marginTop:1},qty:{height:34,borderRadius:12,backgroundColor:colors.secondary,flexDirection:'row',alignItems:'center',padding:3},qtyButton:{width:27,height:27,alignItems:'center',justifyContent:'center'},qtyPlus:{backgroundColor:colors.primary,borderRadius:9},qtyText:{minWidth:24,textAlign:'center',color:colors.text,fontWeight:'900',fontSize:11},itemActions:{position:'absolute',right:9,top:9,flexDirection:'row'},iconButton:{width:34,height:34,alignItems:'center',justifyContent:'center'},couponCard:{backgroundColor:colors.white,borderRadius:24,padding:15,borderWidth:1,borderColor:colors.border,marginTop:4},couponHead:{flexDirection:'row',alignItems:'center'},couponMark:{width:44,height:44,borderRadius:15,backgroundColor:colors.pink,alignItems:'center',justifyContent:'center',marginRight:11},couponTitle:{color:colors.text,fontWeight:'900',fontSize:13},couponSub:{color:colors.muted,fontSize:9,marginTop:3},couponInputWrap:{height:51,borderRadius:15,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,marginTop:13,flexDirection:'row',alignItems:'center',paddingLeft:12},couponSuccess:{borderColor:colors.success,backgroundColor:'#F2FCF9'},couponInput:{flex:1,color:colors.text,fontWeight:'800',fontSize:12},applyButton:{height:39,borderRadius:12,backgroundColor:colors.primary,paddingHorizontal:13,alignItems:'center',justifyContent:'center',marginRight:5},applyText:{color:colors.white,fontWeight:'900',fontSize:10},successText:{color:colors.success,fontWeight:'800',fontSize:9,marginTop:8},sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:23},seeAll:{color:colors.primary,fontWeight:'800',fontSize:10,marginBottom:11},suggestions:{gap:10,paddingRight:5},suggestion:{width:220,height:75,borderRadius:19,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,padding:8,flexDirection:'row',alignItems:'center'},suggestionImage:{width:58,height:58,borderRadius:14},suggestionBody:{flex:1,paddingHorizontal:9},suggestionName:{color:colors.text,fontWeight:'800',fontSize:10},suggestionPrice:{color:colors.primary,fontWeight:'900',fontSize:12,marginTop:5},suggestionAdd:{width:36,height:36,borderRadius:12,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},summary:{marginTop:22,borderRadius:28,backgroundColor:'#241657',padding:18,overflow:'hidden',shadowColor:'#241657',shadowOpacity:.22,shadowRadius:15,elevation:6},summaryGlow:{position:'absolute',width:170,height:170,borderRadius:85,backgroundColor:colors.primary,right:-80,top:-100,opacity:.55},summaryHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:11},summaryEyebrow:{color:'#BAAEFF',fontWeight:'900',fontSize:8,letterSpacing:1.2},summaryTitle:{color:colors.white,fontWeight:'900',fontSize:16,marginTop:4},summaryIcon:{width:40,height:40,borderRadius:13,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},summaryRow:{flexDirection:'row',justifyContent:'space-between',paddingVertical:5},summaryLabel:{color:'rgba(255,255,255,.62)',fontSize:11},summaryValue:{color:colors.white,fontWeight:'800',fontSize:11},green:{color:'#62E1C1'},divider:{height:1,backgroundColor:'rgba(255,255,255,.14)',marginVertical:8},totalRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},totalLabel:{color:colors.white,fontWeight:'900',fontSize:14},taxText:{color:'rgba(255,255,255,.45)',fontSize:8,marginTop:3},total:{color:colors.white,fontWeight:'900',fontSize:24},savingPill:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(98,225,193,.13)',borderRadius:10,paddingHorizontal:9,paddingVertical:5,marginTop:9},savingText:{color:'#62E1C1',fontWeight:'800',fontSize:9},checkout:{height:52,borderRadius:16,backgroundColor:colors.primary,marginTop:12,paddingHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},checkoutText:{color:colors.white,fontWeight:'900',fontSize:12},checkoutSub:{color:'rgba(255,255,255,.6)',fontSize:7,marginTop:2},checkoutArrow:{width:32,height:32,borderRadius:11,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},disabled:{opacity:.4},guarantee:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,marginTop:8},guaranteeText:{color:'rgba(255,255,255,.55)',fontSize:8},empty:{flex:1,minHeight:470,alignItems:'center',justifyContent:'center'},emptyArt:{width:112,height:112,borderRadius:38,backgroundColor:colors.white,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#DDD5FF'},emptyGlow:{position:'absolute',width:85,height:85,borderRadius:30,backgroundColor:colors.secondary},emptyBadge:{position:'absolute',right:-6,top:-6,width:34,height:34,borderRadius:12,backgroundColor:colors.pink,alignItems:'center',justifyContent:'center'},emptyTitle:{color:colors.text,fontWeight:'900',fontSize:22,marginTop:22},emptyText:{color:colors.muted,fontSize:12,textAlign:'center',lineHeight:18,marginTop:7,maxWidth:270},primaryButton:{height:56,borderRadius:18,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:24,marginTop:22},primaryText:{color:colors.white,fontWeight:'900',fontSize:12},wishlistLink:{flexDirection:'row',alignItems:'center',gap:6,padding:13,marginTop:5},wishlistText:{color:colors.primary,fontWeight:'800',fontSize:11}
});
