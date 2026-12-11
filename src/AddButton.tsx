import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { color, space } from './theme';

// Floating "+" on Search and Offices. Lists add bottom padding so it never hides the last row.
export function AddButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add employee"
      onPress={() => router.push('/employee-form')}
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
    >
      <Ionicons name="add" size={28} color={color.onPrimary} />
    </Pressable>
  );
}

export const FAB_CLEARANCE = 56 + space.md * 2;

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.accent,
    elevation: 4,
  },
});
