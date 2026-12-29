import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { INITIAL_OWNER_EMAIL } from './defaults';
import { auth, db, googleProvider } from './firebase';

export interface OwnerVerification {
  isAuthorized: boolean;
  reason: 'allowlist' | 'bootstrap-email' | 'unverified-email' | 'not-owner' | 'signed-out';
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

/**
 * Verifies whether the signed-in Google account is authorized as the portfolio owner.
 * Note: Firestore Security Rules & Storage Rules independently enforce the exact same check
 * on the backend; this helper only controls dashboard access UX.
 */
export async function verifyPortfolioOwner(user: User | null): Promise<OwnerVerification> {
  if (!user) {
    return { isAuthorized: false, reason: 'signed-out' };
  }

  if (!user.emailVerified) {
    return { isAuthorized: false, reason: 'unverified-email' };
  }

  // Check bootstrapped owner email (must be verified)
  if (user.email && user.email.toLowerCase() === INITIAL_OWNER_EMAIL.toLowerCase()) {
    return { isAuthorized: true, reason: 'bootstrap-email' };
  }

  // Check /admins/{uid} allowlist in Firestore
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists() && adminSnap.data()?.role === 'owner') {
      return { isAuthorized: true, reason: 'allowlist' };
    }
  } catch (error) {
    // Non-owner or rules-denied read safely resolves to unauthorized.
    console.warn('Owner allowlist check did not authorize account:', error);
  }

  return { isAuthorized: false, reason: 'not-owner' };
}
