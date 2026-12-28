import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Switch, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, money } from '../theme';
import { api } from '../api';

export default function ListPropertyScreen({ user }) {
  const [mode, setMode] = useState('new');
  const [mine, setMine] = useState([]);
  const [form, setForm] = useState({
    title: '',
    intent: 'rent',
    propertyType: 'apartment',
    price: '',
    bedrooms: '3',
    state: 'Lagos',
    city: 'Lekki',
    area: 'Ajah',
    exactAddress: '',
    description: '',
    amenities: 'ocean view, swimming pool, security',
    assignRentProManager: false,
  });
  const [photos, setPhotos] = useState([]);

  async function loadMine() {
    try {
      const res = await api.get('/properties/mine');
      setMine(res.properties || []);
    } catch {
      // silent
    }
  }

  useEffect(() => {
    loadMine();
  }, []);

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!res.canceled && res.assets?.[0]) {
      setPhotos((prev) => [...prev, res.assets[0]]);
    }
  }

  async function submitNew() {
    if (!form.title || !form.price || !form.description) {
      return Alert.alert('Missing fields', 'Please fill title, price, and description.');
    }
    try {
      let uploadedImages = [];
      if (photos.length) {
        const fd = new FormData();
        photos.forEach((p, i) =>
          fd.append('images', { uri: p.uri, name: `photo-${i}.jpg`, type: 'image/jpeg' })
        );
        const up = await api.upload('/properties/upload-images', fd);
        uploadedImages = up.images || [];
      }
      const res = await api.post('/properties', {
        title: form.title,
        description: form.description,
        intent: form.intent,
        propertyType: form.propertyType,
        price: Number(form.price),
        specs: { bedrooms: Number(form.bedrooms || 0) },
        amenities: form.amenities,
        location: { state: form.state, city: form.city, area: form.area },
        privateDetails: { exactAddress: form.exactAddress },
        images: uploadedImages,
        assignRentProManager: form.assignRentProManager,
      });
      Alert.alert(res.autoListed ? 'Published LIVE!' : 'Sent for Vetting', res.message);
      setPhotos([]);
      loadMine();
      setMode('existing');
    } catch (err) {
      Alert.alert('Listing Error', err.message);
    }
  }

  async function reopen(id) {
    try {
      const res = await api.post(`/properties/${id}/reopen`, {});
      Alert.alert('Re-Opened!', res.message);
      loadMine();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 90 }}>
      <Text style={styles.heading}>List a Property</Text>
      <Text style={styles.sub}>
        {user?.isVerifiedForAutoListing
          ? '✓ Verified account: new listings publish instantly.'
          : 'New listings go through Admin vetting & location-matched agent inspection.'}
      </Text>

      <View style={styles.switcher}>
        <TouchableOpacity style={[styles.tab, mode === 'new' && styles.tabActive]} onPress={() => setMode('new')}>
          <Text style={[styles.tabText, mode === 'new' && { color: '#fff' }]}>+ New Listing</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, mode === 'existing' && styles.tabActive]} onPress={() => setMode('existing')}>
          <Text style={[styles.tabText, mode === 'existing' && { color: '#fff' }]}>Existing ({mine.length})</Text>
        </TouchableOpacity>
      </View>

      {mode === 'new' ? (
        <View style={styles.card}>
          <TextInput style={styles.input} placeholder="Property Title" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
          <TextInput style={styles.input} placeholder="Price (NGN)" keyboardType="numeric" value={form.price} onChangeText={(v) => setForm({ ...form, price: v })} />
          <TextInput style={styles.input} placeholder="Bedrooms" keyboardType="numeric" value={form.bedrooms} onChangeText={(v) => setForm({ ...form, bedrooms: v })} />
          <TextInput style={styles.input} placeholder="State" value={form.state} onChangeText={(v) => setForm({ ...form, state: v })} />
          <TextInput style={styles.input} placeholder="City" value={form.city} onChangeText={(v) => setForm({ ...form, city: v })} />
          <TextInput style={styles.input} placeholder="Public Area" value={form.area} onChangeText={(v) => setForm({ ...form, area: v })} />
          <TextInput style={styles.input} placeholder="🔒 Exact Address (Hidden from public)" value={form.exactAddress} onChangeText={(v) => setForm({ ...form, exactAddress: v })} />
          <TextInput style={styles.input} placeholder="Amenities (comma sep)" value={form.amenities} onChangeText={(v) => setForm({ ...form, amenities: v })} />
          <TextInput style={[styles.input, { minHeight: 80 }]} multiline placeholder="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} />

          <TouchableOpacity style={styles.outlineBtn} onPress={pickPhoto}>
            <Text style={{ fontWeight: '700', color: COLORS.brandDark }}>📷 Add Photo ({photos.length} selected)</Text>
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={{ flex: 1, fontWeight: '600', color: COLORS.ink }}>Assign RENTPRO as Property Manager</Text>
            <Switch value={form.assignRentProManager} onValueChange={(v) => setForm({ ...form, assignRentProManager: v })} trackColor={{ true: COLORS.brand }} />
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={submitNew}>
            <Text style={styles.primaryBtnText}>Submit Listing</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {mine.map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.ink }}>{p.title}</Text>
              <Text style={styles.sub}>{money(p.price)} · {p.status.replace(/_/g, ' ').toUpperCase()}</Text>
              {['rented_out', 'closed', 'sold'].includes(p.status) && (
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={() => reopen(p.id)}>
                  <Text style={styles.primaryBtnText}>Mark as Open (Display Live)</Text>
                </TouchableOpacity>
              )}
              {p.status === 'rejected' && (
                <Text style={{ color: COLORS.danger, marginTop: 8, fontSize: 12 }}>
                  Declined: {p.adminRejectionReason}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.subtle },
  heading: { fontSize: 24, fontWeight: '800', color: COLORS.ink },
  sub: { fontSize: 13, color: COLORS.inkMuted, marginTop: 4, marginBottom: 12 },
  switcher: { flexDirection: 'row', backgroundColor: COLORS.mutedBg, borderRadius: 12, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.brand },
  tabText: { fontWeight: '700', color: COLORS.inkSecondary },
  card: { backgroundColor: COLORS.bg, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 11, marginBottom: 10, color: COLORS.ink },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.brandBorder, backgroundColor: COLORS.brandSoft, padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  primaryBtn: { backgroundColor: COLORS.brand, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
});
