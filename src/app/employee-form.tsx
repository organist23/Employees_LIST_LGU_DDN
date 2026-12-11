import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, ToastAndroid, View } from 'react-native';
import { addEmployee, addOffice, updateEmployee } from '../db';
import { findDuplicate, officeKey, toSeedEmployee, validateEmployee, validateOffice, type EmployeeForm, type FormErrors } from '../employeeForm';
import { useEmployees, useOfficeNames, useRefresh } from '../employees';
import { allOffices, officeName } from '../offices';
import { PickerModal } from '../PickerModal';
import { formatName } from '../search';
import { color, font, space } from '../theme';
import { STATUSES, type Employee } from '../types';

const EMPTY: EmployeeForm = { lastName: '', firstName: '', middleName: '', suffix: '', office: '', status: '', isHead: false };

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{required ? `${label} *` : label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function Input({ label, value, onChangeText }: { label: string; value: string; onChangeText: (s: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChangeText}
      autoCapitalize="characters"
      autoCorrect={false}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.input, focused && styles.inputFocused]}
    />
  );
}

function Choice({ label, text, placeholder, onPress }: { label: string; text: string; placeholder: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.input, styles.choice, pressed && styles.pressed]}>
      <Text style={text ? styles.choiceText : styles.placeholder}>{text || placeholder}</Text>
    </Pressable>
  );
}

