import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { memo, useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { AddButton, FAB_CLEARANCE } from "../../AddButton";
import { useEmployees, useOfficeNames } from "../../employees";
import { officeSummaries, type OfficeSummary } from "../../offices";
import { formatName } from "../../search";
import { employeeCount } from "../../status";
import { color, font, space } from "../../theme";

const OfficeRow = memo(function OfficeRow({ o }: { o: OfficeSummary }) {
  const count = employeeCount(o.count);
  const head = o.heads.length
    ? `Head: ${o.heads.map(formatName).join(", ")}`
    : "No Head of Office";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[o.office, o.fullName, count, head]
        .filter(Boolean)
        .join(", ")}
      onPress={() => router.push(`/office/${o.office}`)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text testID="office-abbr" style={styles.abbr}>
            {o.office}
          </Text>
          <Text style={styles.count}>{count}</Text>
        </View>
        {o.fullName !== "" && <Text style={styles.fullName}>{o.fullName}</Text>}
        <Text style={o.heads.length ? styles.head : styles.noHead}>{head}</Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={color.mutedForeground}
      />
    </Pressable>
  );
});

export default function Offices() {
  const employees = useEmployees();
  const names = useOfficeNames();
  const offices = useMemo(
    () => officeSummaries(employees, names),
    [employees, names],
  );
  return (
    <View style={styles.screen}>
      <FlatList
        contentContainerStyle={{ paddingBottom: FAB_CLEARANCE }}
        data={offices}
        keyExtractor={(o) => o.office}
        renderItem={({ item }) => <OfficeRow o={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No Employees yet</Text>}
      />
      <AddButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + space.xs,
    backgroundColor: color.card,
  },
  rowPressed: { backgroundColor: color.muted },
  body: { flex: 1, gap: space.xs },
  topLine: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  abbr: {
    flex: 1,
    fontFamily: font.bold,
    fontSize: 16,
    color: color.foreground,
  },
  count: {
    fontFamily: font.regular,
    fontSize: 14,
    color: color.mutedForeground,
  },
  fullName: {
    fontFamily: font.regular,
    fontSize: 14,
    color: color.mutedForeground,
  },
  head: { fontFamily: font.regular, fontSize: 14, color: color.foreground },
  noHead: {
    fontFamily: font.regular,
    fontSize: 14,
    color: color.mutedForeground,
  },
  separator: { height: 1, backgroundColor: color.border },
  empty: {
    padding: space.lg,
    textAlign: "center",
    fontFamily: font.regular,
    fontSize: 16,
    color: color.mutedForeground,
  },
});
