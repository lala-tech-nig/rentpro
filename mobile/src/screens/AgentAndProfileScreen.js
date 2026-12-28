import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, money } from '../theme';
import { api, tokenStorage } from '../api';

export default function AgentAndProfileScreen({ user, onLogout }) {
  const [jobs, setJobs] = useState({ pendingOffers: [], activeJobs: [] });
  const [wallet, setWallet] = useState(user?.wallet || { balance: 0, totalEarned: 0 });
  const [bankAmount, setBankAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [acctNum, setAcctNum] = useState('');

  async function load() {
    if (user?.role === 'agent') {
      const [j, w] = await Promise.all([api.get('/verifications/agent/jobs'), api.get('/wallet/me')]);
      setJobs(j);
      setWallet(w.wallet);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submitEvidence(jobId) {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (res.canceled || !res.assets?.[0]) return;
    const fd = new FormData();
    fd.append('evidence', { uri: res.assets[0].uri, name: 'evidence.jpg', type: 'image/jpeg' });
    fd.append('matchesListing', 'true');
    fd.append('conditionRating', '5');
    fd.append('agentNotes', 'Physically verified via mobile app.');
    try {
      const r = await api.upload(`/verifications/agent/${jobId}/report`, fd);
      Alert.alert('Submitted', r.message);
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function withdraw() {
    try {
      const res = await api.post('/wallet/withdraw', {
        amount: Number(bankAmount),
        bankName,
        accountNumber: acctNum,
        accountName: user.fullName,
      });
      Alert.alert('Withdrawal Requested', res.message);
      setBankAmount('');
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function assignMgmt(mandateType, plan) {
    try {
      const res = await api.post('/management', {
        mandateType,
        plan,
        externalPropertySummary: 'Mobile request',
        notes: 'Submitted from RENTPRO Expo app',
      });
      Alert.alert('Submitted', res.message);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 90 }}>
      <View style={styles.profileCard}>
        <Text style={styles.name}>{user?.fullName}</Text>
        <Text style={styles.meta}>{user?.email} · {user?.role?.toUpperCase()}</Text>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => {
            await tokenStorage.clear();
            onLogout();
          }}
        >
          <Text style={{ color: COLORS.danger, fontWeight: '700' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {user?.role === 'agent' && (
        <>
          <View style={styles.walletCard}>
            <Text style={styles.walletLabel}>AGENT WALLET BALANCE</Text>
            <Text style={styles.walletVal}>{money(wallet.balance)}</Text>
            <Text style={styles.meta}>Total Earned: {money(wallet.totalEarned)}</Text>
            <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="Withdrawal Amount" keyboardType="numeric" value={bankAmount} onChangeText={setBankAmount} />
            <TextInput style={styles.input} placeholder="Bank Name" value={bankName} onChangeText={setBankName} />
            <TextInput style={styles.input} placeholder="Account Number" keyboardType="numeric" value={acctNum} onChangeText={setAcctNum} />
            <TouchableOpacity style={styles.primaryBtn} onPress={withdraw}>
              <Text style={styles.primaryBtnText}>Request Withdrawal</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Incoming Verification Offers ({jobs.pendingOffers.length})</Text>
          {jobs.pendingOffers.map((j) => (
            <View key={j._id} style={styles.card}>
              <Text style={{ fontWeight: '700' }}>{j.property?.title}</Text>
              <Text style={styles.meta}>Fee: {money(j.feeAmount)} · {j.targetLocation?.area}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={async () => { await api.post(`/verifications/agent/${j._id}/accept`); load(); }}>
                  <Text style={styles.primaryBtnText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={async () => { await api.post(`/verifications/agent/${j._id}/decline`, { reason: 'Busy' }); load(); }}>
                  <Text style={{ fontWeight: '700', color: COLORS.inkSecondary }}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.sectionTitle}>Accepted Jobs ({jobs.activeJobs.length})</Text>
          {jobs.activeJobs.map((j) => (
            <View key={j._id} style={styles.card}>
              <Text style={{ fontWeight: '700' }}>{j.property?.title}</Text>
              <Text style={styles.meta}>Status: {j.status}</Text>
              {j.status === 'assigned' && (
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 8 }]} onPress={() => submitEvidence(j._id)}>
                  <Text style={styles.primaryBtnText}>📸 Upload Photo Evidence</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </>
      )}

      <Text style={styles.sectionTitle}>RENTPRO Management Desk</Text>
      <View style={styles.card}>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => assignMgmt('landlord_property_management', 'full_management')}>
          <Text style={styles.primaryBtnText}>🏠 Landlord: Let RENTPRO Manage Property</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.outlineBtn, { marginTop: 10 }]} onPress={() => assignMgmt('renter_landlord_relations', 'mediation_and_relations')}>
          <Text style={{ fontWeight: '700', color: COLORS.ink }}>🤝 Renter: Manage Landlord Relationship</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.subtle },
  profileCard: { backgroundColor: COLORS.bg, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: COLORS.border, marginBottom: 14 },
  name: { fontSize: 22, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 13, color: COLORS.inkMuted, marginTop: 4 },
  logoutBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: COLORS.dangerSoft, alignSelf: 'flex-start' },
  walletCard: { backgroundColor: COLORS.brandSoft, borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: COLORS.brandBorder, marginBottom: 14 },
  walletLabel: { fontSize: 11, fontWeight: '800', color: COLORS.brandDark },
  walletVal: { fontSize: 28, fontWeight: '800', color: COLORS.ink, marginVertical: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink, marginVertical: 10 },
  card: { backgroundColor: COLORS.bg, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, marginBottom: 10 },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, marginBottom: 8, color: COLORS.ink },
  primaryBtn: { backgroundColor: COLORS.brand, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.border, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
});
