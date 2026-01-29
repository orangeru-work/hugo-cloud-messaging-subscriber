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

### 1. Deploy the Cloud Function

**IMPORTANT**: Before using this module, you must deploy the included Cloud Function to handle secure token storage. See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions.

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

After deployment, copy the function URL (e.g., `https://us-central1-YOUR-PROJECT.cloudfunctions.net/saveFCMToken`)

### 2. Configure Service Worker

Copy the service worker template to your Hugo site's `static/` folder and customize it:

```bash
# From your Hugo site root
cp themes/hugo-cloud-messaging-subscriber/static/firebase-messaging-sw.js static/
```

Edit `static/firebase-messaging-sw.js` and replace the placeholder values with your Firebase configuration:

```javascript
firebase.initializeApp({
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
});
```

**Important Notes**:
- The service worker file MUST be in your site's `static/` folder (not the theme's) and manually configured
- Service workers cannot use Hugo templating because they're served as static files by the browser
- Use the same Firebase configuration values as in your `hugo.yaml`
- The service worker does NOT have access to Firestore - it only receives notifications
- Your API key here is only used for Firebase Messaging, not database operations

### 3. Configure Hugo

Add to your `hugo.yaml`:

```yaml
Params:
  cloudMessaging:
    # Cloud Function URL (required) - Get this after deploying the function
    cloudFunctionUrl: 'https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken'

    # Firebase configuration (required for messaging)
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

    # Require user ID to show notification bell (optional, default: false)
    # When true, the bell icon will only be visible if userIdKey exists in localStorage
    # Useful for limiting notifications to logged-in users only
    userIdKeyRequired: true

    # Categories localStorage key (optional, default: "fcmNotificationCategories")
    categoriesKey: "notificationCategories"

    # Service worker path (optional, default: "/assets/js/firebase-messaging-sw.js")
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
    "userIdKey" .Site.Params.cloudMessaging.userIdKey
    "userIdKeyRequired" .Site.Params.cloudMessaging.userIdKeyRequired
    "categoriesKey" .Site.Params.cloudMessaging.categoriesKey
  ) }}
{{ end }}
```

**Parameters:**
- `bellOnIcon` (optional, default: "/bell.svg"): Icon to show when notifications are enabled
- `bellOffIcon` (optional, default: "/bell-off.svg"): Icon to show when notifications are disabled
- `preferencesUrl` (optional, default: "/notification-preferences"): URL to the notification preferences page
- `userIdKey` (optional, default: "fcmUserId"): localStorage key for user ID (should match config)
- `userIdKeyRequired` (optional, default: false): If true, only show bell when userIdKey exists in localStorage
- `categoriesKey` (optional, default: "fcmNotificationCategories"): localStorage key for categories (should match config)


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

Since clients no longer directly access Firestore (tokens are managed via Cloud Function), you should restrict Firestore access:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /fcm-tokens/{tokenId} {
      // Only allow Cloud Functions to write - no client access needed
      allow read, write: if false;
    }
  }
}
```

This significantly improves security by preventing any client-side access to your token database.

## Security Features

This module implements security best practices:

- **Secure Firestore Access**: Firestore operations are handled by a secure Cloud Function, not client-side code. This prevents unauthorized access to your token database.
- **Restricted Firestore Access**: Security rules prevent direct client access to the token database
- **Secure Token Management**: All token storage and updates go through the Cloud Function with proper validation
- **CORS Protection**: Cloud Function can be configured to only accept requests from your domain

### About Firebase API Key Exposure

The Firebase API key is still visible in the client-side code, but this is **by design** and **safe** for Firebase's security model:

- **Firebase API keys are not secret**: They identify your Firebase project but don't grant access by themselves
- **Security comes from Firestore Rules**: Access control is enforced by Firestore Security Rules, not the API key
- **Limited to Messaging Only**: In this implementation, the client-side API key is only used for Firebase Cloud Messaging (FCM) to receive notifications
- **No Database Access**: Client code cannot access Firestore - all database operations go through the Cloud Function
- **Protected by Security Rules**: Even if someone has your API key, they cannot read/write your token database because the Firestore rules block all client access

This implementation removes the security vulnerability by ensuring that **database operations** (the sensitive part) go through a secure Cloud Function, while the API key is only used for its intended purpose: identifying your Firebase project for messaging services.

## User ID Tracking

The module looks for a user ID in localStorage to associate tokens with specific users. By default, it looks for the key `fcmUserId`, but you can customize this:

```yaml
Params:
  cloudMessaging:
    userIdKey: "myCustomUserId"
```

When a user ID is found in localStorage, it's sent to the Cloud Function and saved with the FCM token, enabling targeted notifications to specific users.

### Limiting Notifications to Logged-In Users

You can configure the module to only show the notification bell icon for logged-in users by setting `userIdKeyRequired` to `true`:

```yaml
Params:
  cloudMessaging:
    userIdKey: "memberId"
    userIdKeyRequired: true
```

With this configuration:
- The bell icon will only appear when the specified `userIdKey` exists in localStorage
- If the user ID is not present, the bell icon will not be shown at all (neither enabled nor disabled state)
- This is useful for sites where you want to restrict notifications to authenticated users only
- The behavior is unchanged if `userIdKeyRequired` is false or not set (default behavior)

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

## Deployment

For detailed deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md). Key steps:

1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login to Firebase: `firebase login`
3. Deploy the Cloud Function: `firebase deploy --only functions`
4. Copy the function URL and add it to your `hugo.yaml`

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
