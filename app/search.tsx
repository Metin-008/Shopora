import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LocalizedText as Text } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { products } from '@/data/products';
import { useShop } from '@/context/ShopContext';

const SEARCH_KEY = '@shopora/recent-searches';
const popular = ['simsiz qulaqlıq', 'smart saat', 'idman ayaqqabısı', 'ev dekoru', 'çanta'];
const secondHand = ['Xalça', 'Stul', 'Divan', 'Pulqabı', 'Planşet'];

export default function SearchScreen() {
  const params = useLocalSearchParams<{ query?: string; category?: string; image?: string }>();
  const initialQuery = typeof params.query === 'string' ? params.query : '';
  const [query, setQuery] = useState(initialQuery);
  const [recent, setRecent] = useState<string[]>([]);
  const [visualUri, setVisualUri] = useState<string | undefined>(typeof params.image === 'string' ? params.image : undefined);
  const { addToCart, showToast } = useShop();
  const entrance = useRef(new Animated.Value(0)).current;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const leaving = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(SEARCH_KEY).then((saved) => saved && setRecent(JSON.parse(saved))).catch(() => undefined);
    const animation = Animated.timing(entrance, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [entrance]);

  const goBack = () => {
    if (leaving.current) return;
    leaving.current = true;
    entrance.stopAnimation();
    input.current?.blur();
    router.back();
    requestAnimationFrame(() => Keyboard.dismiss());
  };

  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('az');
    if (!term) return [];
    const categoryMatches = params.category ? products.filter((item) => item.category === params.category) : products;
    const textMatches = categoryMatches.filter((item) => `${item.name} ${item.category} ${item.description}`.toLocaleLowerCase('az').includes(term));
    return textMatches.slice(0, 24);
  }, [params.category, query]);

  const searchFor = (value = query) => {
    const clean = value.trim();
    if (!clean) return;
    setQuery(clean);
    const next = [clean, ...recent.filter((item) => item !== clean)].slice(0, 8);
    setRecent(next);
    AsyncStorage.setItem(SEARCH_KEY, JSON.stringify(next)).catch(() => undefined);
  };

  const pickImage = async (source: 'camera' | 'library' = 'library') => {
    const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { showToast(source === 'camera' ? 'Kamera icazəsi lazımdır' : 'Şəkillərə giriş icazəsi lazımdır'); return; }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, quality: .82 };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled) {
      setVisualUri(result.assets[0].uri);
      setQuery('');
      showToast(source === 'camera' ? 'Foto çəkildi — oxşar məhsullar göstərilir' : 'Şəkil seçildi — oxşar məhsullar göstərilir');
    }
  };

  const openProduct = (id: string) => {
    if (query.trim()) searchFor();
    router.push(`/product/${id}`);
  };

  const displayed = visualUri ? products.filter((item) => item.oldPrice).slice(0, 12) : results;

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Animated.View style={{ opacity: entrance }}><TouchableOpacity style={styles.back} onPress={goBack} hitSlop={10}><Ionicons name="arrow-back" size={27} color={colors.text} /></TouchableOpacity></Animated.View>
        <Animated.View style={[styles.searchBox, { opacity: entrance, transform: [{ scaleX: entrance.interpolate({ inputRange: [0, 1], outputRange: [.97, 1] }) }] }]}><Ionicons name="search" size={20} color={colors.primary} /><TextInput ref={input} value={query} onChangeText={(text) => { setQuery(text); if (text) setVisualUri(undefined); }} onSubmitEditing={() => searchFor()} returnKeyType="search" placeholder="Marka, məhsul və ya kateqoriya axtar" placeholderTextColor="#9692A5" style={styles.input} />{!!query && <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></TouchableOpacity>}</Animated.View>
        <Animated.View style={{ opacity: entrance }}><TouchableOpacity style={styles.scan} onPress={() => pickImage('camera')} hitSlop={8}><Ionicons name="camera-outline" size={27} color={colors.text} /></TouchableOpacity></Animated.View>
      </View>

      <Animated.View style={[styles.flex, { opacity: entrance }]}> 
        {(query.trim() || visualUri) ? <FlatList data={displayed} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.results} initialNumToRender={6} maxToRenderPerBatch={5} updateCellsBatchingPeriod={45} windowSize={5} removeClippedSubviews={Platform.OS === 'android'}
          ListHeaderComponent={<View style={styles.resultHeader}><View><Text style={styles.resultTitle}>{visualUri ? 'Şəkilə oxşar məhsullar' : 'Axtarış nəticələri'}</Text><Text style={styles.resultSub}>{displayed.length} uyğun məhsul tapıldı</Text></View>{visualUri && <TouchableOpacity style={styles.selectedImage} onPress={() => pickImage('camera')}><Image source={{ uri: visualUri }} style={styles.selectedImagePhoto} /><Ionicons name="camera" size={13} color={colors.white} style={styles.selectedCamera} /></TouchableOpacity>}</View>}
          renderItem={({ item, index }) => <AnimatedProduct item={item} index={index} onOpen={() => openProduct(item.id)} onAdd={() => addToCart(item)} />}
          ListEmptyComponent={<View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="search-outline" size={35} color={colors.primary} /></View><Text style={styles.emptyTitle}>Uyğun məhsul tapılmadı</Text><Text style={styles.emptyText}>Başqa marka, məhsul adı və ya kateqoriya yaz.</Text><TouchableOpacity style={styles.emptyButton} onPress={() => pickImage('camera')}><Ionicons name="camera-outline" size={18} color={colors.white} /><Text style={styles.emptyButtonText}>Foto çəkib axtar</Text></TouchableOpacity></View>}
        /> : <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.discovery}>
          <TouchableOpacity style={styles.cameraBanner} onPress={() => pickImage('camera')} activeOpacity={.82}><View style={styles.cameraIcon}><Ionicons name="camera" size={27} color={colors.white} /></View><View style={styles.grow}><Text style={styles.cameraTitle}>Axtardığın məhsulu tapa bilmirsən?</Text><Text style={styles.cameraText}>Foto çək, vizual axtarışla oxşarlarını tapaq.</Text></View><Ionicons name="chevron-forward" size={22} color={colors.white} /></TouchableOpacity>
          <TouchableOpacity style={styles.aiBanner} onPress={() => router.push('/account/assistant')}><View style={styles.aiIcon}><Ionicons name="sparkles" size={24} color={colors.primary} /></View><View style={styles.grow}><Text style={styles.aiSmall}>SƏNƏ ÖZƏL TÖVSİYƏLƏR</Text><Text style={styles.aiTitle}>Shopora AI-dan soruş <Text style={styles.beta}> BETA </Text></Text></View><Ionicons name="arrow-forward" size={21} color={colors.primary} /></TouchableOpacity>

          {recent.length > 0 && <><SectionHeader title="Son axtarışların" action="Təmizlə" onPress={() => { setRecent([]); AsyncStorage.removeItem(SEARCH_KEY); }} /><View style={styles.chips}>{recent.map((item) => <TouchableOpacity key={item} style={styles.recentChip} onPress={() => searchFor(item)}><Ionicons name="time-outline" size={15} color={colors.muted} /><Text style={styles.recentText}>{item}</Text></TouchableOpacity>)}</View></>}

          <SectionHeader title="Əvvəl baxdıqların" action="Hamısını gör" onPress={() => router.push('/account/history')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.viewedRow}>{products.slice(0, 5).map((item) => <TouchableOpacity key={item.id} style={styles.viewedCard} onPress={() => openProduct(item.id)}><Image source={{ uri: item.image }} style={styles.viewedImage} /><Text numberOfLines={1} style={styles.viewedName}>{item.name}</Text><Text style={styles.viewedPrice}>₼{item.price.toFixed(2)}</Text></TouchableOpacity>)}</ScrollView>

          <SectionHeader title="Sənə özəl məhsullar" action="Hamısını gör" onPress={() => router.replace('/')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>{products.slice(5, 11).map((item) => <TouchableOpacity key={item.id} style={styles.miniProduct} onPress={() => openProduct(item.id)}><Image source={{ uri: item.image }} style={styles.miniImage} />{item.oldPrice && <View style={styles.saleStrip}><Text style={styles.saleText}>XÜSUSİ QİYMƏT</Text></View>}<Text numberOfLines={2} style={styles.miniName}>{item.name}</Text><Text style={styles.miniPrice}>₼{item.price.toFixed(2)}</Text></TouchableOpacity>)}</ScrollView>

          <SectionHeader title="🔥 Populyar axtarışlar" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popularRow}>{popular.map((item) => <TouchableOpacity key={item} style={styles.popularChip} onPress={() => searchFor(item)}><Text style={styles.popularText}>🔥 {item}</Text></TouchableOpacity>)}</ScrollView>
          <SectionHeader title="İkinci əl populyar" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popularRow}>{secondHand.map((item) => <TouchableOpacity key={item} style={styles.secondChip} onPress={() => searchFor(item)}><Ionicons name="search-outline" size={15} color={colors.muted} /><Text style={styles.secondText}>{item}</Text></TouchableOpacity>)}</ScrollView>
        </ScrollView>}
      </Animated.View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function SectionHeader({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) { return <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text>{action && <TouchableOpacity onPress={onPress} style={styles.sectionAction}><Text style={styles.sectionActionText}>{action}</Text><Ionicons name="chevron-forward" size={16} color={colors.primary} /></TouchableOpacity>}</View>; }

function AnimatedProduct({ item, index, onOpen, onAdd }: { item: (typeof products)[number]; index: number; onOpen: () => void; onAdd: () => void }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(value, { toValue: 1, duration: 180, delay: Math.min(index, 5) * 18, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [index, value]);
  return <Animated.View style={{ opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}><TouchableOpacity style={styles.resultCard} onPress={onOpen}><Image source={{ uri: item.image }} style={styles.resultImage} /><View style={styles.resultCopy}><Text numberOfLines={2} style={styles.resultName}>{item.name}</Text><View style={styles.rating}><Ionicons name="star" size={13} color={colors.warning} /><Text style={styles.ratingText}>{item.rating} · {item.reviews} rəy</Text></View><Text style={styles.resultPrice}>₼{item.price.toFixed(2)}</Text></View><TouchableOpacity style={styles.add} onPress={(event) => { event.stopPropagation(); onAdd(); }}><Ionicons name="bag-add-outline" size={19} color={colors.white} /></TouchableOpacity></TouchableOpacity></Animated.View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 }, grow: { flex: 1 }, header: { height: 70, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 }, back: { width: 38, height: 45, alignItems: 'center', justifyContent: 'center' }, scan: { width: 39, height: 45, alignItems: 'center', justifyContent: 'center' }, searchBox: { flex: 1, height: 47, paddingHorizontal: 13, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F2F0F8', borderWidth: 1, borderColor: '#E8E3F5' }, input: { flex: 1, height: '100%', color: colors.text, fontSize: 13 }, discovery: { padding: 14, paddingBottom: 35 }, cameraBanner: { minHeight: 86, borderRadius: 20, backgroundColor: '#2A2730', padding: 13, flexDirection: 'row', alignItems: 'center', gap: 11 }, cameraIcon: { width: 49, height: 49, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, cameraTitle: { color: colors.white, fontSize: 12, fontWeight: '900' }, cameraText: { color: '#D2CEDA', fontSize: 9, lineHeight: 13, marginTop: 4 }, aiBanner: { minHeight: 88, marginTop: 13, borderRadius: 24, backgroundColor: '#FFF0F5', borderWidth: 1, borderColor: '#FFD1E2', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 11 }, aiIcon: { width: 49, height: 49, borderRadius: 17, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }, aiSmall: { color: colors.muted, fontSize: 8, fontWeight: '800' }, aiTitle: { color: colors.primary, fontSize: 15, fontWeight: '900', marginTop: 5 }, beta: { backgroundColor: colors.pink, color: colors.white, fontSize: 8 }, sectionHead: { marginTop: 25, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '900' }, sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2 }, sectionActionText: { color: colors.primary, fontSize: 10, fontWeight: '900' }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, recentChip: { minHeight: 38, borderRadius: 19, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }, recentText: { color: colors.text, fontSize: 10, fontWeight: '700' }, viewedRow: { gap: 10 }, viewedCard: { width: 121, backgroundColor: colors.white, borderRadius: 17, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', paddingBottom: 9 }, viewedImage: { width: '100%', height: 121, backgroundColor: '#EEE' }, viewedName: { color: colors.text, fontSize: 9, fontWeight: '800', marginHorizontal: 8, marginTop: 7 }, viewedPrice: { color: colors.primary, fontSize: 11, fontWeight: '900', marginHorizontal: 8, marginTop: 4 }, productRow: { gap: 10 }, miniProduct: { width: 146, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', paddingBottom: 10 }, miniImage: { width: '100%', height: 142, backgroundColor: '#EEE' }, saleStrip: { height: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, saleText: { color: colors.white, fontSize: 8, fontWeight: '900' }, miniName: { color: colors.text, fontSize: 9, lineHeight: 13, fontWeight: '700', marginHorizontal: 8, marginTop: 7 }, miniPrice: { color: colors.primary, fontSize: 13, fontWeight: '900', marginHorizontal: 8, marginTop: 5 }, popularRow: { gap: 8 }, popularChip: { height: 42, borderRadius: 21, backgroundColor: '#FFF4EC', borderWidth: 1, borderColor: '#FFDCC4', paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' }, popularText: { color: colors.text, fontSize: 11, fontWeight: '700' }, secondChip: { height: 42, borderRadius: 21, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }, secondText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  results: { padding: 14, paddingBottom: 30 }, resultHeader: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }, resultTitle: { color: colors.text, fontSize: 19, fontWeight: '900' }, resultSub: { color: colors.muted, fontSize: 9, marginTop: 4 }, selectedImage: { width: 49, height: 49, borderRadius: 15, overflow: 'hidden' }, selectedImagePhoto: { width: '100%', height: '100%' }, selectedCamera: { position: 'absolute', right: 4, bottom: 4 }, resultCard: { minHeight: 116, backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 9, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }, resultImage: { width: 94, height: 96, borderRadius: 15, backgroundColor: '#EEE' }, resultCopy: { flex: 1, paddingHorizontal: 11 }, resultName: { color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: '900' }, rating: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 7 }, ratingText: { color: colors.muted, fontSize: 8 }, resultPrice: { color: colors.primary, fontSize: 15, fontWeight: '900', marginTop: 8 }, add: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, empty: { alignItems: 'center', paddingVertical: 75 }, emptyIcon: { width: 70, height: 70, borderRadius: 24, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '900', marginTop: 14 }, emptyText: { color: colors.muted, fontSize: 10, marginTop: 6 }, emptyButton: { height: 44, borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 15, marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 7 }, emptyButtonText: { color: colors.white, fontSize: 9, fontWeight: '900' },
});
