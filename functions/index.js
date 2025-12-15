const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

/**
 * Cloud Function to save or update FCM token in Firestore
 * This replaces direct client-side Firestore access to keep API keys secure
 * 
 * Expected request body:
 * {
 *   token: string (required) - The FCM token
 *   userId: string (optional) - User identifier from localStorage
 *   categories: string[] (optional) - Array of notification categories
 * }
 * 
 * Returns:
 * {
 *   success: boolean,
 *   message: string,
 *   documentId: string (if created/updated)
 * }
 */
exports.saveFCMToken = functions.https.onRequest(async (req, res) => {
  // Enable CORS for all origins (you may want to restrict this in production)
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  // Only accept POST requests
  if (req.method !== 'POST') {
    res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.'
    });
    return;
  }

  try {
    const { token, userId = null, categories = ['all'] } = req.body;

    // Validate required fields
    if (!token || typeof token !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Invalid request: token is required and must be a string'
      });
      return;
    }

    // Validate categories
    if (!Array.isArray(categories)) {
      res.status(400).json({
        success: false,
        message: 'Invalid request: categories must be an array'
      });
      return;
    }

    const db = admin.firestore();
    const tokensRef = db.collection('fcm-tokens');

    // Check if token already exists
    const querySnapshot = await tokensRef.where('token', '==', token).get();

    let documentId;

    if (querySnapshot.empty) {
      // Create new token document
      const docRef = await tokensRef.add({
        token: token,
        userId: userId,
        categories: categories,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      documentId = docRef.id;

      res.status(201).json({
        success: true,
        message: 'FCM token created successfully',
        documentId: documentId
      });
    } else {
      // Update existing token document
      const doc = querySnapshot.docs[0];
      documentId = doc.id;

      await tokensRef.doc(documentId).update({
        userId: userId,
        categories: categories,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      res.status(200).json({
        success: true,
        message: 'FCM token updated successfully',
        documentId: documentId
      });
    }
  } catch (error) {
    console.error('Error saving FCM token:', error);
    // Log full error server-side but only return sanitized message to client
    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.'
    });
  }
});
