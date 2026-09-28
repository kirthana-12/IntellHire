import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FileText,
  LogOut,
  Search,
  Calendar,
  Sparkles,
  CheckCircle2,
  Clock3,
  ArrowRight,
  Briefcase,
  User,
  Bell,
  ChevronRight,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

// =====================================================
// TYPES
// =====================================================

interface CandidateStats {
  applications: number;
  shortlisted: number;
  interviews: number;
  selected: number;
}

interface UpcomingInterview {
  interview_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}

interface RecentApplication {
  application_id: number;
  job_id: number;
  applied_date: string | null;
  status: string;
}

interface CandidateNotification {
  notification_id: number;
  candidate_id: number;
  application_id: number | null;
  message: string;
  is_read: boolean;
}

// =====================================================
// COMPONENT
// =====================================================

export default function CandidateDashboard() {
  const navigate = useNavigate();

  // ===================================================
  // STATE
  // ===================================================

  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<CandidateStats>({
    applications: 0,
    shortlisted: 0,
    interviews: 0,
    selected: 0,
  });

  const [upcomingInterview, setUpcomingInterview] =
    useState<UpcomingInterview | null>(null);

  const [recentApplications, setRecentApplications] =
    useState<RecentApplication[]>([]);

  const [notifications, setNotifications] =
    useState<CandidateNotification[]>([]);

  // ===================================================
  // UNREAD NOTIFICATION COUNT
  // ===================================================

  const unreadNotificationCount =
    notifications.filter(
      (notification) => !notification.is_read
    ).length;

  // ===================================================
  // LOAD NOTIFICATIONS
  // ===================================================

  const loadNotifications = async (
    candidateId: number
  ) => {
    try {
      const { data, error } = await supabase
        .from("notification")
        .select(
          "notification_id, candidate_id, application_id, message, is_read"
        )
        .eq("candidate_id", candidateId)
        .order("notification_id", {
          ascending: false,
        });

      if (error) {
        console.error(
          "Notification lookup error:",
          error
        );

        return;
      }

      setNotifications(data ?? []);
    } catch (error) {
      console.error(
        "Notification loading error:",
        error
      );
    }
  };

  // ===================================================
  // LOAD DASHBOARD
  // ===================================================

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);

        setStats({
          applications: 0,
          shortlisted: 0,
          interviews: 0,
          selected: 0,
        });

        setUpcomingInterview(null);
        setRecentApplications([]);
        setNotifications([]);

        // =================================================
        // 1. GET LOGGED-IN USER
        // =================================================

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          navigate("/candidate/login", {
            replace: true,
          });

          return;
        }

        setUserEmail(user.email ?? "");

        if (!user.email) {
          toast.error(
            "Candidate email not found."
          );

          return;
        }

        // =================================================
        // 2. FIND CANDIDATE
        // =================================================

        const {
          data: candidate,
          error: candidateError,
        } = await supabase
          .from("candidate")
          .select("candidate_id")
          .eq("email", user.email)
          .maybeSingle();

        if (candidateError) {
          console.error(
            "Candidate lookup error:",
            candidateError
          );

          toast.error(
            "Unable to load candidate information."
          );

          return;
        }

        if (!candidate) {
          toast.error(
            "Candidate profile not found."
          );

          return;
        }

        const candidateId = Number(
          candidate.candidate_id
        );

        // =================================================
        // 3. LOAD NOTIFICATIONS
        // =================================================

        await loadNotifications(candidateId);

        // =================================================
        // 4. GET APPLICATIONS
        // =================================================

        const {
          data: applications,
          error: applicationsError,
        } = await supabase
          .from("application")
          .select(
            "application_id, job_id, applied_date, status"
          )
          .eq("candidate_id", candidateId)
          .order("application_id", {
            ascending: false,
          });

        if (applicationsError) {
          console.error(
            "Applications error:",
            applicationsError
          );

          toast.error(
            "Unable to load applications."
          );

          return;
        }

        const applicationList =
          applications ?? [];

        // =================================================
        // 5. RECENT APPLICATIONS
        // =================================================

        const recent: RecentApplication[] =
          applicationList
            .slice(0, 5)
            .map((application) => ({
              application_id: Number(
                application.application_id
              ),

              job_id: Number(
                application.job_id
              ),

              applied_date:
                application.applied_date,

              status:
                application.status ??
                "Applied",
            }));

        setRecentApplications(recent);

        // =================================================
        // 6. APPLICATION IDS
        // =================================================

        const applicationIds =
          applicationList
            .map((application) =>
              Number(
                application.application_id
              )
            )
            .filter((id) =>
              Number.isFinite(id)
            );

        let shortlistedCount = 0;
        let interviewCount = 0;

        // =================================================
        // 7. SELECTED COUNT
        //
        // IMPORTANT:
        // Selected is now taken from application.status.
        // This matches Application Tracking.
        // =================================================

        const selectedCount =
          applicationList.filter(
            (application) =>
              String(
                application.status ?? ""
              )
                .trim()
                .toLowerCase() ===
              "selected"
          ).length;

        // =================================================
        // 8. GET SHORTLISTED APPLICATIONS
        // =================================================

        if (applicationIds.length > 0) {
          const {
            data: shortlistedData,
            error: shortlistedError,
          } = await supabase
            .from("shortlisted")
            .select(
              "shortlisted_id, application_id, status"
            )
            .in(
              "application_id",
              applicationIds
            );

          if (shortlistedError) {
            console.error(
              "Shortlisted error:",
              shortlistedError
            );
          } else {
            shortlistedCount =
              shortlistedData?.length ?? 0;

            // =================================================
            // 9. GET INTERVIEWS
            // =================================================

            const shortlistedIds =
              shortlistedData
                ?.map((item) =>
                  Number(
                    item.shortlisted_id
                  )
                )
                .filter((id) =>
                  Number.isFinite(id)
                ) ?? [];

            if (
              shortlistedIds.length > 0
            ) {
              const {
                data: interviews,
                error: interviewError,
              } = await supabase
                .from("interview")
                .select(
                  "interview_id, interview_date, interview_time, mode, meeting_link, status"
                )
                .in(
                  "shortlisted_id",
                  shortlistedIds
                )
                .order(
                  "interview_date",
                  {
                    ascending: true,
                  }
                )
                .order(
                  "interview_time",
                  {
                    ascending: true,
                  }
                );

              if (interviewError) {
                console.error(
                  "Interview error:",
                  interviewError
                );
              } else {
                interviewCount =
                  interviews?.length ?? 0;

                // =================================================
                // 10. FIND UPCOMING INTERVIEW
                // =================================================

                const now = new Date();

                const upcoming =
                  interviews?.find(
                    (interview) => {
                      if (
                        !interview.interview_date
                      ) {
                        return false;
                      }

                      const interviewDate =
                        new Date(
                          interview.interview_date
                        );

                      if (
                        interview.interview_time
                      ) {
                        const timeParts =
                          interview.interview_time
                            .split(":")
                            .map(Number);

                        if (
                          timeParts.length >=
                            2 &&
                          Number.isFinite(
                            timeParts[0]
                          ) &&
                          Number.isFinite(
                            timeParts[1]
                          )
                        ) {
                          interviewDate.setHours(
                            timeParts[0],
                            timeParts[1],
                            0,
                            0
                          );
                        }
                      }

                      return (
                        interviewDate >= now
                      );
                    }
                  );

                if (upcoming) {
                  setUpcomingInterview({
                    interview_id: Number(
                      upcoming.interview_id
                    ),

                    interview_date:
                      upcoming.interview_date,

                    interview_time:
                      upcoming.interview_time,

                    mode:
                      upcoming.mode ??
                      "Online",

                    meeting_link:
                      upcoming.meeting_link,

                    status:
                      upcoming.status ??
                      "Scheduled",
                  });
                }
              }
            }
          }
        }

        // =================================================
        // 11. SET FINAL STATS
        // =================================================

        setStats({
          applications:
            applicationList.length,

          shortlisted:
            shortlistedCount,

          interviews:
            interviewCount,

          selected:
            selectedCount,
        });
      } catch (error) {
        console.error(
          "Candidate dashboard error:",
          error
        );

        toast.error(
          "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadDashboard();
  }, [navigate]);

  // ===================================================
  // LOGOUT
  // ===================================================

  const handleLogout = async () => {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      console.error(
        "Logout error:",
        error
      );

      toast.error(
        "Unable to logout."
      );

      return;
    }

    toast.success(
      "Signed out successfully."
    );

    navigate(
      "/candidate/login",
      {
        replace: true,
      }
    );
  };

  // ===================================================
  // STATUS STYLE
  // ===================================================

  const getStatusClass = (
    status: string
  ) => {
    const normalizedStatus =
      status.toLowerCase();

    if (
      normalizedStatus ===
      "selected"
    ) {
      return "bg-purple-500/10 border-purple-500/20 text-purple-400";
    }

    if (
      normalizedStatus ===
      "rejected"
    ) {
      return "bg-red-500/10 border-red-500/20 text-red-400";
    }

    if (
      normalizedStatus ===
      "shortlisted"
    ) {
      return "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
    }

    if (
      normalizedStatus ===
      "interview"
    ) {
      return "bg-amber-500/10 border-amber-500/20 text-amber-400";
    }

    return "bg-blue-500/10 border-blue-500/20 text-blue-400";
  };

  // ===================================================
  // LOADING SCREEN
  // ===================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">

        <div className="text-center">

          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="text-lg font-medium mt-4">
            Loading dashboard...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Preparing your candidate workspace
          </p>

        </div>

      </div>
    );
  }

  // ===================================================
  // DASHBOARD
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          {/* LOGO */}

          <button
            type="button"
            onClick={() =>
              navigate(
                "/candidate/dashboard"
              )
            }
            className="flex items-center gap-3"
          >

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">

              <Sparkles
                size={20}
                className="text-white"
              />

            </div>

            <div className="text-left">

              <div className="text-xl font-bold text-white">

                Intell
                <span className="text-blue-500">
                  Hire
                </span>

              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                Candidate Portal
              </div>

            </div>

          </button>

          {/* HEADER ACTIONS */}

          <div className="flex items-center gap-2 sm:gap-3">

            {/* NOTIFICATIONS */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/notifications"
                )
              }
              title="Notifications"
              className="relative w-10 h-10 rounded-xl bg-slate-800 hover:bg-blue-500/10 hover:border-blue-500/30 border border-slate-700 flex items-center justify-center transition"
            >

              <Bell
                size={18}
                className="text-slate-300"
              />

              {unreadNotificationCount >
                0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#0b1120]">

                  {unreadNotificationCount >
                  99
                    ? "99+"
                    : unreadNotificationCount}

                </span>
              )}

            </button>

            {/* PROFILE */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/profile"
                )
              }
              title="My Profile"
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-blue-500/10 hover:border-blue-500/30 border border-slate-700 flex items-center justify-center transition"
            >

              <User
                size={18}
                className="text-slate-300"
              />

            </button>

            {/* USER */}

            <div className="hidden sm:block text-right ml-1">

              <p className="text-[10px] text-slate-500">
                Logged in as
              </p>

              <p className="text-sm text-slate-200 max-w-[220px] truncate">
                {userEmail ||
                  "Candidate"}
              </p>

            </div>

            {/* LOGOUT */}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 border border-slate-700 text-sm transition"
            >

              <LogOut size={16} />

              <span className="hidden sm:inline">
                Logout
              </span>

            </button>

          </div>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* =================================================
            WELCOME
        ================================================= */}

        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#111c35] via-[#0f172a] to-[#080d18] p-7 md:p-9">

          <div className="absolute -top-24 -right-24 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">

            <div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium mb-4">

                <Sparkles size={13} />

                Candidate Workspace

              </div>

              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                Welcome back 👋
              </h1>

              <p className="text-slate-400 mt-2 max-w-2xl">
                Track your job applications,
                shortlist status, interviews,
                and recruitment progress
                from one place.
              </p>

            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/jobs"
                )
              }
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-5 py-3 rounded-xl transition shadow-xl shadow-blue-600/20"
            >

              <Search size={18} />

              Find Jobs

              <ArrowRight
                size={16}
              />

            </button>

          </div>

        </section>

        {/* =================================================
            RECRUITMENT PROGRESS
        ================================================= */}

        <section>

          <div className="mb-4">

            <h2 className="text-xl font-bold text-white">
              Recruitment Progress
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              A quick overview of your
              current recruitment activity.
            </p>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

            {/* APPLICATIONS */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/applications"
                )
              }
              className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-blue-500/50 hover:-translate-y-0.5 transition-all"
            >

              <div className="flex items-center justify-between">

                <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">

                  <FileText
                    size={21}
                    className="text-blue-400"
                  />

                </div>

                <ChevronRight
                  size={18}
                  className="text-slate-700 group-hover:text-blue-400 transition"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
                Applications
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {stats.applications}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Jobs applied
              </p>

            </button>

            {/* SHORTLISTED */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/shortlisted"
                )
              }
              className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-emerald-500/50 hover:-translate-y-0.5 transition-all"
            >

              <div className="flex items-center justify-between">

                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center">

                  <CheckCircle2
                    size={21}
                    className="text-emerald-400"
                  />

                </div>

                <ChevronRight
                  size={18}
                  className="text-slate-700 group-hover:text-emerald-400 transition"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
                Shortlisted
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {stats.shortlisted}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Applications shortlisted
              </p>

            </button>

            {/* INTERVIEWS */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/interviews"
                )
              }
              className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-amber-500/50 hover:-translate-y-0.5 transition-all"
            >

              <div className="flex items-center justify-between">

                <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center">

                  <Calendar
                    size={21}
                    className="text-amber-400"
                  />

                </div>

                <ChevronRight
                  size={18}
                  className="text-slate-700 group-hover:text-amber-400 transition"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
                Interviews
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {stats.interviews}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Scheduled interviews
              </p>

            </button>

            {/* SELECTED */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/candidate/selected"
                )
              }
              className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-purple-500/50 hover:-translate-y-0.5 transition-all"
            >

              <div className="flex items-center justify-between">

                <div className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center">

                  <Sparkles
                    size={21}
                    className="text-purple-400"
                  />

                </div>

                <ChevronRight
                  size={18}
                  className="text-slate-700 group-hover:text-purple-400 transition"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
                Selected
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {stats.selected}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Final selection
              </p>

            </button>

          </div>

        </section>

        {/* =================================================
            APPLICATION TRACKING
        ================================================= */}

        <section>

          <div className="flex items-center justify-between mb-4">

            <div>

              <h2 className="text-xl font-bold text-white">
                Application Tracking
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Follow the latest updates on
                your job applications.
              </p>

            </div>

            {recentApplications.length >
              0 && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/candidate/applications"
                  )
                }
                className="hidden sm:flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300 transition"
              >

                View All

                <ArrowRight
                  size={15}
                />

              </button>
            )}

          </div>

          {recentApplications.length ===
          0 ? (

            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-8 text-center">

              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto">

                <Briefcase
                  size={25}
                  className="text-blue-400"
                />

              </div>

              <h3 className="text-white font-semibold mt-4">
                No applications yet
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                Start applying for jobs to
                track your recruitment
                progress here.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/candidate/jobs"
                  )
                }
                className="mt-5 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
              >

                Browse Jobs

                <ArrowRight
                  size={15}
                />

              </button>

            </div>

          ) : (

            <div className="space-y-3">

              {recentApplications.map(
                (application) => (

                  <button
                    key={
                      application.application_id
                    }
                    type="button"
                    onClick={() =>
                      navigate(
                        `/candidate/applications`
                      )
                    }
                    className="w-full text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-4 hover:border-slate-700 transition"
                  >

                    <div className="flex items-center justify-between gap-4">

                      <div className="flex items-center gap-4">

                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">

                          <Briefcase
                            size={19}
                            className="text-blue-400"
                          />

                        </div>

                        <div>

                          <p className="text-white font-semibold">
                            Job #{application.job_id}
                          </p>

                          <p className="text-xs text-slate-500 mt-1">

                            Application #
                            {
                              application.application_id
                            }

                            {" • "}

                            {application.applied_date
                              ? new Date(
                                  application.applied_date
                                ).toLocaleDateString(
                                  "en-IN"
                                )
                              : "Date unavailable"}

                          </p>

                        </div>

                      </div>

                      <div className="flex items-center gap-3">

                        <span
                          className={`px-3 py-1.5 rounded-full border text-xs font-medium ${getStatusClass(
                            application.status
                          )}`}
                        >

                          <Clock3
                            size={12}
                            className="inline mr-1"
                          />

                          {application.status ||
                            "Applied"}

                        </span>

                        <ChevronRight
                          size={17}
                          className="text-slate-600"
                        />

                      </div>

                    </div>

                  </button>

                )
              )}

            </div>

          )}

        </section>

        {/* =================================================
            UPCOMING INTERVIEW
        ================================================= */}

        {upcomingInterview && (

          <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center">

                <Calendar
                  size={21}
                  className="text-amber-400"
                />

              </div>

              <div>

                <h2 className="text-lg font-bold text-white">
                  Upcoming Interview
                </h2>

                <p className="text-sm text-slate-500">
                  You have a scheduled interview.
                </p>

              </div>

            </div>

            <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-300">

              <span>
                Date:{" "}
                {new Date(
                  upcomingInterview.interview_date
                ).toLocaleDateString(
                  "en-IN"
                )}
              </span>

              <span>
                Time:{" "}
                {upcomingInterview.interview_time}
              </span>

              <span>
                Mode:{" "}
                {upcomingInterview.mode}
              </span>

            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/candidate/interviews/${upcomingInterview.interview_id}`
                )
              }
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
            >

              View Interview

              <ArrowRight
                size={15}
              />

            </button>

          </section>

        )}

      </main>

    </div>
  );
}