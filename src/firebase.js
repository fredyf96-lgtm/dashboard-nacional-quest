import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const env = import.meta.env || {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAJG0NOn-QgteZ7P7equUxxQiyJI7pVRFY',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'zona-centro-2.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'zona-centro-2',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'zona-centro-2.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '87737894236',
  appId: env.VITE_FIREBASE_APP_ID || '1:87737894236:web:f323bf92148c081184ed99',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-MPD94CNLVC',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const isUsingEnvFirebaseConfig = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);
