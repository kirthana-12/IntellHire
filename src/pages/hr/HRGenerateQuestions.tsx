import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  Loader2,
  User,
  Briefcase,
  Mail,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

interface CandidateInfo {
  candidate_id: number;
  name: string;
  email: string;
  skills: string;
  experience: string;
}

interface JobInfo {
  job_id: number;
  job_title: string;
  skills_required: string;
  experience_required: string;
}

interface GenerateQuestionsResponse {
  success: boolean;
  shortlisted_id: number;
  application_id: number;
  candidate: CandidateInfo;
  job: JobInfo;
  role: string;
  total_questions: number;
  questions: string[];
  error?: string;
}

export default function HRGenerateQuestions() {
  const navigate = useNavigate();

  const { shortlistedId } = useParams<{
    shortlistedId: string;
  }>();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");

  const [result, setResult] =
    useState<GenerateQuestionsResponse | null>(null);

  const generateQuestions = async () => {
    try {
      setGenerating(true);
      setLoading(true);
      setError("");
      setResult(null);

      // ---------------------------------------------
      // Validate shortlisted ID
      // ---------------------------------------------

      if (!shortlistedId) {
        throw new Error(
          "Shortlisted candidate ID is missing."
        );
      }

      const id = Number(shortlistedId);

      if (!Number.isInteger(id) || id <= 0) {
        throw new Error(
          "Invalid shortlisted candidate ID."
        );
      }

      console.log(
        "Calling generate-questions with shortlisted_id:",
        id
      );

      // ---------------------------------------------
      // Call Supabase Edge Function
      // IMPORTANT:
      // Actual function folder/name:
      // supabase/functions/generate-questions
      // ---------------------------------------------

      const {
        data,
        error: functionError,
      } = await supabase.functions.invoke(
        "generate-questions",
        {
          body: {
            shortlisted_id: id,
          },
        }
      );

      console.log(
        "Generate questions response:",
        data
      );

      console.log(
        "Generate questions error:",
        functionError
      );

      // ---------------------------------------------
      // Handle Supabase function error
      // ---------------------------------------------

      if (functionError) {
        console.error(
          "Edge Function error:",
          functionError
        );

        throw new Error(
          functionError.message ||
            "Failed to call the generate-questions Edge Function."
        );
      }

      // ---------------------------------------------
      // Check response
      // ---------------------------------------------

      if (!data) {
        throw new Error(
          "The Edge Function returned no data."
        );
      }

      console.log(
        "Edge Function returned data:",
        data
      );

      // ---------------------------------------------
      // Handle backend error response
      // ---------------------------------------------

      if (data.success === false) {
        throw new Error(
          data.error ||
            "Unable to generate interview questions."
        );
      }

      // ---------------------------------------------
      // Validate questions
      // ---------------------------------------------

      if (
        !Array.isArray(data.questions)
      ) {
        throw new Error(
          "The Edge Function did not return a valid questions list."
        );
      }

      if (data.questions.length === 0) {
        throw new Error(
          "No interview questions were returned."
        );
      }

      // ---------------------------------------------
      // Validate expected candidate/job information
      // ---------------------------------------------

      if (!data.candidate) {
        throw new Error(
          "Candidate information was not returned."
        );
      }

      if (!data.job) {
        throw new Error(
          "Job information was not returned."
        );
      }

      // ---------------------------------------------
      // Save successful result
      // ---------------------------------------------

      setResult(
        data as GenerateQuestionsResponse
      );

      console.log(
        "Interview questions generated successfully:",
        data.questions
      );
    } catch (err: unknown) {
      console.error(
        "Generate interview questions error:",
        err
      );

      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(
          "Unable to generate interview questions."
        );
      }
    } finally {
      setGenerating(false);
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // Generate questions when page opens
  // ---------------------------------------------

  useEffect(() => {
    void generateQuestions();
  }, [shortlistedId]);

  // ---------------------------------------------
  // Back button
  // ---------------------------------------------

  const handleBack = () => {
    navigate("/hr/shortlisted");
  };

  // ---------------------------------------------
  // Loading screen
  // ---------------------------------------------

  if (loading || generating) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <header className="border-b border-slate-800 bg-[#0f172a]">
          <div className="max-w-6xl mx-auto px-6 py-5">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={18} />

              <span className="text-sm font-medium">
                Back to Shortlisted Candidates
              </span>
            </button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-16">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">
            <Loader2
              size={45}
              className="animate-spin text-blue-500 mx-auto"
            />

            <h1 className="text-xl font-semibold mt-6">
              Generating Interview Questions
            </h1>

            <p className="text-slate-400 mt-2">
              Creating questions based on the shortlisted
              candidate and job role...
            </p>
          </div>
        </main>
      </div>
    );
  }

  // ---------------------------------------------
  // Error screen
  // ---------------------------------------------

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <header className="border-b border-slate-800 bg-[#0f172a]">
          <div className="max-w-6xl mx-auto px-6 py-5">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={18} />

              <span className="text-sm font-medium">
                Back to Shortlisted Candidates
              </span>
            </button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-10">
          <div className="bg-[#111827] border border-red-500/40 rounded-2xl p-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
                <AlertCircle
                  size={25}
                  className="text-red-400"
                />
              </div>

              <div>
                <h1 className="text-xl font-semibold">
                  Unable to Generate Questions
                </h1>

                <p className="text-red-400 mt-2">
                  {error}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-7">
              <button
                type="button"
                onClick={() => {
                  void generateQuestions();
                }}
                className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
              >
                <RefreshCw size={18} />

                Try Again
              </button>

              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:bg-slate-800 px-5 py-3 rounded-xl font-semibold transition"
              >
                <ArrowLeft size={18} />

                Back to Shortlisted Candidates
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ---------------------------------------------
  // No result
  // ---------------------------------------------

  if (!result) {
    return null;
  }

  // ---------------------------------------------
  // SUCCESS PAGE
  // ---------------------------------------------

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      {/* =================================================
          HEADER
      ================================================= */}

      <header className="border-b border-slate-800 bg-[#0f172a]">
        <div className="max-w-6xl mx-auto px-6 py-5">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />

            <span className="text-sm font-medium">
              Back to Shortlisted Candidates
            </span>
          </button>
        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* =================================================
            TITLE
        ================================================= */}

        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Sparkles
                size={25}
                className="text-blue-400"
              />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                Generate Interview Questions
              </h1>

              <p className="text-slate-400 mt-1">
                Interview questions generated for the
                shortlisted candidate.
              </p>
            </div>
          </div>
        </div>

        {/* =================================================
            CANDIDATE / JOB INFORMATION
        ================================================= */}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Candidate */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <User
                  size={20}
                  className="text-blue-400"
                />
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  CANDIDATE
                </p>

                <h2 className="text-lg font-semibold">
                  {result.candidate.name}
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail
                  size={16}
                  className="text-slate-500"
                />

                <span className="text-sm text-slate-300">
                  {result.candidate.email}
                </span>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  EXPERIENCE
                </p>

                <p className="text-sm text-slate-300 mt-1">
                  {result.candidate.experience ||
                    "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  SKILLS
                </p>

                <p className="text-sm text-slate-300 mt-1">
                  {result.candidate.skills ||
                    "Not specified"}
                </p>
              </div>
            </div>
          </div>

          {/* Job */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Briefcase
                  size={20}
                  className="text-blue-400"
                />
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  JOB
                </p>

                <h2 className="text-lg font-semibold">
                  {result.job.job_title}
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500">
                  DETECTED ROLE
                </p>

                <p className="text-sm text-blue-400 font-medium mt-1">
                  {result.role}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  REQUIRED SKILLS
                </p>

                <p className="text-sm text-slate-300 mt-1">
                  {result.job.skills_required ||
                    "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  EXPERIENCE REQUIRED
                </p>

                <p className="text-sm text-slate-300 mt-1">
                  {result.job.experience_required ||
                    "Not specified"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================
            SUCCESS
        ================================================= */}

        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 mb-8">
          <div className="flex items-center gap-3">
            <CheckCircle
              size={22}
              className="text-emerald-400"
            />

            <div>
              <p className="font-semibold text-emerald-400">
                Interview Questions Generated
              </p>

              <p className="text-sm text-slate-400 mt-1">
                {result.total_questions ||
                  result.questions.length}{" "}
                questions generated successfully.
              </p>
            </div>
          </div>
        </div>

        {/* =================================================
            QUESTIONS
        ================================================= */}

        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold">
                Interview Questions
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Questions selected for the candidate's
                detected role.
              </p>
            </div>

            <div className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm font-medium">
              {result.questions.length} Questions
            </div>
          </div>

          <div className="space-y-4">
            {result.questions.map(
              (question, index) => (
                <div
                  key={`${index}-${question}`}
                  className="bg-[#0f172a] border border-slate-800 rounded-xl p-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-blue-400">
                        {index + 1}
                      </span>
                    </div>

                    <p className="text-sm text-slate-200 leading-6">
                      {question}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* =================================================
            BOTTOM BUTTON
        ================================================= */}

        <div className="flex justify-start mt-8">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
          >
            <ArrowLeft size={18} />

            Back to Shortlisted Candidates
          </button>
        </div>
      </main>
    </div>
  );
}