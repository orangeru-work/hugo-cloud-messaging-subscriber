# Migration Guide

This guide helps you migrate from the old implementation (direct Firestore access) to the new secure implementation (Cloud Function).

## Overview

The new version replaces direct client-side Firestore access with a secure Cloud Function. This improves security while maintaining all functionality.

## What Changed

### Removed
- Direct Firestore SDK imports in client code
- Client-side Firestore configuration
- Direct database read/write from browsers

### Added
- Cloud Function for token management (`functions/saveFCMToken`)
- HTTP-based token storage API
- Server-side validation and security

### Still Required
- Firebase configuration (for Cloud Messaging)
- VAPID key (for push notifications)
- Service worker configuration

## Migration Steps

### 1. Deploy the Cloud Function

First, deploy the new Cloud Function to your Firebase project:

```bash
# Login to Firebase (if not already)
firebase login

# Initialize Firebase in your project (if not already done)
firebase init

# Install dependencies
cd functions
npm install
cd ..

# Deploy the function
firebase deploy --only functions
```

After deployment, you'll get a URL like:
```
https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken
```

**Save this URL** - you'll need it in the next step.

### 2. Update Hugo Configuration

Update your `hugo.yaml` to add the Cloud Function URL:

**Before:**
```yaml
Params:
  cloudMessaging:
    firebase:
      apiKey: 'YOUR_API_KEY'
      authDomain: 'YOUR_PROJECT.firebaseapp.com'
      projectId: 'YOUR_PROJECT'
      # ... other Firebase config
```

**After:**
```yaml
Params:
  cloudMessaging:
    # ADD THIS LINE with your deployed function URL
    cloudFunctionUrl: 'https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/saveFCMToken'
    
    firebase:
      apiKey: 'YOUR_API_KEY'
      authDomain: 'YOUR_PROJECT.firebaseapp.com'
      projectId: 'YOUR_PROJECT'
      # ... other Firebase config (unchanged)
```

### 3. Update Firestore Security Rules

Update your Firestore Security Rules to prevent direct client access:

**Before:**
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

**After:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /fcm-tokens/{tokenId} {
      // Only Cloud Functions can access - no client access
      allow read, write: if false;
    }
  }
}
```

To update the rules:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Firestore Database** → **Rules**
4. Update the rules
5. Click **Publish**

### 4. Update Your Theme/Module

If you're using this as a Hugo module, update to the latest version:

**In your site's `hugo.yaml`:**
```yaml
module:
  imports:
    - path: github.com/yourusername/hugo-cloud-messaging-subscriber
```

Then update:
```bash
hugo mod get -u github.com/yourusername/hugo-cloud-messaging-subscriber
hugo mod tidy
```

If using as a theme, pull the latest changes:
```bash
cd themes/hugo-cloud-messaging-subscriber
git pull origin main
cd ../..
```

### 5. Update Service Worker (if customized)

If you've customized the service worker (`firebase-messaging-sw.js`), no changes are needed. The service worker configuration remains the same - it only handles receiving notifications, not database operations.

### 6. Test the Migration

1. **Clear your site cache and rebuild:**
   ```bash
   hugo --gc
   hugo server
   ```

2. **Test token registration:**
   - Open your site in a browser
   - Open Developer Tools (F12)
   - Go to the Console tab
   - Click the notification bell icon
   - Allow notifications when prompted
   - Check for success messages in the console

3. **Verify in Firestore:**
   - Go to Firebase Console → Firestore Database
   - Look for the `fcm-tokens` collection
   - Verify a new token was added with correct data

4. **Test from browser console (should fail):**
   ```javascript
   // This should NOT work anymore (security improvement!)
   // Try to access Firestore directly from browser console
   import('https://www.gstatic.com/firebasejs/11.9.1/firebase-firestore.js')
     .then(({getFirestore}) => console.log('Should be blocked!'))
   ```

### 7. Monitor Cloud Function

After deployment, monitor your Cloud Function:

```bash
# View logs
firebase functions:log

# Or in Firebase Console
# Functions → Logs tab
```

Look for:
- Successful token saves: `"FCM token created successfully"`
- Any errors or validation failures

## Troubleshooting

### Function URL Not Set

**Error:** `Failed to fetch` or network error when registering

**Solution:** Ensure `cloudFunctionUrl` is set in `hugo.yaml` and rebuild your site

### CORS Errors

**Error:** `Access to fetch at '...' from origin '...' has been blocked by CORS policy`

**Solution:** Check the CORS configuration in `functions/index.js`. By default it allows all origins (`*`). If you've restricted it, ensure your domain is allowed.

### Tokens Not Saving

**Error:** Token registration completes but no record in Firestore

**Solution:**
1. Check Cloud Function logs: `firebase functions:log`
2. Verify the function URL is correct in `hugo.yaml`
3. Test the function directly with curl (see DEPLOYMENT.md)

### Old Tokens Still in Database

**Question:** Should I delete old tokens from the migration?

**Answer:** No need. The old tokens will work fine with the new system. They'll be automatically updated when users revisit and refresh their tokens. You can optionally add a `createdAt` filter if you want to identify old vs new tokens.

## Rollback Plan

If you need to rollback (not recommended):

1. **Restore old Hugo config** (remove `cloudFunctionUrl`)
2. **Restore old Firestore rules** (allow client access)
3. **Revert to old theme/module version**

However, we strongly recommend keeping the new implementation for better security.

## Production Hardening

After migration, consider these additional security measures:

### 1. Restrict CORS

Edit `functions/index.js` and change:

```javascript
// From:
res.set('Access-Control-Allow-Origin', '*');

// To:
res.set('Access-Control-Allow-Origin', 'https://yourdomain.com');
```

Then redeploy:
```bash
firebase deploy --only functions
```

### 2. Enable Firebase App Check

Add an additional layer of protection:

1. Go to Firebase Console → App Check
2. Enable App Check for your web app
3. Update the Cloud Function to verify App Check tokens

### 3. Set Up Monitoring

1. **Billing Alerts:**
   - Firebase Console → Usage and Billing
   - Set alerts for function invocations

2. **Error Alerts:**
   - Set up Cloud Functions error notifications
   - Monitor for unusual patterns

## Need Help?

If you encounter issues during migration:

1. Check [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions
2. Review [SECURITY.md](SECURITY.md) to understand the security model
3. Check Cloud Function logs: `firebase functions:log`
4. Open an issue on GitHub with:
   - Error messages from browser console
   - Cloud Function logs
   - Your configuration (with API keys redacted)

## Verification Checklist

Use this checklist to verify successful migration:

- [ ] Cloud Function deployed successfully
- [ ] Function URL added to `hugo.yaml`
- [ ] Firestore rules updated to block client access
- [ ] Site rebuilt and deployed
- [ ] Notification registration works
- [ ] Tokens appear in Firestore database
- [ ] No errors in browser console
- [ ] No errors in Cloud Function logs
- [ ] Service worker loads correctly
- [ ] Notifications can be received
- [ ] Category preferences save correctly

## Post-Migration

After successful migration:

1. **Update Documentation:** If you have custom docs, update them to reference the Cloud Function
2. **Inform Users:** No action needed by end users - the change is transparent
3. **Monitor Usage:** Keep an eye on function invocations for the first few days
4. **Clean Up:** Remove any old documentation or references to direct Firestore access

Congratulations! Your implementation is now more secure. 🎉
