import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Briefcase,
  Calendar,
  Eye,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

interface ShortlistedItem {
  shortlisted_id: number;
  application_id: number;
  status: string;
  job_id: number;
  applied_date: string | null;
  interview_id: number | null;
  interview_date: string | null;
  interview_time: string | null;
  interview_status: string | null;
}

export default function CandidateShortlisted() {
  const [shortlisted, setShortlisted] = useState<
    ShortlistedItem[]
  >([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // =====================================================
  // LOAD SHORTLISTED APPLICATIONS
  // =====================================================

  const loadShortlisted = async (): Promise<void> => {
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
        throw new Error(
          "Please login as a candidate."
        );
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
        throw new Error(candidateError.message);
      }

      if (!candidate) {
        throw new Error(
          "Candidate profile not found."
        );
      }

      const candidateId = Number(
        candidate.candidate_id
      );

      // -------------------------------------------------
      // 3. GET APPLICATIONS
      // -------------------------------------------------

      const {
        data: applications,
        error: applicationsError,
      } = await supabase
        .from("application")
        .select(
          "application_id, job_id, applied_date"
        )
        .eq("candidate_id", candidateId);

      if (applicationsError) {
        throw new Error(
          applicationsError.message
        );
      }

      if (
        !applications ||
        applications.length === 0
      ) {
        setShortlisted([]);
        return;
      }

      const applicationIds = applications
        .map((application) =>
          Number(application.application_id)
        )
        .filter((id) =>
          Number.isFinite(id)
        );

      if (applicationIds.length === 0) {
        setShortlisted([]);
        return;
      }

      // -------------------------------------------------
      // 4. GET SHORTLISTED RECORDS
      // -------------------------------------------------

      const {
        data: shortlistedRows,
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
        throw new Error(
          shortlistedError.message
        );
      }

      if (
        !shortlistedRows ||
        shortlistedRows.length === 0
      ) {
        setShortlisted([]);
        return;
      }

      // -------------------------------------------------
      // 5. CREATE APPLICATION LOOKUP
      // -------------------------------------------------

      const applicationMap = new Map<
        number,
        {
          job_id: number;
          applied_date: string | null;
        }
      >();

      applications.forEach((application) => {
        applicationMap.set(
          Number(application.application_id),
          {
            job_id: Number(application.job_id),
            applied_date:
              application.applied_date ?? null,
          }
        );
      });

      // -------------------------------------------------
      // 6. GET INTERVIEWS
      // -------------------------------------------------

      const shortlistedIds =
        shortlistedRows
          .map((row) =>
            Number(row.shortlisted_id)
          )
          .filter((id) =>
            Number.isFinite(id)
          );

      let interviewRows: Array<{
        interview_id: number;
        shortlisted_id: number;
        interview_date: string;
        interview_time: string;
        status: string;
      }> = [];

      if (shortlistedIds.length > 0) {
        const {
          data: interviews,
          error: interviewError,
        } = await supabase
          .from("interview")
          .select(
            "interview_id, shortlisted_id, interview_date, interview_time, status"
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
          );

        if (interviewError) {
          console.error(
            "Interview lookup error:",
            interviewError
          );
        } else {
          interviewRows =
            (interviews ?? []).map(
              (interview) => ({
                interview_id: Number(
                  interview.interview_id
                ),

                shortlisted_id: Number(
                  interview.shortlisted_id
                ),

                interview_date:
                  interview.interview_date,

                interview_time:
                  interview.interview_time,

                status:
                  interview.status ??
                  "Scheduled",
              })
            );
        }
      }

      // -------------------------------------------------
      // 7. CREATE FINAL DATA
      // -------------------------------------------------

      const finalData: ShortlistedItem[] =
        shortlistedRows.map((row) => {
          const application =
            applicationMap.get(
              Number(row.application_id)
            );

          const interview =
            interviewRows.find(
              (item) =>
                item.shortlisted_id ===
                Number(row.shortlisted_id)
            );

          return {
            shortlisted_id: Number(
              row.shortlisted_id
            ),

            application_id: Number(
              row.application_id
            ),

            status:
              row.status ??
              "Shortlisted",

            job_id:
              application?.job_id ?? 0,

            applied_date:
              application?.applied_date ??
              null,

            interview_id:
              interview?.interview_id ??
              null,

            interview_date:
              interview?.interview_date ??
              null,

            interview_time:
              interview?.interview_time ??
              null,

            interview_status:
              interview?.status ??
              null,
          };
        });

      setShortlisted(finalData);
    } catch (err: unknown) {
      console.error(
        "Candidate shortlisted error:",
        err
      );

      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(
          "Unable to load shortlisted applications."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    void loadShortlisted();
  }, []);

  // =====================================================
  // STATUS STYLE
  // =====================================================

  const getStatusClass = (
    status: string
  ): string => {
    const value =
      status.toLowerCase();

    if (value === "selected") {
      return "text-purple-400 bg-purple-500/10 border-purple-500/20";
    }

    if (value === "shortlisted") {
      return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    }

    if (value === "rejected") {
      return "text-red-400 bg-red-500/10 border-red-500/20";
    }

    return "text-blue-400 bg-blue-500/10 border-blue-500/20";
  };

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

          <p className="text-lg font-semibold mt-4">
            Loading shortlisted applications...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Please wait while we fetch your recruitment status.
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
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>

            <p className="text-xs uppercase tracking-widest text-blue-400 font-medium">
              Candidate Portal
            </p>

            <h1 className="text-3xl font-bold mt-2">
              Shortlisted Applications
            </h1>

            <p className="text-slate-400 mt-2">
              View the applications where you have been shortlisted.
            </p>

          </div>

          <button
            type="button"
            onClick={() =>
              void loadShortlisted()
            }
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition"
          >

            <RefreshCw
              size={17}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh

          </button>

        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-red-400">

            <AlertCircle
              size={20}
              className="mt-0.5"
            />

            <div>

              <p className="font-semibold">
                Unable to load shortlisted applications
              </p>

              <p className="text-sm mt-1">
                {error}
              </p>

            </div>

          </div>
        )}

        {/* EMPTY */}

        {!error &&
          shortlisted.length === 0 && (
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-12 text-center">

              <CheckCircle2
                size={50}
                className="text-slate-600 mx-auto"
              />

              <h2 className="text-xl font-semibold mt-5">
                No shortlisted applications
              </h2>

              <p className="text-slate-500 mt-2 max-w-md mx-auto">
                You don't have any shortlisted applications yet.
                Your status will appear here when HR shortlists your application.
              </p>

              <Link
                to="/candidate/jobs"
                className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold transition"
              >

                <Briefcase size={17} />

                Browse Jobs

              </Link>

            </div>
          )}

        {/* SHORTLISTED LIST */}

        {shortlisted.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {shortlisted.map(
              (item) => (
                <div
                  key={
                    item.shortlisted_id
                  }
                  className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/30 transition"
                >

                  {/* TOP */}

                  <div className="flex items-start justify-between gap-4">

                    <div className="flex items-start gap-4">

                      <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">

                        <CheckCircle2
                          size={22}
                          className="text-emerald-400"
                        />

                      </div>

                      <div>

                        <p className="text-xs uppercase tracking-wider text-slate-500">
                          Shortlisted
                        </p>

                        <h2 className="text-xl font-bold text-white mt-1">
                          Job #{item.job_id}
                        </h2>

                        <p className="text-xs text-slate-500 mt-1">
                          Application #
                          {item.application_id}
                        </p>

                      </div>

                    </div>

                    <span
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${getStatusClass(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>

                  </div>

                  {/* DETAILS */}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                    <div className="bg-[#020617] rounded-xl p-4">

                      <Briefcase
                        size={20}
                        className="text-blue-400"
                      />

                      <p className="text-xs text-slate-500 mt-3">
                        JOB
                      </p>

                      <p className="font-semibold mt-1">
                        Job #{item.job_id}
                      </p>

                    </div>

                    <div className="bg-[#020617] rounded-xl p-4">

                      <CheckCircle2
                        size={20}
                        className="text-emerald-400"
                      />

                      <p className="text-xs text-slate-500 mt-3">
                        SHORTLISTED ID
                      </p>

                      <p className="font-semibold mt-1">
                        #{item.shortlisted_id}
                      </p>

                    </div>

                    <div className="bg-[#020617] rounded-xl p-4">

                      <Calendar
                        size={20}
                        className="text-blue-400"
                      />

                      <p className="text-xs text-slate-500 mt-3">
                        APPLIED DATE
                      </p>

                      <p className="font-semibold mt-1">
                        {item.applied_date
                          ? new Date(
                              item.applied_date
                            ).toLocaleDateString(
                              "en-IN"
                            )
                          : "Not available"}
                      </p>

                    </div>

                    <div className="bg-[#020617] rounded-xl p-4">

                      <Calendar
                        size={20}
                        className="text-amber-400"
                      />

                      <p className="text-xs text-slate-500 mt-3">
                        INTERVIEW
                      </p>

                      <p className="font-semibold mt-1">
                        {item.interview_id
                          ? "Scheduled"
                          : "Not scheduled"}
                      </p>

                    </div>

                  </div>

                  {/* INTERVIEW INFORMATION */}

                  {item.interview_id && (
                    <div className="mt-5 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

                      <div className="flex items-center justify-between gap-4">

                        <div>

                          <p className="text-xs uppercase tracking-wider text-blue-400">
                            Interview Scheduled
                          </p>

                          <p className="text-sm font-semibold text-white mt-1">
                            {item.interview_date
                              ? new Date(
                                  item.interview_date
                                ).toLocaleDateString(
                                  "en-IN",
                                  {
                                    weekday:
                                      "long",
                                    day: "numeric",
                                    month:
                                      "long",
                                    year:
                                      "numeric",
                                  }
                                )
                              : "Date unavailable"}
                          </p>

                          {item.interview_time && (
                            <p className="text-sm text-slate-400 mt-1">
                              {item.interview_time}
                            </p>
                          )}

                        </div>

                        <span className="text-xs font-semibold text-emerald-400">
                          {item.interview_status}
                        </span>

                      </div>

                    </div>
                  )}

                  {/* ACTIONS */}

                  <div className="flex flex-col sm:flex-row gap-3 mt-6">

                    <Link
                      to={`/candidate/jobs/${item.job_id}`}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold transition"
                    >

                      <Eye size={17} />

                      View Job

                    </Link>

                    {item.interview_id && (
                      <Link
                        to={`/candidate/interviews/${item.interview_id}`}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold transition"
                      >

                        <Calendar
                          size={17}
                        />

                        View Interview

                      </Link>
                    )}

                  </div>

                </div>
              )
            )}

          </div>
        )}

      </div>
    </div>
  );
}