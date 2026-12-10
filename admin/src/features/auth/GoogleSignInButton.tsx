'use client';

/**
 * Google's own sign-in button, drawn by Google Identity Services (accounts.google.com/gsi/client).
 * Google calls back with an ID token for NEXT_PUBLIC_GOOGLE_CLIENT_ID (the backend's
 * GOOGLE_CLIENT_ID). Renders nothing without that variable.
 *
 * The console's address must be an authorised JavaScript origin of that client in Google Cloud,
 * or Google shows an error in place of the button.
 */

import { useEffect, useRef } from 'react';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const BUTTON_WIDTH_PX = 352;
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

type CredentialResponse = { credential?: string };
type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: CredentialResponse) => void }) => void;
      renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
};

let scriptLoad: Promise<GoogleIdentity> | null = null;

function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const loaded = (window as unknown as { google?: GoogleIdentity }).google;
  if (loaded?.accounts?.id) return Promise.resolve(loaded);
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve((window as unknown as { google: GoogleIdentity }).google);
    script.onerror = () => {
      scriptLoad = null;
      reject(new Error('Google sign-in could not load'));
    };
    document.head.appendChild(script);
  });
  return scriptLoad;
}

type Props = {
  /** Called with the Google ID token; the page signs in with it. */
  onIdToken: (idToken: string) => Promise<void>;
  /** A message to show when Google sign-in itself failed. */
  onError: (message: string) => void;
};

export default function GoogleSignInButton({ onIdToken, onError }: Props) {
  const container = useRef<HTMLDivElement>(null);
  // Google keeps the first callback it was given; this lets it reach the latest props.
  const handlers = useRef({ onIdToken, onError });
  useEffect(() => {
    handlers.current = { onIdToken, onError };
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let isMounted = true;
    loadGoogleIdentity()
      .then((google) => {
        if (!isMounted || !container.current) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: ({ credential }) => {
            if (credential) void handlers.current.onIdToken(credential);
            else handlers.current.onError('Google did not confirm who you are. Try again.');
          },
        });
        google.accounts.id.renderButton(container.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          width: BUTTON_WIDTH_PX,
        });
      })
      .catch(() => handlers.current.onError('Google sign-in could not load. Check your connection.'));
    return () => {
      isMounted = false;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) return null;
  return <div ref={container} className="flex justify-center min-h-11" />;
}
