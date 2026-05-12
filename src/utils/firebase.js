import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDoc } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let db = null;
let storage = null;
let app = null;

try {
  // Only initialize if we have a config (prevents crash if user hasn't set env vars yet)
  if (firebaseConfig.apiKey) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    storage = getStorage(app);
  } else {
    console.warn("Firebase config is missing. Gifts will only save to localStorage.");
  }
} catch (error) {
  console.error("Firebase initialization error:", error);
}

export const saveGiftToFirebase = async (giftId, giftData) => {
  if (!db) {
    console.error('[Firebase] Firestore is not initialized. Check Firebase env vars.');
    return false;
  }
  try {
    console.log(`[Firebase] Writing gift document: ${giftId}`);
    const giftRef = doc(collection(db, 'gifts'), giftId);
    await setDoc(giftRef, giftData);
    console.log(`[Firebase] Firestore write succeeded: ${giftId}`);
    return true;
  } catch (error) {
    console.error('[Firebase] Firestore write failed:', error);
    return false;
  }
};

export const getGiftFromFirebase = async (giftId) => {
  if (!db) {
    console.error('[Firebase] Firestore is not initialized. Check Firebase env vars.');
    return null;
  }
  try {
    console.log(`[Firebase] Loading gift document: ${giftId}`);
    const giftRef = doc(db, 'gifts', giftId);
    const giftSnap = await getDoc(giftRef);
    if (giftSnap.exists()) {
      console.log(`[Firebase] Gift document loaded: ${giftId}`);
      return giftSnap.data();
    }
    console.warn(`[Firebase] Gift document not found: ${giftId}`);
  } catch (error) {
    console.error('[Firebase] Gift document load failed:', error);
  }
  return null;
};

export const uploadBase64ToStorage = async (giftId, base64String, filename) => {
  if (!storage) {
    console.error('[Firebase] Storage is not initialized. Check Firebase env vars.');
    return null;
  }
  try {
    console.log(`[Firebase] Uploading media: gifts/${giftId}/${filename}`);
    const storageRef = ref(storage, `gifts/${giftId}/${filename}`);
    await uploadString(storageRef, base64String, 'data_url');
    const downloadURL = await getDownloadURL(storageRef);
    console.log(`[Firebase] Media upload succeeded: ${downloadURL}`);
    return downloadURL;
  } catch (error) {
    console.error('[Firebase] Media upload failed:', error);
    return null;
  }
};
