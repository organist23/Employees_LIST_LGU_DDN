import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import { color, font } from '../../theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.mutedForeground,
        tabBarLabelStyle: { fontFamily: font.bold, fontSize: 12 },
        tabBarStyle: { backgroundColor: color.card, borderTopColor: color.border },
        headerTintColor: color.primary,
        headerTitleStyle: { fontFamily: font.bold },
        sceneStyle: { backgroundColor: color.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Search', headerShown: false, tabBarIcon: ({ color: c, size }) => <Ionicons name="search" size={size} color={c as string} /> }}
      />
      <Tabs.Screen
        name="offices"
        options={{ title: 'Offices', tabBarIcon: ({ color: c, size }) => <Ionicons name="business" size={size} color={c as string} /> }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Dashboard', tabBarIcon: ({ color: c, size }) => <Ionicons name="stats-chart" size={size} color={c as string} /> }}
      />
    </Tabs>
  );
}
