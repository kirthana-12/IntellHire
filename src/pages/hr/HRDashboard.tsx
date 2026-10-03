import { useEffect, useMemo, useState } from "react";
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
  BarChart3,
  FileText,
  CheckCircle2,
  LayoutDashboard,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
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

interface ModuleCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  iconClass: string;
  iconBg: string;
  onClick: () => void;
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
// MODULE CARD
// =====================================================

function ModuleCard({
  title,
  description,
  icon,
  iconClass,
  iconBg,
  onClick,
}: ModuleCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700 hover:bg-[#111c32]"
    >
      <div className="flex items-start justify-between gap-4">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}
        >
          <span className={iconClass}>{icon}</span>
        </div>

        <ChevronRight
          size={17}
          className="mt-1 text-slate-600 transition-all group-hover:translate-x-1 group-hover:text-slate-300"
        />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-white">
        {title}
      </h3>

      <p className="mt-1.5 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </button>
  );
}

// =====================================================
// HR DASHBOARD
// =====================================================

export default function HRDashboard() {
  const navigate = useNavigate();

  const [userEmail, setUserEmail] = useState("");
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
  // LOAD DASHBOARD DATA
  // ===================================================

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);

      try {
        // ------------------------------------------------
        // CURRENT USER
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

        const currentEmail =
          user.email?.trim().toLowerCase() ?? "";

        setUserEmail(currentEmail);

        // ------------------------------------------------
        // HR ADMIN
        // ------------------------------------------------

        const {
          data: admin,
          error: adminError,
        } = await supabase
          .from("hr_admin")
          .select("admin_id")
          .eq("email", currentEmail)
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
        // UNREAD NOTIFICATIONS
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
            "Notification error:",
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
        // ALL JOBS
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
                    applicationDate < nextDate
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

  const goToReports = () => {
    navigate("/hr/reports");
  };

  const goToNotifications = () => {
    navigate("/hr/notifications");
  };

  // ===================================================
  // PIPELINE DATA
  // ===================================================

  const pipelineData = useMemo(
    () => [
      {
        name: "Applications",
        value:
          stats.totalCandidates,
      },
      {
        name: "Shortlisted",
        value: stats.shortlisted,
      },
      {
        name: "Interviews",
        value: stats.interviews,
      },
    ],
    [stats]
  );

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#020617]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 md:px-6 py-3.5 flex items-center justify-between">

          {/* BRAND */}

          <button
            type="button"
            onClick={goToDashboard}
            className="flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
              <Sparkles
                size={18}
                className="text-white"
              />
            </div>

            <div className="text-left">
              <div className="text-lg font-bold tracking-tight text-white">
                Intell
                <span className="text-blue-500">
                  Hire
                </span>
              </div>

              <div className="text-[9px] uppercase tracking-[0.18em] text-slate-500">
                HR Portal
              </div>
            </div>
          </button>

          {/* HEADER ACTIONS */}

          <div className="flex items-center gap-2.5">

            <button
              type="button"
              onClick={goToNotifications}
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Notifications"
            >
              <Bell size={18} />

              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500" />
              )}
            </button>

            <div className="hidden md:block h-6 w-px bg-slate-800" />

            <div className="hidden md:block max-w-[180px]">
              <p className="text-[10px] text-slate-500">
                Signed in as
              </p>

              <p className="text-xs text-slate-300 truncate">
                {userEmail || "HR Admin"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
              aria-label="Logout"
            >
              <LogOut size={17} />
            </button>

          </div>
        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-5 md:px-6 py-7 space-y-7">

        {/* =================================================
            WELCOME
        ================================================= */}

        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#111c35] via-[#0c1528] to-[#080d18] px-6 py-7 md:px-8 md:py-8">

          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-blue-600/10 blur-3xl" />

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">

            <div>
              <div className="inline-flex items-center gap-2 text-xs text-blue-400 font-medium mb-3">
                <LayoutDashboard size={13} />
                HR Dashboard
              </div>

              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                Good to see you 👋
              </h1>

              <p className="mt-2 text-sm text-slate-400 max-w-xl">
                Manage your recruitment workflow
                from one simple workspace.
              </p>
            </div>

            <button
              type="button"
              onClick={goToCreateJob}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition"
            >
              <Plus size={17} />
              Create Job
            </button>

          </div>
        </section>

        {/* =================================================
            STATS
        ================================================= */}

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">

          {/* ACTIVE JOBS */}

          <button
            type="button"
            onClick={goToJobs}
            className="group text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-4.5 hover:border-blue-500/40 transition"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Briefcase
                  size={18}
                  className="text-blue-400"
                />
              </div>

              <ChevronRight
                size={15}
                className="text-slate-600 group-hover:text-blue-400 transition"
              />
            </div>

            <p className="mt-4 text-[11px] uppercase tracking-wider text-slate-500">
              Active Jobs
            </p>

            <p className="mt-1 text-2xl font-bold text-white">
              {loading
                ? "..."
                : stats.activeJobs}
            </p>
          </button>

          {/* CANDIDATES */}

          <button
            type="button"
            onClick={goToCandidates}
            className="group text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-4.5 hover:border-indigo-500/40 transition"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Users
                  size={18}
                  className="text-indigo-400"
                />
              </div>

              <ChevronRight
                size={15}
                className="text-slate-600 group-hover:text-indigo-400 transition"
              />
            </div>

            <p className="mt-4 text-[11px] uppercase tracking-wider text-slate-500">
              Candidates
            </p>

            <p className="mt-1 text-2xl font-bold text-white">
              {loading
                ? "..."
                : stats.totalCandidates}
            </p>
          </button>

          {/* SHORTLISTED */}

          <button
            type="button"
            onClick={goToShortlisted}
            className="group text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-4.5 hover:border-purple-500/40 transition"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <UserCheck
                  size={18}
                  className="text-purple-400"
                />
              </div>

              <ChevronRight
                size={15}
                className="text-slate-600 group-hover:text-purple-400 transition"
              />
            </div>

            <p className="mt-4 text-[11px] uppercase tracking-wider text-slate-500">
              Shortlisted
            </p>

            <p className="mt-1 text-2xl font-bold text-white">
              {loading
                ? "..."
                : stats.shortlisted}
            </p>
          </button>

          {/* INTERVIEWS */}

          <button
            type="button"
            onClick={goToInterviews}
            className="group text-left rounded-2xl border border-slate-800 bg-[#0f172a] p-4.5 hover:border-amber-500/40 transition"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Calendar
                  size={18}
                  className="text-amber-400"
                />
              </div>

              <ChevronRight
                size={15}
                className="text-slate-600 group-hover:text-amber-400 transition"
              />
            </div>

            <p className="mt-4 text-[11px] uppercase tracking-wider text-slate-500">
              Interviews
            </p>

            <p className="mt-1 text-2xl font-bold text-white">
              {loading
                ? "..."
                : stats.interviews}
            </p>
          </button>

        </section>

        {/* =================================================
            QUICK ACCESS
        ================================================= */}

        <section>

          <div className="flex items-end justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white">
                Quick Access
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Everything you need, in one place.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">

            <ModuleCard
              title="Jobs"
              description="Create and manage job openings."
              icon={<Briefcase size={19} />}
              iconClass="text-blue-400"
              iconBg="bg-blue-500/10"
              onClick={goToJobs}
            />

            <ModuleCard
              title="Candidates"
              description="Review candidates and applications."
              icon={<Users size={19} />}
              iconClass="text-indigo-400"
              iconBg="bg-indigo-500/10"
              onClick={goToCandidates}
            />

            <ModuleCard
              title="AI Screening"
              description="Analyze resumes and AI scores."
              icon={<Sparkles size={19} />}
              iconClass="text-cyan-400"
              iconBg="bg-cyan-500/10"
              onClick={goToAIScreening}
            />

            <ModuleCard
              title="Shortlisted"
              description="Review AI-shortlisted candidates."
              icon={<UserCheck size={19} />}
              iconClass="text-purple-400"
              iconBg="bg-purple-500/10"
              onClick={goToShortlisted}
            />

            <ModuleCard
              title="Selected"
              description="Manage candidates selected for hiring."
              icon={<CheckCircle2 size={19} />}
              iconClass="text-emerald-400"
              iconBg="bg-emerald-500/10"
              onClick={goToSelectedCandidates}
            />

            <ModuleCard
              title="Interviews"
              description="Schedule and manage interviews."
              icon={<Calendar size={19} />}
              iconClass="text-amber-400"
              iconBg="bg-amber-500/10"
              onClick={goToInterviews}
            />

            <ModuleCard
              title="Reports & Analytics"
              description="Track recruitment performance."
              icon={<BarChart3 size={19} />}
              iconClass="text-pink-400"
              iconBg="bg-pink-500/10"
              onClick={goToReports}
            />

            <ModuleCard
              title="Notifications"
              description="View recruitment updates and alerts."
              icon={<Bell size={19} />}
              iconClass="text-orange-400"
              iconBg="bg-orange-500/10"
              onClick={goToNotifications}
            />

          </div>
        </section>

        {/* =================================================
            ANALYTICS
        ================================================= */}

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* APPLICATION TREND */}

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#0f172a] p-5">

            <div className="flex items-center justify-between mb-5">

              <div>
                <h2 className="text-base font-bold text-white">
                  Application Trends
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Applications received over the last 7 days.
                </p>
              </div>

              <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <TrendingUp
                  size={17}
                  className="text-blue-400"
                />
              </div>

            </div>

            <div className="h-60 w-full">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={analyticsData}
                  margin={{
                    top: 5,
                    right: 5,
                    left: -25,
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
                    fontSize={11}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#64748b"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <Tooltip
                    cursor={{
                      fill: "rgba(59,130,246,0.05)",
                    }}
                    contentStyle={{
                      backgroundColor: "#090d16",
                      borderColor: "#334155",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                  />

                  <Bar
                    dataKey="applications"
                    fill="#3b82f6"
                    radius={[
                      5,
                      5,
                      0,
                      0,
                    ]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>

            </div>
          </div>

          {/* RECRUITMENT PIPELINE */}

          <div className="rounded-2xl border border-slate-800 bg-[#0f172a] p-5">

            <div className="flex items-center justify-between mb-2">

              <div>
                <h2 className="text-base font-bold text-white">
                  Recruitment Pipeline
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Current candidate flow.
                </p>
              </div>

              <BarChart3
                size={18}
                className="text-purple-400"
              />

            </div>

            <div className="h-52 mt-2">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <PieChart>

                  <Pie
                    data={pipelineData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={4}
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill="#a855f7" />
                    <Cell fill="#f59e0b" />
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#090d16",
                      borderColor: "#334155",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                  />

                </PieChart>
              </ResponsiveContainer>

            </div>

            <div className="space-y-2.5">

              {pipelineData.map(
                (item, index) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">

                      <span
                        className={`w-2 h-2 rounded-full ${
                          index === 0
                            ? "bg-blue-500"
                            : index === 1
                            ? "bg-purple-500"
                            : "bg-amber-500"
                        }`}
                      />

                      <span className="text-xs text-slate-400">
                        {item.name}
                      </span>

                    </div>

                    <span className="text-xs font-semibold text-white">
                      {item.value}
                    </span>
                  </div>
                )
              )}

            </div>
          </div>

        </section>

        {/* =================================================
            BOTTOM SUMMARY
        ================================================= */}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* REPORTS */}

          <button
            type="button"
            onClick={goToReports}
            className="group flex items-center justify-between rounded-2xl border border-slate-800 bg-[#0f172a] p-5 text-left hover:border-pink-500/40 transition"
          >
            <div className="flex items-center gap-4">

              <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center">
                <FileText
                  size={19}
                  className="text-pink-400"
                />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white">
                  Reports & Analytics
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  View detailed recruitment reports.
                </p>
              </div>

            </div>

            <ChevronRight
              size={18}
              className="text-slate-600 group-hover:text-pink-400 transition"
            />
          </button>

          {/* CREATE JOB */}

          <button
            type="button"
            onClick={goToCreateJob}
            className="group flex items-center justify-between rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] p-5 text-left hover:border-blue-500/40 transition"
          >
            <div className="flex items-center gap-4">

              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Plus
                  size={19}
                  className="text-blue-400"
                />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white">
                  Create a New Job
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  Start recruiting for a new position.
                </p>
              </div>

            </div>

            <ChevronRight
              size={18}
              className="text-slate-600 group-hover:text-blue-400 transition"
            />
          </button>

        </section>

      </main>
    </div>
  );
}