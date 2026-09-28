import { useEffect, useState } from "react";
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
  HelpCircle,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

interface ShortlistedCandidate {
  shortlisted_id: number;
  screening_id: number;
  application_id: number;
  shortlisted_date: string;
  shortlist_status: string;

  candidate_id: number;
  candidate_name: string;
  candidate_email: string;

  job_id: number;
  job_title: string;

  resume_id: number;
  resume_file_name: string;
  resume_file_path: string;

  extracted_skills: string | null;
  ai_summary: string | null;
  ai_score: number | null;

  application_status: string;
}

interface InterviewRecord {
  interview_id: number;
  shortlisted_id: number;
}

const APPLICATION_STATUSES = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

export default function HRShortlisted() {
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState<
    ShortlistedCandidate[]
  >([]);

  const [interviewMap, setInterviewMap] = useState<
    Record<number, number>
  >({});

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [updatingApplicationId, setUpdatingApplicationId] =
    useState<number | null>(null);

  // =====================================================
  // GENERATE QUESTIONS STATE
  // =====================================================

  const [generatedQuestions, setGeneratedQuestions] =
    useState<string[]>([]);

  const [questionsCandidateId, setQuestionsCandidateId] =
    useState<number | null>(null);

  const [generatingQuestionsFor, setGeneratingQuestionsFor] =
    useState<number | null>(null);

  const [questionError, setQuestionError] =
    useState("");

  // =====================================================
  // LOAD SHORTLISTED CANDIDATES
  // =====================================================

  useEffect(() => {
    loadShortlistedCandidates();
  }, []);

  const loadShortlistedCandidates = async () => {
    try {
      setLoading(true);
      setError("");

      // -------------------------------------------------
      // Get shortlisted candidates
      // -------------------------------------------------

      const { data, error: shortlistedError } =
        await supabase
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
          .order("shortlisted_id", {
            ascending: false,
          });

      if (shortlistedError) {
        throw shortlistedError;
      }

      // -------------------------------------------------
      // Format shortlisted data
      // -------------------------------------------------

      const formattedCandidates: ShortlistedCandidate[] =
        (data ?? []).map((item: any) => ({
          shortlisted_id: item.shortlisted_id,

          screening_id: item.screening_id,

          application_id: item.application_id,

          shortlisted_date: item.shortlisted_date,

          shortlist_status: item.status,

          candidate_id:
            item.application.candidate.candidate_id,

          candidate_name:
            item.application.candidate.name,

          candidate_email:
            item.application.candidate.email,

          job_id:
            item.application.job_posting.job_id,

          job_title:
            item.application.job_posting.job_title,

          resume_id:
            item.application.resume.resume_id,

          resume_file_name:
            item.application.resume.file_name,

          resume_file_path:
            item.application.resume.file_path,

          extracted_skills:
            item.ai_resume_screening.extracted_skills,

          ai_summary:
            item.ai_resume_screening.ai_summary,

          ai_score:
            item.ai_resume_screening.ai_score !== null
              ? Number(item.ai_resume_screening.ai_score)
              : null,

          application_status:
            item.application.status,
        }));

      setCandidates(formattedCandidates);

      // -------------------------------------------------
      // Get existing interviews
      // -------------------------------------------------

      const {
        data: interviewData,
        error: interviewError,
      } = await supabase
        .from("interview")
        .select(`
          interview_id,
          shortlisted_id
        `)
        .order("interview_id", {
          ascending: false,
        });

      if (interviewError) {
        console.error(
          "Error loading interviews:",
          interviewError
        );

        setInterviewMap({});
      } else {
        const map: Record<number, number> = {};

        (
          (interviewData as InterviewRecord[] | null) ??
          []
        ).forEach((interview) => {
          /*
           * Because interviews are sorted newest first,
           * the first interview for a shortlisted candidate
           * is the latest/existing interview.
           */
          if (!map[interview.shortlisted_id]) {
            map[interview.shortlisted_id] =
              interview.interview_id;
          }
        });

        setInterviewMap(map);
      }
    } catch (err: any) {
      console.error(
        "Error loading shortlisted candidates:",
        err
      );

      setError(
        err?.message ||
          "Unable to load shortlisted candidates."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // UPDATE APPLICATION STATUS
  // =====================================================

  const handleApplicationStatusChange = async (
    applicationId: number,
    newStatus: string
  ) => {
    try {
      setUpdatingApplicationId(applicationId);

      const { error } = await supabase
        .from("application")
        .update({
          status: newStatus,
        })
        .eq(
          "application_id",
          applicationId
        );

      if (error) {
        throw error;
      }

      setCandidates((previous) =>
        previous.map((candidate) =>
          candidate.application_id === applicationId
            ? {
                ...candidate,
                application_status: newStatus,
              }
            : candidate
        )
      );
    } catch (err: any) {
      console.error(
        "Error updating application status:",
        err
      );

      alert(
        err?.message ||
          "Failed to update application status."
      );
    } finally {
      setUpdatingApplicationId(null);
    }
  };

  // =====================================================
  // GENERATE INTERVIEW QUESTIONS
  // =====================================================

  const handleGenerateQuestions = async (
    candidate: ShortlistedCandidate
  ) => {
    try {
      setGeneratingQuestionsFor(
        candidate.shortlisted_id
      );

      setQuestionError("");

      setGeneratedQuestions([]);

      setQuestionsCandidateId(null);

      // -------------------------------------------------
      // Call existing Supabase Edge Function
      // -------------------------------------------------

      const { data, error } =
        await supabase.functions.invoke(
          "generate-interview-questions",
          {
            body: {
              shortlisted_id:
                candidate.shortlisted_id,
            },
          }
        );

      if (error) {
        throw error;
      }

      // -------------------------------------------------
      // Validate response
      // -------------------------------------------------

      if (!data?.success) {
        throw new Error(
          data?.error ||
            "Unable to generate interview questions."
        );
      }

      if (
        !Array.isArray(data.questions) ||
        data.questions.length === 0
      ) {
        throw new Error(
          "No interview questions were generated."
        );
      }

      // -------------------------------------------------
      // Keep only question text
      // -------------------------------------------------

      const questions = data.questions
        .map((question: unknown) =>
          String(question).trim()
        )
        .filter(
          (question: string) =>
            question.length > 0
        )
        .slice(0, 10);

      // -------------------------------------------------
      // Ensure exactly 10 questions
      // -------------------------------------------------

      if (questions.length !== 10) {
        throw new Error(
          `Expected 10 questions but received ${questions.length}.`
        );
      }

      // -------------------------------------------------
      // Display generated questions
      // -------------------------------------------------

      setGeneratedQuestions(questions);

      setQuestionsCandidateId(
        candidate.shortlisted_id
      );
    } catch (err: any) {
      console.error(
        "Error generating interview questions:",
        err
      );

      setQuestionError(
        err?.message ||
          "Unable to generate interview questions."
      );
    } finally {
      setGeneratingQuestionsFor(null);
    }
  };

  // =====================================================
  // CLOSE GENERATED QUESTIONS
  // =====================================================

  const handleCloseQuestions = () => {
    setGeneratedQuestions([]);

    setQuestionsCandidateId(null);

    setQuestionError("");
  };

  // =====================================================
  // VIEW RESUME
  // =====================================================

  const handleViewResume = async (
    filePath: string
  ) => {
    try {
      if (!filePath) {
        alert("Resume file not found.");
        return;
      }

      /*
       * The AI screening uses the TXT file.
       * HR should view the original PDF.
       */
      let pdfPath = filePath;

      if (
        pdfPath
          .toLowerCase()
          .endsWith(".txt")
      ) {
        pdfPath =
          pdfPath.substring(
            0,
            pdfPath.length - 4
          ) + ".pdf";
      }

      const { data, error } =
        await supabase.storage
          .from("resumes")
          .createSignedUrl(
            pdfPath,
            60 * 10
          );

      if (error) {
        throw error;
      }

      if (!data?.signedUrl) {
        alert("Unable to open resume.");
        return;
      }

      window.open(
        data.signedUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err: any) {
      console.error(
        "Error opening resume:",
        err
      );

      alert(
        err?.message ||
          "Unable to open resume."
      );
    }
  };

  // =====================================================
  // VIEW CANDIDATE
  // =====================================================

  const handleViewCandidate = (
    candidateId: number
  ) => {
    navigate(
      `/hr/candidates/${candidateId}`
    );
  };

  // =====================================================
  // INTERVIEW ACTION
  // =====================================================

  const handleInterviewAction = (
    candidate: ShortlistedCandidate
  ) => {
    const existingInterviewId =
      interviewMap[
        candidate.shortlisted_id
      ];

    /*
     * Existing interview:
     *     RESCHEDULE
     *     ↓
     * /hr/interviews/:interviewId/edit
     *
     * This NEVER creates another interview.
     */
    if (existingInterviewId) {
      navigate(
        `/hr/interviews/${existingInterviewId}/edit`
      );

      return;
    }

    /*
     * No interview exists yet:
     *     SCHEDULE INTERVIEW
     */
    navigate(
      `/hr/interviews/create/${candidate.shortlisted_id}`
    );
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300">
          <Loader2
            size={24}
            className="animate-spin"
          />

          Loading shortlisted candidates...
        </div>
      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] text-white p-6">
        <div className="max-w-6xl mx-auto">
          <button
            onClick={() =>
              navigate("/hr/dashboard")
            }
            className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <AlertCircle
                className="text-red-400"
                size={24}
              />

              <div>
                <h2 className="font-semibold text-red-300">
                  Unable to load shortlisted candidates
                </h2>

                <p className="text-sm text-red-200/70 mt-1">
                  {error}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">

          <div>
            <button
              onClick={() =>
                navigate("/hr/dashboard")
              }
              className="flex items-center gap-2 text-slate-400 hover:text-white mb-4 transition"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <h1 className="text-3xl font-bold">
              Shortlisted Candidates
            </h1>

            <p className="text-slate-400 mt-1">
              Review AI-shortlisted candidates and manage interviews.
            </p>
          </div>

          <div className="bg-[#0f172a] border border-slate-800 rounded-xl px-5 py-3">
            <p className="text-xs text-slate-500 uppercase">
              Total Shortlisted
            </p>

            <p className="text-2xl font-bold text-blue-400">
              {candidates.length}
            </p>
          </div>
        </div>

        {/* =================================================
            EMPTY STATE
        ================================================= */}

        {candidates.length === 0 ? (
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-10 text-center">
            <CheckCircle
              size={48}
              className="mx-auto text-slate-600 mb-4"
            />

            <h2 className="text-xl font-semibold">
              No shortlisted candidates
            </h2>

            <p className="text-slate-400 mt-2">
              Candidates with an AI score of 80 or above
              will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">

            {candidates.map((candidate) => {
              const existingInterviewId =
                interviewMap[
                  candidate.shortlisted_id
                ];

              const hasInterview =
                Boolean(existingInterviewId);

              const isGeneratingQuestions =
                generatingQuestionsFor ===
                candidate.shortlisted_id;

              const showQuestions =
                questionsCandidateId ===
                candidate.shortlisted_id;

              return (
                <div
                  key={
                    candidate.shortlisted_id
                  }
                  className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden"
                >

                  {/* =========================================
                      CANDIDATE HEADER
                  ========================================= */}

                  <div className="p-6 border-b border-slate-800">

                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

                      <div className="flex items-start gap-4">

                        <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                          <User
                            size={23}
                            className="text-blue-400"
                          />
                        </div>

                        <div>
                          <h2 className="text-xl font-semibold">
                            {candidate.candidate_name}
                          </h2>

                          <p className="text-sm text-slate-400 mt-1">
                            {candidate.candidate_email}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 mt-3">

                            <span className="inline-flex items-center gap-1.5 text-xs bg-green-500/10 text-green-400 px-3 py-1.5 rounded-full">
                              <CheckCircle size={14} />
                              Shortlisted
                            </span>

                            <span className="inline-flex items-center gap-1.5 text-xs bg-blue-500/10 text-blue-400 px-3 py-1.5 rounded-full">
                              <Briefcase size={14} />
                              {candidate.job_title}
                            </span>

                          </div>
                        </div>
                      </div>

                      {/* AI SCORE */}

                      <div className="bg-[#0f172a] border border-slate-800 rounded-xl px-5 py-4 min-w-[150px]">

                        <div className="flex items-center gap-2 text-slate-400 text-xs uppercase">
                          <Star
                            size={15}
                            className="text-yellow-400"
                          />

                          AI Score
                        </div>

                        <p className="text-3xl font-bold text-green-400 mt-1">
                          {candidate.ai_score ?? "—"}
                        </p>

                        <p className="text-xs text-slate-500">
                          / 100
                        </p>

                      </div>
                    </div>
                  </div>

                  {/* =========================================
                      DETAILS
                  ========================================= */}

                  <div className="p-6">

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                      {/* AI SUMMARY */}

                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                          AI Summary
                        </p>

                        <div className="bg-[#0f172a] rounded-xl p-4 text-sm text-slate-300 leading-6">
                          {candidate.ai_summary ||
                            "No AI summary available."}
                        </div>
                      </div>

                      {/* SKILLS */}

                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                          Extracted Skills
                        </p>

                        <div className="bg-[#0f172a] rounded-xl p-4 text-sm text-slate-300 leading-6">
                          {candidate.extracted_skills ||
                            "No extracted skills available."}
                        </div>
                      </div>
                    </div>

                    {/* =======================================
                        APPLICATION STATUS
                    ======================================= */}

                    <div className="mt-6 bg-[#0f172a] rounded-xl p-4">

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                        <div>
                          <p className="text-xs text-slate-500 uppercase">
                            Application Status
                          </p>

                          <p className="text-xs text-slate-500 mt-1">
                            Update the candidate's application progress.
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
                            onChange={(event) =>
                              handleApplicationStatusChange(
                                candidate.application_id,
                                event.target.value
                              )
                            }
                            disabled={
                              updatingApplicationId ===
                              candidate.application_id
                            }
                            className="bg-[#020617] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                          >
                            {APPLICATION_STATUSES.map(
                              (status) => (
                                <option
                                  key={status}
                                  value={status}
                                >
                                  {status}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* =======================================
                        INTERVIEW
                    ======================================= */}

                    <div className="mt-5 bg-[#0f172a] rounded-xl p-4">

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase">
                            Interview
                          </p>

                          {hasInterview ? (
                            <>
                              <p className="text-sm text-green-400 mt-1">
                                Interview #
                                {existingInterviewId} is scheduled.
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                Use Reschedule to edit the existing interview.
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-300 mt-1">
                                No interview has been scheduled yet.
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                Schedule an interview for this shortlisted candidate.
                              </p>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleInterviewAction(
                              candidate
                            )
                          }
                          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-2.5 rounded-xl font-semibold transition whitespace-nowrap"
                        >
                          <Calendar size={18} />

                          {hasInterview
                            ? "Reschedule"
                            : "Schedule Interview"}
                        </button>
                      </div>
                    </div>

                    {/* =======================================
                        ACTION BUTTONS
                    ======================================= */}

                    <div className="flex flex-col sm:flex-row gap-3 mt-5">

                      {/* VIEW RESUME */}

                      <button
                        type="button"
                        onClick={() =>
                          handleViewResume(
                            candidate.resume_file_path
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500 hover:bg-blue-500/10 px-5 py-2.5 rounded-xl font-semibold transition"
                      >
                        <FileText size={18} />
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
                        className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500 hover:bg-blue-500/10 px-5 py-2.5 rounded-xl font-semibold transition"
                      >
                        <User size={18} />
                        View Candidate
                      </button>

                      {/* GENERATE QUESTIONS */}

                      <button
                        type="button"
                        onClick={() =>
                          handleGenerateQuestions(
                            candidate
                          )
                        }
                        disabled={
                          isGeneratingQuestions
                        }
                        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 disabled:cursor-not-allowed px-5 py-2.5 rounded-xl font-semibold transition"
                      >
                        {isGeneratingQuestions ? (
                          <>
                            <Loader2
                              size={18}
                              className="animate-spin"
                            />

                            Generating...
                          </>
                        ) : (
                          <>
                            <HelpCircle size={18} />

                            Generate Questions
                          </>
                        )}
                      </button>

                    </div>

                    {/* =======================================
                        QUESTION ERROR
                    ======================================= */}

                    {questionError &&
                      questionsCandidateId ===
                        null && (
                        <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl p-4">

                          <div className="flex items-start gap-3">

                            <AlertCircle
                              size={20}
                              className="text-red-400 mt-0.5"
                            />

                            <div>
                              <p className="text-sm font-semibold text-red-300">
                                Unable to generate questions
                              </p>

                              <p className="text-sm text-red-200/70 mt-1">
                                {questionError}
                              </p>
                            </div>

                          </div>
                        </div>
                      )}

                    {/* =======================================
                        GENERATED QUESTIONS
                    ======================================= */}

                    {showQuestions && (
                      <div className="mt-5 bg-[#0f172a] border border-slate-800 rounded-2xl overflow-hidden">

                        {/* QUESTIONS HEADER */}

                        <div className="flex items-center justify-between gap-4 p-5 border-b border-slate-800">

                          <div>
                            <div className="flex items-center gap-2">

                              <HelpCircle
                                size={20}
                                className="text-blue-400"
                              />

                              <h3 className="text-lg font-semibold">
                                Interview Questions
                              </h3>

                            </div>

                            <p className="text-xs text-slate-500 mt-1">
                              10 questions generated for{" "}
                              {candidate.candidate_name}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={
                              handleCloseQuestions
                            }
                            className="inline-flex items-center gap-2 text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 px-3 py-2 rounded-xl transition"
                          >
                            <X size={17} />

                            Close
                          </button>

                        </div>

                        {/* QUESTIONS LIST */}

                        <div className="p-5 space-y-3">

                          {generatedQuestions.map(
                            (
                              question,
                              index
                            ) => (
                              <div
                                key={`${candidate.shortlisted_id}-${index}`}
                                className="flex items-start gap-4 bg-[#020617] border border-slate-800 rounded-xl p-4"
                              >

                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center font-semibold text-sm">
                                  {index + 1}
                                </div>

                                <p className="text-sm text-slate-200 leading-6 pt-1">
                                  {question}
                                </p>

                              </div>
                            )
                          )}

                        </div>
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}