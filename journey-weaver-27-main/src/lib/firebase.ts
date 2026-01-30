import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDHwtpNU4QvodAMiG1yNlivIr5SNvAChUo",
  authDomain: "travelsafe-e0caa.firebaseapp.com",
  databaseURL: "https://travelsafe-e0caa-default-rtdb.firebaseio.com",
  projectId: "travelsafe-e0caa",
  storageBucket: "travelsafe-e0caa.firebasestorage.app",
  messagingSenderId: "80746548016",
  appId: "1:80746548016:web:19903110c0f3842ba856f5",
  measurementId: "G-RJRLQHPE7T"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
enableIndexedDbPersistence(db).catch((err) => {
  console.log('Persistence error:', err);
});
export const googleProvider = new GoogleAuthProvider();

// Initialize Analytics only in browser environment
export const initAnalytics = async () => {
  if (await isSupported()) {
    return getAnalytics(app);
  }
  return null;
};

export default app;
