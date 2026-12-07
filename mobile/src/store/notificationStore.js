import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationsApi } from '../features/notifications/notifications.api';

export const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  announcementBadge: 0,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const [page, counts] = await Promise.all([
        notificationsApi.list({ page: 1, size: 50 }),
        notificationsApi.count(),
      ]);
      set({ notifications: page.items, unreadCount: counts.unread, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  markAllRead: async () => {
    try {
      await notificationsApi.readAll();
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
        unreadCount: 0,
      }));
    } catch {}
  },

  markOneRead: async (id) => {
    try {
      await notificationsApi.readOne(id);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch {}
  },

  deleteOne: async (id) => {
    try {
      await notificationsApi.deleteOne(id);
      set((state) => {
        const n = state.notifications.find((n) => n.id === id);
        return {
          notifications: state.notifications.filter((n) => n.id !== id),
          unreadCount: n && !n.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
        };
      });
    } catch {}
  },

  deleteAll: async () => {
    try {
      await notificationsApi.deleteAll();
      set({ notifications: [], unreadCount: 0 });
    } catch {}
  },

  fetchAnnouncementBadge: async () => {
    try {
      const { announcementsApi } = await import('../features/announcements/announcements.api');
      const lastSeen = await AsyncStorage.getItem('lastSeenAnnouncement');
      const lastSeenTime = lastSeen ? new Date(lastSeen).getTime() : 0;
      const { items: announcements } = await announcementsApi.list({ page: 1, size: 100 });
      const unread = announcements.filter(
        (a) => new Date(a.created_at).getTime() > lastSeenTime
      ).length;
      set({ announcementBadge: unread });
    } catch {}
  },

  clearAnnouncementBadge: async () => {
    await AsyncStorage.setItem('lastSeenAnnouncement', new Date().toISOString()).catch(() => {});
    set({ announcementBadge: 0 });
  },
}));
