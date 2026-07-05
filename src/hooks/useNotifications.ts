/**
 * useNotifications — React Native counterpart of the web's useNotifications hook.
 *
 * Polls every 2 minutes with exponential backoff on errors.
 * Re-fetches when the app returns from background.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { notificationService, AppNotification } from '../api/services';
import { useAuth } from '../auth/AuthContext';

const POLL_INTERVAL_MS = 120_000; // 2 minutes
const MAX_BACKOFF_MS = 10 * 60 * 1000; // 10 minutes

export interface UseNotificationsReturn {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  clearRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useNotifications(): UseNotificationsReturn {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const isFetchingRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollErrorCountRef = useRef(0);
  const pollBackoffUntilRef = useRef(0);

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!user || isFetchingRef.current) return;
    if (silent && Date.now() < pollBackoffUntilRef.current) return;
    isFetchingRef.current = true;
    if (!silent) setIsLoading(true);
    try {
      const data = await notificationService.list(false, 40);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
      pollErrorCountRef.current = 0;
    } catch (err) {
      if (silent) {
        pollErrorCountRef.current += 1;
        const backoffMs = Math.min(
          POLL_INTERVAL_MS * Math.pow(2, pollErrorCountRef.current - 1),
          MAX_BACKOFF_MS,
        );
        pollBackoffUntilRef.current = Date.now() + backoffMs;
      }
      console.warn('[useNotifications] fetch failed:', err);
    } finally {
      isFetchingRef.current = false;
      if (!silent) setIsLoading(false);
    }
  }, [user]);

  // Initial fetch + polling
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications(false);
    intervalRef.current = setInterval(() => fetchNotifications(true), POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user, fetchNotifications]);

  // Re-fetch when the app comes back to the foreground
  useEffect(() => {
    const handler = (next: AppStateStatus) => {
      if (next === 'active') fetchNotifications(true);
    };
    const sub = AppState.addEventListener('change', handler);
    return () => sub.remove();
  }, [fetchNotifications]);

  const markRead = useCallback(async (id: number) => {
    await notificationService.markRead(id);
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, is_read: true } : n)),
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationService.markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }, []);

  const deleteNotification = useCallback(async (id: number) => {
    const wasUnread = notifications.find(n => n.id === id)?.is_read === false;
    await notificationService.deleteNotification(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1));
  }, [notifications]);

  const clearRead = useCallback(async () => {
    await notificationService.clearRead();
    setNotifications(prev => prev.filter(n => !n.is_read));
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    markRead,
    markAllRead,
    deleteNotification,
    clearRead,
    refresh: () => fetchNotifications(false),
  };
}
