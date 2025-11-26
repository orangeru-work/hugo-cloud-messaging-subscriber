# Security Implementation

This document explains the security improvements made to the Hugo Cloud Messaging Subscriber module.

## Problem

The original implementation exposed the Firebase API key and allowed direct client-side access to Firestore. While Firebase API keys are designed to be public for their security model, allowing unrestricted client access to the Firestore database posed potential risks:

- **Cost implications**: Malicious users could spam the database with fake tokens
- **Data integrity**: Anyone could modify or delete token records
- **Limited access control**: No server-side validation of token operations

## Solution

The new implementation uses a **Cloud Function** as a secure intermediary between the client and Firestore:

```
Client (Browser) → Cloud Function → Firestore
```

### Key Security Improvements

1. **No Direct Database Access**
   - Client code no longer imports Firestore SDK
   - All database operations go through the Cloud Function
   - Firestore Security Rules block all client access

2. **Server-Side Validation**
   - Cloud Function validates all inputs (token, userId, categories)
   - Enforces data structure and types
   - Prevents malformed data in the database

3. **CORS Protection**
   - Cloud Function can be configured to only accept requests from your domain
   - Prevents unauthorized cross-origin requests

4. **Rate Limiting Ready**
   - Cloud Functions can be protected with Firebase App Check
   - Easy to add rate limiting at the function level
   - Monitor and alert on suspicious usage patterns

## Implementation Details

### Client Side (fcm-init.html)

**Before:**
```javascript
import { getFirestore, collection, query, where, getDocs, addDoc, updateDoc } from "...";
const db = getFirestore(app);
// Direct Firestore operations
await addDoc(collection(db, "fcm-tokens"), {...});
```

**After:**
```javascript
// No Firestore imports needed
const cloudFunctionUrl = "{{ .cloudFunctionUrl }}";
// Call Cloud Function instead
await fetch(cloudFunctionUrl, {
  method: 'POST',
  body: JSON.stringify({ token, userId, categories })
});
```

### Server Side (Cloud Function)

The Cloud Function (`functions/index.js`) handles all database operations:

```javascript
exports.saveFCMToken = functions.https.onRequest(async (req, res) => {
  // CORS protection
  res.set('Access-Control-Allow-Origin', '*'); // Can be restricted to your domain
  
  // Input validation
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ success: false, message: 'Invalid token' });
  }
  
  // Firestore operations (server-side)
  const db = admin.firestore();
  await tokensRef.add({ token, userId, categories, ... });
});
```

### Firestore Security Rules

**Before:**
```javascript
match /fcm-tokens/{tokenId} {
  allow read, write: if true; // Open access
}
```

**After:**
```javascript
match /fcm-tokens/{tokenId} {
  allow read, write: if false; // No client access - Cloud Function only
}
```

## Security Benefits

| Aspect | Before | After |
|--------|--------|-------|
| **Client Database Access** | Direct access via SDK | No access (blocked by rules) |
| **Input Validation** | None (client-side only) | Server-side validation |
| **Cost Protection** | Limited | Controlled via function limits |
| **CORS** | N/A (direct DB access) | Configurable per domain |
| **Rate Limiting** | Not possible | Easy to implement |
| **Monitoring** | Limited | Full function logs & metrics |
| **Attack Surface** | Large (full Firestore API) | Small (single HTTP endpoint) |

## About Firebase API Keys

The Firebase API key is still visible in the client code. This is **intentional and safe**:

### Why Firebase API Keys Are Public

- **Not a Secret**: Firebase API keys identify your project but don't grant access by themselves
- **By Design**: Firebase's security model expects API keys to be public
- **Protected by Rules**: Access control is enforced by Firestore Security Rules, not the API key
- **Service-Specific**: Each Firebase service (Auth, Firestore, Messaging) has its own security layer

### What We Protected

- **Database Operations**: Now require going through the Cloud Function
- **Write Access**: Controlled and validated server-side
- **Data Integrity**: Enforced by Cloud Function validation
- **Cost Control**: Limited by Cloud Function quotas and validation

### What's Safe to Expose

- **API Key**: Used only for Firebase Messaging (receiving notifications)
- **Project ID**: Public information
- **App ID**: Required for Firebase SDK initialization
- **VAPID Key**: Public key for push notifications (not a secret)

## Best Practices

### Production Configuration

1. **Restrict CORS** in `functions/index.js`:
   ```javascript
   res.set('Access-Control-Allow-Origin', 'https://yourdomain.com');
   ```

2. **Enable App Check** for additional protection:
   ```javascript
   const { getAppCheck } = require('firebase-admin/app-check');
   // Verify App Check token in Cloud Function
   ```

3. **Monitor Usage** in Firebase Console:
   - Set up billing alerts
   - Monitor function invocations
   - Review error logs regularly

4. **Rate Limiting** (optional):
   ```javascript
   // Use Firebase Extension: Limit Repeated Requests
   // Or implement custom rate limiting in the function
   ```

### Testing Security

1. **Test with Firestore Rules**:
   - Try to write directly to Firestore from browser console (should fail)
   - Verify Cloud Function works (should succeed)

2. **Test CORS**:
   - Try calling function from unauthorized domain (should be blocked if configured)

3. **Test Validation**:
   - Send malformed requests to Cloud Function
   - Verify proper error responses

## Migration Guide

If updating from the old version:

1. Deploy the Cloud Function (see [DEPLOYMENT.md](DEPLOYMENT.md))
2. Update Hugo configuration with `cloudFunctionUrl`
3. Update Firestore Security Rules to block client access
4. Test token registration flow
5. Monitor Cloud Function logs for any issues

## Questions & Concerns

### "Isn't exposing the API key still bad?"

For Firebase, no. The security model is designed this way. The API key alone cannot do anything harmful because:
- Firestore has Security Rules that block unauthorized access
- Cloud Messaging only allows sending to tokens, not reading data
- Authentication is separate and requires actual credentials

### "Can someone spam my Cloud Function?"

Yes, but:
- Cloud Functions have built-in quotas
- You can enable Firebase App Check for additional protection
- CORS configuration limits cross-origin requests
- Rate limiting can be added easily
- You can monitor and alert on unusual patterns

### "What if my Function URL is discovered?"

The URL is meant to be public (it's called from the browser). Protection comes from:
- CORS headers limiting which domains can call it
- Input validation rejecting malformed requests
- Firebase App Check preventing automated abuse
- Rate limiting protecting against floods

## Resources

- [Firebase Security Rules](https://firebase.google.com/docs/rules)
- [Cloud Functions Security](https://firebase.google.com/docs/functions/security)
- [Firebase App Check](https://firebase.google.com/docs/app-check)
- [Firebase API Keys Best Practices](https://firebase.google.com/docs/projects/api-keys)