const askDuplicate = (dup: Employee) =>
  new Promise<boolean>((resolve) =>
    Alert.alert('Possible duplicate', `${formatName(dup)} already works in ${dup.office}.`, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Save anyway', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );

const fromEmployee = (e: Employee): EmployeeForm => ({
  lastName: e.lastName, firstName: e.firstName, middleName: e.middleName, suffix: e.suffix,
  office: e.office, status: e.status, isHead: e.isHead,
});

export default function EmployeeFormScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const employees = useEmployees();
  const names = useOfficeNames();
  const refresh = useRefresh();
  const editing = id ? employees.find((e) => String(e.id) === id) : undefined;
  const [initial] = useState<EmployeeForm>(() => (editing ? fromEmployee(editing) : EMPTY));
  const [form, setForm] = useState<EmployeeForm>(initial);
  const [headNote, setHeadNote] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [picker, setPicker] = useState<'office' | 'status' | null>(null);
  const [newOffice, setNewOffice] = useState<{ abbr: string; fullName: string; error: string } | null>(null);
  const busy = useRef(false); // blocks a second Save before the first finishes
  const officeBusy = useRef(false); // same for Add Office

  const set = (patch: Partial<EmployeeForm>) => setForm((f) => ({ ...f, ...patch }));
  const offices = useMemo(() => allOffices(employees, names), [employees, names]);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const [discarded, setDiscarded] = useState<{ action: Parameters<typeof navigation.dispatch>[0] } | null>(null);
  usePreventRemove(dirty && !done && !discarded, ({ data }) =>
    // Mid-save, stay put: a Discard could not stop the write.
    busy.current ? undefined : Alert.alert('Discard changes?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => setDiscarded({ action: data.action }) },
    ]),
  );
  // Leave only after the re-render that lifts the guard, or the guard stops the leave again.
  useEffect(() => {
    if (done) router.back();
  }, [done]);
  useEffect(() => {
    if (discarded) navigation.dispatch(discarded.action);
  }, [discarded, navigation]);

  function chooseOffice(office: string) {
    // Back to the Office they head, still meant as Head: keep the mark.
    if (editing?.isHead && office === editing.office && (headNote || form.isHead)) {
      set({ office, isHead: true });
      setHeadNote(false);
    } else if (editing?.isHead && form.isHead && office !== form.office) {
      // A Head of Office moved to another Office is no longer its Head (spec US-7).
      set({ office, isHead: false });
      setHeadNote(true);
    } else set({ office });
  }

  async function save() {
    if (busy.current) return;
    busy.current = true;
    const found = validateEmployee(form);
    setErrors(found);
    const dup = Object.keys(found).length ? undefined : findDuplicate(employees, form, editing?.id);
    if (Object.keys(found).length || (dup && !(await askDuplicate(dup)))) {
      busy.current = false;
      return;
    }
    setSaving(true);
    setFailed(false);
    try {
      if (editing) await updateEmployee(db, editing.id, toSeedEmployee(form));
      else await addEmployee(db, toSeedEmployee(form));
    } catch {
      setFailed(true);
      setSaving(false);
      busy.current = false;
      return;
    }
    // The write is done: a failed reload must not invite a retry that saves twice. The next reload catches up.
    await refresh().catch(() => {});
    ToastAndroid.show(editing ? 'Changes saved' : 'Employee added', ToastAndroid.SHORT);
    setDone(true);
  }

  async function saveOffice() {
    if (!newOffice || officeBusy.current) return;
    const problem = validateOffice(newOffice.abbr, offices);
    if (problem) return setNewOffice({ ...newOffice, error: problem });
    const abbr = officeKey(newOffice.abbr);
    officeBusy.current = true;
    try {
      await addOffice(db, { abbr, fullName: newOffice.fullName.replace(/\s+/g, ' ').trim() });
    } catch (e) {
      officeBusy.current = false;
      // Saved earlier but not yet reloaded into the list: say so, a retry can't help.
      const taken = /UNIQUE/.test(String(e));
      setNewOffice({ ...newOffice, error: taken ? `${abbr} already exists` : "Couldn't save. Try again." });
      return;
    }
    await refresh().catch(() => {}); // same as save(): the Office exists, so don't report a failure
    chooseOffice(abbr);
    setNewOffice(null);
    setPicker(null);
    officeBusy.current = false;
  }

  if (id && !editing && !done) {
    return <Text style={[styles.label, styles.content]}>Employee not found</Text>;
  }

  const officeText = form.office ? [form.office, officeName(form.office, names)].filter(Boolean).join(' · ') : '';

  return (
    <>
      <Stack.Screen options={{ title: editing ? 'Edit employee' : 'Add employee' }} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="Last name" required error={errors.lastName}>
          <Input label="Last name" value={form.lastName} onChangeText={(lastName) => set({ lastName })} />
        </Field>
        <Field label="First name" required error={errors.firstName}>
          <Input label="First name" value={form.firstName} onChangeText={(firstName) => set({ firstName })} />
        </Field>
        <Field label="Middle name">
          <Input label="Middle name" value={form.middleName} onChangeText={(middleName) => set({ middleName })} />
        </Field>
        <Field label="Suffix">
          <Input label="Suffix" value={form.suffix} onChangeText={(suffix) => set({ suffix })} />
        </Field>
        <Field label="Office" required error={errors.office}>
          <Choice label="Office" text={officeText} placeholder="Tap to choose" onPress={() => setPicker('office')} />
        </Field>
        <Field label="Employment Status" required error={errors.status}>
          <Choice label="Employment Status" text={form.status} placeholder="Tap to choose" onPress={() => setPicker('status')} />
        </Field>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Head of Office</Text>
          <Switch
            accessibilityLabel="Head of Office"
            value={form.isHead}
            onValueChange={(isHead) => {
              set({ isHead });
              if (isHead) setHeadNote(false);
            }}
            trackColor={{ true: color.accent, false: color.border }}
            thumbColor={color.card}
          />
        </View>
        {headNote && <Text style={styles.label}>Head of Office removed: moved to another Office</Text>}
        {failed && <Text style={styles.error}>Couldn't save. Try again.</Text>}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: saving, busy: saving }}
          disabled={saving}
          onPress={save}
          style={({ pressed }) => [styles.button, (pressed || saving) && styles.buttonDim]}
        >
          {saving ? (
            <View style={styles.savingRow}>
              <ActivityIndicator color={color.onPrimary} />
              <Text style={styles.buttonText}>Saving…</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>Save</Text>
          )}
        </Pressable>
      </ScrollView>

      <PickerModal
        visible={picker === 'status'}
        title="Employment Status"
        options={STATUSES.map((s) => ({ value: s, label: s }))}
        selected={form.status}
        onSelect={(status) => {
          set({ status: status as EmployeeForm['status'] });
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
      <PickerModal
        visible={picker === 'office'}
        title="Office"
        options={offices.map((o) => ({ value: o, label: o, detail: officeName(o, names) }))}
        selected={form.office}
        onSelect={(office) => {
          chooseOffice(office);
          setPicker(null);
        }}
        onClose={() => {
          setPicker(null);
          setNewOffice(null);
        }}
        footer={
          newOffice ? (
            <>
              <Text style={styles.label}>New Office abbreviation *</Text>
              <TextInput
                accessibilityLabel="New Office abbreviation"
                value={newOffice.abbr}
                onChangeText={(abbr) => setNewOffice({ ...newOffice, abbr, error: '' })}
                autoCapitalize="characters"
                autoCorrect={false}
                style={styles.input}
              />
              {newOffice.error ? <Text style={styles.error}>{newOffice.error}</Text> : null}
              <Text style={styles.label}>New Office full name</Text>
              <TextInput
                accessibilityLabel="New Office full name"
                value={newOffice.fullName}
                onChangeText={(fullName) => setNewOffice({ ...newOffice, fullName })}
                style={styles.input}
              />
              <Pressable accessibilityRole="button" onPress={saveOffice} style={({ pressed }) => [styles.button, pressed && styles.buttonDim]}>
                <Text style={styles.buttonText}>Add Office</Text>
              </Pressable>
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setNewOffice({ abbr: '', fullName: '', error: '' })} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
              <Text style={styles.secondaryText}>Add new Office</Text>
            </Pressable>
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { padding: space.md, gap: space.md },
  field: { gap: space.xs },
  label: { fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  input: {
    minHeight: 48,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: 8,
    backgroundColor: color.card,
    fontFamily: font.regular,
    fontSize: 16,
    color: color.foreground,
  },
  inputFocused: { borderColor: color.primary, borderWidth: 2 },
  choice: { justifyContent: 'center' },
  choiceText: { fontFamily: font.regular, fontSize: 16, color: color.foreground },
  placeholder: { fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
  pressed: { backgroundColor: color.muted },
  error: { fontFamily: font.regular, fontSize: 14, color: color.destructive },
  switchRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontFamily: font.regular, fontSize: 16, color: color.foreground },
  button: { minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent, paddingHorizontal: space.lg },
  buttonDim: { opacity: 0.8 },
  buttonText: { fontFamily: font.bold, fontSize: 16, color: color.onPrimary },
  savingRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  secondary: { minHeight: 48, borderRadius: 8, borderWidth: 2, borderColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: font.bold, fontSize: 16, color: color.primary },
});
