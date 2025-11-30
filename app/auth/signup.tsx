import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { router } from 'expo-router';
import { signupRequest } from '../lib/auth';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onCreate = async () => {
    setError('');
    setLoading(true);
    try {
        console.log(name, email, password);
      await signupRequest(name.trim(), email.trim(), password);
      // after signup, navigate to login
      router.replace('/auth/login');
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || err?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.decorTop} pointerEvents="none" />
      <View style={styles.decorBottom} pointerEvents="none" />
      <View style={styles.brandArea}>
        <Text style={styles.logo}>Create account</Text>
        <Text style={styles.subtitle}>Join Meditrack — one step closer to better health</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Full name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your full name"
          placeholderTextColor="#191919"
          style={styles.input}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@domain.com"
          placeholderTextColor="#191919"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Choose a strong password"
          placeholderTextColor="#191919"
          secureTextEntry
          style={styles.input}
        />

        <TouchableOpacity style={styles.primaryButton} onPress={onCreate} disabled={loading}>
          <Text style={styles.primaryButtonText}>{loading ? 'Creating...' : 'Create account'}</Text>
        </TouchableOpacity>

        {error ? <Text style={{ color: 'red', marginTop: 8 }}>{error}</Text> : null}

        <Text style={styles.or}>or continue with</Text>
        <View style={styles.socialRow}>
          <TouchableOpacity style={[styles.socialButton, styles.socialAlt]}>
            <Text style={[styles.socialText, { color: palette.eerieBlack }]}>Continue with Google</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <Text style={styles.muted}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/auth/login')}>
            <Text style={styles.link}> Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const palette = {
  coquelicot: '#f15025',
  white: '#ffffff',
  platinum: '#e6e8e6',
  timberwolf: '#ced0ce',
  eerieBlack: '#191919',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.platinum,
    padding: 24,
    justifyContent: 'center',
  },
  brandArea: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logo: {
    color: palette.eerieBlack,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: palette.eerieBlack,
    marginTop: 6,
    opacity: 0.85,
  },
  card: {
    backgroundColor: palette.white,
    borderRadius: 14,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 6,
  },
  cardIntro: {
    color: palette.eerieBlack,
    opacity: 0.8,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: palette.coquelicot,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  badgeText: {
    color: palette.white,
    fontWeight: '700',
    fontSize: 12,
  },
  label: {
    color: palette.eerieBlack,
    fontSize: 12,
    marginBottom: 6,
    textTransform: 'uppercase',
    opacity: 0.8,
  },
  input: {
    backgroundColor: palette.timberwolf,
    borderRadius: 10,
    padding: 12,
    color: palette.eerieBlack,
  },
  primaryButton: {
    marginTop: 18,
    backgroundColor: palette.coquelicot,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: palette.white,
    fontWeight: '700',
    fontSize: 16,
  },
  or: {
    marginTop: 14,
    textAlign: 'center',
    color: palette.eerieBlack,
    opacity: 0.6,
  },
  socialRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  socialButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(25,25,25,0.9)',
    alignItems: 'center',
  },
  socialAlt: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.timberwolf,
  },
  socialText: {
    color: palette.white,
    fontWeight: '600',
  },
  row: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muted: {
    color: palette.eerieBlack,
    opacity: 0.6,
  },
  link: {
    color: palette.coquelicot,
    fontWeight: '700',
    marginLeft: 6,
  },
  decorTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(241,80,37,0.12)',
    transform: [{ rotate: '25deg' }],
  },
  decorBottom: {
    position: 'absolute',
    left: -80,
    bottom: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(25,25,25,0.06)',
  },
});
