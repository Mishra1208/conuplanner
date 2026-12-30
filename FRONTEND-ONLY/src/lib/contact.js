import { getApp, getApps, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, reload, sendEmailVerification } from 'firebase/auth';

// Public web keys: Firebase only checks that the address is real.
const CONFIG = { apiKey: 'AIzaSyCCIm5WlmYVBtJrgEFGqA1A981ednQ2th8', authDomain: 'conuplanner-auth.firebaseapp.com', projectId: 'conuplanner-auth', storageBucket: 'conuplanner-auth.firebasestorage.app', messagingSenderId: '172147914882', appId: '1:172147914882:web:59ea8770d3de2d543b9c9b' };
const SHEET = 'https://script.google.com/macros/s/AKfycbzS7dsgA_3Fv72I0CcCMwPKjeGAvHTbRZwL9AtLtiB7wIhq-K2JjrRBQhsqCybsv_Rs/exec';
const auth = () => getAuth(getApps().length ? getApp() : initializeApp(CONFIG));

/** Asks the address to confirm itself. Answers 'ready' when it already did on this device, 'wait' when a link was sent, 'known' when only a normal email can help. */
export async function confirmAddress(email) {
    const a = auth();
    await a.authStateReady();
    if (a.currentUser?.email?.toLowerCase() === email.toLowerCase()) {
        await reload(a.currentUser);
        if (a.currentUser.emailVerified) return 'ready';
        await sendEmailVerification(a.currentUser);
        return 'wait';
    }
    try {
        const { user } = await createUserWithEmailAndPassword(a, email, `${crypto.randomUUID()}A1!`);
        await sendEmailVerification(user);
        return 'wait';
    } catch (err) {
        if (err.code === 'auth/email-already-in-use') return 'known';
        throw err;
    }
}

export async function isConfirmed() {
    const { currentUser } = auth();
    if (!currentUser) return false;
    await reload(currentUser);
    return currentUser.emailVerified;
}

/** The sheet does not let a browser read its answer, so only a lost connection counts as a failure. */
export const sendLetter = (letter) => fetch(SHEET, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(letter) });
