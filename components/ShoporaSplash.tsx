import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';

export function ShoporaSplash({ onFinish }: { onFinish: () => void }) {
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;
  const copyY = useRef(new Animated.Value(18)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      onFinish();
    };
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoScale, { toValue: 1, duration: 330, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 230, useNativeDriver: true }),
        Animated.timing(copyOpacity, { toValue: 1, duration: 320, delay: 80, useNativeDriver: true }),
        Animated.timing(copyY, { toValue: 0, duration: 350, delay: 80, useNativeDriver: true }),
        Animated.timing(progress, { toValue: 1, duration: 520, useNativeDriver: false }),
      ]),
      Animated.delay(70),
      Animated.timing(screenOpacity, { toValue: 0, duration: 190, useNativeDriver: true }),
    ]);
    animation.start(({ finished: completed }) => {
      if (completed) finishOnce();
    });
    const fallbackTimer = setTimeout(finishOnce, 1400);
    return () => {
      clearTimeout(fallbackTimer);
      animation.stop();
    };
  }, [copyOpacity, copyY, logoOpacity, logoScale, onFinish, progress, screenOpacity]);

  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['8%', '100%'] });
  return <Animated.View style={[styles.screen, { opacity: screenOpacity }]}>
    <View style={styles.orbOne} /><View style={styles.orbTwo} /><View style={styles.orbThree} />
    <View style={styles.brandArea}>
      <Animated.View style={[styles.logoGlow, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoCard}><Image source={require('../assets/images/shopora-mark.png')} resizeMode="contain" fadeDuration={0} style={styles.logo} /></View>
      </Animated.View>
      <Animated.View style={{ opacity: copyOpacity, transform: [{ translateY: copyY }], alignItems: 'center' }}>
        <Text style={styles.name}>Shopora</Text>
        <Text style={styles.tagline}>Kəşf et  ·  Seç  ·  Sev</Text>
      </Animated.View>
    </View>
    <View style={styles.footer}><View style={styles.progressTrack}><Animated.View style={[styles.progressFill, { width: progressWidth }]} /></View><Text style={styles.footerText}>SƏNİN ALIŞ-VERİŞ DÜNYAN</Text></View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 9999, backgroundColor: '#F7F5FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  orbOne: { position: 'absolute', width: 330, height: 330, borderRadius: 165, backgroundColor: '#E4DEFF', top: -120, right: -120, opacity: 0.8 },
  orbTwo: { position: 'absolute', width: 290, height: 290, borderRadius: 145, backgroundColor: '#DDF8FF', bottom: -115, left: -115, opacity: 0.95 },
  orbThree: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: '#FFE4F2', right: -45, bottom: 155, opacity: 0.72 },
  brandArea: { alignItems: 'center', marginTop: -25 },
  logoGlow: { width: 205, height: 205, borderRadius: 62, backgroundColor: 'rgba(109,74,255,.10)', alignItems: 'center', justifyContent: 'center', shadowColor: '#6D4AFF', shadowOpacity: 0.28, shadowRadius: 28, shadowOffset: { width: 0, height: 14 }, elevation: 13 },
  logoCard: { width: 174, height: 174, borderRadius: 51, backgroundColor: 'rgba(255,255,255,.88)', borderWidth: 1, borderColor: '#E1DBFF', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 157, height: 157 },
  name: { color: '#211B4F', fontSize: 42, fontWeight: '900', letterSpacing: -1.5, marginTop: 25 },
  tagline: { color: '#726B8E', fontSize: 12, fontWeight: '700', letterSpacing: 1.3, marginTop: 8 },
  footer: { position: 'absolute', left: 46, right: 46, bottom: 55, alignItems: 'center' },
  progressTrack: { width: '100%', height: 5, borderRadius: 3, backgroundColor: '#E5E0F4', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: '#6D4AFF' },
  footerText: { color: '#8F89A7', fontSize: 8, fontWeight: '900', letterSpacing: 2.1, marginTop: 13 },
});
