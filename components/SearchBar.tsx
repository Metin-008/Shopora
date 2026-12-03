import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LocalizedTextInput as TextInput } from '@/components/Localized';
import { colors } from '@/constants/colors';
import { useShop } from '@/context/ShopContext';
import { translate } from '@/constants/i18n';

type Props = { value: string; onChangeText: (text: string) => void; onFilter?: () => void; filterActive?: boolean };

export function SearchBar({ value, onChangeText, onFilter, filterActive }: Props) {
  const { language } = useShop();
  return (
    <View style={styles.container}>
      <View style={styles.searchIcon}><Ionicons name="search-outline" size={20} color={colors.primary} /></View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={translate(language, 'search')}
        placeholderTextColor="#A7A7AF"
        style={styles.input}
      />
      {value.length > 0 && <TouchableOpacity style={styles.clear} onPress={() => onChangeText('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></TouchableOpacity>}
      <TouchableOpacity style={[styles.filter, filterActive && styles.filterActive]} activeOpacity={0.8} onPress={onFilter}>
        <Ionicons name={filterActive ? 'options' : 'options-outline'} size={20} color={colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 62, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 21, paddingLeft: 8, paddingRight: 7, borderWidth: 1, borderColor: colors.border, shadowColor: '#2D1B7A', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  searchIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, height: '100%', paddingHorizontal: 11, color: colors.text, fontSize: 14, fontWeight: '600' },
  clear: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  filter: { width: 47, height: 47, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  filterActive: { backgroundColor: colors.pink },
});
