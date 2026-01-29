// Firebase Cloud Messaging Service Worker
// This file needs to be customized with your Firebase configuration
// 
// IMPORTANT: Copy this file to your Hugo site's static/ folder and update
// the Firebase configuration values below with your project's credentials.

importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-messaging-compat.js');

firebase.initializeApp({
  {{ with .Params.cloudMessaging }}
  apiKey: "{{ .apiKey }}",
  authDomain: "{{ .authDomain }}",
  projectId: "{{ .projectId }}",
  messagingSenderId: "{{ .messagingSenderId }}",
  appId: "{{ .appId }}",
  measurementId: "{{ .measurementId }}"
});

const messaging = firebase.messaging();

// Listen for skip waiting message
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Handle background messages (data-only payload)
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message', payload);

  const notificationTitle = payload.data?.title || 'Notification';
  const notificationOptions = {
    body: payload.data?.body || '',
    icon: '/favicon.png',
    badge: '/favicon.png',
    tag: 'fcm-notification',
    requireInteraction: false,
    data: {
      url: payload.data?.url || '/',
    },
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click received.');

  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Check if there's already a window open
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // If no window is open, open a new one
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
