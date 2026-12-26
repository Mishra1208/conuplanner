// One shared Firestore connection for API routes (service account, server only).
import { connect } from '../../scripts/seat-alerts/firestore.mjs';

const SESSION_MS = 45 * 60 * 1000; // Google sign-ins last an hour.
let session = null;

export function getDatabase() {
    if (!session || Date.now() - session.at > SESSION_MS) {
        const db = connect(process.env.FIREBASE_CLIENT_EMAIL, process.env.FIREBASE_PRIVATE_KEY);
        session = { at: Date.now(), db };
        db.catch(() => { session = null; });
    }
    return session.db;
}
