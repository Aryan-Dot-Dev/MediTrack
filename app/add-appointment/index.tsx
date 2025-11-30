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
import { addAppointment } from '../lib/auth';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

export default function AddAppointment() {
  const [formData, setFormData] = useState({
    doctorName: '',
    location: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState(() => new Date());
  const [showAppointmentDatePicker, setShowAppointmentDatePicker] = useState(false);
  const [showAppointmentTimePicker, setShowAppointmentTimePicker] = useState(false);

  const formatDisplayDate = (date: Date) =>
    date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const formatDisplayTime = (date: Date) =>
    date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleAppointmentDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === 'dismissed') {
      setShowAppointmentDatePicker(false);
      return;
    }

    if (selectedDate) {
      const updatedDate = new Date(appointmentDate);
      updatedDate.setFullYear(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
      );
      setAppointmentDate(updatedDate);
    }

    if (Platform.OS !== 'ios') {
      setShowAppointmentDatePicker(false);
    }
  };

  const handleAppointmentTimeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === 'dismissed') {
      setShowAppointmentTimePicker(false);
      return;
    }

    if (selectedDate) {
      const updatedDate = new Date(appointmentDate);
      updatedDate.setHours(selectedDate.getHours(), selectedDate.getMinutes());
      setAppointmentDate(updatedDate);
    }

    if (Platform.OS !== 'ios') {
      setShowAppointmentTimePicker(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.doctorName.trim()) {
      Alert.alert('Error', 'Doctor name is required');
      return;
    }

    if (!appointmentDate || isNaN(appointmentDate.getTime())) {
      Alert.alert('Error', 'Please select a valid appointment date and time');
      return;
    }

    setLoading(true);
    try {
      await addAppointment({
        doctorName: formData.doctorName.trim(),
        date: appointmentDate.toISOString(),
        location: formData.location.trim() || undefined,
        notes: formData.notes.trim() || undefined,
      });

      router.push('/dashboard');
    } catch (error: any) {
      console.error('Error adding appointment:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add appointment');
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
          <Text style={styles.title}>Add Appointment</Text>
          <Text style={styles.subtitle}>Schedule your medical visit</Text>
        </View>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Doctor Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.doctorName}
            onChangeText={(text) => setFormData({ ...formData, doctorName: text })}
            placeholder="e.g., Dr. Sarah Johnson"
            placeholderTextColor={palette.timberwolf}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Date & Time *</Text>
          <View style={styles.dateTimeContainer}>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setShowAppointmentDatePicker(true)}
            >
              <Text style={styles.pickerButtonText}>{formatDisplayDate(appointmentDate)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pickerButton, styles.pickerButtonSpacing]}
              onPress={() => setShowAppointmentTimePicker(true)}
            >
              <Text style={styles.pickerButtonText}>{formatDisplayTime(appointmentDate)}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Tap to adjust date or time</Text>
        </View>

        {showAppointmentDatePicker && (
          <DateTimePicker
            value={appointmentDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleAppointmentDateChange}
          />
        )}
        {showAppointmentTimePicker && (
          <DateTimePicker
            value={appointmentDate}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleAppointmentTimeChange}
          />
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            value={formData.location}
            onChangeText={(text) => setFormData({ ...formData, location: text })}
            placeholder="e.g., City Medical Center, Room 205"
            placeholderTextColor={palette.timberwolf}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.notes}
            onChangeText={(text) => setFormData({ ...formData, notes: text })}
            placeholder="Additional notes or purpose of visit"
            placeholderTextColor={palette.timberwolf}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>📅 Reminder</Text>
          <Text style={styles.infoText}>
            You&#39;ll receive reminders for upcoming appointments. Make sure notifications are enabled in your device settings.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Adding...' : 'Add Appointment'}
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
  dateTimeContainer: {
    flexDirection: 'row',
  },
  pickerButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: palette.timberwolf,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerButtonSpacing: {
    marginLeft: 12,
  },
  pickerButtonText: {
    fontSize: 16,
    color: palette.eerieBlack,
  },
  input: {
    borderWidth: 1,
    borderColor: palette.timberwolf,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: palette.eerieBlack,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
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