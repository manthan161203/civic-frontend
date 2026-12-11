/**
 * Any address the app does not have. expo-router's own page said "Unmatched Route" and offered a
 * sitemap listing every internal route (B13); this one says what happened and offers the way
 * home. The root layout lets it show signed in or out, and "/" then leads to the right home.
 */

import { useRouter } from 'expo-router';

import Button from '../src/components/ui/Button';
import AuthLayout from '../src/features/auth/AuthLayout';
import { useT } from '../src/i18n';

export default function NotFoundScreen() {
  const router = useRouter();
  const t = useT();
  return (
    <AuthLayout title={t('common.notFound.title')} subtitle={t('common.notFound.subtitle')}>
      <Button icon="home" size="lg" onPress={() => router.replace('/')}>
        {t('common.actions.goHome')}
      </Button>
    </AuthLayout>
  );
}
