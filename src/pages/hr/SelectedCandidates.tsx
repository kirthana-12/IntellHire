import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Users,
  Eye,
  Loader2,
  CheckCircle2,
  Briefcase,
  Sparkles,
  LogOut,
  AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import { supabase } from "../../lib/supabase";

// =====================================================
// TYPES
// =====================================================

interface Shortlisted {
  shortlisted_id: number;
  screening_id: number;
  application_id: number;
  shortlisted_date: string;
  status: string;
}

interface Candidate {
  candidate_id: number;
  name: string;
  email: string;
  phone: string;
  education: string;
  experience: string;
  skills: string;
}

interface AIScreening {
  screening_id: number;
  application_id: number;
  extracted_skills: string;
  ai_summary: string;
  ai_score: number;
}

interface Job {
  job_id: number;
  admin_id: number;
  job_title: string;
  department: string;
  skills_required: string;
  experience_required: string;
  location: string;
  status: string;
  posted_date: string;
  closing_date: string;
}

interface Application {
  application_id: number;
  candidate_id: number;
  job_id: number;
  resume_id: number;
  applied_date: string;
  status: string;
}

interface SelectedCandidateRow {
  shortlisted: Shortlisted;
  application: Application | null;
  candidate: Candidate | null;
  screening: AIScreening | null;
  job: Job | null;
}

// =====================================================
// HELPER
// CHECK WHETHER A CANDIDATE IS SELECTED
// =====================================================

function isSelectedCandidate(
  row: SelectedCandidateRow
): boolean {
  const applicationStatus = String(
    row.application?.status ?? ""
  )
    .trim()
    .toLowerCase();

  const shortlistedStatus = String(
    row.shortlisted.status ?? ""
  )
    .trim()
    .toLowerCase();

  return (
    applicationStatus === "selected" ||
    applicationStatus === "hired" ||
    shortlistedStatus === "selected" ||
    shortlistedStatus === "hired"
  );
}

// =====================================================
// COMPONENT
// =====================================================

