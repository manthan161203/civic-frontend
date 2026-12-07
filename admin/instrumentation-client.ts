// Runs in the browser before the console starts (Next.js instrumentation-client convention).
import { captureRouterTransitionStart } from '@sentry/nextjs';

import { forwardLogsToSentry, initSentry } from './src/lib/sentry';

initSentry();
forwardLogsToSentry();

export const onRouterTransitionStart = captureRouterTransitionStart;
