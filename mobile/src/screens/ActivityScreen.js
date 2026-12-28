import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { COLORS } from '../theme';
import { api } from '../api';

export default function ActivityScreen({ initialConvId }) {
  const [tab, setTab] = useState(initialConvId ? 'chat' : 'bookings');
  const [bookings, setBookings] = useState({ asRequester: [], asLister: [] });
  const [requests, setRequests] = useState([]);
  const [convs, setConvs] = useState([]);
  const [activeConv, setActiveConv] = useState(initialConvId || null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');

  async function loadAll() {
    try {
      const [b, r, c] = await Promise.all([api.get('/bookings/mine'), api.get('/requests/mine'), api.get('/chats')]);
      setBookings(b);
      setRequests(r.requests || []);
      setConvs(c.conversations || []);
      if (initialConvId) loadMessages(initialConvId);
    } catch {
      // silent
    }
  }

  async function loadMessages(id) {
    setActiveConv(id);
    const res = await api.get(`/chats/${id}/messages`);
    setMessages(res.messages || []);
  }

  async function sendMsg() {
    if (!draft.trim() || !activeConv) return;
    try {
      const res = await api.post(`/chats/${activeConv}/messages`, { body: draft });
      if (res.warning) Alert.alert('Privacy Protection', res.warning);
      setDraft('');
      loadMessages(activeConv);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, [initialConvId]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 90 }}>
      <Text style={styles.heading}>Bookings, Requests & Chat</Text>
      <View style={styles.tabs}>
        {['bookings', 'requests', 'chat'].map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && { color: '#fff' }]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'bookings' && (
        <View style={{ gap: 10 }}>
          {bookings.asRequester.map((b) => (
            <View key={b._id} style={styles.card}>
              <Text style={styles.title}>{b.property?.title}</Text>
              <Text style={styles.meta}>📅 {b.scheduledDate} · {b.timeSlot} ({b.status})</Text>
            </View>
          ))}
          {bookings.asLister.map((b) => (
            <View key={b._id} style={styles.card}>
              <Text style={styles.title}>Incoming: {b.property?.title}</Text>
              <Text style={styles.meta}>📅 {b.scheduledDate} · {b.timeSlot}</Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 8 }]}
                onPress={async () => {
                  await api.patch(`/bookings/${b._id}`, { status: 'confirmed' });
                  Alert.alert('Confirmed', 'Inspection confirmed.');
                  loadAll();
                }}
              >
                <Text style={styles.primaryBtnText}>Confirm Visit</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {tab === 'requests' && (
        <View style={{ gap: 10 }}>
          {requests.map((r) => (
            <View key={r._id} style={styles.card}>
              <Text style={styles.title}>"{r.queryText}"</Text>
              <Text style={styles.meta}>Status: {r.status} · {r.matchCount} auto-match(es)</Text>
              {(r.followUps || []).slice(-2).map((f, i) => (
                <Text key={i} style={{ fontSize: 12, color: COLORS.inkSecondary, marginTop: 4 }}>
                  <Text style={{ fontWeight: '700' }}>{f.senderName}: </Text>
                  {f.message}
                </Text>
              ))}
            </View>
          ))}
        </View>
      )}

      {tab === 'chat' && (
        <View style={{ gap: 10 }}>
          {convs.map((c) => (
            <TouchableOpacity key={c._id} style={[styles.card, activeConv === c._id && { borderColor: COLORS.brand }]} onPress={() => loadMessages(c._id)}>
              <Text style={styles.title}>{c.subject || 'Inquiry'}</Text>
              <Text style={styles.meta}>{c.lastMessageText}</Text>
            </TouchableOpacity>
          ))}
          {activeConv && (
            <View style={styles.card}>
              {messages.map((m) => (
                <View key={m.id} style={[styles.bubble, m.isMine && styles.bubbleMine]}>
                  <Text style={{ fontSize: 10, opacity: 0.7, color: m.isMine ? '#fff' : COLORS.ink }}>{m.senderAlias}</Text>
                  <Text style={{ color: m.isMine ? '#fff' : COLORS.ink }}>{m.body}</Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="Write message..." value={draft} onChangeText={setDraft} />
                <TouchableOpacity style={styles.primaryBtn} onPress={sendMsg}>
                  <Text style={styles.primaryBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.subtle },
  heading: { fontSize: 22, fontWeight: '800', color: COLORS.ink, marginBottom: 12 },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.mutedBg, borderRadius: 12, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.brand },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  card: { backgroundColor: COLORS.bg, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border },
  title: { fontWeight: '700', fontSize: 14, color: COLORS.ink },
  meta: { fontSize: 12, color: COLORS.inkMuted, marginTop: 4 },
  bubble: { backgroundColor: COLORS.mutedBg, padding: 10, borderRadius: 12, marginBottom: 6, alignSelf: 'flex-start', maxWidth: '85%' },
  bubbleMine: { backgroundColor: COLORS.brand, alignSelf: 'flex-end' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, color: COLORS.ink },
  primaryBtn: { backgroundColor: COLORS.brand, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
});
