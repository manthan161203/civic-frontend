/**
 * Google's own sign-in button on Android and iOS, through the native Google Sign-In SDK. It hands
 * the screen a Google ID token, which the backend verifies (POST /api/v1/auth/google).
 *
 * The SDK is a native module that Expo Go does not contain, so it is loaded only in a development
 * or store build. The button is hidden in Expo Go, without a web client ID, and on iOS without an
 * iOS client ID (the app's URL scheme for Google comes from it, see app.config.js).
 */

import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

import { GOOGLE_CONFIG } from '../../config/env';
import { useTheme } from '../../theme';
import type { GoogleSignInButtonProps } from './googleSignIn.types';

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

let loadedModule: GoogleSignInModule | null | undefined;

function loadGoogleSignIn(): GoogleSignInModule | null {
  if (loadedModule !== undefined) return loadedModule;
  const isConfigured =
    Boolean(GOOGLE_CONFIG.webClientId) && (Platform.OS !== 'ios' || Boolean(GOOGLE_CONFIG.iosClientId));
  if (!isConfigured || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    loadedModule = null;
    return null;
  }
  // Required here, not imported at the top: a top-level import would load the native module in
  // Expo Go too, and crash there.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const googleSignIn = require('@react-native-google-signin/google-signin') as GoogleSignInModule;
  // The web client ID makes Google put it in the token's audience, which the backend checks.
  googleSignIn.GoogleSignin.configure({
    webClientId: GOOGLE_CONFIG.webClientId ?? undefined,
    iosClientId: GOOGLE_CONFIG.iosClientId ?? undefined,
  });
  loadedModule = googleSignIn;
  return googleSignIn;
}

export default function GoogleSignInButton({ onIdToken, onError, isDisabled }: GoogleSignInButtonProps) {
  const theme = useTheme();
  const googleSignIn = loadGoogleSignIn();
  if (!googleSignIn) return null;
  const { GoogleSignin, GoogleSigninButton, isErrorWithCode, isSuccessResponse, statusCodes } = googleSignIn;

  const signIn = async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return; // The user closed the account picker.
      const idToken = response.data.idToken;
      // Civic keeps its own session; forgetting Google's lets the next sign-in pick an account.
      void GoogleSignin.signOut().catch(() => undefined);
      if (!idToken) {
        onError('Google did not confirm who you are. Try again.');
        return;
      }
      await onIdToken(idToken);
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return;
      if (isErrorWithCode(error) && error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        onError('Google Play services are needed to sign in with Google on this phone.');
        return;
      }
      onError('Google sign-in did not work. Try again, or use your mobile number.');
    }
  };

  return (
    <GoogleSigninButton
      size={GoogleSigninButton.Size.Wide}
      color={theme.scheme === 'dark' ? GoogleSigninButton.Color.Dark : GoogleSigninButton.Color.Light}
      onPress={signIn}
      disabled={isDisabled}
      style={{ width: '100%', height: 48 }}
      accessibilityLabel="Sign in with Google"
    />
  );
}
