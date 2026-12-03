import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '@/components/Localized';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';

type Method = 'card' | 'cash';
type Errors = Partial<Record<'address' | 'phone' | 'holder' | 'card' | 'expiry' | 'cvv', string>>;
type SavedAddress = { address: string; note?: string; phone: string; primary: boolean };
type SavedCard = { number: string; holder: string; expiry: string; primary: boolean };

export default function CheckoutScreen() {
  const { ids = '', discount = '0' } = useLocalSearchParams<{ ids: string; discount: string }>();
  const { cart, profile, removeCartItems, addNotification, showToast } = useShop();
  const selectedIds = useMemo(() => ids.split(',').filter(Boolean), [ids]);
  const items = cart.filter((item) => selectedIds.includes(item.id));
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = subtotal * Number(discount || 0);
  const baseShipping = subtotal === 0 || subtotal >= 100 ? 0 : 4.99;
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(profile.phone);
  const [payment, setPayment] = useState<Method>('card');
  const [holder, setHolder] = useState(`${profile.firstName} ${profile.lastName}`.toUpperCase());
  const [card, setCard] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [useSavedCard, setUseSavedCard] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [orderCode, setOrderCode] = useState('');
  const [mapVisible, setMapVisible] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [note, setNote] = useState('');
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard');
  const shipping = delivery === 'express' ? 7.99 : baseShipping;
  const total = subtotal - discountAmount + shipping;
  const [region, setRegion] = useState<Region>({ latitude: 40.4093, longitude: 49.8671, latitudeDelta: 0.07, longitudeDelta: 0.07 });
  const [pin, setPin] = useState({ latitude: 40.4093, longitude: 49.8671 });

  useEffect(() => {
    Promise.all([AsyncStorage.getItem('@shopora/addresses'), AsyncStorage.getItem('@shopora/cards')]).then(([savedAddresses, savedCards]) => {
      if (savedAddresses) {
        const addresses = JSON.parse(savedAddresses) as SavedAddress[];
        const primaryAddress = addresses.find((item) => item.primary) || addresses[0];
        if (primaryAddress) { setAddress(primaryAddress.address); setPhone(primaryAddress.phone || profile.phone); setNote(primaryAddress.note || ''); }
      }
      if (savedCards) {
        const cards = JSON.parse(savedCards) as SavedCard[];
        const primaryCard = cards.find((item) => item.primary) || cards[0];
        if (primaryCard) { setSavedCard(primaryCard); setUseSavedCard(true); setHolder(primaryCard.holder); setExpiry(primaryCard.expiry); }
      }
    }).catch(() => undefined);
  }, [profile.phone]);

  const selectPayment = (method: Method) => {
    setPayment(method); setErrors({});
    showToast(method === 'card' ? 'Bank kartı seçildi' : 'Qapıda ödəniş seçildi');
  };
  const addressFromPoint = async (latitude: number, longitude: number) => {
    setPin({ latitude, longitude });
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (place) setAddress([place.street, place.streetNumber, place.district, place.city].filter(Boolean).join(', '));
    } catch { showToast('Ünvan adı tapılmadı, xəritədə başqa nöqtə seç'); }
  };
  const useCurrentLocation = async () => {
    setMapLoading(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') { showToast('Mövqe icazəsi verilmədi'); return; }
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      setRegion({ ...point, latitudeDelta: 0.015, longitudeDelta: 0.015 });
      await addressFromPoint(point.latitude, point.longitude);
    } catch { showToast('Cari mövqeni müəyyən etmək mümkün olmadı'); }
    finally { setMapLoading(false); }
  };
  const onMapPress = (event: MapPressEvent) => addressFromPoint(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude);
  const validate = () => {
    const next: Errors = {};
    if (address.trim().length < 10) next.address = 'Tam çatdırılma ünvanını daxil et';
    if (phone.replace(/\D/g, '').length < 10) next.phone = 'Düzgün telefon nömrəsi daxil et';
    if (payment === 'card' && !useSavedCard) {
      if (holder.trim().split(' ').length < 2) next.holder = 'Ad və soyadı tam daxil et';
      if (card.replace(/\s/g, '').length !== 16) next.card = 'Kart nömrəsi 16 rəqəm olmalıdır';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) next.expiry = 'AA/İİ formatında daxil et';
      if (cvv.length !== 3) next.cvv = 'CVV 3 rəqəm olmalıdır';
    }
    setErrors(next);
    if (Object.keys(next).length) { showToast('İşarələnmiş sahələri yoxla'); return; }
    setConfirmVisible(true);
  };
  const finish = () => {
    setConfirmVisible(false);
    const code = `SHP-${String(Date.now()).slice(-6)}`;
    setOrderCode(code); removeCartItems(selectedIds);
    AsyncStorage.getItem('@shopora/orders-v2').then((saved) => {
      const orders = saved ? JSON.parse(saved) as unknown[] : [];
      const order = { id: code, status: 'Hazırlanır', date: new Date().toISOString(), total, productIds: selectedIds, address, payment: payment === 'card' ? `Kart •••• ${useSavedCard ? savedCard?.number : card.slice(-4)}` : 'Qapıda ödəniş', estimated: delivery === 'express' ? '1–2 iş günü' : '3–5 iş günü' };
      return AsyncStorage.setItem('@shopora/orders-v2', JSON.stringify([order, ...orders]));
    }).catch(() => undefined);
    addNotification('Sifariş qəbul edildi', `${code} nömrəli, ₼${total.toFixed(2)} məbləğində sifarişin hazırlanır.`, 'bag-check-outline');
    setDone(true);
  };
  const clearError = (field: keyof Errors) => {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const formatCard = (value: string) => {
    let digits = value.replace(/\D/g, '');
    if (value.length < card.length && digits.length === card.replace(/\D/g, '').length) digits = digits.slice(0, -1);
    setCard(digits.slice(0, 16).replace(/(.{4})(?=.)/g, '$1 '));
  };
  const formatExpiry = (value: string) => {
    let digits = value.replace(/\D/g, '');
    if (value.length < expiry.length && digits.length === expiry.replace(/\D/g, '').length) digits = digits.slice(0, -1);
    digits = digits.slice(0, 4);
    setExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
  };

  if (done) return <SafeAreaView style={styles.successSafe}>
    <View style={styles.successGlow}><View style={styles.successIcon}><Ionicons name="checkmark" size={48} color={colors.white} /></View></View><Text style={styles.successEyebrow}>ÖDƏNİŞ UĞURLUDUR</Text><Text style={styles.successTitle}>Sifarişin qəbul edildi!</Text><Text style={styles.successText}>Sifarişin hazırlanmağa başladı. Yenilikləri bildirişlərdən izləyə bilərsən.</Text>
    <View style={styles.receipt}><Row label="Sifariş kodu" value={orderCode} strong /><View style={styles.line} /><Row label="Ödəniş üsulu" value={payment === 'card' ? `Kart •••• ${useSavedCard ? savedCard?.number : card.slice(-4)}` : 'Qapıda ödəniş'} /><Row label="Yekun məbləğ" value={`₼${total.toFixed(2)}`} strong /></View>
    <TouchableOpacity style={styles.homeButton} onPress={() => router.replace('/')}><Text style={styles.buttonText}>Alış-verişə davam et</Text><Ionicons name="arrow-forward" size={19} color={colors.white} /></TouchableOpacity>
  </SafeAreaView>;

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <View style={styles.header}><TouchableOpacity style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={21} color={colors.text} /></TouchableOpacity><View style={styles.headerCenter}><Text style={styles.headerTitle}>Ödəniş</Text><Text style={styles.headerSub}>Təhlükəsiz sifariş</Text></View><View style={styles.secure}><Ionicons name="shield-checkmark" size={21} color={colors.success} /></View></View>
    <View style={styles.steps}><View style={styles.stepDone}><Ionicons name="checkmark" size={13} color={colors.white} /></View><View style={styles.stepLineActive} /><View style={styles.stepActive}><Text style={styles.stepText}>2</Text></View><View style={styles.stepLine} /><View style={styles.stepIdle}><Text style={styles.idleText}>3</Text></View></View>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets>
      <Section title="Çatdırılma məlumatları" sub="Sifariş bu ünvana göndəriləcək" /><View style={styles.panel}><Text style={styles.label}>ÇATDIRILMA ÜNVANI</Text><CheckoutInput field="address" value={address} onChangeText={setAddress} placeholder="Küçə, bina, mənzil" icon="location-outline" error={errors.address} clearError={clearError} /><TouchableOpacity style={styles.mapButton} onPress={() => setMapVisible(true)}><View style={styles.mapButtonIcon}><Ionicons name="map-outline" size={20} color={colors.primary} /></View><View style={styles.mapButtonCopy}><Text style={styles.mapButtonTitle}>Xəritədən seç</Text><Text style={styles.mapButtonSub}>Google xəritədə nöqtəni işarələ</Text></View><Ionicons name="chevron-forward" size={18} color={colors.muted} /></TouchableOpacity><Text style={styles.labelGap}>ƏLAQƏ NÖMRƏSİ</Text><CheckoutInput field="phone" value={phone} onChangeText={setPhone} placeholder="+994 50 000 00 00" icon="call-outline" keyboardType="phone-pad" error={errors.phone} clearError={clearError} /><Text style={styles.labelGap}>KURYER ÜÇÜN QEYD (İSTƏYƏ BAĞLI)</Text><View style={styles.noteRow}><Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.primary} /><TextInput value={note} onChangeText={setNote} style={styles.noteInput} placeholder="Məs: qapının kodu, mərtəbə..." placeholderTextColor={colors.muted} multiline /></View></View>
      <Section title="Çatdırılma vaxtı" sub="Sənə uyğun çatdırılma variantını seç" /><View style={styles.deliveryRow}><TouchableOpacity style={[styles.deliveryCard, delivery === 'standard' && styles.deliveryActive]} onPress={() => { setDelivery('standard'); showToast('Standart çatdırılma seçildi'); }}><Ionicons name="car-outline" size={22} color={colors.primary} /><Text style={styles.deliveryTitle}>Standart</Text><Text style={styles.deliveryDate}>3–5 iş günü</Text><Text style={styles.deliveryPrice}>Pulsuz</Text></TouchableOpacity><TouchableOpacity style={[styles.deliveryCard, delivery === 'express' && styles.deliveryActive]} onPress={() => { setDelivery('express'); showToast('Sürətli çatdırılma seçildi'); }}><Ionicons name="flash-outline" size={22} color={colors.pink} /><Text style={styles.deliveryTitle}>Sürətli</Text><Text style={styles.deliveryDate}>1–2 iş günü</Text><Text style={styles.deliveryPrice}>₼7.99</Text></TouchableOpacity></View>
      <Section title="Ödəniş üsulu" sub="Sənə uyğun variantı seç" /><View style={styles.methods}><PaymentCard active={payment === 'card'} icon="card-outline" title="Bank kartı" sub="Onlayn ödə" onPress={() => selectPayment('card')} /><PaymentCard active={payment === 'cash'} icon="cash-outline" title="Qapıda" sub="Təhvil alanda ödə" onPress={() => selectPayment('cash')} /></View>
      {payment === 'card' ? <View style={styles.cardPanel}><View style={styles.cardPanelHead}><View style={styles.cardPanelIcon}><Ionicons name="card-outline" size={23} color={colors.primary} /></View><View style={styles.cardPanelCopy}><Text style={styles.cardPanelTitle}>Kart məlumatları</Text><Text style={styles.cardPanelSub}>{useSavedCard ? 'Profilində saxlanmış əsas kart' : 'Məlumatları kartın üzərində olduğu kimi daxil et'}</Text></View><View style={styles.brandDots}><View style={styles.brandDotOne} /><View style={styles.brandDotTwo} /></View></View>
        {savedCard && useSavedCard ? <View style={styles.savedCard}><View><Text style={styles.savedCardLabel}>ƏSAS KART</Text><Text style={styles.savedCardNumber}>••••  ••••  ••••  {savedCard.number}</Text><Text style={styles.savedCardMeta}>{savedCard.holder} · {savedCard.expiry}</Text></View><TouchableOpacity onPress={() => setUseSavedCard(false)}><Text style={styles.changeCard}>Başqa kart</Text></TouchableOpacity></View> : <><Text style={styles.label}>KART SAHİBİNİN ADI</Text><CheckoutInput field="holder" value={holder} onChangeText={(v) => setHolder(v.toUpperCase())} placeholder="AD SOYAD" icon="person-outline" error={errors.holder} clearError={clearError} /><Text style={styles.labelGap}>KART NÖMRƏSİ</Text><CheckoutInput field="card" value={card} onChangeText={formatCard} placeholder="0000 0000 0000 0000" icon="card-outline" keyboardType="number-pad" maxLength={19} error={errors.card} clearError={clearError} /><View style={styles.split}><View style={styles.half}><Text style={styles.labelGap}>BİTMƏ TARİXİ</Text><CheckoutInput field="expiry" value={expiry} onChangeText={formatExpiry} placeholder="AA/İİ" icon="calendar-outline" keyboardType="number-pad" maxLength={5} error={errors.expiry} clearError={clearError} /></View><View style={styles.half}><Text style={styles.labelGap}>CVV</Text><CheckoutInput field="cvv" value={cvv} onChangeText={(v) => setCvv(v.replace(/\D/g, '').slice(0, 3))} placeholder="•••" icon="lock-closed-outline" keyboardType="number-pad" maxLength={3} error={errors.cvv} clearError={clearError} /></View></View>{savedCard && <TouchableOpacity style={styles.useSavedCard} onPress={() => { setUseSavedCard(true); setErrors({}); }}><Text style={styles.useSavedCardText}>Saxlanmış əsas kartı istifadə et</Text></TouchableOpacity>}</>}<View style={styles.protection}><Ionicons name="shield-checkmark-outline" size={17} color={colors.success} /><Text style={styles.protectionText}>Kart məlumatların şifrələnərək qorunur</Text></View></View> : <View style={styles.cashInfo}><View style={styles.cashIcon}><Ionicons name="wallet-outline" size={25} color={colors.primary} /></View><View style={styles.cashCopy}><Text style={styles.cashTitle}>Qapıda rahat ödəniş</Text><Text style={styles.cashText}>Sifarişi təhvil alarkən kuryerə ödəniş edəcəksən.</Text></View></View>}
      <Section title="Sifariş xülasəsi" /><View style={styles.summary}><Row label={`Məhsullar (${items.length})`} value={`₼${subtotal.toFixed(2)}`} />{discountAmount > 0 && <Row label="Kupon endirimi" value={`−₼${discountAmount.toFixed(2)}`} green />}<Row label="Çatdırılma" value={shipping === 0 ? 'Pulsuz' : `₼${shipping.toFixed(2)}`} green={shipping === 0} /><View style={styles.line} /><Row label="Yekun məbləğ" value={`₼${total.toFixed(2)}`} strong /></View>
    </ScrollView><View style={styles.footer}><View><Text style={styles.footerLabel}>YEKUN</Text><Text style={styles.footerTotal}>₼{total.toFixed(2)}</Text></View><TouchableOpacity disabled={!items.length} activeOpacity={0.8} style={[styles.mainButton, !items.length && styles.disabled]} onPress={validate}><Text style={styles.buttonText}>{payment === 'card' ? 'Ödənişi təsdiqlə' : 'Sifarişi təsdiqlə'}</Text><Ionicons name="arrow-forward" size={19} color={colors.white} /></TouchableOpacity></View></KeyboardAvoidingView>
    <Modal visible={confirmVisible} transparent animationType="fade" onRequestClose={() => setConfirmVisible(false)}><View style={styles.backdrop}><View style={styles.modal}><View style={styles.modalIcon}><Ionicons name={payment === 'card' ? 'card' : 'bag-check'} size={29} color={colors.primary} /></View><Text style={styles.modalTitle}>Sifarişi təsdiqləyirsən?</Text><Text style={styles.modalText}>{payment === 'card' ? `•••• ${useSavedCard ? savedCard?.number : card.slice(-4)} kartından ₼${total.toFixed(2)} ödəniləcək.` : `₼${total.toFixed(2)} məbləğini təhvil alarkən ödəyəcəksən.`}</Text><View style={styles.modalAddress}><Ionicons name="location-outline" size={17} color={colors.primary} /><Text style={styles.addressText} numberOfLines={2}>{address}</Text></View><TouchableOpacity style={styles.confirmButton} onPress={finish}><Ionicons name="checkmark-circle" size={20} color={colors.white} /><Text style={styles.buttonText}>Bəli, təsdiqləyirəm</Text></TouchableOpacity><TouchableOpacity style={styles.cancelButton} onPress={() => setConfirmVisible(false)}><Text style={styles.cancelText}>Məlumatları yoxla</Text></TouchableOpacity></View></View></Modal>
    <Modal visible={mapVisible} animationType="slide" onRequestClose={() => setMapVisible(false)}><SafeAreaView style={styles.mapSafe}><View style={styles.mapHeader}><TouchableOpacity style={styles.back} onPress={() => setMapVisible(false)}><Ionicons name="close" size={22} color={colors.text} /></TouchableOpacity><View><Text style={styles.mapTitle}>Ünvanı xəritədən seç</Text><Text style={styles.mapSubtitle}>Xəritədə istədiyin nöqtəyə toxun</Text></View><View style={styles.secure} /></View><View style={styles.mapWrap}><MapView style={styles.map} region={region} onRegionChangeComplete={setRegion} onPress={onMapPress} showsUserLocation showsMyLocationButton={false}><Marker coordinate={pin} title="Çatdırılma ünvanı" /></MapView><TouchableOpacity style={styles.locationButton} onPress={useCurrentLocation}><Ionicons name={mapLoading ? 'hourglass-outline' : 'locate'} size={21} color={colors.primary} /></TouchableOpacity></View><View style={styles.mapSheet}><Text style={styles.mapSheetLabel}>SEÇİLMİŞ ÜNVAN</Text><View style={styles.selectedAddress}><Ionicons name="location" size={21} color={colors.primary} /><Text style={styles.selectedAddressText}>{address || 'Xəritədə bir nöqtə seç'}</Text></View><TouchableOpacity disabled={!address} style={[styles.mapConfirm, !address && styles.disabled]} onPress={() => { setMapVisible(false); setErrors((current) => ({ ...current, address: undefined })); showToast('Çatdırılma ünvanı seçildi'); }}><Text style={styles.buttonText}>Bu ünvana çatdır</Text><Ionicons name="checkmark" size={19} color={colors.white} /></TouchableOpacity></View></SafeAreaView></Modal>
  </SafeAreaView>;
}

