// ============================================================
// Firebase Configuration
// ============================================================
// SETUP INSTRUCTIONS:
//   1. Go to https://console.firebase.google.com
//   2. Create a new project (e.g., "VoxelCraft Game")
//   3. In Project Settings > General > Your Apps, click </> (Web)
//   4. Register your app and copy the firebaseConfig object below
//   5. In Firebase Console > Authentication > Sign-in method, enable "Google"
//   6. In Firebase Console > Firestore Database, create a database (Start in test mode for dev)
//   7. Add your domain (e.g. localhost) to Authentication > Settings > Authorized domains
// ============================================================

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  type Firestore
} from 'firebase/firestore';

// ⬇️ Pull Firebase project config from environment variables (.env file)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "YOUR_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "YOUR_MESSAGING_SENDER_ID",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "YOUR_APP_ID"
};

const IS_CONFIGURED = firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";

// Initialize Firebase (only if configured)
let auth: ReturnType<typeof getAuth> | null = null;
let db: Firestore | null = null;
let provider: GoogleAuthProvider | null = null;

if (IS_CONFIGURED) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  provider = new GoogleAuthProvider();
}

export { auth, db, provider, IS_CONFIGURED, type User };
export { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, doc, setDoc, getDoc };
