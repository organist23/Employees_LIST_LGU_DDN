import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEmployees } from '../../employees';
import { shareRoster } from '../../exportRoster';
import { employeeCount, statusCounts } from '../../status';
import { color, font, space } from '../../theme';

export default function Dashboard() {
  const employees = useEmployees();
  const counts = useMemo(() => statusCounts(employees), [employees]);
  const [exporting, setExporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false); // blocks a second export before the first finishes

  async function exportExcel() {
    if (busy.current) return;
    busy.current = true;
    setExporting(true);
    setFailed(false);
    try {
      // The same list the counts above come from, so the file's rows match the total.
      await shareRoster(employees);
    } catch {
      setFailed(true);
    }
    setExporting(false);
    busy.current = false;
  }

  return (
    <FlatList
      style={styles.screen}
      data={counts}
      keyExtractor={(s) => s.status}
      ListHeaderComponent={
        <View style={styles.card} accessible accessibilityLabel={`${employeeCount(employees.length)} in total`}>
          <Text style={styles.total}>{employees.length}</Text>
          <Text style={styles.totalLabel}>{employees.length === 1 ? 'Employee' : 'Employees'}</Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.status}, ${employeeCount(item.count)}`}
          onPress={() => router.push(`/status/${encodeURIComponent(item.status)}`)}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        >
          <Text style={styles.status}>{item.status}</Text>
          <Text style={[styles.count, item.count === 0 && styles.zero]}>{item.count}</Text>
          <Ionicons name="chevron-forward" size={20} color={color.mutedForeground} />
        </Pressable>
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListFooterComponent={
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: exporting, busy: exporting }}
            disabled={exporting}
            onPress={exportExcel}
            style={({ pressed }) => [styles.export, pressed && styles.rowPressed]}
          >
            {exporting ? (
              <ActivityIndicator color={color.primary} />
            ) : (
              <Ionicons name="download-outline" size={20} color={color.primary} />
            )}
            <Text style={styles.exportText}>{exporting ? 'Exporting…' : 'Export to Excel'}</Text>
          </Pressable>
          {failed && <Text style={styles.error}>Couldn't export. Try again.</Text>}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  card: { margin: space.md, padding: space.lg, gap: space.xs, backgroundColor: color.card, borderRadius: 12, borderWidth: 1, borderColor: color.border },
  total: { fontFamily: font.bold, fontSize: 32, color: color.foreground },
  totalLabel: { fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + space.xs,
    backgroundColor: color.card,
  },
  rowPressed: { backgroundColor: color.muted },
  status: { flex: 1, fontFamily: font.bold, fontSize: 16, color: color.foreground },
  count: { fontFamily: font.bold, fontSize: 16, color: color.foreground },
  zero: { color: color.mutedForeground },
  separator: { height: 1, backgroundColor: color.border },
  footer: { padding: space.md, gap: space.sm },
  export: {
    minHeight: 48, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: color.primary, borderRadius: 8, backgroundColor: color.card,
  },
  exportText: { fontFamily: font.bold, fontSize: 16, color: color.primary },
  error: { fontFamily: font.regular, fontSize: 14, color: color.destructive },
});
