// Firebase WEB app config. These identifiers are public by design; access is controlled by
// Firebase Authentication and the rules in firestore.rules and storage.rules.
// Never place a service-account key (adminsdk JSON) in this repository or in browser code.
export const firebaseConfig = {
  apiKey: "AIzaSyDPaU8iDtLwHNPmTMZvV25Ij0z0EKxPnno",
  authDomain: "hairstyles-3bced.firebaseapp.com",
  databaseURL: "https://hairstyles-3bced-default-rtdb.firebaseio.com",
  projectId: "hairstyles-3bced",
  storageBucket: "hairstyles-3bced.firebasestorage.app",
  messagingSenderId: "234060635721",
  appId: "1:234060635721:web:8bb2c6cd647023589b6998",
  measurementId: "G-669EQLEWSJ"
};
export const isConfigured = !Object.values(firebaseConfig).some(v => String(v).startsWith("REPLACE_ME"));
