import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { translate, TranslationKey } from '@/constants/i18n';
import { requestNavigationScrollTop, resetNavigationMotion, subscribeNavigationMotion } from '@/utils/navigationMotion';

const items = [
  { label: 'home' as TranslationKey, icon: 'home-outline', activeIcon: 'home', path: '/' },
  { label: 'wishlist' as TranslationKey, icon: 'heart-outline', activeIcon: 'heart', path: '/wishlist' },
  { label: 'cart' as TranslationKey, icon: 'bag-outline', activeIcon: 'bag', path: '/cart' },
  { label: 'profile' as TranslationKey, icon: 'person-outline', activeIcon: 'person', path: '/profile' },
] as const;

export function BottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { cartCount, language, wishlist } = useShop();
  const compact = useRef(new Animated.Value(0)).current;
  const activeIndex = Math.max(0, items.findIndex((item) => pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path))));
  const [previewIndex, setPreviewIndex] = useState(activeIndex);
  const [itemWidth, setItemWidth] = useState(0);
  const dragX = useRef(new Animated.Value(0)).current;
  const dragStart = useRef(0);
  const routeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (routeTimer.current) clearTimeout(routeTimer.current);
  }, []);
  useEffect(() => {
    setPreviewIndex(activeIndex);
    if (itemWidth) dragX.setValue(activeIndex * itemWidth);
  }, [activeIndex, dragX, itemWidth]);
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 3 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onMoveShouldSetPanResponderCapture: (_, gesture) => Math.abs(gesture.dx) > 3 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderGrant: () => {
      if (routeTimer.current) clearTimeout(routeTimer.current);
      routeTimer.current = null;
      dragX.stopAnimation((value) => { dragStart.current = value; });
    },
    onPanResponderMove: (_, gesture) => {
      if (!itemWidth) return;
      const x = Math.max(0, Math.min(itemWidth * (items.length - 1), dragStart.current + gesture.dx));
      dragX.setValue(x);
      setPreviewIndex(Math.round(x / itemWidth));
    },
    onPanResponderRelease: (_, gesture) => {
      if (!itemWidth) return;
      const x = Math.max(0, Math.min(itemWidth * (items.length - 1), dragStart.current + gesture.dx));
      const target = Math.round(x / itemWidth);
      setPreviewIndex(target);
      Animated.spring(dragX, { toValue: target * itemWidth, damping: 19, stiffness: 330, mass: .55, useNativeDriver: true }).start();
      if (target !== activeIndex) router.replace(items[target].path);
    },
    onPanResponderTerminate: () => {
      setPreviewIndex(activeIndex);
      Animated.spring(dragX, { toValue: activeIndex * itemWidth, damping: 19, stiffness: 330, mass: .55, useNativeDriver: true }).start();
    },
  }), [activeIndex, dragX, itemWidth]);
  const selectItem = (index: number) => {
    if (index === activeIndex) {
      requestNavigationScrollTop(items[index].path);
      resetNavigationMotion();
      return;
    }
    if (index === previewIndex || !itemWidth) return;
    if (routeTimer.current) clearTimeout(routeTimer.current);
    dragX.stopAnimation();
    setPreviewIndex(index);
    Animated.timing(dragX, {
      toValue: index * itemWidth,
      duration: 72,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    if (index !== activeIndex) {
      routeTimer.current = setTimeout(() => {
        routeTimer.current = null;
        router.replace(items[index].path);
      }, 76);
    }
  };
  useEffect(() => {
    resetNavigationMotion();
    const subscription = subscribeNavigationMotion((isCompact) => Animated.timing(compact, { toValue: isCompact ? 1 : 0, duration: isCompact ? 150 : 135, easing: Easing.bezier(.22, .78, .24, 1), useNativeDriver: false }).start());
    return () => subscription.remove();
  }, [compact, pathname]);
  return (
    <Animated.View style={[styles.shell, { paddingBottom: Math.max(insets.bottom - 3, 5), paddingHorizontal: compact.interpolate({ inputRange: [0, 1], outputRange: [14, 42] }), transform: [{ translateY: compact.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) }] }]}><Animated.View {...panResponder.panHandlers} onLayout={(event) => setItemWidth((event.nativeEvent.layout.width - 16) / items.length)} style={[styles.container, { height: compact.interpolate({ inputRange: [0, 1], outputRange: [66, 50] }), borderRadius: compact.interpolate({ inputRange: [0, 1], outputRange: [29, 25] }) }]}>
      <View pointerEvents="none" style={styles.glassHighlight} />
      {itemWidth > 0 && <Animated.View pointerEvents="none" style={[styles.slidingPill, { width: itemWidth, transform: [{ translateX: dragX }] }]} />}
      {items.map((item, index) => {
        const active = previewIndex === index;
        return <NavItem key={item.path} item={item} label={translate(language, item.label)} active={active} cartCount={cartCount} wishlistCount={wishlist.length} compact={compact} onSelect={() => selectItem(index)} />;
      })}
    </Animated.View></Animated.View>
  );
}

