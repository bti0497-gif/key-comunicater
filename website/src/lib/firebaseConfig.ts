export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

// Populated from `npx -y firebase-tools@latest apps:sdkconfig WEB 1:534616416594:web:51394f758907445b205a8b`
export const firebaseConfig: FirebaseClientConfig = {
  apiKey: 'AIzaSyAYRbKU1w4kcrJzOhCQFpACXOeWL_g9Yco',
  authDomain: 'antigravity-soft-web.firebaseapp.com',
  projectId: 'antigravity-soft-web',
  storageBucket: 'antigravity-soft-web.firebasestorage.app',
  messagingSenderId: '534616416594',
  appId: '1:534616416594:web:51394f758907445b205a8b',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.startsWith('PENDING_'),
);
