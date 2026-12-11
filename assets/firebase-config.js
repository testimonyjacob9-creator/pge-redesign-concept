// Firebase WEB app config. These identifiers are public by design; access is controlled by
// Firebase Authentication and the rules in firestore.rules and storage.rules.
// Never place a service-account key (adminsdk JSON) in this repository or in browser code.
export const firebaseConfig = {
  apiKey: "AIzaSyBXcnMwTgZQR0aifZZKYpUhQ8Hs7VnM9sc",
  authDomain: "newsapp-f60d0.firebaseapp.com",
  projectId: "newsapp-f60d0",
  storageBucket: "newsapp-f60d0.firebasestorage.app",
  messagingSenderId: "168996551336",
  appId: "1:168996551336:web:c89b0fe4ee3c08edb8a09d",
  measurementId: "G-BL794K70F3"
};
export const isConfigured = !Object.values(firebaseConfig).some(v => String(v).startsWith("REPLACE_ME"));