function Section({ title, sub }: { title: string; sub?: string }) { return <><Text style={styles.sectionTitle}>{title}</Text>{sub && <Text style={styles.sectionSub}>{sub}</Text>}</>; }
function CheckoutInput({ field, value, onChangeText, placeholder, icon, error, clearError, keyboardType = 'default', maxLength }: { field: keyof Errors; value: string; onChangeText: (value: string) => void; placeholder: string; icon: keyof typeof Ionicons.glyphMap; error?: string; clearError: (field: keyof Errors) => void; keyboardType?: 'default' | 'number-pad' | 'phone-pad'; maxLength?: number }) {
  return <><View style={[styles.inputRow, error && styles.inputError]}><Ionicons name={icon} size={19} color={error ? colors.danger : colors.primary} /><TextInput value={value} onChangeText={(text) => { onChangeText(text); clearError(field); }} style={styles.input} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={keyboardType} maxLength={maxLength} autoCorrect={false} /></View>{!!error && <Text style={styles.error}><Ionicons name="alert-circle" size={11} /> {error}</Text>}</>;
}
function Row({ label, value, strong, green }: { label: string; value: string; strong?: boolean; green?: boolean }) { return <View style={styles.row}><Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text><Text style={[styles.rowValue, strong && styles.total, green && styles.green]}>{value}</Text></View>; }
function PaymentCard({ active, icon, title, sub, onPress }: { active: boolean; icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; onPress: () => void }) { return <TouchableOpacity activeOpacity={0.75} style={[styles.method, active && styles.methodActive]} onPress={onPress}><View style={[styles.methodIcon, active && styles.methodIconActive]}><Ionicons name={icon} size={23} color={active ? colors.white : colors.primary} /></View><Text style={styles.methodTitle}>{title}</Text><Text style={styles.methodSub}>{sub}</Text>{active && <Ionicons name="checkmark-circle" size={19} color={colors.primary} style={styles.methodCheck} />}</TouchableOpacity>; }

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},flex:{flex:1},header:{height:67,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:colors.white,borderWidth:1,borderColor:colors.border},headerCenter:{alignItems:'center'},headerTitle:{color:colors.text,fontWeight:'900',fontSize:18},headerSub:{color:colors.success,fontSize:9,fontWeight:'700',marginTop:2},secure:{width:42,alignItems:'center'},steps:{height:38,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:65},stepDone:{width:23,height:23,borderRadius:8,backgroundColor:colors.success,alignItems:'center',justifyContent:'center'},stepActive:{width:26,height:26,borderRadius:9,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},stepIdle:{width:23,height:23,borderRadius:8,backgroundColor:'#DDD8EC',alignItems:'center',justifyContent:'center'},stepText:{color:colors.white,fontWeight:'900',fontSize:11},idleText:{color:colors.muted,fontWeight:'900',fontSize:10},stepLineActive:{height:2,flex:1,backgroundColor:colors.primary},stepLine:{height:2,flex:1,backgroundColor:'#DDD8EC'},content:{padding:16,paddingBottom:27},sectionTitle:{color:colors.text,fontSize:18,fontWeight:'900',marginTop:12},sectionSub:{color:colors.muted,fontSize:10,marginTop:3,marginBottom:11},panel:{backgroundColor:colors.white,borderRadius:23,borderWidth:1,borderColor:colors.border,padding:16,marginTop:10,marginBottom:15},label:{color:colors.muted,fontSize:9,fontWeight:'900',letterSpacing:.65,marginBottom:7},labelGap:{color:colors.muted,fontSize:9,fontWeight:'900',letterSpacing:.65,marginTop:14,marginBottom:7},inputRow:{height:52,backgroundColor:colors.background,borderRadius:14,paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:9,borderWidth:1,borderColor:colors.border},inputError:{borderColor:colors.danger,backgroundColor:'#FFF5F5'},input:{flex:1,color:colors.text,fontWeight:'700',fontSize:13},error:{color:colors.danger,fontSize:9,fontWeight:'700',marginTop:5,marginLeft:3},mapButton:{marginTop:10,height:58,borderRadius:15,backgroundColor:colors.secondary,flexDirection:'row',alignItems:'center',paddingHorizontal:10},mapButtonIcon:{width:38,height:38,borderRadius:12,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},mapButtonCopy:{flex:1,paddingHorizontal:10},mapButtonTitle:{color:colors.text,fontWeight:'900',fontSize:12},mapButtonSub:{color:colors.muted,fontSize:9,marginTop:2},noteRow:{minHeight:58,borderRadius:14,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,flexDirection:'row',alignItems:'flex-start',padding:12,gap:9},noteInput:{flex:1,color:colors.text,fontSize:12,minHeight:34,textAlignVertical:'top'},deliveryRow:{flexDirection:'row',gap:10,marginBottom:15},deliveryCard:{flex:1,borderRadius:19,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,padding:14},deliveryActive:{borderWidth:2,borderColor:colors.primary,backgroundColor:colors.secondary},deliveryTitle:{color:colors.text,fontWeight:'900',fontSize:12,marginTop:9},deliveryDate:{color:colors.muted,fontSize:9,marginTop:3},deliveryPrice:{color:colors.primary,fontWeight:'900',fontSize:11,marginTop:7},methods:{flexDirection:'row',gap:10,marginBottom:14},method:{flex:1,minHeight:112,borderRadius:20,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,padding:13},methodActive:{borderWidth:2,borderColor:colors.primary,backgroundColor:colors.secondary},methodIcon:{width:40,height:40,borderRadius:13,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center',marginBottom:9},methodIconActive:{backgroundColor:colors.primary},methodTitle:{color:colors.text,fontWeight:'900',fontSize:12},methodSub:{color:colors.muted,fontSize:9,marginTop:3},methodCheck:{position:'absolute',right:10,top:10},cardPanel:{backgroundColor:colors.white,borderRadius:24,padding:15,borderWidth:1,borderColor:colors.border,marginBottom:15},cardPanelHead:{flexDirection:'row',alignItems:'center',marginBottom:18},cardPanelIcon:{width:46,height:46,borderRadius:15,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center'},cardPanelCopy:{flex:1,paddingHorizontal:11},cardPanelTitle:{color:colors.text,fontWeight:'900',fontSize:14},cardPanelSub:{color:colors.muted,fontSize:9,marginTop:3},brandDots:{width:38,height:25},brandDotOne:{position:'absolute',width:25,height:25,borderRadius:13,backgroundColor:colors.primary,left:0,opacity:.85},brandDotTwo:{position:'absolute',width:25,height:25,borderRadius:13,backgroundColor:colors.pink,right:0,opacity:.8},savedCard:{minHeight:82,borderRadius:17,padding:13,backgroundColor:colors.secondary,borderWidth:1,borderColor:'#DCD5FF',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},savedCardLabel:{color:colors.muted,fontSize:7,fontWeight:'900',letterSpacing:1},savedCardNumber:{color:colors.text,fontSize:13,fontWeight:'900',marginTop:6},savedCardMeta:{color:colors.muted,fontSize:8,marginTop:5},changeCard:{color:colors.primary,fontSize:9,fontWeight:'900'},useSavedCard:{minHeight:43,borderRadius:13,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center',marginTop:12},useSavedCardText:{color:colors.primary,fontSize:9,fontWeight:'900'},split:{flexDirection:'row',gap:10},half:{flex:1},protection:{marginTop:15,padding:11,borderRadius:13,backgroundColor:'#ECFAF7',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},protectionText:{color:colors.success,fontSize:9,fontWeight:'700'},cashInfo:{backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,borderRadius:22,padding:17,flexDirection:'row',alignItems:'center',marginBottom:15},cashIcon:{width:52,height:52,borderRadius:17,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center'},cashCopy:{flex:1,paddingLeft:13},cashTitle:{color:colors.text,fontWeight:'900',fontSize:13},cashText:{color:colors.muted,fontSize:10,lineHeight:15,marginTop:4},summary:{backgroundColor:colors.white,borderRadius:22,padding:17,borderWidth:1,borderColor:colors.border,marginTop:10},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:6},rowLabel:{color:colors.muted,fontSize:12},rowValue:{color:colors.text,fontWeight:'800',fontSize:12},strong:{color:colors.text,fontWeight:'900',fontSize:14},green:{color:colors.success},line:{height:1,backgroundColor:colors.border,marginVertical:8},total:{color:colors.primary,fontWeight:'900',fontSize:19},footer:{backgroundColor:colors.white,borderTopWidth:1,borderTopColor:colors.border,padding:13,paddingHorizontal:18,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},footerLabel:{color:colors.muted,fontSize:8,fontWeight:'800',letterSpacing:1},footerTotal:{color:colors.primary,fontWeight:'900',fontSize:21,marginTop:2},mainButton:{minHeight:54,paddingHorizontal:19,borderRadius:17,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,shadowColor:colors.primary,shadowOpacity:.22,shadowRadius:8,elevation:4},buttonText:{color:colors.white,fontWeight:'900',fontSize:12},disabled:{opacity:.4},backdrop:{flex:1,backgroundColor:'rgba(23,19,41,.55)',alignItems:'center',justifyContent:'center',padding:24},modal:{width:'100%',maxWidth:390,backgroundColor:colors.white,borderRadius:29,padding:23,alignItems:'center'},modalIcon:{width:65,height:65,borderRadius:22,backgroundColor:colors.secondary,alignItems:'center',justifyContent:'center'},modalTitle:{color:colors.text,fontSize:20,fontWeight:'900',marginTop:16},modalText:{color:colors.muted,textAlign:'center',lineHeight:19,fontSize:12,marginTop:7},modalAddress:{width:'100%',backgroundColor:colors.background,borderRadius:15,padding:12,flexDirection:'row',alignItems:'center',gap:8,marginVertical:17},addressText:{color:colors.text,fontSize:11,fontWeight:'700',flex:1},confirmButton:{width:'100%',height:55,borderRadius:17,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},cancelButton:{padding:13,marginTop:3},cancelText:{color:colors.muted,fontWeight:'800',fontSize:11},successSafe:{flex:1,backgroundColor:colors.background,alignItems:'center',justifyContent:'center',padding:27},successGlow:{width:122,height:122,borderRadius:42,backgroundColor:'#DDF8F1',alignItems:'center',justifyContent:'center'},successIcon:{width:88,height:88,borderRadius:30,backgroundColor:colors.success,alignItems:'center',justifyContent:'center'},successEyebrow:{color:colors.success,fontWeight:'900',letterSpacing:1.5,fontSize:9,marginTop:22},successTitle:{color:colors.text,fontWeight:'900',fontSize:25,marginTop:7,textAlign:'center'},successText:{color:colors.muted,textAlign:'center',lineHeight:20,fontSize:12,marginTop:8,maxWidth:290},receipt:{width:'100%',backgroundColor:colors.white,borderRadius:22,borderWidth:1,borderColor:colors.border,padding:17,marginVertical:22},homeButton:{width:'100%',maxWidth:360,height:56,borderRadius:18,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},mapSafe:{flex:1,backgroundColor:colors.background},mapHeader:{height:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},mapTitle:{color:colors.text,fontWeight:'900',fontSize:17,textAlign:'center'},mapSubtitle:{color:colors.muted,fontSize:9,textAlign:'center',marginTop:3},mapWrap:{flex:1,overflow:'hidden'},map:{...StyleSheet.absoluteFill},locationButton:{position:'absolute',right:17,bottom:18,width:50,height:50,borderRadius:17,backgroundColor:colors.white,alignItems:'center',justifyContent:'center',shadowColor:colors.black,shadowOpacity:.15,shadowRadius:10,elevation:5},mapSheet:{backgroundColor:colors.white,padding:18,borderTopLeftRadius:27,borderTopRightRadius:27},mapSheetLabel:{color:colors.muted,fontWeight:'900',fontSize:8,letterSpacing:1},selectedAddress:{flexDirection:'row',alignItems:'center',gap:9,marginTop:10,marginBottom:15},selectedAddressText:{flex:1,color:colors.text,fontWeight:'800',fontSize:12,lineHeight:17},mapConfirm:{height:55,borderRadius:17,backgroundColor:colors.primary,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8}
});
