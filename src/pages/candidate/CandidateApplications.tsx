import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import toast from "react-hot-toast";

// =====================================================
// TYPES
// =====================================================

interface Application {
  application_id: number;
  job_id: number;
  applied_date: string | null;
  status: string;
}

// =====================================================
// COMPONENT
// =====================================================

export default function CandidateApplications() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState<
    Application[]
  >([]);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string>("");

  // =====================================================
  // LOAD APPLICATIONS
  // =====================================================

  const loadApplications = async (): Promise<void> => {
    try {
      setLoading(true);
      setError("");

      // -------------------------------------------------
      // 1. GET LOGGED-IN USER
      // -------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw new Error(userError.message);
      }

      if (!user || !user.email) {
        navigate("/candidate/login", {
          replace: true,
        });

        return;
      }

      // -------------------------------------------------
      // 2. FIND CANDIDATE
      // -------------------------------------------------

      const {
        data: candidate,
        error: candidateError,
      } = await supabase
        .from("candidate")
        .select("candidate_id")
        .eq("email", user.email)
        .maybeSingle();

      if (candidateError) {
        throw new Error(
          candidateError.message
        );
      }

      if (!candidate) {
        throw new Error(
          "Candidate profile was not found."
        );
      }

      const candidateId = Number(
        candidate.candidate_id
      );

      // -------------------------------------------------
      // 3. GET APPLICATIONS
      // -------------------------------------------------

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("application")
        .select(
          `
            application_id,
            job_id,
            applied_date,
            status
          `
        )
        .eq(
          "candidate_id",
          candidateId
        )
        .order(
          "application_id",
          {
            ascending: false,
          }
        );

      if (applicationError) {
        throw new Error(
          applicationError.message
        );
      }

      // -------------------------------------------------
      // 4. FORMAT APPLICATIONS
      // -------------------------------------------------

      const applicationList: Application[] =
        (applicationData ?? []).map(
          (application) => ({
            application_id: Number(
              application.application_id
            ),

            job_id: Number(
              application.job_id
            ),

            applied_date:
              application.applied_date ??
              null,

            status:
              application.status ??
              "Applied",
          })
        );

      setApplications(applicationList);
    } catch (err: unknown) {
      console.error(
        "Candidate applications error:",
        err
      );

      const message =
        err instanceof Error
          ? err.message
          : "Unable to load applications.";

      setError(message);

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    void loadApplications();
  }, []);

  // =====================================================
  // NORMALIZE STATUS
  // =====================================================

  const normalizeStatus = (
    status: string
  ): string => {
    return String(status ?? "")
      .trim()
      .toLowerCase();
  };

  // =====================================================
  // CHECK SHORTLISTED
  // =====================================================
  //
  // IMPORTANT:
  //
  // Selected candidates have already passed
  // the shortlisted stage.
  //
  // Therefore:
  //
  // shortlisted = shortlisted OR selected
  //
  // This fixes:
  //
  // Total Applications = 1
  // Shortlisted        = 0   ❌
  // Selected           = 1
  //
  // to:
  //
  // Total Applications = 1
  // Shortlisted        = 1   ✅
  // Selected           = 1   ✅
  //
  // =====================================================

  const isShortlisted = (
    status: string
  ): boolean => {
    const value = normalizeStatus(status);

    return (
      value === "shortlisted" ||
      value === "selected"
    );
  };

  // =====================================================
  // CHECK SELECTED
  // =====================================================

  const isSelected = (
    status: string
  ): boolean => {
    return (
      normalizeStatus(status) ===
      "selected"
    );
  };

  // =====================================================
  // STATUS STYLE
  // =====================================================

  const getStatusClass = (
    status: string
  ): string => {
    const value = normalizeStatus(status);

    if (value === "selected") {
      return "text-purple-400 bg-purple-500/10 border-purple-500/20";
    }

    if (value === "shortlisted") {
      return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    }

    if (value === "rejected") {
      return "text-red-400 bg-red-500/10 border-red-500/20";
    }

    if (value === "interview") {
      return "text-amber-400 bg-amber-500/10 border-amber-500/20";
    }

    if (value === "withdrawn") {
      return "text-slate-400 bg-slate-500/10 border-slate-500/20";
    }

    return "text-blue-400 bg-blue-500/10 border-blue-500/20";
  };

  // =====================================================
  // STATUS ICON
  // =====================================================

  const getStatusIcon = (
    status: string
  ) => {
    const value = normalizeStatus(status);

    if (
      value === "selected" ||
      value === "shortlisted"
    ) {
      return (
        <CheckCircle2 size={14} />
      );
    }

    if (value === "rejected") {
      return (
        <AlertCircle size={14} />
      );
    }

    return (
      <Clock3 size={14} />
    );
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (
    date: string | null
  ): string => {
    if (!date) {
      return "Date not available";
    }

    const parsedDate = new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  };

  // =====================================================
  // CALCULATE SUMMARY COUNTS
  // =====================================================

  const totalApplications =
    applications.length;

  const shortlistedCount =
    applications.filter(
      (application) =>
        isShortlisted(
          application.status
        )
    ).length;

  const selectedCount =
    applications.filter(
      (application) =>
        isSelected(
          application.status
        )
    ).length;

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={40}
            className="text-blue-500 animate-spin mx-auto"
          />

          <p className="text-lg font-medium mt-4">
            Loading applications...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Fetching your application history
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

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">

          <div className="flex items-center justify-between gap-4">

            <div>

              <p className="text-xs uppercase tracking-widest text-blue-400 font-medium">
                Candidate Portal
              </p>

              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                My Applications
              </h1>

              <p className="text-sm text-slate-500 mt-1">
                Track all the jobs you have applied for.
              </p>

            </div>

            <button
              type="button"
              onClick={() => {
                void loadApplications();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition"
            >

              <RefreshCw
                size={17}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              <span className="hidden sm:inline">
                Refresh
              </span>

            </button>

          </div>

        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() =>
            navigate(
              "/candidate/dashboard"
            )
          }
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6"
        >
          <ArrowLeft size={17} />

          Back to Dashboard
        </button>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-5">

            <AlertCircle
              size={20}
              className="text-red-400 mt-0.5 flex-shrink-0"
            />

            <div>

              <p className="font-medium text-red-400">
                Unable to load applications
              </p>

              <p className="text-sm text-red-400/80 mt-1">
                {error}
              </p>

            </div>

          </div>
        )}

        {/* =================================================
            SUMMARY
        ================================================= */}

        {!error && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

            {/* TOTAL APPLICATIONS */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">

                <FileText
                  size={20}
                  className="text-blue-400"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-4">
                Total Applications
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {totalApplications}
              </p>

            </div>

            {/* SHORTLISTED */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">

                <CheckCircle2
                  size={20}
                  className="text-emerald-400"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-4">
                Shortlisted
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {shortlistedCount}
              </p>

            </div>

            {/* SELECTED */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">

                <Briefcase
                  size={20}
                  className="text-purple-400"
                />

              </div>

              <p className="text-xs uppercase tracking-wider text-slate-500 mt-4">
                Selected
              </p>

              <p className="text-3xl font-bold text-white mt-1">
                {selectedCount}
              </p>

            </div>

          </div>
        )}

        {/* =================================================
            EMPTY STATE
        ================================================= */}

        {!error &&
          applications.length === 0 && (
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-12 text-center">

              <div className="w-16 h-16 rounded-2xl bg-slate-800 mx-auto flex items-center justify-center">

                <FileText
                  size={30}
                  className="text-slate-500"
                />

              </div>

              <h2 className="text-xl font-semibold text-white mt-5">
                No applications yet
              </h2>

              <p className="text-slate-500 mt-2 max-w-md mx-auto">
                You have not applied for any jobs yet.
                Browse available jobs and submit your first
                application.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/candidate/jobs"
                  )
                }
                className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
              >
                Browse Jobs
              </button>

            </div>
          )}

        {/* =================================================
            APPLICATION LIST
        ================================================= */}

        {!error &&
          applications.length > 0 && (
            <div className="space-y-4">

              {applications.map(
                (application) => (
                  <div
                    key={
                      application.application_id
                    }
                    className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition"
                  >

                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

                      {/* LEFT */}

                      <div className="flex items-start gap-4 min-w-0">

                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">

                          <Briefcase
                            size={22}
                            className="text-blue-400"
                          />

                        </div>

                        <div className="min-w-0">

                          <p className="text-xs uppercase tracking-wider text-slate-500">
                            Job Application
                          </p>

                          <h2 className="text-xl font-semibold text-white mt-1">
                            Job #
                            {
                              application.job_id
                            }
                          </h2>

                          <p className="text-sm text-slate-500 mt-1">
                            Application #
                            {
                              application.application_id
                            }
                          </p>

                        </div>

                      </div>

                      {/* STATUS */}

                      <div>

                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${getStatusClass(
                            application.status
                          )}`}
                        >

                          {getStatusIcon(
                            application.status
                          )}

                          {application.status}

                        </span>

                      </div>

                    </div>

                    {/* DETAILS */}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                      {/* APPLIED DATE */}

                      <div className="bg-[#020617] rounded-xl p-4">

                        <Calendar
                          size={19}
                          className="text-blue-400"
                        />

                        <p className="text-xs text-slate-500 mt-3">
                          APPLIED DATE
                        </p>

                        <p className="font-medium text-white mt-1">
                          {formatDate(
                            application.applied_date
                          )}
                        </p>

                      </div>

                      {/* APPLICATION STATUS */}

                      <div className="bg-[#020617] rounded-xl p-4">

                        <Clock3
                          size={19}
                          className="text-blue-400"
                        />

                        <p className="text-xs text-slate-500 mt-3">
                          APPLICATION STATUS
                        </p>

                        <p className="font-medium text-white mt-1">
                          {application.status}
                        </p>

                      </div>

                    </div>

                  </div>
                )
              )}

            </div>
          )}

      </main>
    </div>
  );
}