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
  deleteDoc,
  type Firestore
} from 'firebase/firestore';

// Firebase project config configured directly with your credentials
const firebaseConfig = {
  apiKey: "AIzaSyBgkZAnwjMgu41azmOO6P7Ci5yUl5aHdI4",
  authDomain: "voxelcraft-2c752.firebaseapp.com",
  projectId: "voxelcraft-2c752",
  storageBucket: "voxelcraft-2c752.firebasestorage.app",
  messagingSenderId: "676690580296",
  appId: "1:676690580296:web:927092564f2a44a32f997d"
};

const IS_CONFIGURED = true;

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
export { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, doc, setDoc, getDoc, deleteDoc };