function NavItem({ item, label, active, cartCount, wishlistCount, compact, onSelect }: { item: (typeof items)[number]; label: string; active: boolean; cartCount: number; wishlistCount: number; compact: Animated.Value; onSelect: () => void }) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const receive = useRef(new Animated.Value(0)).current;
  const trackedCount = item.path === '/cart' ? cartCount : item.path === '/wishlist' ? wishlistCount : 0;
  const previousCount = useRef(trackedCount);
  useEffect(() => {
    Animated.spring(progress, { toValue: active ? 1 : 0, damping: 17, stiffness: 210, mass: .7, useNativeDriver: false }).start();
  }, [active, progress]);
  useEffect(() => {
    if (trackedCount === previousCount.current) return;
    const increased = trackedCount > previousCount.current;
    previousCount.current = trackedCount;
    if (!increased) return;
    receive.setValue(0);
    Animated.sequence([Animated.timing(receive, { toValue: 1, duration: 105, easing: Easing.out(Easing.back(2.2)), useNativeDriver: false }), Animated.spring(receive, { toValue: 0, damping: 9, stiffness: 360, useNativeDriver: false })]).start();
  }, [receive, trackedCount]);
  const pressIn = () => Animated.timing(press, { toValue: .86, duration: 85, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  const pressOut = () => Animated.spring(press, { toValue: 1, damping: 9, stiffness: 300, mass: .45, useNativeDriver: false }).start();
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={1} style={styles.item} onPress={onSelect} onPressIn={pressIn} onPressOut={pressOut}>
    <Animated.View style={[styles.iconWrap, { backgroundColor: progress.interpolate({ inputRange: [0, 1], outputRange: ['#FFFFFF00', colors.primary] }), borderColor: progress.interpolate({ inputRange: [0, 1], outputRange: ['#FFFFFF00', '#FFFFFF66'] }), shadowOpacity: Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [0, .28] }), receive.interpolate({ inputRange: [0, 1], outputRange: [0, .35] })), transform: [{ translateY: Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }), compact.interpolate({ inputRange: [0, 1], outputRange: [0, 4] })) }, { scale: Animated.multiply(Animated.multiply(press, progress.interpolate({ inputRange: [0, 1], outputRange: [.96, 1] })), receive.interpolate({ inputRange: [0, 1], outputRange: [1, 1.34] })) }, { rotate: receive.interpolate({ inputRange: [0, .5, 1], outputRange: ['0deg', '-8deg', '8deg'] }) }] }]}>
      <Ionicons name={active ? item.activeIcon : item.icon} size={22} color={active ? colors.white : '#655F76'} />
      {active && <View style={styles.statusDot} />}
      {item.path === '/cart' && cartCount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{cartCount > 9 ? '9+' : cartCount}</Text></View>}
      {item.path === '/wishlist' && wishlistCount > 0 && <View style={[styles.badge, styles.wishlistBadge]}><Text style={styles.badgeText}>{wishlistCount > 9 ? '9+' : wishlistCount}</Text></View>}
    </Animated.View>
    <Animated.View style={{ opacity: Animated.multiply(progress.interpolate({ inputRange: [0, 1], outputRange: [.72, 1] }), compact.interpolate({ inputRange: [0, .55, 1], outputRange: [1, 0, 0] })), transform: [{ translateY: compact.interpolate({ inputRange: [0, 1], outputRange: [0, 4] }) }] }}><Text numberOfLines={1} style={[styles.label, active && styles.activeLabel]}>{label}</Text></Animated.View>
  </TouchableOpacity>;
}

const styles = StyleSheet.create({
  shell: { position: 'absolute', zIndex: 50, left: 0, right: 0, bottom: -2, backgroundColor: 'transparent', paddingHorizontal: 14, paddingTop: 0 },
  container: { height: 66, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FCFAFFF0', borderRadius: 29, paddingHorizontal: 8, borderWidth: 1, borderColor: '#FFFFFF', shadowColor: '#352273', shadowOpacity: .2, shadowRadius: 22, shadowOffset: { width: 0, height: 8 }, elevation: 14, overflow: 'visible' },
  glassHighlight: { position: 'absolute', left: 13, right: 13, top: 3, height: 1, borderRadius: 1, backgroundColor: '#FFFFFF' },
  item: { flex: 1, height: 61, alignItems: 'center', justifyContent: 'center', paddingTop: 2 },
  slidingPill: { position: 'absolute', left: 8, top: 5, bottom: 5, borderRadius: 24, backgroundColor: '#EEE9FF', borderWidth: 1, borderColor: '#FFFFFF', shadowColor: colors.primaryDark, shadowOpacity: .12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  iconWrap: { width: 41, height: 33, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primaryDark, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  statusDot: { position: 'absolute', right: 4, top: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, borderWidth: 1, borderColor: colors.white },
  label: { maxWidth: 76, color: colors.muted, fontSize: 8.5, lineHeight: 11, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  activeLabel: { color: colors.primary, fontWeight: '900' },
  badge: { position: 'absolute', right: -8, top: -6, minWidth: 18, height: 18, paddingHorizontal: 3, borderRadius: 9, backgroundColor: colors.pink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  wishlistBadge: { backgroundColor: '#FF4FA3' },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: '800' },
});
