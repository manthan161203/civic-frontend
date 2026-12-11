/**
 * Google's own sign-in button in the web build, drawn by Google Identity Services
 * (accounts.google.com/gsi/client). Google calls back with an ID token for the web client ID,
 * which the backend verifies (POST /api/v1/auth/google). Hidden without a web client ID.
 *
 * The site's address must be an authorised JavaScript origin of that client in Google Cloud,
 * or Google shows an error in place of the button.
 */

import { type ComponentRef, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { GOOGLE_CONFIG } from '../../config/env';
import { t, useLanguage } from '../../i18n';
import { useTheme } from '../../theme';
import type { GoogleSignInButtonProps } from './googleSignIn.types';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const BUTTON_WIDTH_PX = 320;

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

export default function GoogleSignInButton({ onIdToken, onError }: GoogleSignInButtonProps) {
  const theme = useTheme();
  // Google draws the button's own words; it is told the app's language for them.
  const language = useLanguage();
  const container = useRef<ComponentRef<typeof View>>(null);
  // Google keeps the first callback it was given; this lets it reach the latest props.
  const handlers = useRef({ onIdToken, onError });
  useEffect(() => {
    handlers.current = { onIdToken, onError };
  });
  const clientId = GOOGLE_CONFIG.webClientId;

  useEffect(() => {
    if (!clientId) return;
    let isMounted = true;
    loadGoogleIdentity()
      .then((google) => {
        const element = container.current as unknown as HTMLElement | null;
        if (!isMounted || !element) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            if (credential) void handlers.current.onIdToken(credential);
            else handlers.current.onError(t('auth.google.notConfirmed'));
          },
        });
        google.accounts.id.renderButton(element, {
          type: 'standard',
          theme: theme.scheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: BUTTON_WIDTH_PX,
          locale: language,
        });
      })
      .catch(() => handlers.current.onError(t('auth.google.loadFailed')));
    return () => {
      isMounted = false;
    };
  }, [clientId, theme.scheme, language]);

  if (!clientId) return null;
  return <View ref={container} style={{ alignItems: 'center', minHeight: 44 }} />;
}
