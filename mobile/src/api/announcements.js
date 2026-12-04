/**
 * Announcements and ward subscriptions. The location hierarchy itself is in
 * `src/features/locations` (on /api/v1).
 *
 * @typedef {import('@civic/api-types').SubscribeRequest} SubscribeRequest
 */
import api from './client';

export const announcementsApi = {
  getAnnouncements: (params) => api.get('/announcements', { params }),
  getSubscriptions: () => api.get('/me/subscriptions'),
  subscribe: (ward_id) => api.post('/me/subscriptions', { ward_id }),
  unsubscribe: (ward_id) => api.delete(`/me/subscriptions/${ward_id}`),
};
