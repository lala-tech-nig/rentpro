import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { COLORS, money } from '../theme';
import { api, resolveMediaUrl } from '../api';
import { BrandLogo } from '../components/BrandLogo';

const TYPE_CHIPS = [
  { key: '', label: 'All' },
  { key: 'apartment', label: 'Apartments' },
  { key: 'duplex', label: 'Duplex' },
  { key: 'shop', label: 'Shops' },
  { key: 'land', label: 'Land' },
  { key: 'uncompleted_house', label: 'Uncompleted' },
];

export default function DiscoverScreen({ user, onOpenChat }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('');
  const [smartQuery, setSmartQuery] = useState('');
  const [smartMatches, setSmartMatches] = useState(null);
  const [activeProp, setActiveProp] = useState(null);
  const [bookDate, setBookDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [bookSlot, setBookSlot] = useState('10:00 AM - 11:00 AM');

  async function loadProperties(type = selectedType) {
    setLoading(true);
    try {
      const q = type ? `?propertyType=${type}` : '';
      const res = await api.get(`/properties${q}`);
      setProperties(res.properties || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProperties();
  }, [selectedType]);

  async function handleSmartMatch() {
    if (smartQuery.trim().length < 4) return Alert.alert('Describe your dream property', 'e.g. ocean view 3 bedroom apartment around lekki ajah with pool');
    try {
      const res = user
        ? await api.post('/requests', { queryText: smartQuery.trim() })
        : await api.post('/properties/smart-search', { queryText: smartQuery.trim() });
      setSmartMatches(res.matches || []);
      Alert.alert('Smart Match Complete', res.message || `Found ${(res.matches || []).length} matching property option(s)!`);
    } catch (err) {
      Alert.alert('Match Error', err.message);
    }
  }

  async function openDetail(id) {
    try {
      const res = await api.get(`/properties/${id}`);
      setActiveProp(res.property);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function submitBooking() {
    try {
      const res = await api.post('/bookings', {
        propertyId: activeProp.id,
        visitType: 'physical',
        scheduledDate: bookDate,
        timeSlot: bookSlot,
      });
      Alert.alert('Booked!', res.message);
      setActiveProp(null);
    } catch (err) {
      Alert.alert('Booking Failed', err.message);
    }
  }

  async function startChat() {
    try {
      const res = await api.post(`/chats/property/${activeProp.id}`);
      setActiveProp(null);
      onOpenChat(res.conversation._id);
    } catch (err) {
      Alert.alert('Chat Error', err.message);
    }
  }

  const listData = smartMatches !== null ? smartMatches : properties;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BrandLogo size={32} />
        <Text style={styles.rolePill}>{user?.role?.toUpperCase() || 'GUEST'}</Text>
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        ListHeaderComponent={
          <View>
            <View style={styles.smartBox}>
              <Text style={styles.smartTitle}>✨ Smart Property Matcher</Text>
              <TextInput
                style={styles.smartInput}
                placeholder="e.g. ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool"
                multiline
                value={smartQuery}
                onChangeText={setSmartQuery}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleSmartMatch}>
                  <Text style={styles.primaryBtnText}>Match & Notify Admin</Text>
                </TouchableOpacity>
                {smartMatches !== null && (
                  <TouchableOpacity style={styles.outlineBtn} onPress={() => { setSmartMatches(null); setSmartQuery(''); }}>
                    <Text style={{ color: COLORS.inkSecondary, fontWeight: '700' }}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
              {TYPE_CHIPS.map((c) => (
                <TouchableOpacity
                  key={c.key}
                  style={[styles.chip, selectedType === c.key && styles.chipActive]}
                  onPress={() => { setSmartMatches(null); setSelectedType(c.key); }}
                >
                  <Text style={[styles.chipText, selectedType === c.key && { color: '#fff' }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />
          ) : (
            <Text style={styles.empty}>No properties matched those criteria yet.</Text>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => openDetail(item.id)} activeOpacity={0.9}>
            <Image source={{ uri: resolveMediaUrl(item.images?.[0]?.url) }} style={styles.image} />
            <View style={styles.badgeRow}>
              <Text style={styles.badgeOrange}>{item.intent?.toUpperCase()}</Text>
              {item.isVerified && <Text style={styles.badgeGreen}>✓ VERIFIED</Text>}
              {typeof item.matchScore === 'number' && <Text style={styles.badgeDark}>{item.matchScore}% Match</Text>}
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.price}>{money(item.price, item.currency)}</Text>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.loc}>📍 {item.location?.area}, {item.location?.city}, {item.location?.state}</Text>
              <Text style={styles.specs}>
                {item.specs?.bedrooms ? `🛏 ${item.specs.bedrooms} Bed  ` : ''}
                {item.specs?.bathrooms ? `🛁 ${item.specs.bathrooms} Bath  ` : ''}
                {item.specs?.areaSqm ? `📐 ${item.specs.areaSqm} sqm` : ''}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />

      <Modal visible={Boolean(activeProp)} animationType="slide" onRequestClose={() => setActiveProp(null)}>
        {activeProp && (
          <ScrollView style={styles.modal}>
            <Image source={{ uri: resolveMediaUrl(activeProp.images?.[0]?.url) }} style={styles.modalImg} />
            <TouchableOpacity style={styles.closeBtn} onPress={() => setActiveProp(null)}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.ink }}>✕</Text>
            </TouchableOpacity>
            <View style={{ padding: 20 }}>
              <Text style={styles.priceLg}>{money(activeProp.price, activeProp.currency)}</Text>
              <Text style={styles.modalTitle}>{activeProp.title}</Text>
              <Text style={styles.loc}>📍 {activeProp.location?.area}, {activeProp.location?.city}, {activeProp.location?.state}</Text>
              <View style={styles.privacyBox}>
                <Text style={{ fontWeight: '700', color: COLORS.brandDark }}>🛡️ Privacy Protected</Text>
                <Text style={{ fontSize: 12, color: COLORS.inkSecondary, marginTop: 2 }}>
                  Seller contact details and exact street location are hidden until booking confirmation.
                </Text>
              </View>
              <Text style={styles.desc}>{activeProp.description}</Text>

              <Text style={styles.sectionLabel}>Book Inspection</Text>
              <TextInput style={styles.input} value={bookDate} onChangeText={setBookDate} placeholder="YYYY-MM-DD" />
              <TextInput style={styles.input} value={bookSlot} onChangeText={setBookSlot} placeholder="10:00 AM - 11:00 AM" />
              <TouchableOpacity style={styles.primaryBtn} onPress={submitBooking}>
                <Text style={styles.primaryBtnText}>📅 Confirm Inspection Request</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.outlineBtn, { marginTop: 10, alignItems: 'center' }]} onPress={startChat}>
                <Text style={{ color: COLORS.brandDark, fontWeight: '700' }}>💬 Chat Poster (Anonymized)</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.subtle },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rolePill: { fontSize: 11, fontWeight: '800', color: COLORS.brandDark, backgroundColor: COLORS.brandSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  smartBox: { backgroundColor: COLORS.bg, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.brandBorder },
  smartTitle: { fontSize: 13, fontWeight: '800', color: COLORS.brandDark, marginBottom: 8 },
  smartInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 10, minHeight: 56, marginBottom: 10, color: COLORS.ink },
  primaryBtn: { backgroundColor: COLORS.brand, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.border, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, justifyContent: 'center' },
  chip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 99, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  chipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  chipText: { fontWeight: '600', color: COLORS.inkSecondary, fontSize: 13 },
  card: { backgroundColor: COLORS.bg, borderRadius: 16, marginBottom: 14, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  image: { width: '100%', height: 190, backgroundColor: COLORS.mutedBg },
  badgeRow: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 },
  badgeOrange: { backgroundColor: COLORS.brand, color: '#fff', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  badgeGreen: { backgroundColor: COLORS.successSoft, color: '#047857', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  badgeDark: { backgroundColor: 'rgba(15,23,42,0.85)', color: '#fff', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  cardBody: { padding: 14 },
  price: { fontSize: 18, fontWeight: '800', color: COLORS.brandDark },
  priceLg: { fontSize: 24, fontWeight: '800', color: COLORS.brandDark },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.ink, marginTop: 4 },
  loc: { fontSize: 13, color: COLORS.inkMuted, marginTop: 4 },
  specs: { fontSize: 12, color: COLORS.inkSecondary, fontWeight: '600', marginTop: 10 },
  empty: { textAlign: 'center', color: COLORS.inkMuted, marginTop: 32 },
  modal: { flex: 1, backgroundColor: COLORS.bg },
  modalImg: { width: '100%', height: 260 },
  closeBtn: { position: 'absolute', top: 44, right: 16, width: 38, height: 38, borderRadius: 99, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 22, fontWeight: '800', color: COLORS.ink, marginTop: 6 },
  privacyBox: { backgroundColor: COLORS.brandSoft, borderWidth: 1, borderColor: COLORS.brandBorder, borderRadius: 12, padding: 12, marginVertical: 14 },
  desc: { fontSize: 14, lineHeight: 21, color: COLORS.inkSecondary, marginBottom: 16 },
  sectionLabel: { fontSize: 14, fontWeight: '800', color: COLORS.ink, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 11, marginBottom: 10, color: COLORS.ink },
});
