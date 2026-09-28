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
  shortlist_status: string;

  // Application status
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
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // Tracks which application is currently being updated
  const [
    updatingApplicationId,
    setUpdatingApplicationId,
  ] = useState<number | null>(null);

  // =======================================================
  // INTERVIEW MAP
  //
  // shortlisted_id -> interview_id
  //
  // Example:
  //
  // {
  //   9: 7
  // }
  //
  // means shortlisted candidate #9 already
  // has interview #7.
  // =======================================================

  const [interviewMap, setInterviewMap] =
    useState<Record<number, number>>({});

  // =======================================================
  // LOAD SHORTLISTED CANDIDATES
  // =======================================================

  useEffect(() => {
    const loadShortlistedCandidates =
      async () => {
        try {
          setLoading(true);
          setError("");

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
                candidate_id,
                job_id,
                resume_id,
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

          if (!data) {
            setCandidates([]);
            setFilteredCandidates([]);
            setInterviewMap({});
            return;
          }

          // =================================================
          // FORMAT CANDIDATES
          // =================================================

          const formattedData: ShortlistedCandidate[] =
            data.map((item: any) => ({
              shortlisted_id: Number(
                item.shortlisted_id
              ),

              application_id: Number(
                item.application_id
              ),

              screening_id: Number(
                item.screening_id
              ),

              shortlisted_date:
                item.shortlisted_date,

              shortlist_status:
                item.status,

              application_status:
                item.application?.status ||
                "Applied",

              candidate_id: Number(
                item.application.candidate_id
              ),

              candidate_name:
                item.application.candidate.name,

              candidate_email:
                item.application.candidate.email,

              job_id: Number(
                item.application.job_id
              ),

              job_title:
                item.application.job_posting.job_title,

              resume_id: Number(
                item.application.resume_id
              ),

              file_name:
                item.application.resume.file_name,

              file_path:
                item.application.resume.file_path,

              extracted_skills:
                item.ai_resume_screening
                  .extracted_skills,

              ai_summary:
                item.ai_resume_screening
                  .ai_summary,

              ai_score: Number(
                item.ai_resume_screening.ai_score
              ),
            }));

          setCandidates(formattedData);
          setFilteredCandidates(formattedData);

          // =================================================
          // LOAD EXISTING INTERVIEWS
          //
          // Existing interview:
          //     Show RESCHEDULE
          //
          // No interview:
          //     Show SCHEDULE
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

            // Do not block the shortlisted page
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
                // Only keep the latest interview
                // for each shortlisted candidate.

                if (
                  !map[
                    interview.shortlisted_id
                  ]
                ) {
                  map[
                    interview.shortlisted_id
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
  }, []);

  // =======================================================
  // SEARCH
  // =======================================================

  useEffect(() => {
    const search = searchTerm
      .trim()
      .toLowerCase();

    if (!search) {
      setFilteredCandidates(candidates);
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

    setFilteredCandidates(filtered);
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
    ) => {
      try {
        setUpdatingApplicationId(
          applicationId
        );

        setError("");

        const {
          error: updateError,
        } = await supabase
          .from("application")
          .update({
            status: newStatus,
          })
          .eq(
            "application_id",
            applicationId
          );

        if (updateError) {
          console.error(
            "Application status update error:",
            updateError
          );

          setError(
            updateError.message ||
              "Unable to update application status."
          );

          return;
        }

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
                        newStatus,
                    }
                  : candidate
            )
        );
      } catch (err) {
        console.error(
          "Application status error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to update application status."
        );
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
  ) => {
    try {
      if (!candidate.file_path) {
        alert(
          "Resume file path was not found."
        );

        return;
      }

      // file_path points to TXT.
      // Original PDF uses the same path/name
      // with .pdf instead of .txt.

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

        alert(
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

      alert(
        "Unable to open resume."
      );
    }
  };

  // =======================================================
  // VIEW CANDIDATE
  // =======================================================

  const handleViewCandidate = (
    candidateId: number
  ) => {
    navigate(
      `/hr/candidates/${candidateId}`
    );
  };

  // =======================================================
  // GENERATE INTERVIEW QUESTIONS
  // =======================================================

  const handleGenerateQuestions = (
    shortlistedId: number
  ) => {
    navigate(
      `/hr/shortlisted/${shortlistedId}/generate-questions`
    );
  };

  // =======================================================
  // SCHEDULE / RESCHEDULE
  // =======================================================

  const handleInterviewAction = (
    candidate: ShortlistedCandidate
  ) => {
    const existingInterviewId =
      interviewMap[
        candidate.shortlisted_id
      ];

    // =================================================
    // EXISTING INTERVIEW
    // → RESCHEDULE
    // → EDIT EXISTING INTERVIEW
    // =================================================

    if (existingInterviewId) {
      navigate(
        `/hr/interviews/${existingInterviewId}/edit`
      );

      return;
    }

    // =================================================
    // NO INTERVIEW
    // → FIRST SCHEDULE
    // =================================================

    navigate(
      `/hr/interviews/create/${candidate.shortlisted_id}`
    );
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

      {/* ===================================================
          HEADER
      =================================================== */}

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

      {/* ===================================================
          MAIN
      =================================================== */}

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* =================================================
            TITLE
        ================================================= */}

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

        {/* =================================================
            ERROR
        ================================================= */}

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

        {/* =================================================
            SEARCH
        ================================================= */}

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

        {/* =================================================
            EMPTY
        ================================================= */}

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

        {/* =================================================
            SEARCH NO RESULTS
        ================================================= */}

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

        {/* =================================================
            CANDIDATE CARDS
        ================================================= */}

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

                  {/* ========================================
                      TOP
                  ======================================== */}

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

                    {/* ======================================
                        AI SCORE
                    ====================================== */}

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

                  {/* ========================================
                      DETAILS
                  ======================================== */}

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

                      <p className="text-sm font-semibold text-emerald-400 mt-2">
                        {
                          candidate.shortlist_status
                        }
                      </p>

                    </div>

                  </div>

                  {/* ========================================
                      APPLICATION STATUS
                  ======================================== */}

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
                          className="bg-[#020617] border border-slate-700 text-slate-200 rounded-lg px-4 py-2.5 text-sm font-medium outline-none focus:border-blue-500 transition disabled:opacity-60"
                        >

                          {APPLICATION_STATUSES.map(
                            (status) => (

                              <option
                                key={status}
                                value={status}
                                className="bg-[#020617]"
                              >
                                {status}
                              </option>

                            )
                          )}

                        </select>

                      </div>

                    </div>

                  </div>

                  {/* ========================================
                      SKILLS
                  ======================================== */}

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

                  {/* ========================================
                      AI SUMMARY
                  ======================================== */}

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

                  {/* ========================================
                      INTERVIEW STATUS
                  ======================================== */}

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

                      {/* SCHEDULE / RESCHEDULE */}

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

                  {/* ========================================
                      ACTIONS
                  ======================================== */}

                  <div className="flex flex-col sm:flex-row gap-3 mt-6">

                    {/* VIEW RESUME */}

                    <button
                      type="button"
                      onClick={() =>
                        handleViewResume(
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

                    {/* VIEW CANDIDATE */}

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

                    {/* GENERATE QUESTIONS */}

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