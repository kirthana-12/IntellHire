import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Users,
  Eye,
  Loader2,
  CheckCircle2,
  Briefcase,
  CalendarDays,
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
  candidate: Candidate | null;
  screening: AIScreening | null;
  job: Job | null;
}

// =====================================================
// COMPONENT
// =====================================================

export default function SelectedCandidates() {
  const navigate = useNavigate();

  const [rows, setRows] = useState<SelectedCandidateRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] =
    useState<string>("All");

  // =====================================================
  // LOAD SELECTED CANDIDATES
  // =====================================================

  useEffect(() => {
    const loadSelectedCandidates = async (): Promise<void> => {
      try {
        setLoading(true);

        // -------------------------------------------------
        // CHECK LOGIN
        // -------------------------------------------------

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          toast.error("Please login as HR.");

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
          .select("*")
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
                shortlistedRecord: Shortlisted
              ): Promise<SelectedCandidateRow> => {
                let candidate: Candidate | null = null;
                let screening: AIScreening | null = null;
                let job: Job | null = null;

                try {
                  // =======================================
                  // APPLICATION
                  // =======================================

                  const {
                    data: applicationData,
                    error: applicationError,
                  } = await supabase
                    .from("application")
                    .select("*")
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
                  }

                  const application =
                    applicationData as Application | null;

                  // =======================================
                  // CANDIDATE
                  // =======================================

                  if (application?.candidate_id) {
                    const {
                      data: candidateData,
                      error: candidateError,
                    } = await supabase
                      .from("candidate")
                      .select(
                        "candidate_id,name,email,phone,education,experience,skills"
                      )
                      .eq(
                        "candidate_id",
                        Number(application.candidate_id)
                      )
                      .maybeSingle();

                    if (candidateError) {
                      console.error(
                        "Candidate loading error:",
                        candidateError
                      );
                    } else if (candidateData) {
                      candidate =
                        candidateData as Candidate;
                    }
                  }

                  // =======================================
                  // JOB
                  // =======================================

                  if (application?.job_id) {
                    const {
                      data: jobData,
                      error: jobError,
                    } = await supabase
                      .from("job_posting")
                      .select("*")
                      .eq(
                        "job_id",
                        Number(application.job_id)
                      )
                      .maybeSingle();

                    if (jobError) {
                      console.error(
                        "Job loading error:",
                        jobError
                      );
                    } else if (jobData) {
                      job = jobData as Job;
                    }
                  }

                  // =======================================
                  // AI SCREENING
                  // =======================================

                  const {
                    data: screeningData,
                    error: screeningError,
                  } = await supabase
                    .from("ai_resume_screening")
                    .select("*")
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
                  } else if (screeningData) {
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
                  shortlisted: shortlistedRecord,
                  candidate,
                  screening,
                  job,
                };
              }
            )
          );

        setRows(loadedRows);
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
  // FILTER
  // =====================================================

  const filteredRows = useMemo(() => {
    const searchValue =
      search.trim().toLowerCase();

    return rows.filter((row) => {
      const candidateName =
        row.candidate?.name?.toLowerCase() ?? "";

      const candidateEmail =
        row.candidate?.email?.toLowerCase() ?? "";

      const jobTitle =
        row.job?.job_title?.toLowerCase() ?? "";

      const status =
        row.shortlisted.status ?? "";

      const matchesSearch =
        !searchValue ||
        candidateName.includes(searchValue) ||
        candidateEmail.includes(searchValue) ||
        jobTitle.includes(searchValue);

      const matchesStatus =
        statusFilter === "All" ||
        status.toLowerCase() ===
          statusFilter.toLowerCase();

      return (
        matchesSearch &&
        matchesStatus
      );
    });
  }, [rows, search, statusFilter]);

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = async (): Promise<void> => {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      toast.error("Unable to logout.");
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
            Fetching shortlisted candidates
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

          <button
            type="button"
            onClick={() =>
              navigate("/hr/dashboard")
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
            navigate("/hr/dashboard")
          }
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-7"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* TITLE */}

        <section className="mb-8">

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">
            <CheckCircle2 size={14} />
            Selected Candidates
          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Selected Candidates
          </h1>

          <p className="text-slate-400 mt-2">
            Review candidates shortlisted through AI
            resume screening.
          </p>

        </section>

        {/* SUMMARY */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

          {/* TOTAL */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Total Selected
                </p>

                <p className="text-3xl font-bold text-white mt-2">
                  {rows.length}
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Users
                  size={22}
                  className="text-blue-400"
                />
              </div>

            </div>
          </div>

          {/* SHORTLISTED */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Shortlisted
                </p>

                <p className="text-3xl font-bold text-emerald-400 mt-2">
                  {
                    rows.filter(
                      (row) =>
                        row.shortlisted.status
                          .toLowerCase() ===
                        "shortlisted"
                    ).length
                  }
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2
                  size={22}
                  className="text-emerald-400"
                />
              </div>

            </div>
          </div>

          {/* NEXT STAGE */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-slate-500">
                  Next Stage
                </p>

                <p className="text-lg font-bold text-white mt-3">
                  Interview
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <CalendarDays
                  size={22}
                  className="text-purple-400"
                />
              </div>

            </div>
          </div>

        </div>

        {/* FILTER BAR */}

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 mb-6">

          <div className="flex flex-col md:flex-row gap-4">

            {/* SEARCH */}

            <div className="relative flex-1">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search candidate, email or job..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />

            </div>

            {/* STATUS */}

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="All">
                All Status
              </option>

              <option value="Shortlisted">
                Shortlisted
              </option>

              <option value="Selected">
                Selected
              </option>

              <option value="Rejected">
                Rejected
              </option>
            </select>

          </div>
        </div>

        {/* =================================================
            EMPTY / RESULTS
        ================================================= */}

        {rows.length === 0 ? (

          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-12 text-center">

            <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto">

              <Users
                size={28}
                className="text-slate-500"
              />

            </div>

            <h2 className="text-xl font-semibold text-white mt-5">
              No selected candidates
            </h2>

            <p className="text-slate-500 mt-2">
              Candidates selected through AI resume
              screening will appear here.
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
              Try changing your search or status filter.
            </p>

          </div>

        ) : (

          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl overflow-hidden">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px]">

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
                      Shortlisted Date
                    </th>

                    <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    <th className="text-right px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-800">

                  {filteredRows.map(
                    (row: SelectedCandidateRow) => (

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
                                {
                                  row.candidate
                                    ?.name ??
                                  "Unknown Candidate"
                                }
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                {
                                  row.candidate
                                    ?.email ??
                                  "Email unavailable"
                                }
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
                              {
                                row.job
                                  ?.job_title ??
                                "Job unavailable"
                              }
                            </span>

                          </div>

                        </td>

                        {/* AI SCORE */}

                        <td className="px-6 py-5">

                          {row.screening ? (

                            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold">
                              {
                                row.screening
                                  .ai_score
                              }
                            </span>

                          ) : (

                            <span className="text-slate-600">
                              —
                            </span>

                          )}

                        </td>

                        {/* DATE */}

                        <td className="px-6 py-5 text-sm text-slate-400">
                          {
                            row.shortlisted
                              .shortlisted_date
                          }
                        </td>

                        {/* STATUS */}

                        <td className="px-6 py-5">

                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">

                            <CheckCircle2
                              size={13}
                            />

                            {
                              row.shortlisted
                                .status
                            }

                          </span>

                        </td>

                        {/* ACTION */}

                        <td className="px-6 py-5 text-right">

                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/hr/selected-candidates/${row.shortlisted.shortlisted_id}`
                              )
                            }
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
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

          </div>

        )}

      </main>
    </div>
  );
}