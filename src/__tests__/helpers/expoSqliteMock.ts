export async function openDatabaseAsync(): Promise<never> {
  throw new Error(
    'expo-sqlite mock was invoked directly. Pass a node:sqlite DatabaseClient in tests.',
  );
}
