import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HeadTag } from '../../EmployeeRow';
import { useEmployees, useOfficeNames } from '../../employees';
import { officeName } from '../../offices';
import { formatName } from '../../search';
import { color, font, space } from '../../theme';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export default function EmployeeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const employee = useEmployees().find((e) => String(e.id) === id);
  const names = useOfficeNames();
  if (!employee) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>Employee not found</Text>
      </View>
    );
  }
  const fullName = officeName(employee.office, names);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.name}>
          {formatName(employee)}
        </Text>
        {employee.isHead && (
          <View style={styles.tagRow}>
            <HeadTag label={`Head of ${employee.office}`} />
          </View>
        )}
        <Field label="Office">
          <Text style={styles.value}>{employee.office}</Text>
          {fullName !== '' && <Text style={styles.subValue}>{fullName}</Text>}
        </Field>
        <Field label="Employment Status">
          <Text style={styles.value}>{employee.status}</Text>
        </Field>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/employee-form?id=${employee.id}`)}
        style={({ pressed }) => [styles.edit, pressed && styles.editPressed]}
      >
        <Ionicons name="create-outline" size={20} color={color.primary} />
        <Text style={styles.editText}>Edit</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { padding: space.md, gap: space.md },
  card: { gap: space.md, padding: space.lg, backgroundColor: color.card, borderRadius: 12, borderWidth: 1, borderColor: color.border },
  name: { fontFamily: font.bold, fontSize: 20, color: color.foreground },
  tagRow: { flexDirection: 'row', marginTop: -space.sm },
  field: { gap: space.xs },
  label: { fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  value: { fontFamily: font.bold, fontSize: 16, color: color.foreground },
  subValue: { fontFamily: font.regular, fontSize: 16, color: color.foreground },
  edit: {
    minHeight: 48, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: color.primary, borderRadius: 8, backgroundColor: color.card,
  },
  editPressed: { backgroundColor: color.muted },
  editText: { fontFamily: font.bold, fontSize: 16, color: color.primary },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.background },
  empty: { fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
