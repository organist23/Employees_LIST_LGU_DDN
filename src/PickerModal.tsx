import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, space } from './theme';

export type PickerOption = { value: string; label: string; detail?: string };

// Bottom sheet with one choice per row. `footer` holds extra controls, such as "Add new Office".
export function PickerModal({
  visible, title, options, selected, onSelect, onClose, footer,
}: {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selected: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  footer?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={24} color={color.foreground} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={options.length}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose ${item.label}`}
                accessibilityState={{ selected: item.value === selected }}
                onPress={() => onSelect(item.value)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <View style={styles.rowText}>
                  <Text style={styles.label}>{item.label}</Text>
                  {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
                </View>
                {item.value === selected && <Ionicons name="checkmark" size={22} color={color.accent} />}
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListFooterComponent={footer ? <View style={styles.footer}>{footer}</View> : undefined}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.overlay },
  sheet: { maxHeight: '70%', backgroundColor: color.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: space.md },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.md, borderBottomWidth: 1, borderBottomColor: color.border },
  title: { flex: 1, fontFamily: font.bold, fontSize: 16, color: color.foreground },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.sm },
  rowPressed: { backgroundColor: color.muted },
  rowText: { flex: 1 },
  label: { fontFamily: font.bold, fontSize: 16, color: color.foreground },
  detail: { fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
  separator: { height: 1, backgroundColor: color.border },
  footer: { padding: space.md, gap: space.sm, borderTopWidth: 1, borderTopColor: color.border },
});
