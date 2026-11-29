import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAzoR1oc5_tYRFSjRbBrO_mRFGWDcmFmR4",
  authDomain: "cinebook-f7862.firebaseapp.com",
  projectId: "cinebook-f7862",
  storageBucket: "cinebook-f7862.firebasestorage.app",
  messagingSenderId: "344710566983",
  appId: "1:344710566983:web:321e984050f0ea5e1b0d62",
  measurementId: "G-DBQ78RYGZW"
};

const app = initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();

export default app;