import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js';

// Firebase web configuration (public client configuration, protected by Firebase Security Rules).
export const firebaseConfig = {
  apiKey: 'AIzaSyBe1Gi-atOr6ugqIIHNs5W_8x6DH0oCY9g',
  authDomain: 'kayraenterprise-8a2ec.firebaseapp.com',
  projectId: 'kayraenterprise-8a2ec',
  storageBucket: 'kayraenterprise-8a2ec.firebasestorage.app',
  messagingSenderId: '541311529043',
  appId: '1:541311529043:web:d8e2300b7290e7caa356a6'
};
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
