import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  MapPin,
  Link as LinkIcon,
  Pencil,
  Loader2,
  AlertCircle,
  CheckCircle,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";

import {
  getInterviewById,
} from "../../services/hrservice";

interface InterviewDetails {
  interview_id: number;
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
  candidate_name?: string;
  candidate_email?: string;
  job_title?: string;
}

export default function HRInterviewDetails() {
  const { interviewId } =
    useParams<{
      interviewId: string;
    }>();

  const navigate = useNavigate();

  const [interview, setInterview] =
    useState<InterviewDetails | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // =====================================================
  // LOAD INTERVIEW
  // =====================================================

  useEffect(() => {
    async function loadInterview() {
      if (!interviewId) {
        setError("Interview ID is missing.");
        setLoading(false);
        return;
      }

      const parsedInterviewId =
        Number(interviewId);

      if (
        Number.isNaN(parsedInterviewId) ||
        parsedInterviewId <= 0
      ) {
        setError("Invalid interview ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data =
          await getInterviewById(
            parsedInterviewId
          );

        if (!data) {
          setError("Interview not found.");
          return;
        }

        setInterview(data as InterviewDetails);
      } catch (err) {
        console.error(
          "Load interview error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load interview details."
        );
      } finally {
        setLoading(false);
      }
    }

    loadInterview();
  }, [interviewId]);

  // =====================================================
  // FORMAT DATE
  // =====================================================

  function formatDate(
    dateValue: string
  ) {
    if (!dateValue) {
      return "—";
    }

    const date =
      new Date(`${dateValue}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  // =====================================================
  // FORMAT TIME
  // =====================================================

  function formatTime(
    timeValue: string
  ) {
    if (!timeValue) {
      return "—";
    }

    const parts =
      timeValue.split(":");

    if (parts.length < 2) {
      return timeValue;
    }

    const hours =
      Number(parts[0]);

    const minutes =
      Number(parts[1]);

    if (
      Number.isNaN(hours) ||
      Number.isNaN(minutes)
    ) {
      return timeValue;
    }

    const date =
      new Date();

    date.setHours(
      hours,
      minutes,
      0,
      0
    );

    return date.toLocaleTimeString(
      "en-US",
      {
        hour: "numeric",
        minute: "2-digit",
      }
    );
  }

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <header className="border-b border-slate-800 bg-[#0f172a]">

          <div className="max-w-5xl mx-auto px-6 py-5">

            <Link
              to="/hr/interviews"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={18} />

              <span className="text-sm font-medium">
                Back to Interviews
              </span>
            </Link>

          </div>

        </header>

        <main className="max-w-5xl mx-auto px-6 py-10">

          <div className="flex items-center justify-center py-24">

            <Loader2
              size={30}
              className="animate-spin text-blue-400"
            />

          </div>

        </main>

      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (error || !interview) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <header className="border-b border-slate-800 bg-[#0f172a]">

          <div className="max-w-5xl mx-auto px-6 py-5">

            <Link
              to="/hr/interviews"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={18} />

              <span className="text-sm font-medium">
                Back to Interviews
              </span>
            </Link>

          </div>

        </header>

        <main className="max-w-5xl mx-auto px-6 py-10">

          <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl">

            <AlertCircle
              size={20}
              className="shrink-0 mt-0.5"
            />

            <p className="text-sm">
              {error || "Interview not found."}
            </p>

          </div>

        </main>

      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="border-b border-slate-800 bg-[#0f172a]">

        <div className="max-w-5xl mx-auto px-6 py-5">

          <div className="flex items-center justify-between gap-4">

            {/* BACK */}

            <Link
              to="/hr/interviews"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={18} />

              <span className="text-sm font-medium">
                Back to Interviews
              </span>
            </Link>

            {/* RESCHEDULE */}

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/hr/interviews/${interview.interview_id}/edit`
                )
              }
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-4 py-2.5 rounded-xl text-sm font-semibold transition"
            >
              <Pencil size={17} />

              Reschedule
            </button>

          </div>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* =================================================
            TITLE
        ================================================= */}

        <div className="mb-8">

          <div className="flex items-start justify-between gap-6">

            <div className="flex items-center gap-4">

              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">

                <Calendar
                  size={24}
                  className="text-blue-400"
                />

              </div>

              <div>

                <h1 className="text-3xl font-bold">
                  Interview Details
                </h1>

                <p className="text-slate-400 mt-1">
                  Interview #{interview.interview_id}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            INTERVIEW INFORMATION
        ================================================= */}

        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-7">

          {/* TOP STATUS */}

          <div className="flex items-center justify-between gap-4 mb-7 pb-6 border-b border-slate-800">

            <div>

              <p className="text-xs uppercase tracking-wider text-slate-500">
                Interview Status
              </p>

              <div className="flex items-center gap-2 mt-2">

                <CheckCircle
                  size={19}
                  className="text-emerald-400"
                />

                <span className="text-lg font-semibold text-emerald-300">
                  {interview.status}
                </span>

              </div>

            </div>

            <div className="text-right">

              <p className="text-xs uppercase tracking-wider text-slate-500">
                Interview ID
              </p>

              <p className="text-lg font-semibold text-white mt-2">
                #{interview.interview_id}
              </p>

            </div>

          </div>

          {/* =================================================
              DETAILS GRID
          ================================================= */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* DATE */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

              <div className="flex items-center gap-3 mb-4">

                <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">

                  <Calendar
                    size={21}
                    className="text-blue-400"
                  />

                </div>

                <div>

                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Date
                  </p>

                  <p className="text-sm text-slate-400 mt-0.5">
                    Interview date
                  </p>

                </div>

              </div>

              <p className="text-lg font-semibold text-white">
                {formatDate(
                  interview.interview_date
                )}
              </p>

            </div>

            {/* TIME */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

              <div className="flex items-center gap-3 mb-4">

                <div className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center">

                  <Clock
                    size={21}
                    className="text-purple-400"
                  />

                </div>

                <div>

                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Time
                  </p>

                  <p className="text-sm text-slate-400 mt-0.5">
                    Interview time
                  </p>

                </div>

              </div>

              <p className="text-lg font-semibold text-white">
                {formatTime(
                  interview.interview_time
                )}
              </p>

            </div>

            {/* MODE */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

              <div className="flex items-center gap-3 mb-4">

                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center">

                  {interview.mode === "Online" ? (
                    <Video
                      size={21}
                      className="text-emerald-400"
                    />
                  ) : (
                    <MapPin
                      size={21}
                      className="text-emerald-400"
                    />
                  )}

                </div>

                <div>

                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Mode
                  </p>

                  <p className="text-sm text-slate-400 mt-0.5">
                    Interview format
                  </p>

                </div>

              </div>

              <p className="text-lg font-semibold text-white">
                {interview.mode}
              </p>

            </div>

            {/* SHORTLISTED ID */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

              <div className="flex items-center gap-3 mb-4">

                <div className="w-11 h-11 rounded-xl bg-yellow-500/10 flex items-center justify-center">

                  <Calendar
                    size={21}
                    className="text-yellow-400"
                  />

                </div>

                <div>

                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Shortlisted ID
                  </p>

                  <p className="text-sm text-slate-400 mt-0.5">
                    Shortlisted candidate
                  </p>

                </div>

              </div>

              <p className="text-lg font-semibold text-white">
                #{interview.shortlisted_id}
              </p>

            </div>

            {/* STATUS */}

            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

              <div className="flex items-center gap-3 mb-4">

                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center">

                  <CheckCircle
                    size={21}
                    className="text-emerald-400"
                  />

                </div>

                <div>

                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Status
                  </p>

                  <p className="text-sm text-slate-400 mt-0.5">
                    Current interview status
                  </p>

                </div>

              </div>

              <p className="text-lg font-semibold text-emerald-300">
                {interview.status}
              </p>

            </div>

            {/* INTERVIEW LINK */}

            {interview.mode === "Online" && (
              <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-3 mb-4">

                  <div className="w-11 h-11 rounded-xl bg-cyan-500/10 flex items-center justify-center">

                    <LinkIcon
                      size={21}
                      className="text-cyan-400"
                    />

                  </div>

                  <div>

                    <p className="text-xs uppercase tracking-wider text-slate-500">
                      Meeting Link
                    </p>

                    <p className="text-sm text-slate-400 mt-0.5">
                      Online interview
                    </p>

                  </div>

                </div>

                {interview.meeting_link ? (
                  <a
                    href={interview.meeting_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm font-medium break-all transition"
                  >
                    <LinkIcon size={16} />

                    Open Meeting Link
                  </a>
                ) : (
                  <p className="text-slate-500 text-sm">
                    No meeting link provided.
                  </p>
                )}

              </div>
            )}

            {/* CANDIDATE */}

            {interview.candidate_name && (
              <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-3 mb-4">

                  <div className="w-11 h-11 rounded-xl bg-pink-500/10 flex items-center justify-center">

                    <UserRound
                      size={21}
                      className="text-pink-400"
                    />

                  </div>

                  <div>

                    <p className="text-xs uppercase tracking-wider text-slate-500">
                      Candidate
                    </p>

                    <p className="text-sm text-slate-400 mt-0.5">
                      Shortlisted candidate
                    </p>

                  </div>

                </div>

                <p className="text-lg font-semibold text-white">
                  {interview.candidate_name}
                </p>

                {interview.candidate_email && (
                  <p className="text-sm text-slate-500 mt-1 break-all">
                    {interview.candidate_email}
                  </p>
                )}

              </div>
            )}

            {/* JOB */}

            {interview.job_title && (
              <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-3 mb-4">

                  <div className="w-11 h-11 rounded-xl bg-orange-500/10 flex items-center justify-center">

                    <BriefcaseBusiness
                      size={21}
                      className="text-orange-400"
                    />

                  </div>

                  <div>

                    <p className="text-xs uppercase tracking-wider text-slate-500">
                      Job
                    </p>

                    <p className="text-sm text-slate-400 mt-0.5">
                      Applied position
                    </p>

                  </div>

                </div>

                <p className="text-lg font-semibold text-white">
                  {interview.job_title}
                </p>

              </div>
            )}

          </div>

          {/* =================================================
              RESCHEDULE BUTTON
          ================================================= */}

          <div className="mt-7 pt-6 border-t border-slate-800">

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/hr/interviews/${interview.interview_id}/edit`
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 py-3.5 rounded-xl font-semibold transition"
            >

              <Pencil size={18} />

              Reschedule Interview

            </button>

          </div>

        </div>

      </main>

    </div>
  );
}