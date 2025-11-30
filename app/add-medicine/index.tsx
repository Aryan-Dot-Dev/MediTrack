import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addMedicine } from '../lib/auth';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function AddMedicine() {
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    repeatPattern: 'once' as 'once' | 'daily' | 'weekly' | 'custom',
    reminderEnabled: true,
  });
  const [loading, setLoading] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const formatDisplayDate = (date: Date) =>
    date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDisplayTime = (date: Date) =>
    date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleScheduleDateChange = (_: any, selectedDate?: Date) => {
    if (selectedDate) {
      const next = new Date(scheduleDate);
      next.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      setScheduleDate(next);
    }
    if (Platform.OS !== 'ios') setShowDatePicker(false);
  };

  const handleScheduleTimeChange = (_: any, selectedDate?: Date) => {
    if (selectedDate) {
      const next = new Date(scheduleDate);
      next.setHours(selectedDate.getHours(), selectedDate.getMinutes());
      setScheduleDate(next);
    }
    if (Platform.OS !== 'ios') setShowTimePicker(false);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Medicine name is required');
      return;
    }

    if (isNaN(scheduleDate.getTime())) {
      Alert.alert('Error', 'Please select a valid schedule date and time');
      return;
    }

    setLoading(true);
    try {
      await addMedicine({
        name: formData.name.trim(),
        dosage: formData.dosage.trim() || undefined,
        scheduleTime: scheduleDate.toISOString(),
        repeatPattern: formData.repeatPattern,
        reminderEnabled: formData.reminderEnabled,
      });

      router.push('/dashboard');
    } catch (error: any) {
      console.error('Error adding medicine:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add medicine');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.formHeader}>
        <TouchableOpacity onPress={() => router.replace('/dashboard')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={palette.eerieBlack} />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Add Medicine</Text>
          <Text style={styles.subtitle}>Schedule your medication</Text>
        </View>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Medicine Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="e.g., Aspirin"
            placeholderTextColor={palette.timberwolf}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Dosage</Text>
          <TextInput
            style={styles.input}
            value={formData.dosage}
            onChangeText={(text) => setFormData({ ...formData, dosage: text })}
            placeholder="e.g., 100mg, 1 tablet"
            placeholderTextColor={palette.timberwolf}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Schedule Time *</Text>
          <View style={styles.dateTimeContainer}>
            <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
              <Text style={styles.dateText}>{formatDisplayDate(scheduleDate)}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.timeButton} onPress={() => setShowTimePicker(true)}>
              <Text style={styles.timeText}>{formatDisplayTime(scheduleDate)}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Use the picker to choose date and time</Text>
          {showDatePicker && (
            <DateTimePicker
              value={scheduleDate}
              mode="date"
              display="calendar"
              onChange={handleScheduleDateChange}
            />
          )}
          {showTimePicker && (
            <DateTimePicker
              value={scheduleDate}
              mode="time"
              display="clock"
              onChange={handleScheduleTimeChange}
            />
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Repeat Pattern</Text>
          <View style={styles.repeatOptions}>
            {(['once', 'daily', 'weekly', 'custom'] as const).map((pattern) => (
              <TouchableOpacity
                key={pattern}
                style={[
                  styles.repeatOption,
                  formData.repeatPattern === pattern && styles.repeatOptionSelected
                ]}
                onPress={() => setFormData({ ...formData, repeatPattern: pattern })}
              >
                <Text style={[
                  styles.repeatOptionText,
                  formData.repeatPattern === pattern && styles.repeatOptionTextSelected
                ]}>
                  {pattern.charAt(0).toUpperCase() + pattern.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.checkboxContainer}>
            <TouchableOpacity
              style={[styles.checkbox, formData.reminderEnabled && styles.checkboxChecked]}
              onPress={() => setFormData({ ...formData, reminderEnabled: !formData.reminderEnabled })}
            >
              {formData.reminderEnabled && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
            <Text style={styles.checkboxLabel}>Enable reminders</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Adding...' : 'Add Medicine'}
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
    backgroundColor: palette.white,
  },
  hint: {
    fontSize: 12,
    color: palette.timberwolf,
    marginTop: 4,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: palette.timberwolf,
    borderRadius: 8,
    padding: 12,
    backgroundColor: palette.white,
  },
  timeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: palette.timberwolf,
    borderRadius: 8,
    padding: 12,
    backgroundColor: palette.white,
  },
  dateText: {
    fontSize: 16,
    color: palette.eerieBlack,
  },
  timeText: {
    fontSize: 16,
    color: palette.eerieBlack,
  },
  repeatOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  repeatOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.timberwolf,
    backgroundColor: palette.white,
  },
  repeatOptionSelected: {
    backgroundColor: palette.coquelicot,
    borderColor: palette.coquelicot,
  },
  repeatOptionText: {
    fontSize: 14,
    color: palette.eerieBlack,
  },
  repeatOptionTextSelected: {
    color: palette.white,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: palette.timberwolf,
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: palette.coquelicot,
    borderColor: palette.coquelicot,
  },
  checkmark: {
    color: palette.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 16,
    color: palette.eerieBlack,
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