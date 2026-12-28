import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from './src/theme';
import { api, tokenStorage } from './src/api';
import AuthScreen from './src/screens/AuthScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import ListPropertyScreen from './src/screens/ListPropertyScreen';
import ActivityScreen from './src/screens/ActivityScreen';
import AgentAndProfileScreen from './src/screens/AgentAndProfileScreen';

const TABS = [
  { key: 'discover', label: 'Discover', icon: '🏠' },
  { key: 'list', label: 'List', icon: '➕' },
  { key: 'activity', label: 'Activity', icon: '💬' },
  { key: 'profile', label: 'Account', icon: '👤' },
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('discover');
  const [chatConvId, setChatConvId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const cached = await tokenStorage.getUser();
        if (cached) {
          const { user: fresh } = await api.get('/auth/me');
          setUser(fresh);
          await tokenStorage.save(null, null, fresh);
        }
      } catch {
        const ok = await api.tryRefresh();
        if (ok) setUser(await tokenStorage.getUser());
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  if (booting) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg }}>
        <ActivityIndicator size="large" color={COLORS.brand} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <StatusBar style="dark" backgroundColor={COLORS.bg} />
        {!user ? (
          <AuthScreen onAuthenticated={(u) => setUser(u)} />
        ) : (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>
              {tab === 'discover' && (
                <DiscoverScreen
                  user={user}
                  onOpenChat={(convId) => {
                    setChatConvId(convId);
                    setTab('activity');
                  }}
                />
              )}
              {tab === 'list' && <ListPropertyScreen user={user} />}
              {tab === 'activity' && <ActivityScreen initialConvId={chatConvId} />}
              {tab === 'profile' && <AgentAndProfileScreen user={user} onLogout={() => setUser(null)} />}
            </View>
            <View style={styles.tabBar}>
              {TABS.map((t) => (
                <TouchableOpacity key={t.key} style={styles.tabItem} onPress={() => setTab(t.key)}>
                  <Text style={{ fontSize: 18 }}>{t.icon}</Text>
                  <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 11, fontWeight: '600', color: COLORS.inkMuted },
  tabLabelActive: { color: COLORS.brand, fontWeight: '800' },
});
