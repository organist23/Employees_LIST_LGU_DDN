import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { EmployeeRow } from '../../EmployeeRow';
import { useEmployees } from '../../employees';
import { color, font, space } from '../../theme';

export default function StatusScreen() {
  const { status } = useLocalSearchParams<{ status: string }>();
  const employees = useEmployees();
  const members = useMemo(() => employees.filter((e) => e.status === status), [employees, status]);
  return (
    <>
      <Stack.Screen options={{ title: status }} />
      <FlatList
        style={styles.screen}
        data={members}
        keyExtractor={(e) => String(e.id)}
        renderItem={({ item }) => <EmployeeRow employee={item} meta={item.office} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No Employees with this status</Text>}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  separator: { height: 1, backgroundColor: color.border },
  empty: { padding: space.lg, textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
