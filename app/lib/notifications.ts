import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permissionGranted = false;
const ONE_MINUTE_MS = 60 * 1000;

export type MedicineReminderEntry = {
  _id: string;
  name: string;
  dosage?: string;
  scheduleTime?: string;
  reminderEnabled?: boolean;
  status?: string;
};

export type AppointmentReminderEntry = {
  _id: string;
  doctorName: string;
  date?: string;
  location?: string;
  notes?: string;
};

export async function ensureNotificationPermissions() {
  if (permissionGranted) return true;
  if (Platform.OS === 'web') return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  permissionGranted = finalStatus === 'granted';
  return permissionGranted;
}

const scheduleNotificationIfNeeded = async (triggerAt: Date, title: string, body: string) => {
  if (!triggerAt || isNaN(triggerAt.getTime())) return;
  const triggerTime = new Date(triggerAt.getTime() - ONE_MINUTE_MS);
  if (triggerTime.getTime() <= Date.now()) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
      },
      trigger: triggerTime,
    });
  } catch (error) {
    console.warn('Failed to schedule notification', error);
  }
};

export async function scheduleReminders(
  medicines: MedicineReminderEntry[] = [],
  appointments: AppointmentReminderEntry[] = [],
) {
  if (Platform.OS === 'web') return;
  if (!Constants.isDevice) return;

  const hasPermission = await ensureNotificationPermissions();
  if (!hasPermission) return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('Unable to clear existing notifications', error);
  }

  const tasks: Promise<void>[] = [];

  medicines.forEach((medicine) => {
    if (medicine.status === 'taken' || !medicine.reminderEnabled) return;
    if (!medicine.scheduleTime) return;

    const scheduledDate = new Date(medicine.scheduleTime);
    const title = `Time for ${medicine.name}`;
    const dosageNotice = medicine.dosage ? `Take ${medicine.dosage}` : 'Time to take your medicine';
    tasks.push(scheduleNotificationIfNeeded(scheduledDate, title, dosageNotice));
  });

  appointments.forEach((appointment) => {
    if (!appointment.date) return;
    const scheduledDate = new Date(appointment.date);
    const title = appointment.doctorName
      ? `Appointment with ${appointment.doctorName}`
      : 'Upcoming appointment';
    const description = appointment.location
      ? `Location: ${appointment.location}`
      : 'Check your schedule for details';
    tasks.push(scheduleNotificationIfNeeded(scheduledDate, title, description));
  });

  await Promise.all(tasks);
}
