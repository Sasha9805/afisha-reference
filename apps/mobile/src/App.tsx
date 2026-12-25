import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { readApiUrl } from './api-address';
// goes into the bundle: the pipeline rewrites this file before the build
import build from './build.json';
import { loadEvents, type Screen } from './events';

const date = new Intl.DateTimeFormat('ru', {
  dateStyle: 'long',
  timeStyle: 'short',
});

export function App() {
  const [screen, setScreen] = useState<Screen>();
  const [error, setError] = useState('');

  useEffect(() => {
    readApiUrl(build.siteUrl)
      .then(loadEvents)
      .then(setScreen, reason => setError(String(reason)));
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.page}>
        <Text style={styles.title}>Афиша</Text>
        <Text>{describe(screen, error)}</Text>
        <FlatList
          data={screen?.events}
          keyExtractor={event => String(event.id)}
          renderItem={({ item }) => (
            <View style={styles.event}>
              <Text style={styles.name}>{item.title}</Text>
              <Text>
                {`${date.format(new Date(item.startsAt))}, мест: ${
                  item.capacity
                }`}
              </Text>
            </View>
          )}
        />
        <Text>{`версия ${build.version}, сборка ${build.commit.slice(
          0,
          7,
        )}`}</Text>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function describe(screen: Screen | undefined, error: string) {
  if (error) return `Не получилось: ${error}`;
  if (!screen) return 'Загружаем события…';
  return screen.source === 'api'
    ? 'События из API'
    : 'Примеры: адреса сайта в сборке нет';
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, backgroundColor: 'white' },
  title: { fontSize: 28, fontWeight: '700' },
  event: { paddingVertical: 12 },
  name: { fontWeight: '700' },
});
