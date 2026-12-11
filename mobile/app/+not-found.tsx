/**
 * Any address the app does not have. expo-router's own page said "Unmatched Route" and offered a
 * sitemap listing every internal route (B13); this one says what happened and offers the way
 * home. The root layout lets it show signed in or out, and "/" then leads to the right home.
 */

import { useRouter } from 'expo-router';

import Button from '../src/components/ui/Button';
import AuthLayout from '../src/features/auth/AuthLayout';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <AuthLayout title="Page not found" subtitle="This page does not exist, or it has moved.">
      <Button icon="home" size="lg" onPress={() => router.replace('/')}>
        Go to the home screen
      </Button>
    </AuthLayout>
  );
}
