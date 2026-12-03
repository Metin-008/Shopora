import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';

export function AppToast() {
  const { toastMessage } = useShop();
  const insets = useSafeAreaInsets();
  if (!toastMessage) return null;

  const appearance = {
    success: { color: colors.success, border: '#BDEBDF' },
    error: { color: colors.danger, border: '#F3C5C7' },
    warning: { color: '#F59E0B', border: '#F8D99A' },
    info: { color: colors.primary, border: '#CFC7FF' },
    cart: { color: colors.primary, border: '#CFC7FF' },
    coupon: { color: colors.pink, border: '#FFC8E2' },
    delete: { color: colors.danger, border: '#F3C5C7' },
    location: { color: colors.teal, border: '#BCEBE4' },
    message: { color: colors.accent, border: '#BDEBFA' },
    payment: { color: colors.primaryDark, border: '#CBC1F8' },
  }[toastMessage.kind];

  return (
    <View pointerEvents="none" style={[styles.toast, { top: insets.top + 10, borderColor: appearance.border }]}>
      <View style={[styles.icon, { backgroundColor: appearance.color }]}><Ionicons name={toastMessage.icon} size={18} color={colors.white} /></View>
      <View style={styles.copy}><Text style={styles.kind}>{kindLabels[toastMessage.kind]}</Text><Text style={styles.text}>{toastMessage.message}</Text></View>
    </View>
  );
}

const kindLabels = { success: 'Uğurlu', error: 'Xəta', warning: 'Diqqət', info: 'Məlumat', cart: 'Səbət', coupon: 'Kupon', delete: 'Silindi', location: 'Ünvan', message: 'Mesaj', payment: 'Ödəniş' } as const;

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: 20, right: 20, minHeight: 62, zIndex: 1000, elevation: 20, borderRadius: 19, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: colors.white, borderWidth: 1, flexDirection: 'row', alignItems: 'center', shadowColor: '#21164B', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 7 } },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  copy: { flex: 1 }, kind: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
  text: { color: colors.text, fontSize: 12, fontWeight: '800' },
});
