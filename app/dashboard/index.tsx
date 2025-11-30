import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons'; // Assuming Expo Vector Icons is installed
import { useFocusEffect } from '@react-navigation/native';
import { getMedicines, getLatestVitals, getAppointments, updateMedicineStatus, logoutRequest, loadAccessToken } from '../lib/auth';
import { scheduleReminders } from '../lib/notifications';

const { width, height } = Dimensions.get('window');

const mockInsights = 'You’ve missed 2 doses this week. Try setting reminders!';

export default function Dashboard() {
  const [medicines, setMedicines] = useState([]);
  const [vitals, setVitals] = useState<any>({});
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalContent, setModalContent] = useState({ title: '', details: [] as { label: string; value: string }[] });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await loadAccessToken();
        if (!token) {
          // No token found, redirect to login
          router.replace('/auth/login');
          return;
        }
        setAuthenticated(true);
        loadDashboardData();
      } catch (error) {
        console.error('Authentication check failed:', error);
        router.replace('/auth/login');
      }
    };

    checkAuth();
  }, []);

  // Reload data when screen comes into focus (e.g., after returning from forms)
  useFocusEffect(
    React.useCallback(() => {
      if (authenticated) {
        loadDashboardData();
      }
    }, [authenticated])
  );

  const openDetailModal = (title: string, details: { label: string; value: string }[]) => {
    setModalContent({ title, details });
    setModalVisible(true);
  };

  const closeDetailModal = () => setModalVisible(false);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [medicinesData, vitalsData, appointmentsData] = await Promise.all([
        getMedicines(),
        getLatestVitals(),
        getAppointments(),
      ]);

      setMedicines(medicinesData);
      setVitals(vitalsData);
      setAppointments(appointmentsData);
      try {
        await scheduleReminders(medicinesData, appointmentsData);
      } catch (reminderError) {
        console.warn('Scheduling reminders failed', reminderError);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken': return palette.coquelicot;
      case 'missed': return '#ff6b6b'; // red
      case 'upcoming': return '#ffa726'; // orange
      default: return palette.timberwolf;
    }
  };

  const getVitalColor = (value: string, type: string) => {
    // Simple color coding - customize based on ranges
    if (type === 'bloodPressure' && value) return palette.coquelicot; // green
    if (type === 'sugarLevel' && value) return palette.coquelicot;
    if (type === 'weight' && value) return palette.coquelicot;
    return '#ffa726'; // orange for borderline
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logoutRequest();
              router.replace('/auth/login');
            } catch (error) {
              console.error('Error during logout:', error);
              // Still navigate to login even if logout request fails
              router.replace('/auth/login');
            }
          }
        }
      ]
    );
  };

  const handleMedicineStatusUpdate = async (medicineId: string, status: 'taken' | 'missed') => {
    try {
      await updateMedicineStatus(medicineId, status);
      // Reload medicines data
      const medicinesData = await getMedicines();
      setMedicines(medicinesData);
    } catch (error) {
      console.error('Error updating medicine status:', error);
      Alert.alert('Error', 'Failed to update medicine status');
    }
  };

  if (!authenticated) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Checking authentication...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Dashboard</Text>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={palette.eerieBlack} />
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Your health at a glance</Text>
      </View>

      {/* Today's Medicine Schedule */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today&#39;s Medicine Schedule</Text>
          <TouchableOpacity style={styles.addIcon} onPress={() => router.push('/add-medicine' as any)}>
            <Ionicons name="add-circle" size={24} color={palette.coquelicot} />
          </TouchableOpacity>
        </View>
        {loading ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>Loading medicines...</Text>
          </View>
        ) : medicines.length > 0 ? (
          medicines.map((med: any) => (
            <TouchableOpacity
              key={med._id}
              style={styles.medCard}
              activeOpacity={0.85}
              onPress={() => openDetailModal(`${med.name} details`, [
                { label: 'Dosage', value: med.dosage || 'Not specified' },
                { label: 'Schedule', value: formatTime(med.scheduleTime) },
                { label: 'Repeat', value: med.repeatPattern || 'once' },
                { label: 'Status', value: med.status },
                { label: 'Reminder', value: med.reminderEnabled ? 'Enabled' : 'Disabled' },
              ])}
            >
              <View style={styles.medInfo}>
                <Ionicons name="medical" size={24} color={palette.coquelicot} />
                <View style={styles.medDetails}>
                  <Text style={styles.medName}>{med.name}</Text>
                  <Text style={styles.medTime}>{formatTime(med.scheduleTime)} • {med.dosage || 'No dosage'}</Text>
                </View>
              </View>
              <View style={styles.medActions}>
                <View style={[styles.statusChip, { backgroundColor: getStatusColor(med.status) }]}> 
                  <Text style={styles.statusText}>{med.status.toUpperCase()}</Text>
                </View>
                {med.status === 'upcoming' && (
                  <TouchableOpacity
                    style={styles.takeButton}
                    onPress={() => handleMedicineStatusUpdate(med._id, 'taken')}
                  >
                    <Text style={styles.takeButtonText}>Mark as Taken</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="medical" size={48} color={palette.timberwolf} />
            <Text style={styles.emptyText}>No medicines scheduled today</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => router.push('/add-medicine' as any)}>
              <Text style={styles.addButtonText}>Add Medicine</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Health Summary */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Health Summary</Text>
          <TouchableOpacity style={styles.addIcon} onPress={() => router.push('/log-vital' as any)}>
            <Ionicons name="add-circle" size={24} color={palette.coquelicot} />
          </TouchableOpacity>
        </View>
        <View style={styles.vitalsGrid}>
          <TouchableOpacity
            style={styles.vitalCard}
            activeOpacity={0.8}
            onPress={() => openDetailModal('Blood pressure reading', [
              { label: 'Latest value', value: vitals.bloodPressure || 'Not recorded' },
              { label: 'Tip', value: 'Keep within 120/80 for resting measurements' },
            ])}
          >
            <Ionicons name="heart" size={24} color={getVitalColor(vitals.bloodPressure, 'bloodPressure')} />
            <Text style={styles.vitalLabel}>Blood Pressure</Text>
            <Text style={styles.vitalValue}>{vitals.bloodPressure || 'Not recorded'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.vitalCard}
            activeOpacity={0.8}
            onPress={() => openDetailModal('Sugar level summary', [
              { label: 'Latest reading', value: vitals.sugarLevel ? `${vitals.sugarLevel} mg/dL` : 'Not recorded' },
              { label: 'Advice', value: 'Log before meals for best tracking' },
            ])}
          >
            <Ionicons name="water" size={24} color={getVitalColor(vitals.sugarLevel, 'sugarLevel')} />
            <Text style={styles.vitalLabel}>Sugar Level</Text>
            <Text style={styles.vitalValue}>{vitals.sugarLevel ? `${vitals.sugarLevel} mg/dL` : 'Not recorded'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.vitalCard}
            activeOpacity={0.8}
            onPress={() => openDetailModal('Weight log', [
              { label: 'Latest measurement', value: vitals.weight ? `${vitals.weight} kg` : 'Not recorded' },
              { label: 'Reminder', value: 'Weigh yourself at the same time each week' },
            ])}
          >
            <Ionicons name="scale" size={24} color={getVitalColor(vitals.weight, 'weight')} />
            <Text style={styles.vitalLabel}>Weight</Text>
            <Text style={styles.vitalValue}>{vitals.weight ? `${vitals.weight} kg` : 'Not recorded'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Upcoming Appointments */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
          <TouchableOpacity style={styles.addIcon} onPress={() => router.push('/add-appointment' as any)}>
            <Ionicons name="add-circle" size={24} color={palette.coquelicot} />
          </TouchableOpacity>
        </View>
        {loading ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>Loading appointments...</Text>
          </View>
        ) : appointments.length > 0 ? (
          appointments.map((appt: any, index: number) => (
            <TouchableOpacity
              key={appt._id}
              activeOpacity={0.9}
              style={[
                styles.apptCard,
                index < appointments.length - 1 && styles.apptCardSpacer,
              ]}
              onPress={() =>
                openDetailModal(`Appointment with ${appt.doctorName}`, [
                  { label: 'Doctor', value: appt.doctorName },
                  { label: 'Date', value: formatDate(appt.date) },
                  { label: 'Time', value: formatTime(appt.date) },
                  { label: 'Location', value: appt.location || 'Not specified' },
                  { label: 'Notes', value: appt.notes || 'No notes yet' },
                ])
              }
            >
              <Ionicons name="calendar" size={24} color={palette.coquelicot} />
              <View style={styles.apptDetails}>
                <Text style={styles.apptDoctor}>{appt.doctorName}</Text>
                <Text style={styles.apptTime}>{formatDate(appt.date)} at {formatTime(appt.date)}</Text>
                <Text style={styles.apptLocation}>{appt.location || 'Location not specified'}</Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="calendar" size={48} color={palette.timberwolf} />
            <Text style={styles.emptyText}>No upcoming appointments</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => router.push('/add-appointment' as any)}>
              <Text style={styles.addButtonText}>Add Appointment</Text>
            </TouchableOpacity>
          </View>
        )}
        {appointments.length > 0 && (
          <TouchableOpacity style={styles.viewAllButton}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Insights / Tips */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Insights</Text>
        <View style={styles.insightCard}>
          <Ionicons name="bulb" size={24} color={palette.coquelicot} />
          <Text style={styles.insightText}>{mockInsights}</Text>
        </View>
      </View>

      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={closeDetailModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalAccentBar} />
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>{modalContent.title}</Text>
                <Text style={styles.modalSubtitle}>Clinical summary</Text>
              </View>
              <TouchableOpacity onPress={closeDetailModal} style={styles.modalCloseButton}>
                <Ionicons name="close" size={22} color={palette.platinum} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalDivider} />
            <ScrollView
              style={styles.modalDetailsWrapper}
              contentContainerStyle={styles.modalDetailsContent}
              showsVerticalScrollIndicator={false}
            >
              {modalContent.details.map((detail) => (
                <View key={`${detail.label}-${detail.value}`} style={styles.modalDetailRow}>
                  <Text style={styles.modalDetailLabel}>{detail.label}</Text>
                  <Text style={styles.modalDetailValue}>{detail.value}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const palette = {
  coquelicot: '#f15025',
  white: '#ffffff',
  platinum: '#e6e8e6',
  timberwolf: '#ced0ce',
  eerieBlack: '#191919',
  deepTeal: '#0f4c5c',
  crystalBlue: '#b7d0d8',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.platinum,
    padding: 16,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: palette.eerieBlack,
  },
  logoutButton: {
    padding: 8,
  },
  subtitle: {
    fontSize: 16,
    color: palette.eerieBlack,
    opacity: 0.7,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: palette.eerieBlack,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addIcon: {
    padding: 4,
  },
  medCard: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  medInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  medDetails: {
    marginLeft: 12,
    flex: 1,
  },
  medName: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.eerieBlack,
  },
  medTime: {
    fontSize: 14,
    color: palette.eerieBlack,
    opacity: 0.7,
  },
  medActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: palette.white,
  },
  takeButton: {
    backgroundColor: palette.coquelicot,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  takeButtonText: {
    color: palette.white,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 16,
    color: palette.eerieBlack,
    opacity: 0.7,
    marginTop: 8,
    marginBottom: 16,
  },
  loadingState: {
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 16,
    color: palette.eerieBlack,
    opacity: 0.7,
  },
  addButton: {
    backgroundColor: palette.coquelicot,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: palette.white,
    fontWeight: '600',
  },
  vitalsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vitalCard: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: (width - 48) / 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  vitalLabel: {
    fontSize: 12,
    color: palette.eerieBlack,
    opacity: 0.7,
    marginTop: 8,
  },
  vitalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.eerieBlack,
    marginTop: 4,
  },
  apptCard: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  apptCardSpacer: {
    marginBottom: 12,
  },
  apptDetails: {
    marginLeft: 12,
    flex: 1,
  },
  apptDoctor: {
    fontSize: 16,
    fontWeight: '600',
    color: palette.eerieBlack,
  },
  apptTime: {
    fontSize: 14,
    color: palette.eerieBlack,
    opacity: 0.7,
  },
  apptLocation: {
    fontSize: 12,
    color: palette.eerieBlack,
    opacity: 0.6,
  },
  viewAllButton: {
    marginTop: 12,
    alignSelf: 'flex-end',
  },
  viewAllText: {
    color: palette.coquelicot,
    fontWeight: '600',
  },
  insightCard: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  insightText: {
    marginLeft: 12,
    fontSize: 14,
    color: palette.eerieBlack,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 24,
    shadowColor: palette.eerieBlack,
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
    borderWidth: 1,
    borderColor: palette.coquelicot,
  },
  modalAccentBar: {
    height: 6,
    borderRadius: 6,
    backgroundColor: palette.coquelicot,
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalSubtitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: palette.coquelicot,
    marginTop: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: palette.eerieBlack,
    flex: 1,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#e3e8eb',
    marginBottom: 10,
  },
  modalDetailsWrapper: {
    maxHeight: height * 0.45,
  },
  modalDetailsContent: {
    paddingBottom: 4,
  },
  modalDetailRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(241, 80, 37, 0.03)',
    borderRadius: 12,
    marginBottom: 7,
  },
  modalDetailLabel: {
    fontSize: 12,
    color: palette.deepTeal,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  modalDetailValue: {
    fontSize: 15,
    color: palette.eerieBlack,
    textAlign: 'left',
    flexShrink: 1,
  },
});