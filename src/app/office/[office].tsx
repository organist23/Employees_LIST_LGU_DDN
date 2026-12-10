import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { EmployeeRow } from '../../EmployeeRow';
import { useEmployees, useOfficeNames } from '../../employees';
import { officeMembers, officeName } from '../../offices';
import { color, font, space } from '../../theme';

export default function OfficeScreen() {
  const { office } = useLocalSearchParams<{ office: string }>();
  const employees = useEmployees();
  const members = useMemo(() => officeMembers(employees, office), [employees, office]);
  const fullName = officeName(office, useOfficeNames());
  return (
    <>
      <Stack.Screen options={{ title: office }} />
      <FlatList
        style={styles.screen}
        data={members}
        keyExtractor={(e) => String(e.id)}
        renderItem={({ item }) => <EmployeeRow employee={item} meta={item.status} />}
        ListHeaderComponent={fullName ? <Text style={styles.fullName}>{fullName}</Text> : undefined}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No Employees in this Office</Text>}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  fullName: { padding: space.md, fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  separator: { height: 1, backgroundColor: color.border },
  empty: { padding: space.lg, textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
