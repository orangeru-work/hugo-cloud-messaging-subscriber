# FCM Token Manager Cloud Function

This Cloud Function manages FCM (Firebase Cloud Messaging) tokens in Firestore.

> ⚠️ This is not part of the Hugo site, use a copy to configure and deploy to your own account.

## Function: saveFCMToken

An HTTP-triggered function that saves or updates FCM tokens in Firestore.

### Endpoint

```
POST https://[region]-[project-id].cloudfunctions.net/saveFCMToken
```

### Request Body

```json
{
  "token": "string (required) - The FCM token",
  "userId": "string (optional) - User identifier",
  "categories": ["array (optional) - Notification categories"]
}
```

### Response

**Success (201 Created or 200 OK):**
```json
{
  "success": true,
  "message": "FCM token created successfully",
  "documentId": "abc123"
}
```

**Error (400 Bad Request):**
```json
{
  "success": false,
  "message": "Invalid request: token is required and must be a string"
}
```

**Error (500 Internal Server Error):**
```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Error details"
}
```

## Local Development

### Install Dependencies

```bash
npm install
```

### Run Locally with Firebase Emulator

```bash
npm run serve
```

This starts the Firebase Functions emulator on http://localhost:5001

### Test Locally

```bash
curl -X POST \
  http://localhost:5001/YOUR-PROJECT-ID/us-central1/saveFCMToken \
  -H 'Content-Type: application/json' \
  -d '{
    "token": "test-token-123",
    "userId": "user-123",
    "categories": ["all", "news"]
  }'
```

## Deployment

Deploy to Firebase:

```bash
npm run deploy
```

Or from the project root:

```bash
firebase deploy --only functions
```

## Security Considerations

### CORS Configuration

By default, the function accepts requests from any origin (`*`). For production, restrict this to your domain(s) by editing `index.js`:

```javascript
// Single domain
res.set('Access-Control-Allow-Origin', 'https://yourdomain.com');

// Multiple domains
const allowedOrigins = ['https://yourdomain.com', 'https://www.yourdomain.com'];
const origin = req.headers.origin;
if (allowedOrigins.includes(origin)) {
  res.set('Access-Control-Allow-Origin', origin);
}
```

### Input Validation

The function validates:
- Token must be a non-empty string
- Categories must be an array (defaults to `['all']` if not provided)
- UserID is optional and can be null

### Rate Limiting

Consider adding rate limiting for production:
- Use Firebase App Check to prevent abuse
- Implement Cloud Functions rate limiting
- Monitor usage in Firebase Console

## Monitoring

### View Logs

```bash
npm run logs
```

Or:

```bash
firebase functions:log
```

### Metrics

Monitor in Firebase Console:
- Function invocations
- Error rate
- Execution time
- Network egress

## Cost Considerations

Cloud Functions pricing (as of 2024):

**Free Tier:**
- 2 million invocations/month
- 400,000 GB-seconds of compute time
- 200,000 CPU-seconds
- 5 GB network egress

For typical usage (storing FCM tokens), this function should stay well within the free tier.

## Troubleshooting

### Function not deploying

- Check Node.js version: `node --version` (should be 18+)
- Ensure logged in: `firebase login`
- Verify project: `firebase use --add`

### Function returns 500 error

- Check function logs: `npm run logs`
- Verify Firestore is enabled in Firebase Console
- Check IAM permissions for the service account

### CORS errors

- Update CORS headers in `index.js`
- Verify origin is allowed
- Check for preflight (OPTIONS) request handling

## Dependencies

- `firebase-functions`: Cloud Functions SDK
- `firebase-admin`: Admin SDK for Firestore access

## Version History

- **1.0.0**: Initial release with saveFCMToken function
