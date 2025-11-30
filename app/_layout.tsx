import { Slot } from 'expo-router';
import React, { useEffect } from 'react';
import { loadAccessToken } from './lib/auth';
import { ensureNotificationPermissions } from './lib/notifications';

export default function RootLayout() {
  useEffect(() => {
    // populate API auth header if token exists
    loadAccessToken().catch((e) => console.warn('load token', e));
    ensureNotificationPermissions().catch((err) => console.warn('notifications', err));
  }, []);

  return <Slot />;
}
