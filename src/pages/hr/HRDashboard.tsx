import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

import {
  Users,
  Briefcase,
  Calendar,
  LogOut,
  Plus,
  TrendingUp,
  Bell,
  ChevronRight,
  Sparkles,
  UserCheck,
  ArrowRight,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import toast from "react-hot-toast";

// =====================================================
// TYPES
// =====================================================

interface DashboardStats {
  activeJobs: number;
  totalCandidates: number;
  shortlisted: number;
  interviews: number;
}

interface ChartData {
  name: string;
  applications: number;
}

// =====================================================
// DEFAULT CHART DATA
// =====================================================

const emptyChartData: ChartData[] = [
  { name: "Mon", applications: 0 },
  { name: "Tue", applications: 0 },
  { name: "Wed", applications: 0 },
  { name: "Thu", applications: 0 },
  { name: "Fri", applications: 0 },
  { name: "Sat", applications: 0 },
  { name: "Sun", applications: 0 },
];

// =====================================================
// HR DASHBOARD
// =====================================================

export default function HRDashboard() {
  const navigate = useNavigate();

  const [userEmail, setUserEmail] = useState("");

  // ===================================================
  // HR NOTIFICATIONS
  // ===================================================

  const [unreadNotifications, setUnreadNotifications] =
    useState(0);

  const [stats, setStats] = useState<DashboardStats>({
    activeJobs: 0,
    totalCandidates: 0,
    shortlisted: 0,
    interviews: 0,
  });

  const [analyticsData, setAnalyticsData] =
    useState<ChartData[]>(emptyChartData);

  const [loading, setLoading] = useState(true);

  // ===================================================
  // LOAD DASHBOARD
  // ===================================================

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);

      try {
        // ------------------------------------------------
        // CURRENT AUTH USER
        // ------------------------------------------------

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          console.error(
            "Unable to get current user:",
            userError
          );

          navigate("/hr/login", {
            replace: true,
          });

          return;
        }

        setUserEmail(user.email ?? "");

        // ------------------------------------------------
        // HR ADMIN
        // ------------------------------------------------

        const {
          data: admin,
          error: adminError,
        } = await supabase
          .from("hr_admin")
          .select("admin_id")
          .eq("email", user.email)
          .maybeSingle();

        if (adminError) {
          console.error(
            "HR admin error:",
            adminError
          );

          toast.error(
            "Unable to load HR admin information."
          );

          return;
        }

        if (!admin) {
          toast.error(
            "HR admin profile not found."
          );

          return;
        }

        const adminId = Number(admin.admin_id);

        // ------------------------------------------------
        // HR NOTIFICATIONS
        // ------------------------------------------------
        // Only unread APPLICATION notifications
        // belonging to the logged-in HR admin.
        // This controls the blue notification dot.
        // ------------------------------------------------

        const {
          count: unreadNotificationCount,
          error: notificationError,
        } = await supabase
          .from("notification")
          .select("notification_id", {
            count: "exact",
            head: true,
          })
          .eq("admin_id", adminId)
          .eq("type", "application")
          .eq("is_read", false);

        if (notificationError) {
          console.error(
            "HR notification error:",
            notificationError
          );

          setUnreadNotifications(0);
        } else {
          setUnreadNotifications(
            unreadNotificationCount ?? 0
          );
        }

        // ------------------------------------------------
        // ACTIVE JOBS
        // ------------------------------------------------

        const {
          count: activeJobs,
          error: jobsError,
        } = await supabase
          .from("job_posting")
          .select("*", {
            count: "exact",
            head: true,
          })
          .eq("admin_id", adminId)
          .eq("status", "active");

        if (jobsError) {
          console.error(
            "Active jobs error:",
            jobsError
          );
        }

        // ------------------------------------------------
        // GET JOB IDS
        // ------------------------------------------------

        const {
          data: jobs,
          error: jobsListError,
        } = await supabase
          .from("job_posting")
          .select("job_id")
          .eq("admin_id", adminId);

        if (jobsListError) {
          console.error(
            "Jobs list error:",
            jobsListError
          );
        }

        const jobIds =
          jobs?.map((job) =>
            Number(job.job_id)
          ) ?? [];

        // ------------------------------------------------
        // DEFAULT VALUES
        // ------------------------------------------------

        let totalCandidates = 0;
        let shortlisted = 0;
        let interviews = 0;

        // ------------------------------------------------
        // APPLICATIONS
        // ------------------------------------------------

        if (jobIds.length > 0) {
          const {
            data: applications,
            error: applicationsError,
          } = await supabase
            .from("application")
            .select(
              "application_id, candidate_id, applied_date"
            )
            .in("job_id", jobIds);

          if (applicationsError) {
            console.error(
              "Applications error:",
              applicationsError
            );
          } else {
            // --------------------------------------------
            // UNIQUE CANDIDATES
            // --------------------------------------------

            const candidateIds = [
              ...new Set(
                (applications ?? [])
                  .map(
                    (application) =>
                      application.candidate_id
                  )
                  .filter(
                    (id): id is number =>
                      id !== null &&
                      id !== undefined
                  )
              ),
            ];

            totalCandidates =
              candidateIds.length;

            // --------------------------------------------
            // APPLICATION IDS
            // --------------------------------------------

            const applicationIds =
              (applications ?? [])
                .map(
                  (application) =>
                    application.application_id
                )
                .filter(
                  (id): id is number =>
                    id !== null &&
                    id !== undefined
                );

            // --------------------------------------------
            // SHORTLISTED
            // --------------------------------------------

            let shortlistedIds: number[] = [];

            if (applicationIds.length > 0) {
              const {
                data: shortlistedRows,
                error: shortlistedError,
              } = await supabase
                .from("shortlisted")
                .select(
                  "shortlisted_id, application_id"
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
                shortlisted =
                  shortlistedRows?.length ?? 0;

                shortlistedIds =
                  (shortlistedRows ?? [])
                    .map((row) =>
                      Number(
                        row.shortlisted_id
                      )
                    )
                    .filter(
                      (id) =>
                        !Number.isNaN(id)
                    );
              }
            }

            // --------------------------------------------
            // INTERVIEWS
            // --------------------------------------------

            if (shortlistedIds.length > 0) {
              const {
                count: interviewCount,
                error: interviewError,
              } = await supabase
                .from("interview")
                .select("*", {
                  count: "exact",
                  head: true,
                })
                .in(
                  "shortlisted_id",
                  shortlistedIds
                );

              if (interviewError) {
                console.error(
                  "Interview error:",
                  interviewError
                );
              } else {
                interviews =
                  interviewCount ?? 0;
              }
            }

            // --------------------------------------------
            // APPLICATION TREND
            // --------------------------------------------

            const applicationDates =
              (applications ?? [])
                .map((application) => {
                  if (
                    !application.applied_date
                  ) {
                    return null;
                  }

                  const date = new Date(
                    application.applied_date
                  );

                  return Number.isNaN(
                    date.getTime()
                  )
                    ? null
                    : date;
                })
                .filter(
                  (date): date is Date =>
                    date !== null
                );

            const dayNames = [
              "Sun",
              "Mon",
              "Tue",
              "Wed",
              "Thu",
              "Fri",
              "Sat",
            ];

            const today = new Date();

            const trend: ChartData[] = [];

            for (let i = 6; i >= 0; i--) {
              const date = new Date(today);

              date.setDate(
                today.getDate() - i
              );

              date.setHours(
                0,
                0,
                0,
                0
              );

              const nextDate =
                new Date(date);

              nextDate.setDate(
                date.getDate() + 1
              );

              const count =
                applicationDates.filter(
                  (applicationDate) =>
                    applicationDate >= date &&
                    applicationDate <
                      nextDate
                ).length;

              trend.push({
                name:
                  dayNames[
                    date.getDay()
                  ],
                applications: count,
              });
            }

            setAnalyticsData(trend);
          }
        } else {
          setAnalyticsData(
            emptyChartData
          );
        }

        // ------------------------------------------------
        // UPDATE STATS
        // ------------------------------------------------

        setStats({
          activeJobs: activeJobs ?? 0,
          totalCandidates,
          shortlisted,
          interviews,
        });
      } catch (error) {
        console.error(
          "Dashboard loading error:",
          error
        );

        toast.error(
          "Unable to load dashboard data."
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

  const handleSignOut = async () => {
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

    navigate("/hr/login", {
      replace: true,
    });
  };

  // ===================================================
  // NAVIGATION
  // ===================================================

  const goToDashboard = () => {
    navigate("/hr/dashboard");
  };

  const goToJobs = () => {
    navigate("/hr/jobs");
  };

  const goToCreateJob = () => {
    navigate("/hr/jobs/create");
  };

  const goToAIScreening = () => {
    navigate("/hr/ai-screening");
  };

  const goToCandidates = () => {
    navigate("/hr/candidates");
  };

  const goToShortlisted = () => {
    navigate("/hr/shortlisted");
  };

  const goToSelectedCandidates = () => {
    navigate("/hr/selected-candidates");
  };

  const goToInterviews = () => {
    navigate("/hr/interviews");
  };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          <button
            type="button"
            onClick={goToDashboard}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Sparkles
                size={20}
                className="text-white"
              />
            </div>

            <div className="text-left">
              <div className="text-xl font-bold tracking-tight text-white">
                Intell
                <span className="text-blue-500">
                  Hire
                </span>
              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                HR Portal
              </div>
            </div>
          </button>

          <div className="flex items-center gap-4">

            {/* =================================================
                NOTIFICATION BELL
            ================================================= */}

            <button
              type="button"
              onClick={() => {
                // Always open notifications.
                // This allows HR to see old/read
                // notifications even when there are
                // no unread notifications.
                navigate("/hr/notifications");
              }}
              className="relative p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Notifications"
            >
              <Bell size={19} />

              {unreadNotifications >
                0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full" />
              )}
            </button>

            <div className="hidden md:block text-right">
              <p className="text-[11px] text-slate-500">
                Logged in as
              </p>

              <p className="text-sm text-slate-200 max-w-[220px] truncate">
                {userEmail || "HR Admin"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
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
                Recruitment Intelligence
              </div>

              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                Recruitment Overview
              </h1>

              <p className="text-slate-400 mt-2 max-w-2xl">
                Manage jobs, screen resumes with AI,
                review shortlisted candidates,
                schedule interviews, and track
                recruitment activity.
              </p>

            </div>

            <button
              type="button"
              onClick={goToCreateJob}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-5 py-3 rounded-xl transition shadow-xl shadow-blue-600/20"
            >
              <Plus size={18} />
              Create New Job
            </button>

          </div>
        </section>

        {/* =================================================
            STATS
        ================================================= */}

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* ACTIVE JOBS */}

          <button
            type="button"
            onClick={goToJobs}
            className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-blue-500/50 hover:-translate-y-0.5 transition-all"
          >

            <div className="flex justify-between">

              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Briefcase
                  size={20}
                  className="text-blue-400"
                />
              </div>

              <ChevronRight
                size={18}
                className="text-slate-600 group-hover:text-blue-400 transition"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Active Jobs
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : stats.activeJobs}
            </p>

            <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
              <TrendingUp size={12} />
              Currently active
            </p>

          </button>

          {/* CANDIDATES */}

          <button
            type="button"
            onClick={goToCandidates}
            className="group text-left w-full bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-indigo-500/50 hover:-translate-y-0.5 transition-all"
          >

            <div className="flex justify-between">

              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Users
                  size={20}
                  className="text-indigo-400"
                />
              </div>

              <ChevronRight
                size={18}
                className="text-slate-600 group-hover:text-indigo-400 transition"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Total Candidates
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : stats.totalCandidates}
            </p>

            <p className="text-xs text-indigo-400 mt-2">
              View all candidates →
            </p>

          </button>

          {/* SHORTLISTED */}

          <button
            type="button"
            onClick={goToShortlisted}
            className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-purple-500/50 hover:-translate-y-0.5 transition-all"
          >

            <div className="flex justify-between">

              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <UserCheck
                  size={20}
                  className="text-purple-400"
                />
              </div>

              <ChevronRight
                size={18}
                className="text-slate-600 group-hover:text-purple-400 transition"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Shortlisted Candidates
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : stats.shortlisted}
            </p>

            <p className="text-xs text-purple-400 mt-2">
              View shortlisted candidates →
            </p>

          </button>

          {/* INTERVIEWS */}

          <button
            type="button"
            onClick={goToInterviews}
            className="group text-left bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-amber-500/50 hover:-translate-y-0.5 transition-all"
          >

            <div className="flex justify-between">

              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Calendar
                  size={20}
                  className="text-amber-400"
                />
              </div>

              <ChevronRight
                size={18}
                className="text-slate-600 group-hover:text-amber-400 transition"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Interviews
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : stats.interviews}
            </p>

            <p className="text-xs text-amber-400 mt-2">
              Scheduled interviews →
            </p>

          </button>

        </section>

        {/* =================================================
            RECRUITMENT TOOLS
        ================================================= */}

        <section>

          <div className="flex items-center justify-between mb-4">

            <div>
              <h2 className="text-xl font-bold text-white">
                Recruitment Tools
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Quickly access your main HR modules.
              </p>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

            {/* CANDIDATES */}

            <button
              type="button"
              onClick={goToCandidates}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-indigo-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="absolute -right-10 -top-10 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition" />

              <div className="relative">

                <div className="flex items-start justify-between">

                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                    <Users
                      size={23}
                      className="text-indigo-400"
                    />
                  </div>

                  <ArrowRight
                    size={20}
                    className="text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition"
                  />

                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  Candidates
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  View all candidates who have
                  applied to your job postings.
                </p>

                <div className="mt-5 text-sm font-medium text-indigo-400">
                  View Candidates →
                </div>

              </div>

            </button>

            {/* AI SCREENING */}

            <button
              type="button"
              onClick={goToAIScreening}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-blue-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="absolute -right-10 -top-10 w-36 h-36 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition" />

              <div className="relative">

                <div className="flex items-start justify-between">

                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    <Sparkles
                      size={23}
                      className="text-blue-400"
                    />
                  </div>

                  <ArrowRight
                    size={20}
                    className="text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1 transition"
                  />

                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  AI Resume Screening
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Review AI-generated resume scores,
                  extracted skills, and candidate
                  summaries.
                </p>

                <div className="mt-5 text-sm font-medium text-blue-400">
                  Open AI Screening →
                </div>

              </div>

            </button>

            {/* SHORTLISTED */}

            <button
              type="button"
              onClick={goToShortlisted}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-purple-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="absolute -right-10 -top-10 w-36 h-36 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition" />

              <div className="relative">

                <div className="flex items-start justify-between">

                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <UserCheck
                      size={23}
                      className="text-purple-400"
                    />
                  </div>

                  <ArrowRight
                    size={20}
                    className="text-slate-600 group-hover:text-purple-400 group-hover:translate-x-1 transition"
                  />

                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  Shortlisted Candidates
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Review candidates shortlisted
                  through the AI screening process.
                </p>

                <div className="mt-5 text-sm font-medium text-purple-400">
                  View Shortlisted →
                </div>

              </div>

            </button>

            {/* SELECTED CANDIDATES */}

            <button
              type="button"
              onClick={goToSelectedCandidates}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-emerald-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="absolute -right-10 -top-10 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition" />

              <div className="relative">

                <div className="flex items-start justify-between">

                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <UserCheck
                      size={23}
                      className="text-emerald-400"
                    />
                  </div>

                  <ArrowRight
                    size={20}
                    className="text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-1 transition"
                  />

                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  Selected Candidates
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  View candidates selected after
                  screening and manage their status.
                </p>

                <div className="mt-5 text-sm font-medium text-emerald-400">
                  View Selected Candidates →
                </div>

              </div>

            </button>

          </div>

        </section>

        {/* =================================================
            INTERVIEW TOOL
        ================================================= */}

        <section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <button
              type="button"
              onClick={goToInterviews}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-amber-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="absolute -right-10 -top-10 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition" />

              <div className="relative">

                <div className="flex items-start justify-between">

                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                    <Calendar
                      size={23}
                      className="text-amber-400"
                    />
                  </div>

                  <ArrowRight
                    size={20}
                    className="text-slate-600 group-hover:text-amber-400 group-hover:translate-x-1 transition"
                  />

                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  Interviews
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Schedule interviews for selected
                  candidates and manage interview
                  status.
                </p>

                <div className="mt-5 text-sm font-medium text-amber-400">
                  Manage Interviews →
                </div>

              </div>

            </button>

            <button
              type="button"
              onClick={goToCreateJob}
              className="group relative overflow-hidden text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-6 hover:border-blue-500/50 hover:bg-[#111c32] transition-all"
            >

              <div className="relative">

                <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Plus
                    size={23}
                    className="text-blue-400"
                  />
                </div>

                <h3 className="text-lg font-bold text-white mt-5">
                  Create New Job
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Create and publish a new job
                  opening for candidates.
                </p>

                <div className="mt-5 text-sm font-medium text-blue-400">
                  Create Job →
                </div>

              </div>

            </button>

          </div>

        </section>

        {/* =================================================
            ANALYTICS
        ================================================= */}

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <div className="lg:col-span-2 bg-[#0f172a] border border-slate-800 rounded-2xl p-6">

            <div className="flex items-center justify-between mb-5">

              <div>

                <h2 className="text-lg font-bold text-white">
                  Application Trends
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Applications received during
                  the last 7 days.
                </p>

              </div>

              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">

                <TrendingUp
                  size={17}
                  className="text-blue-400"
                />

              </div>

            </div>

            <div className="h-64 w-full">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={analyticsData}
                  margin={{
                    top: 5,
                    right: 5,
                    left: -20,
                    bottom: 5,
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e293b"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#64748b"
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#64748b"
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    cursor={{
                      fill: "rgba(59,130,246,0.05)",
                    }}
                    contentStyle={{
                      backgroundColor:
                        "#090d16",
                      borderColor:
                        "#334155",
                      borderRadius:
                        "12px",
                      color: "#fff",
                    }}
                  />

                  <Bar
                    dataKey="applications"
                    fill="#3b82f6"
                    radius={[
                      6,
                      6,
                      0,
                      0,
                    ]}
                    maxBarSize={42}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </div>

          {/* QUICK MANAGEMENT */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">

            <h2 className="text-lg font-bold text-white">
              Quick Management
            </h2>

            <p className="text-xs text-slate-500 mt-1 mb-5">
              Frequently used recruitment actions.
            </p>

            <div className="space-y-3">

              <button
                type="button"
                onClick={goToCandidates}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <Users
                    size={18}
                    className="text-indigo-400"
                  />

                  <span className="text-sm font-medium">
                    View Candidates
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

              <button
                type="button"
                onClick={goToAIScreening}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <Sparkles
                    size={18}
                    className="text-blue-400"
                  />

                  <span className="text-sm font-medium">
                    Run AI Screening
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

              <button
                type="button"
                onClick={goToShortlisted}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <UserCheck
                    size={18}
                    className="text-purple-400"
                  />

                  <span className="text-sm font-medium">
                    View Shortlisted
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

              <button
                type="button"
                onClick={goToSelectedCandidates}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <UserCheck
                    size={18}
                    className="text-emerald-400"
                  />

                  <span className="text-sm font-medium">
                    View Selected Candidates
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

              <button
                type="button"
                onClick={goToInterviews}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <Calendar
                    size={18}
                    className="text-amber-400"
                  />

                  <span className="text-sm font-medium">
                    Manage Interviews
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

              <button
                type="button"
                onClick={goToCreateJob}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/40 transition"
              >

                <div className="flex items-center gap-3">

                  <Plus
                    size={18}
                    className="text-blue-400"
                  />

                  <span className="text-sm font-medium">
                    Create New Job
                  </span>

                </div>

                <ChevronRight
                  size={17}
                  className="text-slate-600"
                />

              </button>

            </div>

            <div className="mt-6 pt-5 border-t border-slate-800">

              <p className="text-xs text-slate-500">
                System Status
              </p>

              <div className="flex items-center gap-2 mt-2">

                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />

                <span className="text-sm text-emerald-400 font-medium">
                  All Services Operational
                </span>

              </div>

            </div>

          </div>

        </section>

      </main>

    </div>
  );
}