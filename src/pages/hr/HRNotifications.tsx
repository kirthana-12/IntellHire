import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Clock3,
  FileText,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

interface HRNotification {
  notification_id: number;
  candidate_id: number;
  application_id: number | null;
  message: string;
  type: string;
  sent_date: string | null;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

export default function HRNotifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<
    HRNotification[]
  >([]);

  const [loading, setLoading] = useState<boolean>(true);

  const [unreadCount, setUnreadCount] = useState<number>(0);

  // =====================================================
  // GET CURRENT HR ADMIN ID
  // =====================================================

  const getCurrentAdminId = async (): Promise<number | null> => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user?.email) {
      console.error(
        "Unable to get current HR user:",
        userError
      );

      return null;
    }

    const { data, error } = await supabase
      .from("hr_admin")
      .select("admin_id")
      .eq("email", user.email)
      .maybeSingle();

    if (error) {
      console.error(
        "Unable to get HR admin:",
        error
      );

      return null;
    }

    return data?.admin_id ?? null;
  };

  // =====================================================
  // LOAD HR NOTIFICATIONS
  // =====================================================

  const loadNotifications = async (): Promise<void> => {
    try {
      setLoading(true);

      const adminId = await getCurrentAdminId();

      if (!adminId) {
        toast.error("Unable to identify HR account.");
        return;
      }

      const { data, error } = await supabase
        .from("notification")
        .select(
          `
          notification_id,
          candidate_id,
          application_id,
          message,
          type,
          sent_date,
          notification_type,
          is_read,
          created_at
          `
        )
        .eq("admin_id", adminId)
        .eq("type", "application")
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.error(
          "HR notification error:",
          error
        );

        toast.error(
          "Unable to load notifications."
        );

        return;
      }

      const notificationData =
        (data ?? []) as HRNotification[];

      setNotifications(notificationData);

      const unread = notificationData.filter(
        (notification) =>
          notification.is_read === false
      ).length;

      setUnreadCount(unread);
    } catch (error) {
      console.error(
        "HR notification loading error:",
        error
      );

      toast.error(
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // MARK ONE NOTIFICATION AS READ
  // =====================================================

  const markAsRead = async (
    notificationId: number
  ): Promise<void> => {
    try {
      const adminId = await getCurrentAdminId();

      if (!adminId) {
        toast.error("Unable to identify HR account.");
        return;
      }

      const { error } = await supabase
        .from("notification")
        .update({
          is_read: true,
        })
        .eq(
          "notification_id",
          notificationId
        )
        .eq("admin_id", adminId)
        .eq("type", "application")
        .eq("is_read", false);

      if (error) {
        console.error(
          "Mark notification error:",
          error
        );

        toast.error(
          "Unable to update notification."
        );

        return;
      }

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

      setUnreadCount((count) =>
        Math.max(count - 1, 0)
      );
    } catch (error) {
      console.error(
        "Mark notification error:",
        error
      );
    }
  };

  // =====================================================
  // MARK ALL HR NOTIFICATIONS AS READ
  // =====================================================

  const markAllAsRead =
    async (): Promise<void> => {
      try {
        const adminId = await getCurrentAdminId();

        if (!adminId) {
          toast.error(
            "Unable to identify HR account."
          );

          return;
        }

        if (unreadCount === 0) {
          return;
        }

        const { error } = await supabase
          .from("notification")
          .update({
            is_read: true,
          })
          .eq("admin_id", adminId)
          .eq("type", "application")
          .eq("is_read", false);

        if (error) {
          console.error(
            "Mark all notifications error:",
            error
          );

          toast.error(
            "Unable to mark notifications as read."
          );

          return;
        }

        setNotifications((current) =>
          current.map((notification) => ({
            ...notification,
            is_read: true,
          }))
        );

        setUnreadCount(0);
      } catch (error) {
        console.error(
          "Mark all notifications error:",
          error
        );
      }
    };

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    void loadNotifications();
  }, []);

  // =====================================================
  // AUTOMATICALLY MARK ALL AS READ
  // WHEN HR OPENS NOTIFICATION PAGE
  // =====================================================

  useEffect(() => {
    if (
      !loading &&
      notifications.length > 0 &&
      unreadCount > 0
    ) {
      void markAllAsRead();
    }
  }, [loading]);

  // =====================================================
  // OPEN NOTIFICATION
  // =====================================================

  const handleNotificationClick = async (
    notification: HRNotification
  ): Promise<void> => {
    try {
      if (!notification.is_read) {
        await markAsRead(
          notification.notification_id
        );
      }

      if (notification.candidate_id) {
        navigate(
          `/hr/candidates/${notification.candidate_id}`
        );

        return;
      }

      toast.error(
        "Candidate information is unavailable."
      );
    } catch (error) {
      console.error(
        "Notification navigation error:",
        error
      );

      toast.error(
        "Unable to open candidate application."
      );
    }
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (
    date: string | null
  ): string => {
    if (!date) {
      return "Date unavailable";
    }

    const parsedDate = new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }
    );
  };

  // =====================================================
  // GET NOTIFICATION ICON
  // =====================================================

  const getNotificationIcon = (
    notification: HRNotification
  ) => {
    const type =
      `${notification.type} ${notification.notification_type}`
        .toLowerCase();

    if (
      type.includes("application") ||
      type.includes("candidate")
    ) {
      return (
        <UserPlus
          size={20}
          className="text-blue-400"
        />
      );
    }

    if (
      type.includes("shortlist") ||
      type.includes("selected")
    ) {
      return (
        <CheckCircle2
          size={20}
          className="text-emerald-400"
        />
      );
    }

    if (type.includes("interview")) {
      return (
        <Clock3
          size={20}
          className="text-amber-400"
        />
      );
    }

    if (type.includes("resume")) {
      return (
        <FileText
          size={20}
          className="text-purple-400"
        />
      );
    }

    return (
      <Bell
        size={20}
        className="text-blue-400"
      />
    );
  };

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="text-lg font-medium mt-4">
            Loading notifications...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Checking recruitment activity
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">

          <div className="flex items-center gap-4">

            <button
              type="button"
              onClick={() =>
                navigate("/hr/dashboard")
              }
              className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 flex items-center justify-center transition"
              title="Back to dashboard"
            >
              <ArrowLeft size={18} />
            </button>

            <div>
              <div className="flex items-center gap-2">

                <Bell
                  size={20}
                  className="text-blue-400"
                />

                <h1 className="text-xl font-bold text-white">
                  Notifications
                </h1>

              </div>

              <p className="text-xs text-slate-500 mt-1">
                Recruitment activity and candidate updates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={() =>
                void loadNotifications()
              }
              className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 flex items-center justify-center transition"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  void markAllAsRead()
                }
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
              >
                <CheckCircle2 size={16} />
                Mark all as read
              </button>
            )}

          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">

        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#111c35] via-[#0f172a] to-[#080d18] p-7 md:p-8 mb-8">

          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-blue-600/10 blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">

            <div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium mb-4">

                <Sparkles size={13} />

                HR Activity Center

              </div>

              <h2 className="text-3xl font-bold text-white">
                Recruitment Notifications
              </h2>

              <p className="text-slate-400 mt-2 max-w-2xl">
                Stay updated when candidates apply,
                get shortlisted, or move through the
                recruitment process.
              </p>

            </div>

            <div className="min-w-[150px] rounded-2xl bg-slate-950/50 border border-slate-800 px-5 py-4">

              <p className="text-xs uppercase tracking-wider text-slate-500">
                Unread
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {unreadCount}
              </p>

              <p className="text-xs text-slate-500 mt-1">
                New notifications
              </p>

            </div>

          </div>
        </section>

        {notifications.length === 0 ? (

          <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-10 text-center">

            <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto">

              <Bell
                size={25}
                className="text-slate-500"
              />

            </div>

            <h3 className="text-lg font-semibold text-white mt-4">
              No notifications yet
            </h3>

            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
              New candidate applications and
              recruitment activity will appear here.
            </p>

            <button
              type="button"
              onClick={() =>
                void loadNotifications()
              }
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

          </section>

        ) : (

          <section className="space-y-3">

            {notifications.map(
              (notification) => (

                <div
                  key={
                    notification.notification_id
                  }
                  onClick={() =>
                    void handleNotificationClick(
                      notification
                    )
                  }
                  role={
                    notification.candidate_id
                      ? "button"
                      : undefined
                  }
                  tabIndex={
                    notification.candidate_id
                      ? 0
                      : undefined
                  }
                  onKeyDown={(event) => {
                    if (
                      notification.candidate_id &&
                      (event.key === "Enter" ||
                        event.key === " ")
                    ) {
                      event.preventDefault();

                      void handleNotificationClick(
                        notification
                      );
                    }
                  }}
                  className={`relative rounded-2xl border p-5 transition-all ${
                    notification.is_read
                      ? "bg-[#0f172a] border-slate-800"
                      : "bg-blue-500/[0.04] border-blue-500/20"
                  } ${
                    notification.candidate_id
                      ? "cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/[0.06]"
                      : ""
                  }`}
                >

                  {!notification.is_read && (
                    <span className="absolute top-5 right-5 w-2.5 h-2.5 rounded-full bg-blue-500 shadow-lg shadow-blue-500/40" />
                  )}

                  <div className="flex items-start gap-4">

                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        notification.is_read
                          ? "bg-slate-800"
                          : "bg-blue-500/10"
                      }`}
                    >
                      {getNotificationIcon(
                        notification
                      )}
                    </div>

                    <div className="flex-1 min-w-0 pr-4">

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">

                        <div>

                          <p className="text-white font-semibold">
                            {notification.message}
                          </p>

                          <p className="text-xs text-slate-500 mt-2">
                            Candidate ID:{" "}
                            {notification.candidate_id}

                            {notification.application_id !==
                              null &&
                              ` • Application ID: ${notification.application_id}`}
                          </p>

                        </div>

                        {!notification.is_read && (
                          <span className="inline-flex w-fit items-center px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[11px] font-medium">
                            New
                          </span>
                        )}

                      </div>

                      <div className="flex flex-wrap items-center gap-3 mt-4">

                        <span className="text-xs text-slate-500">
                          {formatDate(
                            notification.created_at
                          )}
                        </span>

                        {notification.type && (
                          <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400">
                            {notification.type}
                          </span>
                        )}

                        {notification.notification_type && (
                          <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400">
                            {
                              notification.notification_type
                            }
                          </span>
                        )}

                      </div>

                      {notification.candidate_id && (
                        <p className="text-xs text-blue-400 mt-4">
                          Click to view candidate application →
                        </p>
                      )}

                    </div>

                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();

                          void markAsRead(
                            notification.notification_id
                          );
                        }}
                        className="flex-shrink-0 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition"
                      >
                        Mark read
                      </button>
                    )}

                  </div>
                </div>
              )
            )}

          </section>
        )}
      </main>
    </div>
  );
}