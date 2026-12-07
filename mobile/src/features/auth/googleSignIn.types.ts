export type GoogleSignInButtonProps = {
  /** Called with the Google ID token; the screen signs in with it. */
  onIdToken: (idToken: string) => Promise<void>;
  /** A message to show the user when Google sign-in itself failed. */
  onError: (message: string) => void;
  isDisabled?: boolean;
};
