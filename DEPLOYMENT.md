# Deployment Guide

This guide explains how to deploy the Cloud Function required for secure FCM token management.

## Prerequisites

1. **Firebase Project**: You need an existing Firebase project with Cloud Messaging enabled
2. **Firebase CLI**: Install the Firebase CLI tool
   ```bash
   npm install -g firebase-tools
   ```
3. **Node.js**: Version 18 or higher

## Setup

### 1. Initialize Firebase (if not already done)

If this is your first time deploying to your Firebase project:

```bash
firebase login
firebase init
```

When prompted:
- Select **Functions** (use spacebar to select)
- Choose your existing Firebase project
- Select **JavaScript** as the language
- Choose **No** for ESLint (or Yes if you prefer)
- Choose **Yes** to install dependencies

**Note**: The init process creates a `.firebaserc` file with your project ID. An example file is provided as `.firebaserc.example`:

```json
{
  "projects": {
    "default": "YOUR-PROJECT-ID"
  }
}
```

If you prefer to manually create `.firebaserc`, copy the example and replace `YOUR-PROJECT-ID` with your actual Firebase project ID.

### 2. Configure the Functions Directory

The Cloud Function code is already in the `functions/` directory. The main files are:
- `functions/index.js` - The Cloud Function code
- `functions/package.json` - Dependencies
- `firebase.json` - Firebase configuration

### 3. Install Dependencies

Navigate to the functions directory and install dependencies:

```bash
cd functions
npm install
cd ..
```

## Deployment

### Deploy the Cloud Function

From the root directory of the repository:

```bash
firebase deploy --only functions
```

This will deploy the `saveFCMToken` function to your Firebase project.

### Get the Function URL

After deployment, Firebase CLI will display the function URL. It will look like:

```
https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken
```

Copy this URL - you'll need it for your Hugo configuration.

### Alternative: View Function URL

You can also find the URL in the Firebase Console:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Functions** in the left menu
4. Find the `saveFCMToken` function and copy its trigger URL

## Hugo Configuration

Update your `hugo.yaml` configuration with the Cloud Function URL:

```yaml
Params:
  cloudMessaging:
    # Cloud Function URL (required - obtained after deployment)
    cloudFunctionUrl: 'https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken'
    
    # Firebase configuration (required for messaging only)
    firebase:
      apiKey: 'YOUR_API_KEY'
      authDomain: 'YOUR_PROJECT.firebaseapp.com'
      projectId: 'YOUR_PROJECT'
      storageBucket: 'YOUR_PROJECT.firebasestorage.app'
      messagingSenderId: 'YOUR_SENDER_ID'
      appId: 'YOUR_APP_ID'
      measurementId: 'YOUR_MEASUREMENT_ID'
      vapidKey: 'YOUR_VAPID_KEY'
    
    # Other configuration...
```

## Security Considerations

### CORS Configuration

The default Cloud Function allows requests from any origin (`Access-Control-Allow-Origin: *`). For production, you should restrict this to your domain(s):

Edit `functions/index.js` and update the CORS headers:

```javascript
// Replace '*' with your domain
res.set('Access-Control-Allow-Origin', 'https://yourdomain.com');
```

Or allow multiple domains:

```javascript
const allowedOrigins = ['https://yourdomain.com', 'https://www.yourdomain.com'];
const origin = req.headers.origin;
if (allowedOrigins.includes(origin)) {
  res.set('Access-Control-Allow-Origin', origin);
}
```

### Firestore Security Rules

Since clients no longer directly access Firestore, you can tighten the security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /fcm-tokens/{tokenId} {
      // Only allow Cloud Functions to write
      allow read, write: if false;
    }
  }
}
```

Apply these rules in the Firebase Console:
1. Go to **Firestore Database** > **Rules**
2. Update the rules
3. Click **Publish**

## Testing

### Test the Cloud Function

You can test the deployed function using curl:

```bash
curl -X POST \
  https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken \
  -H 'Content-Type: application/json' \
  -d '{
    "token": "test-token-123",
    "userId": "user-123",
    "categories": ["all", "news"]
  }'
```

Expected response:
```json
{
  "success": true,
  "message": "FCM token created successfully",
  "documentId": "..."
}
```

### Verify in Firestore

1. Go to Firebase Console > Firestore Database
2. Look for the `fcm-tokens` collection
3. Verify the test token was created

## Monitoring

### View Logs

To view Cloud Function logs:

```bash
firebase functions:log
```

Or view logs in the Firebase Console:
1. Go to **Functions** > **Logs** tab
2. Filter by function name: `saveFCMToken`

### Usage and Costs

Cloud Functions have a generous free tier:
- 2 million invocations per month
- 400,000 GB-seconds of compute time per month

For most sites, this function will stay within the free tier. Monitor your usage in the Firebase Console under **Usage and billing**.

## Troubleshooting

### Function not deploying

- Ensure you're logged in: `firebase login`
- Verify project selection: `firebase use --add`
- Check Node.js version: `node --version` (should be 18+)

### Function URL not working

- Check CORS configuration in `functions/index.js`
- Verify the URL is correct in `hugo.yaml`
- Check function logs: `firebase functions:log`

### Tokens not being saved

- Test the function directly with curl (see Testing section)
- Check browser console for errors
- Verify `cloudFunctionUrl` is set in Hugo config
- Check function logs for errors

## Updating the Function

To update the function after making changes:

```bash
firebase deploy --only functions
```

The URL remains the same, so no Hugo config changes are needed.

## Rollback

If you need to rollback to a previous version:

1. Go to Firebase Console > Functions
2. Click on `saveFCMToken`
3. Go to **Version history**
4. Select a previous version and rollback

## Additional Resources

- [Firebase Functions Documentation](https://firebase.google.com/docs/functions)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)
- [Cloud Functions Pricing](https://firebase.google.com/pricing)
