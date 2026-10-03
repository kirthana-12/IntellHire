import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  Search,
  Users,
  XCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getHRReport,
  type CandidateReport,
  type HRReportData,
} from "../../services/reportService";

/* =========================================================
   STATUS OPTIONS
   =========================================================

   "Applied" has been removed from the dropdown.
========================================================= */

const statusOptions: string[] = [
  "All",
  "AI Screened",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

/* =========================================================
   NORMALIZE STATUS
========================================================= */

function normalizeStatus(
  status: string | null | undefined
): string {
  return String(status ?? "")
    .trim()
    .toLowerCase();
}

/* =========================================================
   STATUS COLORS
========================================================= */

function getStatusClasses(
  status: string
): string {
  switch (normalizeStatus(status)) {
    case "selected":
    case "hired":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";

    case "rejected":
      return "border-red-500/20 bg-red-500/10 text-red-400";

    case "shortlisted":
      return "border-purple-500/20 bg-purple-500/10 text-purple-400";

    case "interview":
    case "interview scheduled":
      return "border-blue-500/20 bg-blue-500/10 text-blue-400";

    case "ai screened":
      return "border-cyan-500/20 bg-cyan-500/10 text-cyan-400";

    case "applied":
    case "under review":
      return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";

    default:
      return "border-slate-700 bg-slate-800/50 text-slate-300";
  }
}

/* =========================================================
   REPORT CARD
========================================================= */

interface ReportCardProps {
  title: string;
  value: number;
  icon: ReactNode;
  iconClass: string;
  bgClass: string;
}

function ReportCard({
  title,
  value,
  icon,
  iconClass,
  bgClass,
}: ReportCardProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition duration-200 hover:border-slate-700 hover:bg-slate-900">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-3xl font-bold text-white">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bgClass} ${iconClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PIPELINE ROW
========================================================= */

interface PipelineRowProps {
  label: string;
  value: number;
  percentage: number;
  barClass: string;
}

function PipelineRow({
  label,
  value,
  percentage,
  barClass,
}: PipelineRowProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">
          {label}
        </span>

        <span className="text-sm font-semibold text-white">
          {value}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barClass}`}
          style={{
            width: `${Math.min(
              Math.max(percentage, 0),
              100
            )}%`,
          }}
        />
      </div>
    </div>
  );
}

/* =========================================================
   GET CANDIDATE STATUS
========================================================= */

function getCandidateStatus(
  candidate: CandidateReport
): string {
  const applicationStatus =
    normalizeStatus(
      candidate.application_status
    );

  /* =======================================================
     FINAL APPLICATION STATUS
  ======================================================= */

  if (
    applicationStatus === "selected" ||
    applicationStatus === "hired"
  ) {
    return "Selected";
  }

  if (
    applicationStatus === "rejected"
  ) {
    return "Rejected";
  }

  /* =======================================================
     INTERVIEW STATUS
  ======================================================= */

  if (
    applicationStatus ===
      "interview scheduled" ||
    applicationStatus === "interview"
  ) {
    return "Interview";
  }

  /* =======================================================
     SHORTLISTED STATUS
  ======================================================= */

  if (
    applicationStatus ===
    "shortlisted"
  ) {
    return "Shortlisted";
  }

  /* =======================================================
     AI SCREENED
  ======================================================= */

  if (
    candidate.ai_score !== null
  ) {
    return "AI Screened";
  }

  /* =======================================================
     DEFAULT
  ======================================================= */

  return "Applied";
}

/* =========================================================
   FORMAT DATE
========================================================= */

function formatDate(
  date: string | null
): string {
  if (!date) {
    return "Not available";
  }

  const parsedDate =
    new Date(date);

  if (
    Number.isNaN(
      parsedDate.getTime()
    )
  ) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

/* =========================================================
   MAIN REPORT PAGE
========================================================= */

export default function HRReports() {
  const navigate =
    useNavigate();

  const [
    reportData,
    setReportData,
  ] =
    useState<HRReportData | null>(
      null
    );

  const [
    loading,
    setLoading,
  ] =
    useState<boolean>(true);

  const [
    error,
    setError,
  ] =
    useState<string>("");

  const [
    searchTerm,
    setSearchTerm,
  ] =
    useState<string>("");

  const [
    selectedStatus,
    setSelectedStatus,
  ] =
    useState<string>("All");

  const [
    refreshing,
    setRefreshing,
  ] =
    useState<boolean>(false);

  /* =======================================================
     LOAD REPORT
  ======================================================= */

  const loadReport = async (
    showRefreshMessage: boolean = false
  ): Promise<void> => {
    try {
      setError("");

      if (
        showRefreshMessage
      ) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data =
        await getHRReport();

      setReportData(data);

      if (
        showRefreshMessage
      ) {
        toast.success(
          "Reports refreshed successfully."
        );
      }
    } catch (err) {
      console.error(
        "Error loading HR reports:",
        err
      );

      const message =
        err instanceof Error
          ? err.message
          : "Unable to load reports.";

      setError(message);

      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    void loadReport();
  }, []);

  /* =======================================================
     FILTER CANDIDATES
  ======================================================= */

  const filteredCandidates =
    useMemo(() => {
      if (!reportData) {
        return [];
      }

      const search =
        searchTerm
          .trim()
          .toLowerCase();

      return reportData.candidates.filter(
        (candidate) => {
          const candidateStatus =
            getCandidateStatus(
              candidate
            );

          const candidateName =
            String(
              candidate.candidate_name ??
                ""
            ).toLowerCase();

          const candidateEmail =
            String(
              candidate.email ?? ""
            ).toLowerCase();

          const candidateJob =
            String(
              candidate.job_title ?? ""
            ).toLowerCase();

          const matchesSearch =
            search === "" ||
            candidateName.includes(
              search
            ) ||
            candidateEmail.includes(
              search
            ) ||
            candidateJob.includes(
              search
            );

          const matchesStatus =
            selectedStatus ===
              "All" ||
            candidateStatus ===
              selectedStatus;

          return (
            matchesSearch &&
            matchesStatus
          );
        }
      );
    }, [
      reportData,
      searchTerm,
      selectedStatus,
    ]);

  /* =======================================================
     LOADING SCREEN
  ======================================================= */

  if (
    loading &&
    !reportData
  ) {
    return (
      <div className="min-h-screen bg-slate-950 px-6 py-8 text-white">
        <div className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

            <p className="text-sm text-slate-400">
              Loading reports...
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* =======================================================
     ERROR SCREEN
  ======================================================= */

  if (
    error &&
    !reportData
  ) {
    return (
      <div className="min-h-screen bg-slate-950 px-6 py-8 text-white">
        <div className="mx-auto flex min-h-[70vh] max-w-2xl items-center justify-center">
          <div className="w-full rounded-2xl border border-red-500/20 bg-slate-900/60 p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
              <XCircle
                size={24}
                className="text-red-400"
              />
            </div>

            <h2 className="text-xl font-semibold text-white">
              Unable to Load Reports
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                void loadReport()
              }
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
            >
              <RefreshCw
                size={17}
              />

              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =======================================================
     DEFAULT REPORT DATA
  ======================================================= */

  const stats =
    reportData?.stats ?? {
      activeJobs: 0,
      totalApplications: 0,
      aiScreened: 0,
      shortlisted: 0,
      interviews: 0,
      selected: 0,
      rejected: 0,
      pending: 0,
    };

  const pipeline =
    reportData?.recruitmentPipeline ??
    [];

  /* =======================================================
     PIPELINE PERCENTAGE
  ======================================================= */

  const totalApplications =
    stats.totalApplications;

  const getPercentage = (
    value: number
  ): number => {
    if (
      totalApplications === 0
    ) {
      return 0;
    }

    return Math.round(
      (value /
        totalApplications) *
        100
    );
  };

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-8 text-white md:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
                <BarChart3
                  size={23}
                  className="text-blue-400"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-white md:text-3xl">
                  Reports & Analytics
                </h1>

                <p className="mt-1 text-sm text-slate-400">
                  Track recruitment
                  progress and hiring
                  activity.
                </p>
              </div>
            </div>
          </div>

          {/* HEADER ACTIONS */}

          <div className="flex flex-col gap-3 sm:flex-row">

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/hr/dashboard"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              <ArrowLeft
                size={17}
              />

              Back to Dashboard
            </button>

            <button
              type="button"
              onClick={() =>
                void loadReport(true)
              }
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              {refreshing
                ? "Refreshing..."
                : "Refresh"}
            </button>
          </div>
        </div>

        {/* =================================================
            ERROR MESSAGE
        ================================================= */}

        {error &&
          reportData && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

        {/* =================================================
            RECRUITMENT OVERVIEW
        ================================================= */}

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-white">
              Recruitment Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Current recruitment
              activity for your jobs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <ReportCard
              title="Total Applications"
              value={
                stats.totalApplications
              }
              icon={
                <FileText
                  size={21}
                />
              }
              iconClass="text-blue-400"
              bgClass="bg-blue-500/10"
            />

            <ReportCard
              title="AI Screened"
              value={
                stats.aiScreened
              }
              icon={
                <BarChart3
                  size={21}
                />
              }
              iconClass="text-cyan-400"
              bgClass="bg-cyan-500/10"
            />

            <ReportCard
              title="Shortlisted"
              value={
                stats.shortlisted
              }
              icon={
                <Users
                  size={21}
                />
              }
              iconClass="text-purple-400"
              bgClass="bg-purple-500/10"
            />

            <ReportCard
              title="Interviews"
              value={
                stats.interviews
              }
              icon={
                <Clock3
                  size={21}
                />
              }
              iconClass="text-blue-400"
              bgClass="bg-blue-500/10"
            />

            <ReportCard
              title="Selected"
              value={
                stats.selected
              }
              icon={
                <CheckCircle2
                  size={21}
                />
              }
              iconClass="text-emerald-400"
              bgClass="bg-emerald-500/10"
            />

            <ReportCard
              title="Rejected"
              value={
                stats.rejected
              }
              icon={
                <XCircle
                  size={21}
                />
              }
              iconClass="text-red-400"
              bgClass="bg-red-500/10"
            />

            <ReportCard
              title="Pending"
              value={
                stats.pending
              }
              icon={
                <Clock3
                  size={21}
                />
              }
              iconClass="text-yellow-400"
              bgClass="bg-yellow-500/10"
            />

            <ReportCard
              title="Active Jobs"
              value={
                stats.activeJobs
              }
              icon={
                <Briefcase
                  size={21}
                />
              }
              iconClass="text-orange-400"
              bgClass="bg-orange-500/10"
            />
          </div>
        </section>

        {/* =================================================
            RECRUITMENT PIPELINE
        ================================================= */}

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">

          <div className="mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
                <BarChart3
                  size={20}
                  className="text-blue-400"
                />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-white">
                  Recruitment Pipeline
                </h2>

                <p className="text-sm text-slate-500">
                  Candidate movement
                  through the hiring
                  process.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {pipeline.map(
              (
                item,
                index
              ) => (
                <PipelineRow
                  key={`${item.stage}-${index}`}
                  label={
                    item.stage ===
                    "Applications"
                      ? "Applied"
                      : item.stage
                  }
                  value={
                    item.count
                  }
                  percentage={getPercentage(
                    item.count
                  )}
                  barClass={
                    item.stage ===
                    "Applications"
                      ? "bg-blue-500"
                      : item.stage ===
                        "AI Screened"
                      ? "bg-cyan-500"
                      : item.stage ===
                        "Shortlisted"
                      ? "bg-purple-500"
                      : item.stage ===
                        "Interviews"
                      ? "bg-indigo-500"
                      : "bg-emerald-500"
                  }
                />
              )
            )}

            <PipelineRow
              label="Rejected"
              value={
                stats.rejected
              }
              percentage={getPercentage(
                stats.rejected
              )}
              barClass="bg-red-500"
            />
          </div>
        </section>

        {/* =================================================
            CANDIDATE REPORT
        ================================================= */}

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">

          {/* CANDIDATE HEADER */}

          <div className="border-b border-slate-800 p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

              <div>
                <h2 className="text-lg font-semibold text-white">
                  Candidate Report
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Search and filter
                  candidates by
                  recruitment status.
                </p>
              </div>

              {/* FILTERS */}

              <div className="flex flex-col gap-3 sm:flex-row">

                {/* SEARCH */}

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    type="text"
                    value={
                      searchTerm
                    }
                    onChange={(
                      event
                    ) =>
                      setSearchTerm(
                        event.target
                          .value
                      )
                    }
                    placeholder="Search candidate..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-10 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 transition focus:border-blue-500 sm:w-64"
                  />
                </div>

                {/* STATUS */}

                <select
                  value={
                    selectedStatus
                  }
                  onChange={(
                    event
                  ) =>
                    setSelectedStatus(
                      event.target
                        .value
                    )
                  }
                  className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none transition focus:border-blue-500"
                >
                  {statusOptions.map(
                    (status) => (
                      <option
                        key={status}
                        value={
                          status
                        }
                      >
                        {status}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* TABLE */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">

              <thead className="bg-slate-950/70">
                <tr className="border-b border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">

                  <th className="px-6 py-4">
                    Candidate
                  </th>

                  <th className="px-6 py-4">
                    Job
                  </th>

                  <th className="px-6 py-4">
                    Applied Date
                  </th>

                  <th className="px-6 py-4">
                    AI Score
                  </th>

                  <th className="px-6 py-4">
                    Status
                  </th>

                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">

                {filteredCandidates.length >
                0 ? (
                  filteredCandidates.map(
                    (candidate) => {
                      const status =
                        getCandidateStatus(
                          candidate
                        );

                      return (
                        <tr
                          key={
                            candidate.application_id
                          }
                          className="transition hover:bg-slate-800/30"
                        >

                          {/* CANDIDATE */}

                          <td className="px-6 py-4">
                            <div className="font-medium text-white">
                              {
                                candidate.candidate_name
                              }
                            </div>

                            <div className="mt-1 text-xs text-slate-500">
                              {
                                candidate.email
                              }
                            </div>
                          </td>

                          {/* JOB */}

                          <td className="px-6 py-4 text-sm text-slate-300">
                            {
                              candidate.job_title
                            }
                          </td>

                          {/* DATE */}

                          <td className="px-6 py-4 text-sm text-slate-400">
                            {formatDate(
                              candidate.applied_date
                            )}
                          </td>

                          {/* AI SCORE */}

                          <td className="px-6 py-4">
                            {candidate.ai_score !==
                            null ? (
                              <span className="font-semibold text-white">
                                {Math.round(
                                  candidate.ai_score
                                )}
                              </span>
                            ) : (
                              <span className="text-sm text-slate-500">
                                Not screened
                              </span>
                            )}
                          </td>

                          {/* STATUS */}

                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getStatusClasses(
                                status
                              )}`}
                            >
                              {status}
                            </span>
                          </td>

                        </tr>
                      );
                    }
                  )
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-14 text-center"
                    >
                      <div className="flex flex-col items-center justify-center">

                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800">
                          <Users
                            size={22}
                            className="text-slate-500"
                          />
                        </div>

                        <p className="text-sm font-medium text-slate-300">
                          No candidates found
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Try changing your
                          search or status
                          filter.
                        </p>

                      </div>
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>

          {/* RESULT COUNT */}

          <div className="border-t border-slate-800 px-6 py-4">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-medium text-slate-300">
                {
                  filteredCandidates.length
                }
              </span>{" "}
              of{" "}
              <span className="font-medium text-slate-300">
                {
                  reportData?.candidates
                    .length ?? 0
                }
              </span>{" "}
              candidates
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}