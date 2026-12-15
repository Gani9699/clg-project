// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDQwIVYuNhDv_ZV7L6E6YUwbcFFZktHHbk",
  authDomain: "smart-attendance-system-5c18f.firebaseapp.com",
  projectId: "smart-attendance-system-5c18f",
  storageBucket: "smart-attendance-system-5c18f.firebasestorage.app",
  messagingSenderId: "843789173251",
  appId: "1:843789173251:web:ed9235e847a31c41e28436",
  measurementId: "G-G71X5M3PHX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);