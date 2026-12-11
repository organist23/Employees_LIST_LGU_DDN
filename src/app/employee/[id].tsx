import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { deleteEmployee } from '../../db';
import { HeadTag } from '../../EmployeeRow';
import { useEmployees, useOfficeNames, useRefresh } from '../../employees';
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
  const db = useSQLiteContext();
  const employees = useEmployees();
  const employee = employees.find((e) => String(e.id) === id);
  const names = useOfficeNames();
  const refresh = useRefresh();
  const [failed, setFailed] = useState(false);
  const busy = useRef(false); // blocks a second Delete before the first finishes
  if (!employee) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>Employee not found</Text>
      </View>
    );
  }
  const fullName = officeName(employee.office, names);
  const e = employee;

  async function remove() {
    if (busy.current) return;
    busy.current = true;
    try {
      await deleteEmployee(db, e.id);
    } catch {
      setFailed(true);
      busy.current = false;
      // If they were already gone, the reload shows "Employee not found" instead of an endless retry.
      await refresh().catch(() => {});
      return;
    }
    // Leave first, so this screen never shows "Employee not found" after the reload.
    router.back();
    await refresh().catch(() => {}); // the delete is done, so a failed reload is not a failed delete
    ToastAndroid.show('Employee deleted', ToastAndroid.SHORT);
  }

  function askDelete() {
    const onlyHead = e.isHead && !employees.some((o) => o.id !== e.id && o.office === e.office && o.isHead);
    const question = `Delete ${formatName(e)}? This permanently removes them from the app.`;
    Alert.alert(
      onlyHead ? `${question} ${e.office} will have no Head of Office.` : question,
      undefined,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: remove },
      ],
      { cancelable: true },
    );
  }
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
      <Pressable
        accessibilityRole="button"
        onPress={askDelete}
        style={({ pressed }) => [styles.edit, styles.delete, pressed && styles.editPressed]}
      >
        <Ionicons name="trash-outline" size={20} color={color.destructive} />
        <Text style={[styles.editText, styles.deleteText]}>Delete</Text>
      </Pressable>
      {failed && <Text style={styles.error}>Couldn't delete. Try again.</Text>}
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
  delete: { borderColor: color.destructive },
  deleteText: { color: color.destructive },
  error: { fontFamily: font.regular, fontSize: 14, color: color.destructive },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.background },
  empty: { fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
