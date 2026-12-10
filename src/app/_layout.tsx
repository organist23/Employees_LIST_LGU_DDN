import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';
import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import seed from '../../assets/seed/employees.json';
import { listEmployees, migrate, seedIfEmpty } from '../db';
import { EmployeesContext } from '../employees';
import { color, font, space } from '../theme';
import type { Employee, SeedEmployee } from '../types';

function Centered({ children }: { children: ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

function Loading() {
  return (
    <Centered>
      <ActivityIndicator size="large" color={color.primary} accessibilityLabel="Loading employees" />
      <Text style={styles.message}>Loading employees</Text>
    </Centered>
  );
}

function Roster({ onError }: { onError: (e: Error) => void }) {
  const db = useSQLiteContext();
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  useEffect(() => {
    listEmployees(db).then(setEmployees, onError);
  }, [db, onError]);
  if (!employees) return <Loading />;
  return (
    <EmployeesContext.Provider value={employees}>
      <Stack
        screenOptions={{
          headerTintColor: color.primary,
          headerTitleStyle: { fontFamily: font.bold },
          contentStyle: { backgroundColor: color.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="employee/[id]" options={{ title: 'Employee' }} />
      </Stack>
    </EmployeesContext.Provider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  let body: ReactNode;
  if (error) {
    body = (
      <Centered>
        <Text style={styles.message}>Couldn't load employees</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.buttonText}>Retry</Text>
        </Pressable>
      </Centered>
    );
  } else if (!fontsLoaded) {
    body = <Loading />;
  } else {
    body = (
      <SQLiteProvider
        key={attempt}
        databaseName="employees.db"
        onInit={async (db) => {
          await migrate(db);
          await seedIfEmpty(db, seed as SeedEmployee[]);
        }}
        onError={setError}
      >
        <Roster onError={setError} />
      </SQLiteProvider>
    );
  }
  return (
    <>
      <StatusBar style="dark" />
      {body}
    </>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: color.background },
  message: { fontFamily: font.regular, fontSize: 16, color: color.foreground },
  button: { minHeight: 48, minWidth: 120, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent, borderRadius: 8 },
  buttonText: { fontFamily: font.bold, fontSize: 16, color: color.onPrimary },
});
