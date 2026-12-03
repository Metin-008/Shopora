import { Ionicons } from '@expo/vector-icons';
import { Animated, StyleSheet, TouchableOpacity } from 'react-native';
import { LocalizedText as Text } from '@/components/Localized';
import { useEffect, useRef } from 'react';
import { colors } from '@/constants/colors';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Props = { name: string; icon: IconName; color: string; active?: boolean; onPress: () => void };

export function CategoryCard({ name, icon, color, active, onPress }: Props) {
  const scale = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => { Animated.spring(scale, { toValue: active ? 1 : 0, friction: 6, tension: 90, useNativeDriver: true }).start(); }, [active, scale]);
  return (
    <TouchableOpacity onPress={onPress} style={styles.wrapper} activeOpacity={0.75}>
      <Animated.View style={[styles.icon, { backgroundColor: active ? colors.primary : color, transform: [{ translateY: scale.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }, { scale: scale.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }, active && styles.activeIcon]}> 
        <Ionicons name={icon} size={24} color={active ? colors.white : colors.text} />
      </Animated.View>
      <Text style={[styles.label, active && styles.activeLabel]}>{name}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: 82, alignItems: 'center', marginRight: 8 },
  icon: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderWidth: 1, borderColor: 'rgba(109,74,255,.10)' },
  activeIcon: { shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 5, transform: [{ translateY: -2 }] },
  label: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  activeLabel: { color: colors.primary },
});
