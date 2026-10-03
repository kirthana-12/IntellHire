import {
  useEffect,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  CheckCircle,
  FileText,
  User,
  Briefcase,
  Calendar,
  Star,
  Loader2,
  AlertCircle,
  Search,
  Brain,
} from "lucide-react";

import toast from "react-hot-toast";

import { supabase } from "../../lib/supabase";

// =========================================================
// INTERVIEW TYPE
// =========================================================

interface InterviewRecord {
  interview_id: number;
  shortlisted_id: number;
}

// =========================================================
// SHORTLISTED CANDIDATE TYPE
// =========================================================

interface ShortlistedCandidate {
  shortlisted_id: number;
  application_id: number;
  screening_id: number;

  shortlisted_date: string;

  // AI shortlist status
  shortlist_status: string;

  // Current recruitment status
  application_status: string;

  candidate_id: number;
  candidate_name: string;
  candidate_email: string;

  job_id: number;
  job_title: string;

  resume_id: number;
  file_name: string;
  file_path: string;

  extracted_skills: string;
  ai_summary: string;
  ai_score: number;
}

// =========================================================
// APPLICATION STATUSES
// =========================================================

const APPLICATION_STATUSES = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

// =========================================================
// COMPONENT
// =========================================================

export default function HRShortlistedCandidates() {
  const navigate = useNavigate();

  // =======================================================
  // STATE
  // =======================================================

  const [candidates, setCandidates] =
    useState<ShortlistedCandidate[]>([]);

  const [filteredCandidates, setFilteredCandidates] =
    useState<ShortlistedCandidate[]>([]);

  const [searchTerm, setSearchTerm] =
    useState<string>("");

  const [loading, setLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string>("");

  const [
    updatingApplicationId,
    setUpdatingApplicationId,
  ] = useState<number | null>(null);

  const [interviewMap, setInterviewMap] =
    useState<Record<number, number>>({});

  // =======================================================
  // LOAD SHORTLISTED CANDIDATES
  // =======================================================

  useEffect(() => {
    const loadShortlistedCandidates =
      async (): Promise<void> => {
        try {
          setLoading(true);
          setError("");

          // =================================================
          // CHECK HR LOGIN
          // =================================================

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

          // =================================================
          // LOAD SHORTLISTED CANDIDATES
          // =================================================

          const {
            data,
            error: queryError,
          } = await supabase
            .from("shortlisted")
            .select(`
              shortlisted_id,
              application_id,
              screening_id,
              shortlisted_date,
              status,
              application!inner (
                application_id,
                candidate_id,
                job_id,
                resume_id,
                applied_date,
                status,
                candidate!inner (
                  candidate_id,
                  name,
                  email
                ),
                job_posting!inner (
                  job_id,
                  job_title
                ),
                resume!inner (
                  resume_id,
                  file_name,
                  file_path
                )
              ),
              ai_resume_screening!inner (
                screening_id,
                extracted_skills,
                ai_summary,
                ai_score
              )
            `)
            .order(
              "shortlisted_id",
              {
                ascending: false,
              }
            );

          if (queryError) {
            console.error(
              "Shortlisted candidates error:",
              queryError
            );

            setError(
              queryError.message ||
                "Unable to load shortlisted candidates."
            );

            return;
          }

          // =================================================
          // NO DATA
          // =================================================

          if (!data || data.length === 0) {
            setCandidates([]);
            setFilteredCandidates([]);
            setInterviewMap({});
            return;
          }

          // =================================================
          // FORMAT CANDIDATES
          // =================================================

          const formattedData: ShortlistedCandidate[] =
            data.map((item: any) => {
              const application =
                item.application;

              const screening =
                item.ai_resume_screening;

              return {
                shortlisted_id:
                  Number(
                    item.shortlisted_id
                  ),

                application_id:
                  Number(
                    item.application_id
                  ),

                screening_id:
                  Number(
                    item.screening_id
                  ),

                shortlisted_date:
                  item.shortlisted_date ?? "",

                shortlist_status:
                  item.status ??
                  "Shortlisted",

                // IMPORTANT:
                // Recruitment progress comes from
                // application.status
                application_status:
                  application?.status ??
                  "Applied",

                candidate_id:
                  Number(
                    application?.candidate_id ?? 0
                  ),

                candidate_name:
                  application?.candidate?.name ??
                  "Unknown Candidate",

                candidate_email:
                  application?.candidate?.email ??
                  "",

                job_id:
                  Number(
                    application?.job_id ?? 0
                  ),

                job_title:
                  application?.job_posting?.job_title ??
                  "Unknown Job",

                resume_id:
                  Number(
                    application?.resume_id ?? 0
                  ),

                file_name:
                  application?.resume?.file_name ??
                  "Resume unavailable",

                file_path:
                  application?.resume?.file_path ??
                  "",

                extracted_skills:
                  screening?.extracted_skills ??
                  "",

                ai_summary:
                  screening?.ai_summary ??
                  "",

                ai_score:
                  Number(
                    screening?.ai_score ?? 0
                  ),
              };
            });

          setCandidates(formattedData);
          setFilteredCandidates(formattedData);

          // =================================================
          // LOAD EXISTING INTERVIEWS
          // =================================================

          const {
            data: interviewData,
            error: interviewError,
          } = await supabase
            .from("interview")
            .select(
              "interview_id, shortlisted_id"
            )
            .order(
              "interview_id",
              {
                ascending: false,
              }
            );

          if (interviewError) {
            console.error(
              "Interview loading error:",
              interviewError
            );

            setInterviewMap({});
          } else {
            const map: Record<
              number,
              number
            > = {};

            (
              interviewData ?? []
            ).forEach(
              (
                interview: InterviewRecord
              ) => {
                if (
                  !map[
                    Number(
                      interview.shortlisted_id
                    )
                  ]
                ) {
                  map[
                    Number(
                      interview.shortlisted_id
                    )
                  ] =
                    Number(
                      interview.interview_id
                    );
                }
              }
            );

            setInterviewMap(map);
          }
        } catch (err) {
          console.error(
            "Shortlisted loading error:",
            err
          );

          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        } finally {
          setLoading(false);
        }
      };

    void loadShortlistedCandidates();
  }, [navigate]);

  // =======================================================
  // SEARCH
  // =======================================================

  useEffect(() => {
    const search =
      searchTerm
        .trim()
        .toLowerCase();

    if (!search) {
      setFilteredCandidates(
        candidates
      );

      return;
    }

    const filtered =
      candidates.filter(
        (candidate) =>
          candidate.candidate_name
            .toLowerCase()
            .includes(search) ||

          candidate.candidate_email
            .toLowerCase()
            .includes(search) ||

          candidate.job_title
            .toLowerCase()
            .includes(search) ||

          candidate.file_name
            .toLowerCase()
            .includes(search) ||

          candidate.extracted_skills
            .toLowerCase()
            .includes(search) ||

          candidate.ai_summary
            .toLowerCase()
            .includes(search) ||

          candidate.application_status
            .toLowerCase()
            .includes(search) ||

          candidate.shortlist_status
            .toLowerCase()
            .includes(search)
      );

    setFilteredCandidates(
      filtered
    );
  }, [
    searchTerm,
    candidates,
  ]);

  // =======================================================
  // UPDATE APPLICATION STATUS
  // =======================================================

  const handleApplicationStatusChange =
    async (
      applicationId: number,
      newStatus: string
    ): Promise<void> => {
      try {
        setUpdatingApplicationId(
          applicationId
        );

        setError("");

        // =================================================
        // UPDATE APPLICATION TABLE
        // =================================================

        const {
          data: updatedApplication,
          error: updateError,
        } = await supabase
          .from("application")
          .update({
            status: newStatus,
          })
          .eq(
            "application_id",
            applicationId
          )
          .select(
            "application_id,status"
          )
          .maybeSingle();

        if (updateError) {
          console.error(
            "Application status update error:",
            updateError
          );

          setError(
            updateError.message ||
              "Unable to update application status."
          );

          toast.error(
            "Unable to update application status."
          );

          return;
        }

        // =================================================
        // CHECK THAT SUPABASE REALLY UPDATED THE ROW
        // =================================================

        if (!updatedApplication) {
          setError(
            "The application status was not updated. Please check your Supabase RLS policy."
          );

          toast.error(
            "Status was not saved."
          );

          return;
        }

        // =================================================
        // USE THE STATUS RETURNED FROM DATABASE
        // =================================================

        const savedStatus =
          String(
            updatedApplication.status ??
              newStatus
          );

        // =================================================
        // UPDATE UI IMMEDIATELY
        // =================================================

        setCandidates(
          (currentCandidates) =>
            currentCandidates.map(
              (candidate) =>
                candidate.application_id ===
                applicationId
                  ? {
                      ...candidate,
                      application_status:
                        savedStatus,
                    }
                  : candidate
            )
        );

        toast.success(
          `Application status updated to ${savedStatus}.`
        );
      } catch (err) {
        console.error(
          "Application status error:",
          err
        );

        const message =
          err instanceof Error
            ? err.message
            : "Unable to update application status.";

        setError(message);

        toast.error(message);
      } finally {
        setUpdatingApplicationId(
          null
        );
      }
    };

  // =======================================================
  // VIEW RESUME
  // =======================================================

  const handleViewResume = async (
    candidate: ShortlistedCandidate
  ): Promise<void> => {
    try {
      if (!candidate.file_path) {
        toast.error(
          "Resume file path was not found."
        );

        return;
      }

      const pdfPath =
        candidate.file_path.replace(
          /\.txt$/i,
          ".pdf"
        );

      const {
        data,
        error,
      } = await supabase.storage
        .from("resumes")
        .createSignedUrl(
          pdfPath,
          300
        );

      if (
        error ||
        !data?.signedUrl
      ) {
        console.error(
          "Resume URL error:",
          error
        );

        toast.error(
          "Unable to open resume."
        );

        return;
      }

      window.open(
        data.signedUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err) {
      console.error(
        "View resume error:",
        err
      );

      toast.error(
        "Unable to open resume."
      );
    }
  };

  // =======================================================
  // VIEW CANDIDATE
  // =======================================================

  const handleViewCandidate = (
    candidateId: number
  ): void => {
    navigate(
      `/hr/candidates/${candidateId}`
    );
  };

  // =======================================================
  // GENERATE INTERVIEW QUESTIONS
  // =======================================================

  const handleGenerateQuestions = (
    shortlistedId: number
  ): void => {
    navigate(
      `/hr/shortlisted/${shortlistedId}/generate-questions`
    );
  };

  // =======================================================
  // SCHEDULE / RESCHEDULE
  // =======================================================

  const handleInterviewAction = (
    candidate: ShortlistedCandidate
  ): void => {
    const existingInterviewId =
      interviewMap[
        candidate.shortlisted_id
      ];

    if (existingInterviewId) {
      navigate(
        `/hr/interviews/${existingInterviewId}/edit`
      );

      return;
    }

    navigate(
      `/hr/interviews/create/${candidate.shortlisted_id}`
    );
  };

  // =======================================================
  // STATUS BADGE CLASS
  // =======================================================

  const getStatusClass = (
    status: string
  ): string => {
    const normalized =
      status
        .trim()
        .toLowerCase();

    if (normalized === "selected") {
      return "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
    }

    if (normalized === "rejected") {
      return "bg-red-500/10 border-red-500/20 text-red-400";
    }

    if (
      normalized ===
      "interview scheduled"
    ) {
      return "bg-purple-500/10 border-purple-500/20 text-purple-400";
    }

    if (
      normalized ===
      "under review"
    ) {
      return "bg-yellow-500/10 border-yellow-500/20 text-yellow-400";
    }

    if (
      normalized === "shortlisted"
    ) {
      return "bg-blue-500/10 border-blue-500/20 text-blue-400";
    }

    return "bg-slate-500/10 border-slate-500/20 text-slate-400";
  };

  // =======================================================
  // LOADING
  // =======================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={42}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="mt-4 text-slate-400">
            Loading shortlisted candidates...
          </p>
        </div>
      </div>
    );
  }

  // =======================================================
  // PAGE
  // =======================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* HEADER */}

      <header className="border-b border-slate-800 bg-[#0f172a]">
        <div className="max-w-7xl mx-auto px-6 py-5">

          <button
            type="button"
            onClick={() =>
              navigate("/hr/dashboard")
            }
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />

            <span className="text-sm font-medium">
              Back to Dashboard
            </span>
          </button>

        </div>
      </header>

      {/* MAIN */}

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* TITLE */}

        <div className="mb-8">

          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">

              <CheckCircle
                size={25}
                className="text-blue-400"
              />

            </div>

            <div>

              <h1 className="text-3xl font-bold">
                Shortlisted Candidates
              </h1>

              <p className="text-slate-400 mt-1">
                Candidates selected by the AI resume
                screening process.
              </p>

            </div>

          </div>

        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">

            <AlertCircle
              size={20}
              className="text-red-400 shrink-0"
            />

            <p className="text-red-400 text-sm">
              {error}
            </p>

          </div>
        )}

        {/* SEARCH */}

        <section className="bg-[#111827] border border-slate-800 rounded-2xl p-4 mb-6">

          <div className="relative">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value
                )
              }
              placeholder="Search shortlisted candidates by name, email, skills, job..."
              className="w-full bg-[#020617] border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
            />

          </div>

        </section>

        {/* EMPTY */}

        {!error &&
          candidates.length === 0 && (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">

              <CheckCircle
                size={50}
                className="mx-auto text-slate-600 mb-4"
              />

              <h2 className="text-xl font-semibold">
                No shortlisted candidates
              </h2>

              <p className="text-slate-400 mt-2">
                Candidates will appear here after
                successful AI screening.
              </p>

            </div>
          )}

        {/* SEARCH NO RESULTS */}

        {!error &&
          candidates.length > 0 &&
          filteredCandidates.length === 0 && (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">

              <Search
                size={50}
                className="mx-auto text-slate-600 mb-4"
              />

              <h2 className="text-xl font-semibold">
                No shortlisted candidates found
              </h2>

              <p className="text-slate-400 mt-2">
                Try a different search term.
              </p>

            </div>
          )}

        {/* CANDIDATE CARDS */}

        <div className="grid gap-6">

          {filteredCandidates.map(
            (candidate) => {

              const existingInterviewId =
                interviewMap[
                  candidate.shortlisted_id
                ];

              const hasInterview =
                Boolean(
                  existingInterviewId
                );

              return (
                <div
                  key={
                    candidate.shortlisted_id
                  }
                  className="bg-[#111827] border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition"
                >

                  {/* TOP */}

                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">

                    <div className="flex items-start gap-4">

                      <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">

                        <User
                          size={24}
                          className="text-blue-400"
                        />

                      </div>

                      <div>

                        <h2 className="text-xl font-semibold">
                          {
                            candidate.candidate_name
                          }
                        </h2>

                        <p className="text-sm text-slate-400 mt-1">
                          {
                            candidate.candidate_email
                          }
                        </p>

                      </div>

                    </div>

                    {/* AI SCORE */}

                    <div className="flex items-center gap-3">

                      <div className="p-2 rounded-lg bg-amber-500/10">

                        <Star
                          size={20}
                          className="text-amber-400"
                        />

                      </div>

                      <div>

                        <p className="text-xs text-slate-500">
                          AI SCORE
                        </p>

                        <p className="text-xl font-bold text-amber-400">
                          {candidate.ai_score.toFixed(
                            2
                          )}
                        </p>

                      </div>

                    </div>

                  </div>

                  {/* DETAILS */}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

                    {/* JOB */}

                    <div className="bg-[#0f172a] rounded-xl p-4">

                      <div className="flex items-center gap-2 text-slate-500 text-xs">

                        <Briefcase size={15} />

                        JOB

                      </div>

                      <p className="text-sm font-medium mt-2">
                        {candidate.job_title}
                      </p>

                    </div>

                    {/* RESUME */}

                    <div className="bg-[#0f172a] rounded-xl p-4">

                      <div className="flex items-center gap-2 text-slate-500 text-xs">

                        <FileText size={15} />

                        RESUME

                      </div>

                      <p className="text-sm font-medium mt-2 truncate">
                        {candidate.file_name}
                      </p>

                    </div>

                    {/* DATE */}

                    <div className="bg-[#0f172a] rounded-xl p-4">

                      <div className="flex items-center gap-2 text-slate-500 text-xs">

                        <Calendar size={15} />

                        SHORTLISTED

                      </div>

                      <p className="text-sm font-medium mt-2">
                        {
                          candidate.shortlisted_date
                        }
                      </p>

                    </div>

                    {/* SHORTLIST STATUS */}

                    <div className="bg-[#0f172a] rounded-xl p-4">

                      <div className="text-slate-500 text-xs">
                        SHORTLIST STATUS
                      </div>

                      <p className="text-sm font-semibold text-blue-400 mt-2">
                        {
                          candidate.shortlist_status
                        }
                      </p>

                    </div>

                  </div>

                  {/* APPLICATION STATUS */}

                  <div className="mt-5 bg-[#0f172a] rounded-xl p-4">

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                      <div>

                        <p className="text-xs text-slate-500">
                          APPLICATION STATUS
                        </p>

                        <p className="text-xs text-slate-500 mt-1">
                          Update the recruitment progress for this application.
                        </p>

                      </div>

                      <div className="flex items-center gap-3">

                        {updatingApplicationId ===
                          candidate.application_id && (
                          <Loader2
                            size={18}
                            className="animate-spin text-blue-400"
                          />
                        )}

                        <select
                          value={
                            candidate.application_status
                          }
                          disabled={
                            updatingApplicationId ===
                            candidate.application_id
                          }
                          onChange={(event) =>
                            void handleApplicationStatusChange(
                              candidate.application_id,
                              event.target.value
                            )
                          }
                          className={`bg-[#020617] border border-slate-700 rounded-lg px-4 py-2.5 text-sm font-medium outline-none focus:border-blue-500 transition disabled:opacity-60 ${getStatusClass(
                            candidate.application_status
                          )}`}
                        >

                          {APPLICATION_STATUSES.map(
                            (status) => (
                              <option
                                key={status}
                                value={status}
                                className="bg-[#020617] text-white"
                              >
                                {status}
                              </option>
                            )
                          )}

                        </select>

                      </div>

                    </div>

                  </div>

                  {/* SKILLS */}

                  <div className="mt-5">

                    <p className="text-xs text-slate-500 mb-2">
                      EXTRACTED SKILLS
                    </p>

                    <div className="flex flex-wrap gap-2">

                      {candidate.extracted_skills
                        .split(",")
                        .map(
                          (
                            skill,
                            index
                          ) => (
                            <span
                              key={index}
                              className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs"
                            >
                              {skill.trim()}
                            </span>
                          )
                        )}

                    </div>

                  </div>

                  {/* AI SUMMARY */}

                  <div className="mt-5">

                    <p className="text-xs text-slate-500 mb-2">
                      AI SUMMARY
                    </p>

                    <div className="bg-[#0f172a] rounded-xl p-4">

                      <p className="text-sm text-slate-300 leading-6">
                        {
                          candidate.ai_summary
                        }
                      </p>

                    </div>

                  </div>

                  {/* INTERVIEW STATUS */}

                  <div className="mt-5 bg-[#0f172a] rounded-xl p-4">

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                      <div>

                        <p className="text-xs text-slate-500">
                          INTERVIEW
                        </p>

                        <p className="text-xs text-slate-500 mt-1">
                          {hasInterview
                            ? `Interview #${existingInterviewId} is already scheduled.`
                            : "No interview has been scheduled yet."}
                        </p>

                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleInterviewAction(
                            candidate
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-2.5 rounded-xl font-semibold transition"
                      >

                        <Calendar
                          size={18}
                        />

                        {hasInterview
                          ? "Reschedule"
                          : "Schedule Interview"}

                      </button>

                    </div>

                  </div>

                  {/* ACTIONS */}

                  <div className="flex flex-col sm:flex-row gap-3 mt-6">

                    <button
                      type="button"
                      onClick={() =>
                        void handleViewResume(
                          candidate
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
                    >
                      <FileText
                        size={18}
                      />

                      View Resume
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleViewCandidate(
                          candidate.candidate_id
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-2 border border-slate-700 hover:bg-slate-800 px-5 py-3 rounded-xl font-semibold transition"
                    >
                      <User
                        size={18}
                      />

                      View Candidate
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleGenerateQuestions(
                          candidate.shortlisted_id
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
                    >
                      <Brain
                        size={18}
                      />

                      Generate Questions
                    </button>

                  </div>

                </div>
              );
            }
          )}

        </div>

      </main>

    </div>
  );
}