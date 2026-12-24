/**
 * App settings for the beta. Change these here, not in the other files.
 */

export const APP_VERSION = 'v1.33.1';

/**
 * Feedback: Google Apps Script web app URL (ends in /exec).
 * Empty = feedback waits on the phone and is sent once a URL is set here.
 * Set up the Sheet with feedback/apps_script.gs.
 */
export const FEEDBACK_ENDPOINT = '';

/**
 * Sign-in: this app's OWN Firebase project (Nur, 22 Dec 2026: fully independent of Amalan Harian).
 * Same method as Amalan: email + password sign-in, settings saved in Firestore at users/{uid}.
 * Empty apiKey = sign-in is hidden and the app works on this phone only.
 * The web API key is public by design; Firestore security rules protect the data
 * (rules: firebase/firestore.rules).
 */
export const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/12.7.0';
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
