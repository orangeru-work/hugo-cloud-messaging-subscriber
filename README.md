# Hugo Firebase Cloud Messaging Subscriber

A Hugo module for adding Firebase Cloud Messaging (FCM) push notifications to your Hugo site. Allows visitors to subscribe to notifications and manage their preferences by category.

## Features

- 🔔 Push notifications via Firebase Cloud Messaging
- 📱 PWA-compatible with service worker support
- 🎯 Category-based notification preferences
- 💾 Automatic token management with Firestore
- 🔧 Fully configurable via Hugo params
- 🎨 Customizable bell icon for notification settings
- 📊 User ID tracking for personalized notifications

## Installation

### As a Hugo Module

Add to your `hugo.yaml`:

```yaml
module:
  imports:
    - path: github.com/yourusername/hugo-cloud-messaging-subscriber
```

### Manual Installation

Clone into your themes directory:

```bash
cd themes
git clone https://github.com/yourusername/hugo-cloud-messaging-subscriber.git
```

Add to your `hugo.yaml`:

```yaml
theme:
  - hugo-cloud-messaging-subscriber
  - your-main-theme
```

## Configuration

Add to your `hugo.yaml`:

```yaml
Params:
  cloudMessaging:
    # Firebase configuration (required)
    firebase:
      apiKey: 'YOUR_API_KEY'
      authDomain: 'YOUR_PROJECT.firebaseapp.com'
      projectId: 'YOUR_PROJECT'
      storageBucket: 'YOUR_PROJECT.firebasestorage.app'
      messagingSenderId: 'YOUR_SENDER_ID'
      appId: 'YOUR_APP_ID'
      measurementId: 'YOUR_MEASUREMENT_ID'
      vapidKey: 'YOUR_VAPID_KEY'

    # User ID localStorage key (optional, default: "fcmUserId")
    userIdKey: "memberId"

    # Categories localStorage key (optional, default: "fcmNotificationCategories")
    categoriesKey: "notificationCategories"

    # Service worker path (optional, default: "/firebase-messaging-sw.js")
    serviceWorkerPath: "/firebase-messaging-sw.js"

    # Notification categories (optional)
    categories:
      - value: "all"
        name: "All"
        description: "General announcements and important updates"
      - value: "new-content"
        name: "New Content"
        description: "Website updates, new blog posts, and newsletters"
      - value: "social"
        name: "Social"
        description: "Social events and gatherings"
      - value: "urgent"
        name: "Urgent"
        description: "Time-sensitive alerts"

    # Default categories to subscribe to (optional, default: ["all"])
    defaultCategories:
      - "all"
```

## Usage

### Initialize FCM in Your Layout

Add to your `layouts/partials/head.html` or main layout:

```html
{{ with .Site.Params.cloudMessaging }}
  {{ partial "fcm-init.html" . }}
{{ end }}
```

### Add Bell Icon for Notification Settings

```html
{{ if .Site.Params.cloudMessaging }}
  {{ partial "fcm-bell-icon.html" (dict
    "bellOnIcon" "/bell.svg"
    "bellOffIcon" "/bell-off.svg"
    "preferencesUrl" "/notification-preferences"
  ) }}
{{ end }}
```

### Notification Preferences Page

The module includes a notification preferences page at `/notification-preferences` that provides a complete UI for users to manage their category subscriptions. When users save their preferences:
- Categories are saved to localStorage
- The FCM token in Firestore is updated with the new categories
- Changes take effect immediately for future notifications

## Firestore Structure

Tokens are stored in the `fcm-tokens` collection with this structure:

```javascript
{
  token: "FCM_TOKEN_STRING",
  userId: "user123" | null,
  categories: ["all", "new-content", "social"],
  createdAt: timestamp,
  updatedAt: timestamp
}
```

## Firestore Security Rules

Add these rules to your Firebase project:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /fcm-tokens/{tokenId} {
      allow read, write: if true;
    }
  }
}
```

## User ID Tracking

The module looks for a user ID in localStorage to associate tokens with specific users. By default, it looks for the key `fcmUserId`, but you can customize this:

```yaml
Params:
  fcmUserIdKey: "myCustomUserId"
```

When a user ID is found in localStorage, it's saved with the FCM token, enabling targeted notifications to specific users.

## Sending Notifications

Use Firebase Admin SDK or Cloud Functions to send notifications. Example with category filtering:

```javascript
// Get tokens for a specific category
const tokensSnapshot = await admin.firestore()
  .collection('fcm-tokens')
  .where('categories', 'array-contains', 'social')
  .get();

const tokens = tokensSnapshot.docs.map(doc => doc.data().token);

// Send data-only message (required for this module)
await admin.messaging().sendEachForMulticast({
  tokens: tokens,
  data: {
    title: "Social Event Tonight!",
    body: "Join us for happy hour at 6 PM",
    url: "https://example.com/events"
  },
  webpush: {
    headers: {
      Urgency: "high"
    }
  },
  android: {
    priority: "high"
  }
});
```

**Important:** This module expects data-only messages (not notification payloads). The service worker handles displaying notifications.

## Examples

See the `/examples` directory for:
- Complete Hugo site integration
- Cloud Function for sending notifications
- Custom styling examples

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 16.4+ (iOS 16.4+ for iPhone/iPad)
  - **Note:** iOS Safari only supports push notifications when the site is added to the home screen (PWA)
  - Web Push API was added in iOS 16.4 (March 2023)
  - Older iOS versions will gracefully degrade (no errors, just no notifications)
- Mobile browsers with PWA support

### iOS Requirements

For push notifications to work on iPhone/iPad:
1. iOS 16.4 or later
2. Site must be added to home screen (PWA)
3. User must grant notification permission
4. Site must be served over HTTPS

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.

## Credits

Created for the Whiskey Row Brew Club by Claude Code.
