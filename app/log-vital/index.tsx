import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { logVital } from '../lib/auth';
import { Ionicons } from '@expo/vector-icons';

export default function LogVital() {
  const [formData, setFormData] = useState({
    bloodPressure: '',
    sugarLevel: '',
    weight: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    // At least one field must be provided
    if (!formData.bloodPressure.trim() && !formData.sugarLevel.trim() && !formData.weight.trim()) {
      Alert.alert('Error', 'Please enter at least one vital measurement');
      return;
    }

    // Validate inputs
    const vitalData: any = {};

    if (formData.bloodPressure.trim()) {
      vitalData.bloodPressure = formData.bloodPressure.trim();
    }

    if (formData.sugarLevel.trim()) {
      const sugarLevel = parseFloat(formData.sugarLevel.trim());
      if (isNaN(sugarLevel) || sugarLevel <= 0) {
        Alert.alert('Error', 'Please enter a valid sugar level');
        return;
      }
      vitalData.sugarLevel = sugarLevel;
    }

    if (formData.weight.trim()) {
      const weight = parseFloat(formData.weight.trim());
      if (isNaN(weight) || weight <= 0) {
        Alert.alert('Error', 'Please enter a valid weight');
        return;
      }
      vitalData.weight = weight;
    }

    setLoading(true);
    try {
      await logVital(vitalData);

      router.push('/dashboard');
    } catch (error: any) {
      console.error('Error logging vital:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to log vital');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.formHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/dashboard')}>
          <Ionicons name="arrow-back" size={24} color={palette.eerieBlack} />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Log Vital Signs</Text>
          <Text style={styles.subtitle}>Track your health metrics</Text>
        </View>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Blood Pressure</Text>
          <TextInput
            style={styles.input}
            value={formData.bloodPressure}
            onChangeText={(text) => setFormData({ ...formData, bloodPressure: text })}
            placeholder="e.g., 120/80 mmHg"
            placeholderTextColor={palette.timberwolf}
            keyboardType="default"
          />
          <Text style={styles.hint}>Format: systolic/diastolic (e.g., 120/80)</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Sugar Level</Text>
          <TextInput
            style={styles.input}
            value={formData.sugarLevel}
            onChangeText={(text) => setFormData({ ...formData, sugarLevel: text })}
            placeholder="e.g., 98"
            placeholderTextColor={palette.timberwolf}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>Blood glucose level in mg/dL</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Weight</Text>
          <TextInput
            style={styles.input}
            value={formData.weight}
            onChangeText={(text) => setFormData({ ...formData, weight: text })}
            placeholder="e.g., 70.5"
            placeholderTextColor={palette.timberwolf}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>Weight in kilograms</Text>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>💡 Tip</Text>
          <Text style={styles.infoText}>
            You can log one or more vitals at a time. At least one measurement is required.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Logging...' : 'Log Vital'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: palette.eerieBlack,
  },
  subtitle: {
    fontSize: 16,
    color: palette.eerieBlack,
    opacity: 0.7,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
  },
  headerTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  form: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.eerieBlack,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: palette.timberwolf,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: palette.eerieBlack,
  },
  hint: {
    fontSize: 12,
    color: palette.timberwolf,
    marginTop: 4,
  },
  infoBox: {
    backgroundColor: palette.platinum,
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.eerieBlack,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: palette.eerieBlack,
    opacity: 0.8,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: palette.coquelicot,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: palette.white,
    fontSize: 16,
    fontWeight: '600',
  },
});