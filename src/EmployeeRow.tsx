import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatName } from './search';
import { color, font, space } from './theme';
import type { Employee } from './types';

function Highlighted({ name, ranges }: { name: string; ranges: [number, number][] }) {
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const [from, end] of ranges) {
    const start = Math.max(from, at); // overlapping word matches
    if (start >= end) continue;
    if (start > at) parts.push({ text: name.slice(at, start), hit: false });
    parts.push({ text: name.slice(start, end), hit: true });
    at = end;
  }
  if (at < name.length) parts.push({ text: name.slice(at), hit: false });
  return (
    <Text testID="employee-name" accessibilityLabel={name} style={styles.name} numberOfLines={2}>
      {parts.map((p, i) => (
        <Text key={i} style={p.hit && styles.hit}>
          {p.text}
        </Text>
      ))}
    </Text>
  );
}

export function HeadTag({ label }: { label: string }) {
  return <Text style={styles.tag}>{label}</Text>;
}

export const EmployeeRow = memo(function EmployeeRow({
  employee: e,
  ranges = [],
  meta,
}: {
  employee: Employee;
  ranges?: [number, number][];
  meta: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/employee/${e.id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.nameLine}>
        <Highlighted name={formatName(e)} ranges={ranges} />
        {e.isHead && <HeadTag label="Head" />}
      </View>
      <Text style={styles.meta}>{meta}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { minHeight: 56, paddingHorizontal: space.md, paddingVertical: space.sm + space.xs, backgroundColor: color.card, justifyContent: 'center' },
  rowPressed: { backgroundColor: color.muted },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1, fontFamily: font.bold, fontSize: 16, color: color.foreground },
  hit: { color: color.accent, textDecorationLine: 'underline' },
  tag: {
    fontFamily: font.bold,
    fontSize: 12,
    color: color.onPrimary,
    backgroundColor: color.primary,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  meta: { marginTop: space.xs, fontFamily: font.regular, fontSize: 14, color: color.mutedForeground },
});
