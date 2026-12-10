import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEmployees } from '../employees';
import { formatName, searchEmployees, type Match } from '../search';
import { color, font, space } from '../theme';

function Highlighted({ name, ranges }: { name: string; ranges: Match['ranges'] }) {
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const [from, end] of ranges) {
    const start = Math.max(from, at); // overlapping word matches
    if (start >= end) continue;
    if (start > at) parts.push({ text: name.slice(at, start), hit: false });
    parts.push({ text: name.slice(start, end), hit: true });
    at = end;
  }
  if (at < name.length) parts.push({ text: name.slice(at), hit: false });
  return (
    <Text testID="employee-name" accessibilityLabel={name} style={styles.name} numberOfLines={2}>
      {parts.map((p, i) => (
        <Text key={i} style={p.hit && styles.hit}>
          {p.text}
        </Text>
      ))}
    </Text>
  );
}

function Row({ match }: { match: Match }) {
  const e = match.employee;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/employee/${e.id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.nameLine}>
        <Highlighted name={formatName(e)} ranges={match.ranges} />
        {e.isHead && <Text style={styles.tag}>Head</Text>}
      </View>
      <Text style={styles.meta}>{`${e.office} · ${e.status}`}</Text>
    </Pressable>
  );
}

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
        renderItem={({ item }) => <Row match={item} />}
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
  row: { minHeight: 56, paddingHorizontal: space.md, paddingVertical: space.sm + space.xs, backgroundColor: color.card, justifyContent: 'center' },
  rowPressed: { backgroundColor: color.muted },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1, fontFamily: font.bold, fontSize: 16, color: color.foreground },
  hit: { color: color.accent, textDecorationLine: 'underline' },
  tag: {
    fontFamily: font.bold,
    fontSize: 12,
    color: color.onPrimary,
    backgroundColor: color.primary,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  meta: { marginTop: space.xs, fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  separator: { height: 1, backgroundColor: color.border },
  empty: { padding: space.lg, textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
