import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LocalizedText as Text } from '@/components/Localized';

export function ShoporaSplash({ onFinish }: { onFinish: () => void }) {
  const logoScale = useRef(new Animated.Value(.58)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(18)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;
  const copyY = useRef(new Animated.Value(16)).current;
  const sparkle = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(-1)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      onFinish();
    };
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoScale, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(logoY, { toValue: 0, duration: 200, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(progress, { toValue: 1, duration: 100, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      ]),
      Animated.parallel([
        Animated.timing(copyOpacity, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(copyY, { toValue: 0, duration: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(sparkle, { toValue: 1, duration: 100, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
          Animated.timing(sparkle, { toValue: .72, duration: 100, useNativeDriver: true }),
        ]),
        Animated.timing(shine, { toValue: 1, duration: 180, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(screenOpacity, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(screenScale, { toValue: 1.035, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    animation.start(({ finished: completed }) => completed && finishOnce());
    const fallbackTimer = setTimeout(finishOnce, 900);
    return () => { clearTimeout(fallbackTimer); animation.stop(); };
  }, [copyOpacity, copyY, logoOpacity, logoScale, logoY, onFinish, progress, ring, screenOpacity, screenScale, shine, sparkle]);

  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['6%', '100%'] });
  const ringRotation = ring.interpolate({ inputRange: [0, 1], outputRange: ['-55deg', '0deg'] });
  const shineX = shine.interpolate({ inputRange: [-1, 1], outputRange: [-170, 170] });
  return <Animated.View style={[styles.screen, { opacity: screenOpacity, transform: [{ scale: screenScale }] }]}>
    <View style={styles.orbOne} /><View style={styles.orbTwo} /><View style={styles.orbThree} />
    <View style={styles.brandArea}>
      <Animated.View style={[styles.logoStage, { opacity: logoOpacity, transform: [{ translateY: logoY }, { scale: logoScale }] }]}>
        <Animated.View style={[styles.outerRing, { transform: [{ rotate: ringRotation }, { scale: ring.interpolate({ inputRange: [0, 1], outputRange: [.7, 1] }) }] }]}><View style={styles.ringDot} /></Animated.View>
        <View style={styles.logoGlow}><View style={styles.logoCard}><Image source={require('../assets/images/shopora-mark.png')} resizeMode="contain" fadeDuration={0} style={styles.logo} /><Animated.View pointerEvents="none" style={[styles.shine, { transform: [{ translateX: shineX }, { rotate: '18deg' }] }]} /></View></View>
        <Animated.View style={[styles.sparkle, { opacity: sparkle, transform: [{ scale: sparkle }, { rotate: ringRotation }] }]}><Ionicons name="sparkles" size={23} color="#FF4FA3" /></Animated.View>
      </Animated.View>
      <Animated.View style={[styles.copy, { opacity: copyOpacity, transform: [{ translateY: copyY }] }]}>
        <Text style={styles.name}>Shopora</Text>
        <View style={styles.taglineRow}><View style={styles.taglineLine} /><Text style={styles.tagline}>KƏŞF ET  ·  SEÇ  ·  SEV</Text><View style={styles.taglineLine} /></View>
      </Animated.View>
    </View>
    <View style={styles.footer}><View style={styles.progressTrack}><Animated.View style={[styles.progressFill, { width: progressWidth }]} /></View><Text style={styles.footerText}>SƏNİN ALIŞ-VERİŞ DÜNYAN</Text></View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 9999, backgroundColor: '#F7F5FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  orbOne: { position: 'absolute', width: 380, height: 380, borderRadius: 190, backgroundColor: '#E1D9FF', top: -165, right: -145, opacity: .86 },
  orbTwo: { position: 'absolute', width: 330, height: 330, borderRadius: 165, backgroundColor: '#DDF8FF', bottom: -145, left: -140, opacity: .95 },
  orbThree: { position: 'absolute', width: 145, height: 145, borderRadius: 73, backgroundColor: '#FFE0F0', right: -54, bottom: 145, opacity: .7 },
  brandArea: { alignItems: 'center', marginTop: -22 }, logoStage: { width: 238, height: 238, alignItems: 'center', justifyContent: 'center' },
  outerRing: { position: 'absolute', width: 226, height: 226, borderRadius: 113, borderWidth: 1.5, borderColor: '#C9BEFF', borderStyle: 'dashed' },
  ringDot: { position: 'absolute', left: 15, top: 28, width: 12, height: 12, borderRadius: 6, backgroundColor: '#6D4AFF', borderWidth: 3, borderColor: '#F7F5FF' },
  logoGlow: { width: 196, height: 196, borderRadius: 62, backgroundColor: 'rgba(109,74,255,.12)', alignItems: 'center', justifyContent: 'center', shadowColor: '#6D4AFF', shadowOpacity: .32, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 14 },
  logoCard: { width: 166, height: 166, borderRadius: 49, backgroundColor: '#FFFFFFF2', borderWidth: 1, borderColor: '#DDD5FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 151, height: 151 }, shine: { position: 'absolute', top: -35, bottom: -35, width: 42, backgroundColor: '#FFFFFF70' },
  sparkle: { position: 'absolute', right: 4, top: 20, width: 43, height: 43, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#FFD2E8', alignItems: 'center', justifyContent: 'center', shadowColor: '#FF4FA3', shadowOpacity: .25, shadowRadius: 9, elevation: 5 },
  copy: { alignItems: 'center' }, name: { color: '#211B4F', fontSize: 43, lineHeight: 50, fontWeight: '900', letterSpacing: -1.7, marginTop: 15 },
  taglineRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 9 }, taglineLine: { width: 25, height: 1, backgroundColor: '#C9C1E8' }, tagline: { color: '#726B8E', fontSize: 9, fontWeight: '900', letterSpacing: 1.45 },
  footer: { position: 'absolute', left: 44, right: 44, bottom: 52, alignItems: 'center' }, progressTrack: { width: '100%', height: 5, borderRadius: 3, backgroundColor: '#E4DEF3', overflow: 'hidden' }, progressFill: { height: '100%', borderRadius: 3, backgroundColor: '#6D4AFF' }, footerText: { color: '#8F89A7', fontSize: 8, fontWeight: '900', letterSpacing: 2.1, marginTop: 13 },
});
