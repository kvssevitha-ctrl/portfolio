import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { INITIAL_OWNER_EMAIL } from '../../lib/defaults';
import { firebaseConfig } from '../../lib/firebase';

interface OwnerSetupPanelProps {
  user: User;
  authReason: string;
}

const STORAGE_RULES_SNIPPET = `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /portfolio/{ownerUid}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.token.email_verified == true
        && (
          request.auth.token.email == '${INITIAL_OWNER_EMAIL}'
          || firestore.exists(/databases/${firebaseConfig.firestoreDatabaseId}/documents/admins/$(request.auth.uid))
        )
        && request.auth.uid == ownerUid
        && request.resource.size <= 5 * 1024 * 1024
        && request.resource.contentType.matches('image/(jpeg|png|webp|gif|x-icon)');
      allow delete: if request.auth != null
        && request.auth.token.email_verified == true
        && (
          request.auth.token.email == '${INITIAL_OWNER_EMAIL}'
          || firestore.exists(/databases/${firebaseConfig.firestoreDatabaseId}/documents/admins/$(request.auth.uid))
        )
        && request.auth.uid == ownerUid;
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}`;

export function OwnerSetupPanel({ user, authReason }: OwnerSetupPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard may be restricted in some browsers.
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="paper-sheet p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-[var(--color-rust)]">
          <ShieldCheck className="w-5 h-5" />
          <h3 className="font-headline text-2xl font-bold text-[var(--color-ink)]">
            Active Owner Identity
          </h3>
        </div>
        <dl className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)] text-sm">
          <div className="py-3 flex flex-wrap justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Signed-in Email</dt>
            <dd className="font-label text-xs">{user.email}</dd>
          </div>
          <div className="py-3 flex flex-wrap justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Email Verified</dt>
            <dd className="font-label text-xs">{user.emailVerified ? 'Yes' : 'No'}</dd>
          </div>
          <div className="py-3 flex flex-wrap items-center justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Firebase User UID</dt>
            <dd className="flex items-center gap-2">
              <code className="font-label text-xs bg-[var(--color-surface)] px-2 py-1 border border-[var(--color-rule)]">
                {user.uid}
              </code>
              <button
                type="button"
                onClick={() => copy('uid', user.uid)}
                className="inline-flex items-center gap-1 font-label text-xs uppercase px-2.5 py-1 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
              >
                {copiedKey === 'uid' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedKey === 'uid' ? 'Copied' : 'Copy'}
              </button>
            </dd>
          </div>
          <div className="py-3 flex flex-wrap justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Authorization Source</dt>
            <dd className="font-label text-xs">
              {authReason === 'allowlist' ? 'Firestore /admins Allowlist' : 'Verified Owner Email Match'}
            </dd>
          </div>
          <div className="py-3 flex flex-wrap justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Firebase Project ID</dt>
            <dd className="font-label text-xs">{firebaseConfig.projectId}</dd>
          </div>
          <div className="py-3 flex flex-wrap justify-between gap-2">
            <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Firestore Database ID</dt>
            <dd className="font-label text-xs">{firebaseConfig.firestoreDatabaseId}</dd>
          </div>
        </dl>
      </div>

      <div className="space-y-4">
        <h3 className="font-headline text-2xl font-bold border-b border-[var(--color-ink)] pb-2">
          One-Time Owner Setup & Verification Guide
        </h3>
        <ol className="space-y-4 font-body text-sm leading-relaxed list-decimal pl-5">
          <li>
            <strong>Sign in with Google</strong> using your authorized account ({INITIAL_OWNER_EMAIL}) and copy your Firebase Authentication UID shown above.
          </li>
          <li>
            <strong>Add your UID to the owner allowlist</strong> in Firebase Console → Firestore Database ({firebaseConfig.firestoreDatabaseId}) → Create collection <code className="font-label text-xs bg-[var(--color-surface)] px-1">admins</code> → Add document with ID equal to your UID and fields: <code className="font-label text-xs bg-[var(--color-surface)] px-1">uid</code> (string), <code className="font-label text-xs bg-[var(--color-surface)] px-1">email</code> (string), <code className="font-label text-xs bg-[var(--color-surface)] px-1">role: "owner"</code>, and <code className="font-label text-xs bg-[var(--color-surface)] px-1">createdAt</code> (timestamp).
          </li>
          <li>
            <strong>Enable Firebase Storage for image uploads</strong> in Firebase Console → Storage → Get Started, then paste the Storage Rules below into Storage → Rules and click Publish.
          </li>
          <li>
            <strong>Verify unauthorized access is blocked:</strong> Sign out, open an incognito window, sign in with a different Google account, and visit <code className="font-label text-xs bg-[var(--color-surface)] px-1">#/admin</code>. Confirm you see the Access Denied notice and cannot edit any content.
          </li>
          <li>
            <strong>Deploy & GitHub:</strong> Your <code className="font-label text-xs">firestore.rules</code>, <code className="font-label text-xs">storage.rules</code>, and <code className="font-label text-xs">firebase-blueprint.json</code> are included in the repository root. Review them before sharing broadly.
          </li>
        </ol>
      </div>

      <div className="paper-sheet-muted p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h4 className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink)]">
            Firebase Storage Security Rules (storage.rules)
          </h4>
          <button
            type="button"
            onClick={() => copy('storage', STORAGE_RULES_SNIPPET)}
            className="inline-flex items-center gap-1.5 font-label text-xs uppercase px-3 py-1.5 border border-[var(--color-ink)] bg-[var(--color-cream)] hover:bg-[var(--color-mustard)] transition-colors"
          >
            {copiedKey === 'storage' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'storage' ? 'Copied' : 'Copy Rules'}
          </button>
        </div>
        <pre className="p-4 bg-[var(--color-ink)] text-[var(--color-cream)] font-label text-xs overflow-x-auto leading-relaxed">
          {STORAGE_RULES_SNIPPET}
        </pre>
      </div>
    </div>
  );
}
