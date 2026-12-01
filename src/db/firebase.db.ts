import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

import { Env } from '#src/common/constants/env.constants.ts';

const FIREBASE_APP_NAME = 'backend-firestore';

let firestore: Firestore | undefined;

function getFirestoreDatabase(): Firestore {
  if (firestore) return firestore;

  const projectId = Env.FIREBASE_PROJECT_ID;
  const clientEmail = Env.FIREBASE_CLIENT_EMAIL;
  const privateKey = Env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Firestore credentials are missing. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
    );
  }

  const app =
    getApps().find((registeredApp) => registeredApp.name === FIREBASE_APP_NAME) ??
    initializeApp(
      {
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      },
      FIREBASE_APP_NAME,
    );

  firestore = getFirestore(app);
  return firestore;
}

async function checkConnection(): Promise<void> {
  await getFirestoreDatabase().listCollections();
}

export default {
  getFirestore: getFirestoreDatabase,
  checkConnection,
} as const;
