import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useEmployees } from '../../employees';
import { formatName } from '../../search';
import { color, font, space } from '../../theme';

// Placeholder: Phase 1 (US-3) replaces this with the full detail screen.
export default function EmployeeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const employee = useEmployees().find((e) => String(e.id) === id);
  return (
    <View style={styles.screen}>
      <Text style={styles.name}>{employee ? formatName(employee) : 'Employee not found'}</Text>
      <Text style={styles.note}>Details coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: space.md, gap: space.sm, backgroundColor: color.background },
  name: { fontFamily: font.bold, fontSize: 20, color: color.foreground },
  note: { fontFamily: font.regular, fontSize: 16, color: color.mutedForeground },
});
