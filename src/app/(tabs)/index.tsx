import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmployeeRow } from '../../EmployeeRow';
import { useEmployees } from '../../employees';
import { searchEmployees } from '../../search';
import { color, font, space } from '../../theme';

export default function Search() {
  const employees = useEmployees();
  const [query, setQuery] = useState('');
  const matches = useMemo(() => searchEmployees(employees, query), [employees, query]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={color.mutedForeground} />
        <TextInput
          accessibilityLabel="Search employees"
          placeholder="Search by name"
          placeholderTextColor={color.mutedForeground}
          value={query}
          onChangeText={setQuery}
          autoFocus
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={styles.input}
        />
        {query.length > 0 && (
          <Pressable accessibilityLabel="Clear search" accessibilityRole="button" onPress={() => setQuery('')} hitSlop={8} style={styles.clear}>
            <Ionicons name="close-circle" size={22} color={color.mutedForeground} />
          </Pressable>
        )}
      </View>
      <FlatList
        data={matches}
        keyExtractor={(m) => String(m.employee.id)}
        renderItem={({ item }) => (
          <EmployeeRow employee={item.employee} ranges={item.ranges} meta={`${item.employee.office} · ${item.employee.status}`} />
        )}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>{`No employee found for “${query.trim()}”`}</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    margin: space.md,
    paddingHorizontal: space.md,
    gap: space.sm,
    backgroundColor: color.card,
    borderWidth: 2,
    borderColor: color.primary,
    borderRadius: 8,
  },
  input: { flex: 1, height: '100%', fontFamily: font.regular, fontSize: 16, color: color.foreground },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -space.sm },
  separator: { height: 1, backgroundColor: color.border },
  empty: { padding: space.lg, textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
