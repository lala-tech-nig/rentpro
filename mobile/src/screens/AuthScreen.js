import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { BrandLogo } from '../components/BrandLogo';
import { COLORS } from '../theme';
import { api, tokenStorage } from '../api';

const ROLES = [
  { key: 'renter', label: 'Renter' },
  { key: 'buyer', label: 'Buyer' },
  { key: 'landlord', label: 'Landlord' },
  { key: 'agent', label: 'Agent' },
];

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [otpPending, setOtpPending] = useState(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'renter',
    state: 'Lagos',
    city: 'Lekki',
    area: '',
    coverageStates: '',
    coverageAreas: '',
  });
  const [otpCode, setOtpCode] = useState('');

  const update = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  async function handleLogin() {
    if (!form.email || !form.password) return Alert.alert('Missing fields', 'Enter email and password.');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email: form.email.trim(), password: form.password });
      setOtpPending({ email: res.email, purpose: res.purpose, devOtp: res.devOtp });
      Alert.alert('OTP Sent', res.devOtp ? `Dev OTP: ${res.devOtp}` : 'Check your email for the 6-digit OTP.');
    } catch (err) {
      Alert.alert('Sign-in failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!form.fullName || !form.email || !form.phone || !form.password) {
      return Alert.alert('Missing fields', 'Please fill name, email, phone, and password.');
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      setOtpPending({ email: res.email, purpose: res.purpose, devOtp: res.devOtp });
      Alert.alert('OTP Sent', res.devOtp ? `Dev OTP: ${res.devOtp}` : 'Verify your email OTP to continue.');
    } catch (err) {
      Alert.alert('Registration failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (otpCode.length !== 6) return Alert.alert('Invalid OTP', 'Enter the 6-digit code sent to your email.');
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', {
        email: otpPending.email,
        purpose: otpPending.purpose,
        code: otpCode,
        device: 'mobile',
      });
      await tokenStorage.save(res.accessToken, res.refreshToken, res.user);
      onAuthenticated(res.user);
    } catch (err) {
      Alert.alert('Verification failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  if (otpPending) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <BrandLogo size={40} />
        <Text style={styles.title}>Verify Email OTP</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to <Text style={{ fontWeight: '700' }}>{otpPending.email}</Text>
        </Text>
        {otpPending.devOtp ? (
          <View style={styles.devBanner}>
            <Text style={styles.devBannerText}>DEV OTP: {otpPending.devOtp}</Text>
          </View>
        ) : null}
        <TextInput
          style={[styles.input, styles.otpInput]}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="000000"
          value={otpCode}
          onChangeText={setOtpCode}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Verify & Continue</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.outlineBtn} onPress={() => setOtpPending(null)}>
          <Text style={styles.outlineBtnText}>Back to Sign In</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <BrandLogo size={40} />
      <Text style={styles.title}>{mode === 'login' ? 'Welcome Back' : 'Join RENTPRO'}</Text>
      <Text style={styles.subtitle}>
        Persistent secure login with email OTP verification on every sign-in.
      </Text>

      <View style={styles.switcher}>
        <TouchableOpacity
          style={[styles.switchBtn, mode === 'login' && styles.switchActive]}
          onPress={() => setMode('login')}
        >
          <Text style={[styles.switchText, mode === 'login' && { color: '#fff' }]}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchBtn, mode === 'register' && styles.switchActive]}
          onPress={() => setMode('register')}
        >
          <Text style={[styles.switchText, mode === 'register' && { color: '#fff' }]}>Register</Text>
        </TouchableOpacity>
      </View>

      {mode === 'register' && (
        <>
          <TextInput style={styles.input} placeholder="Full Name" value={form.fullName} onChangeText={(v) => update('fullName', v)} />
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r.key}
                style={[styles.roleChip, form.role === r.key && styles.roleChipActive]}
                onPress={() => update('role', r.key)}
              >
                <Text style={[styles.roleChipText, form.role === r.key && { color: '#fff' }]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.input} placeholder="Phone Number (+234...)" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => update('phone', v)} />
        </>
      )}

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        autoCapitalize="none"
        keyboardType="email-address"
        value={form.email}
        onChangeText={(v) => update('email', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={form.password}
        onChangeText={(v) => update('password', v)}
      />

      {mode === 'register' && (
        <>
          <TextInput style={styles.input} placeholder="State (e.g. Lagos)" value={form.state} onChangeText={(v) => update('state', v)} />
          <TextInput style={styles.input} placeholder="City / Area (e.g. Lekki, Ajah)" value={form.city} onChangeText={(v) => update('city', v)} />
          {form.role === 'agent' && (
            <TextInput
              style={styles.input}
              placeholder="Agent Coverage Areas (comma sep: Ajah, Ikate, VI)"
              value={form.coverageAreas}
              onChangeText={(v) => update('coverageAreas', v)}
            />
          )}
        </>
      )}

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={mode === 'login' ? handleLogin : handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>
            {mode === 'login' ? 'Send Sign-In OTP' : 'Create Account & Send OTP'}
          </Text>
        )}
      </TouchableOpacity>

      {mode === 'login' && (
        <View style={styles.demoBox}>
          <Text style={styles.demoTitle}>Quick Demo Fill (Pass: RentPro123!)</Text>
          <View style={styles.roleRow}>
            {['renter@rentpro.app', 'landlord@rentpro.app', 'agent@rentpro.app'].map((em) => (
              <TouchableOpacity
                key={em}
                style={styles.demoChip}
                onPress={() => setForm((f) => ({ ...f, email: em, password: 'RentPro123!' }))}
              >
                <Text style={styles.demoChipText}>{em.split('@')[0]}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.ink, marginTop: 18 },
  subtitle: { fontSize: 14, color: COLORS.inkMuted, marginTop: 6, marginBottom: 20, lineHeight: 20 },
  switcher: { flexDirection: 'row', backgroundColor: COLORS.mutedBg, borderRadius: 12, padding: 4, marginBottom: 16 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  switchActive: { backgroundColor: COLORS.brand },
  switchText: { fontWeight: '700', color: COLORS.inkSecondary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: COLORS.bg,
    marginBottom: 12,
    color: COLORS.ink,
  },
  otpInput: { textAlign: 'center', fontSize: 26, fontWeight: '800', letterSpacing: 10, marginVertical: 16 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  roleChip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: COLORS.border },
  roleChipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  roleChipText: { fontWeight: '700', fontSize: 13, color: COLORS.inkSecondary },
  primaryBtn: {
    backgroundColor: COLORS.brand,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  outlineBtnText: { color: COLORS.inkSecondary, fontWeight: '600' },
  devBanner: {
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.brand,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  devBannerText: { color: COLORS.brandDark, fontWeight: '800', fontSize: 16 },
  demoBox: { marginTop: 20, padding: 12, backgroundColor: COLORS.subtle, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  demoTitle: { fontSize: 12, fontWeight: '700', color: COLORS.inkMuted, marginBottom: 8 },
  demoChip: { backgroundColor: COLORS.brandSoft, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99 },
  demoChipText: { color: COLORS.brandDark, fontWeight: '700', fontSize: 12 },
});
