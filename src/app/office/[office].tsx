import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { setHead } from '../../db';
import { EmployeeRow } from '../../EmployeeRow';
import { useEmployees, useOfficeNames, useRefresh } from '../../employees';
import { officeMembers, officeName } from '../../offices';
import { PickerModal } from '../../PickerModal';
import { formatName } from '../../search';
import { color, font, space } from '../../theme';
import type { Employee } from '../../types';

export default function OfficeScreen() {
  const { office } = useLocalSearchParams<{ office: string }>();
  const db = useSQLiteContext();
  const employees = useEmployees();
  const refresh = useRefresh();
  const members = useMemo(() => officeMembers(employees, office), [employees, office]);
  const fullName = officeName(office, useOfficeNames());
  const [picking, setPicking] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false); // blocks a second Confirm before the first finishes

  const heads = members.filter((e) => e.isHead);
  // The roster is A–Z, and officeMembers moves Heads first, so filter the roster itself for the picker.
  const options = employees
    .filter((e) => e.office === office)
    .map((e) => ({ value: String(e.id), label: formatName(e), detail: e.status }));

  async function confirm(e: Employee) {
    if (busy.current) return;
    busy.current = true;
    try {
      await setHead(db, office, e.id);
    } catch {
      setFailed(true);
      busy.current = false;
      return;
    }
    setFailed(false);
    await refresh().catch(() => {}); // the write is done, so a failed reload is not a failed save
    ToastAndroid.show('Head of Office updated', ToastAndroid.SHORT);
    busy.current = false;
  }

  function choose(id: string) {
    setPicking(false);
    const e = members.find((m) => String(m.id) === id)!;
    Alert.alert(
      `Make ${formatName(e)} Head of ${office}?`,
      undefined,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => confirm(e) },
      ],
      { cancelable: true },
    );
  }

  const header = (
    <View style={styles.header}>
      {fullName ? <Text style={styles.fullName}>{fullName}</Text> : null}
      {members.length > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setPicking(true)}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Ionicons name="person-outline" size={20} color={color.primary} />
          <Text style={styles.buttonText}>{heads.length ? 'Change Head of Office' : 'Set Head of Office'}</Text>
        </Pressable>
      )}
      {failed && <Text style={styles.error}>Couldn't save. Try again.</Text>}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: office }} />
      <FlatList
        style={styles.screen}
        data={members}
        keyExtractor={(e) => String(e.id)}
        renderItem={({ item }) => <EmployeeRow employee={item} meta={item.status} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No Employees in this Office</Text>}
      />
      <PickerModal
        visible={picking}
        title="Head of Office"
        options={options}
        selected={heads.length === 1 ? String(heads[0].id) : ''}
        onSelect={choose}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  header: { padding: space.md, gap: space.sm },
  fullName: { fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  button: {
    minHeight: 48, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: color.primary, borderRadius: 8, backgroundColor: color.card,
  },
  buttonPressed: { backgroundColor: color.muted },
  buttonText: { fontFamily: font.bold, fontSize: 16, color: color.primary },
  error: { fontFamily: font.regular, fontSize: 14, color: color.destructive },
  separator: { height: 1, backgroundColor: color.border },
  empty: { padding: space.lg, textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