export default function SelectedCandidates() {
  const navigate = useNavigate();

  const [rows, setRows] = useState<
    SelectedCandidateRow[]
  >([]);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [search, setSearch] =
    useState<string>("");

  // =====================================================
  // LOAD SELECTED CANDIDATES
  // =====================================================

  useEffect(() => {
    const loadSelectedCandidates =
      async (): Promise<void> => {
        try {
          setLoading(true);

          // -------------------------------------------------
          // CHECK HR LOGIN
          // -------------------------------------------------

          const {
            data: { user },
            error: userError,
          } = await supabase.auth.getUser();

          if (userError || !user) {
            toast.error(
              "Please login as HR."
            );

            navigate("/hr/login", {
              replace: true,
            });

            return;
          }

          // -------------------------------------------------
          // GET SHORTLISTED RECORDS
          // -------------------------------------------------

          const {
            data: shortlistedData,
            error: shortlistedError,
          } = await supabase
            .from("shortlisted")
            .select(
              `
                shortlisted_id,
                screening_id,
                application_id,
                shortlisted_date,
                status
              `
            )
            .order("shortlisted_id", {
              ascending: false,
            });

          if (shortlistedError) {
            throw shortlistedError;
          }

          const shortlisted: Shortlisted[] =
            (shortlistedData ?? []) as Shortlisted[];

          if (shortlisted.length === 0) {
            setRows([]);
            return;
          }

          // -------------------------------------------------
          // LOAD RELATED DATA
          // -------------------------------------------------

          const loadedRows: SelectedCandidateRow[] =
            await Promise.all(
              shortlisted.map(
                async (
                  shortlistedRecord
                ): Promise<SelectedCandidateRow> => {
                  let application:
                    | Application
                    | null = null;

                  let candidate:
                    | Candidate
                    | null = null;

                  let screening:
                    | AIScreening
                    | null = null;

                  let job:
                    | Job
                    | null = null;

                  try {
                    // =======================================
                    // APPLICATION
                    // =======================================

                    const {
                      data: applicationData,
                      error: applicationError,
                    } = await supabase
                      .from("application")
                      .select(
                        `
                          application_id,
                          candidate_id,
                          job_id,
                          resume_id,
                          applied_date,
                          status
                        `
                      )
                      .eq(
                        "application_id",
                        shortlistedRecord.application_id
                      )
                      .maybeSingle();

                    if (applicationError) {
                      console.error(
                        "Application loading error:",
                        applicationError
                      );
                    } else if (
                      applicationData
                    ) {
                      application =
                        applicationData as Application;
                    }

                    // =======================================
                    // CANDIDATE
                    // =======================================

                    if (
                      application?.candidate_id
                    ) {
                      const {
                        data: candidateData,
                        error: candidateError,
                      } = await supabase
                        .from("candidate")
                        .select(
                          `
                            candidate_id,
                            name,
                            email,
                            phone,
                            education,
                            experience,
                            skills
                          `
                        )
                        .eq(
                          "candidate_id",
                          Number(
                            application.candidate_id
                          )
                        )
                        .maybeSingle();

                      if (candidateError) {
                        console.error(
                          "Candidate loading error:",
                          candidateError
                        );
                      } else if (
                        candidateData
                      ) {
                        candidate =
                          candidateData as Candidate;
                      }
                    }

                    // =======================================
                    // JOB
                    // =======================================

                    if (
                      application?.job_id
                    ) {
                      const {
                        data: jobData,
                        error: jobError,
                      } = await supabase
                        .from("job_posting")
                        .select("*")
                        .eq(
                          "job_id",
                          Number(
                            application.job_id
                          )
                        )
                        .maybeSingle();

                      if (jobError) {
                        console.error(
                          "Job loading error:",
                          jobError
                        );
                      } else if (jobData) {
                        job =
                          jobData as Job;
                      }
                    }

                    // =======================================
                    // AI SCREENING
                    // =======================================

                    const {
                      data: screeningData,
                      error: screeningError,
                    } = await supabase
                      .from(
                        "ai_resume_screening"
                      )
                      .select(
                        `
                          screening_id,
                          application_id,
                          extracted_skills,
                          ai_summary,
                          ai_score
                        `
                      )
                      .eq(
                        "application_id",
                        shortlistedRecord.application_id
                      )
                      .maybeSingle();

                    if (screeningError) {
                      console.error(
                        "AI screening loading error:",
                        screeningError
                      );
                    } else if (
                      screeningData
                    ) {
                      screening =
                        screeningData as AIScreening;
                    }
                  } catch (error) {
                    console.error(
                      "Related data loading error:",
                      error
                    );
                  }

                  return {
                    shortlisted:
                      shortlistedRecord,
                    application,
                    candidate,
                    screening,
                    job,
                  };
                }
              )
            );

          // -------------------------------------------------
          // KEEP ONLY SELECTED CANDIDATES
          // -------------------------------------------------

          const selectedRows =
            loadedRows.filter(
              (row) =>
                isSelectedCandidate(row)
            );

          setRows(selectedRows);
        } catch (error) {
          console.error(
            "Selected candidates loading error:",
            error
          );

          toast.error(
            "Unable to load selected candidates."
          );

          setRows([]);
        } finally {
          setLoading(false);
        }
      };

    void loadSelectedCandidates();
  }, [navigate]);

  // =====================================================
  // SEARCH FILTER
  // =====================================================

  const filteredRows = useMemo(() => {
    const searchValue =
      search.trim().toLowerCase();

    return rows.filter((row) => {
      const candidateName =
        row.candidate?.name?.toLowerCase() ??
        "";

      const candidateEmail =
        row.candidate?.email?.toLowerCase() ??
        "";

      const jobTitle =
        row.job?.job_title?.toLowerCase() ??
        "";

      return (
        !searchValue ||
        candidateName.includes(
          searchValue
        ) ||
        candidateEmail.includes(
          searchValue
        ) ||
        jobTitle.includes(
          searchValue
        )
      );
    });
  }, [rows, search]);

  // =====================================================
  // VIEW CANDIDATE
  // =====================================================

  const handleViewCandidate = (
    row: SelectedCandidateRow
  ): void => {
    if (
      !row.candidate?.candidate_id
    ) {
      toast.error(
        "Candidate details are not available."
      );

      return;
    }

    navigate(
      `/hr/candidates/${row.candidate.candidate_id}`
    );
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout =
    async (): Promise<void> => {
      const { error } =
        await supabase.auth.signOut();

      if (error) {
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

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">

          <Loader2
            size={42}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="mt-4 text-lg font-semibold">
            Loading selected candidates...
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Fetching selected candidates
          </p>

        </div>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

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
                "/hr/dashboard"
              )
            }
            className="flex items-center gap-3"
          >

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">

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
                HR Admin Portal
              </div>

            </div>

          </button>

          {/* LOGOUT */}

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition"
          >

            <LogOut size={16} />

            <span className="hidden sm:inline">
              Logout
            </span>

          </button>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* BACK */}

        <button
          type="button"
          onClick={() =>
            navigate(
              "/hr/dashboard"
            )
          }
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-7"
        >

          <ArrowLeft size={16} />

          Back to Dashboard

        </button>

        {/* =================================================
            TITLE
        ================================================= */}

        <section className="mb-8">

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">

            <CheckCircle2 size={14} />

            Recruitment Results

          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Selected Candidates
          </h1>

          <p className="text-slate-400 mt-2">
            View candidates who have been selected for a job.
          </p>

        </section>

        {/* =================================================
            SEARCH BAR
        ================================================= */}

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 mb-6">

          <div className="relative w-full">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search candidate, email or job..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />

          </div>

        </div>

        {/* =================================================
            EMPTY STATE
        ================================================= */}

        {rows.length === 0 ? (

          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-12 text-center">

            <CheckCircle2
              size={32}
              className="text-emerald-500 mx-auto"
            />

            <h2 className="text-xl font-semibold text-white mt-5">
              No selected candidates
            </h2>

            <p className="text-slate-500 mt-2">
              Candidates selected during the recruitment process will appear here.
            </p>

          </div>

        ) : filteredRows.length === 0 ? (

          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-10 text-center">

            <AlertCircle
              size={30}
              className="text-slate-500 mx-auto"
            />

            <h2 className="text-lg font-semibold text-white mt-4">
              No matching candidates
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Try changing your search.
            </p>

          </div>

        ) : (

          /* =================================================
             SELECTED CANDIDATES TABLE
          ================================================= */

          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl overflow-hidden">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[850px]">

                {/* TABLE HEADER */}

                <thead className="bg-slate-900/70 border-b border-slate-800">

                  <tr>

                    <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Candidate
                    </th>

                    <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Job
                    </th>

                    <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      AI Score
                    </th>

                    <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Selected Date
                    </th>

                    <th className="text-right px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action
                    </th>

                  </tr>

                </thead>

                {/* TABLE BODY */}

                <tbody className="divide-y divide-slate-800">

                  {filteredRows.map(
                    (row) => (

                      <tr
                        key={
                          row.shortlisted
                            .shortlisted_id
                        }
                        className="hover:bg-slate-900/40 transition"
                      >

                        {/* CANDIDATE */}

                        <td className="px-6 py-5">

                          <div className="flex items-center gap-3">

                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">

                              <Users
                                size={18}
                                className="text-blue-400"
                              />

                            </div>

                            <div>

                              <p className="font-semibold text-white">
                                {row.candidate?.name ??
                                  "Unknown Candidate"}
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                {row.candidate?.email ??
                                  "Email unavailable"}
                              </p>

                            </div>

                          </div>

                        </td>

                        {/* JOB */}

                        <td className="px-6 py-5">

                          <div className="flex items-center gap-2">

                            <Briefcase
                              size={16}
                              className="text-slate-500"
                            />

                            <span className="text-sm text-slate-300">
                              {row.job?.job_title ??
                                "Job unavailable"}
                            </span>

                          </div>

                        </td>

                        {/* AI SCORE */}

                        <td className="px-6 py-5">

                          {row.screening ? (

                            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold">

                              {Math.round(
                                Number(
                                  row.screening
                                    .ai_score
                                )
                              )}

                            </span>

                          ) : (

                            <span className="text-slate-600">
                              —
                            </span>

                          )}

                        </td>

                        {/* SELECTED DATE */}

                        <td className="px-6 py-5 text-sm text-slate-400">

                          {row.shortlisted
                            .shortlisted_date
                            ? new Date(
                                row.shortlisted
                                  .shortlisted_date
                              ).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : "—"}

                        </td>

                        {/* ACTION */}

                        <td className="px-6 py-5 text-right">

                          <button
                            type="button"
                            onClick={() =>
                              handleViewCandidate(
                                row
                              )
                            }
                            disabled={
                              !row.candidate
                                ?.candidate_id
                            }
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold transition"
                          >

                            <Eye size={16} />

                            View

                          </button>

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

            {/* RESULT COUNT */}

            <div className="border-t border-slate-800 px-6 py-4">

              <p className="text-xs text-slate-500">

                Showing{" "}

                <span className="font-medium text-slate-300">
                  {filteredRows.length}
                </span>

                {" "}selected candidate
                {filteredRows.length !== 1
                  ? "s"
                  : ""}

              </p>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}