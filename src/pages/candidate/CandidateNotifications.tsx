import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";

import {
  getCandidateNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from "../../services/notificationService";

export default function CandidateNotifications() {
  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string>("");

  // =====================================================
  // LOAD
  // =====================================================

  async function loadNotifications(): Promise<void> {
    try {
      setLoading(true);
      setError("");

      const data =
        await getCandidateNotifications();

      setNotifications(data);
    } catch (err) {
      console.error(
        "Notifications error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
  }, []);

  // =====================================================
  // MARK ONE READ
  // =====================================================

  async function handleMarkRead(
    notificationId: number
  ): Promise<void> {
    try {
      await markNotificationAsRead(
        notificationId
      );

      setNotifications((current) =>
        current.map((notification) =>
          notification.notification_id ===
          notificationId
            ? {
                ...notification,
                is_read: true,
              }
            : notification
        )
      );
    } catch (err) {
      console.error(
        "Mark notification read error:",
        err
      );
    }
  }

  // =====================================================
  // MARK ALL READ
  // =====================================================

  async function handleMarkAllRead(): Promise<void> {
    try {
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );
    } catch (err) {
      console.error(
        "Mark all notifications read error:",
        err
      );
    }
  }

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;

  // =====================================================
  // AUTOMATICALLY MARK ALL AS READ
  // WHEN CANDIDATE OPENS NOTIFICATION PAGE
  // =====================================================

  useEffect(() => {
    if (
      !loading &&
      notifications.length > 0 &&
      unreadCount > 0
    ) {
      void handleMarkAllRead();
    }
  }, [loading]);

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={40}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="text-slate-400 mt-4">
            Loading notifications...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6">

      <div className="max-w-4xl mx-auto">

        {/* HEADER */}

        <div className="flex items-center justify-between mb-8">

          <div>

            <Link
              to="/candidate/dashboard"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition mb-5"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </Link>

            <div className="flex items-center gap-3">

              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Bell
                  size={25}
                  className="text-blue-400"
                />
              </div>

              <div>

                <h1 className="text-3xl font-bold">
                  Notifications
                </h1>

                <p className="text-slate-400 mt-1">
                  Stay updated about your applications and interviews.
                </p>

              </div>

            </div>

          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() =>
                void handleMarkAllRead()
              }
              className="inline-flex items-center gap-2 border border-slate-700 hover:bg-slate-800 px-4 py-2.5 rounded-xl transition"
            >
              <CheckCheck size={18} />
              Mark all read
            </button>
          )}

        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3">

            <AlertCircle
              size={20}
              className="text-red-400 shrink-0"
            />

            <p className="text-red-400">
              {error}
            </p>

          </div>
        )}

        {/* UNREAD COUNT */}

        {notifications.length > 0 && (
          <div className="mb-5 text-sm text-slate-400">
            {unreadCount > 0
              ? `${unreadCount} unread notification${
                  unreadCount > 1
                    ? "s"
                    : ""
                }`
              : "All notifications read"}
          </div>
        )}

        {/* EMPTY */}

        {notifications.length === 0 && (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">

            <Bell
              size={45}
              className="text-slate-600 mx-auto"
            />

            <h2 className="text-xl font-semibold mt-5">
              No notifications
            </h2>

            <p className="text-slate-500 mt-2">
              You don't have any notifications yet.
            </p>

          </div>
        )}

        {/* NOTIFICATIONS */}

        <div className="space-y-4">

          {notifications.map(
            (notification) => (
              <div
                key={
                  notification.notification_id
                }
                className={`bg-[#111827] border rounded-2xl p-5 transition ${
                  notification.is_read
                    ? "border-slate-800"
                    : "border-blue-500/30 bg-blue-500/5"
                }`}
              >

                <div className="flex items-start gap-4">

                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      notification.is_read
                        ? "bg-slate-800 text-slate-400"
                        : "bg-blue-500/10 text-blue-400"
                    }`}
                  >
                    <Bell size={21} />
                  </div>

                  <div className="flex-1 min-w-0">

                    <div className="flex items-start justify-between gap-4">

                      <div>

                        <p className="text-xs text-slate-500 uppercase tracking-wider">
                          {notification.notification_type}
                        </p>

                        <p className="text-white mt-1">
                          {notification.message}
                        </p>

                      </div>

                      {!notification.is_read && (
                        <span className="shrink-0 w-2.5 h-2.5 rounded-full bg-blue-500 mt-2" />
                      )}

                    </div>

                    <p className="text-xs text-slate-500 mt-3">
                      {notification.sent_date}
                    </p>

                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleMarkRead(
                            notification.notification_id
                          )
                        }
                        className="inline-flex items-center gap-2 mt-4 text-sm text-blue-400 hover:text-blue-300 transition"
                      >
                        <Check size={16} />
                        Mark as read
                      </button>
                    )}

                  </div>

                </div>

              </div>
            )
          )}

        </div>

      </div>

    </div>
  );
}