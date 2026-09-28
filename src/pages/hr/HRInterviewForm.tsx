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
  Link as LinkIcon,
  Loader2,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import {
  createInterview,
  updateInterview,
  getInterviewById,
} from "../../services/hrservice";

export default function HRInterviewForm() {
  const {
    shortlistedId,
    interviewId,
  } = useParams<{
    shortlistedId?: string;
    interviewId?: string;
  }>();

  const navigate = useNavigate();

  const isEditMode = Boolean(interviewId);

  const [interviewDate, setInterviewDate] =
    useState("");

  const [interviewTime, setInterviewTime] =
    useState("");

  const [mode, setMode] =
    useState("Online");

  const [meetingLink, setMeetingLink] =
    useState("");

  const [status, setStatus] =
    useState("Scheduled");

  const [loading, setLoading] =
    useState(false);

  const [loadingInterview, setLoadingInterview] =
    useState(isEditMode);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  // =====================================================
  // LOAD EXISTING INTERVIEW FOR EDIT / RESCHEDULE
  // =====================================================

  useEffect(() => {
    async function loadInterview() {
      if (!interviewId) {
        setLoadingInterview(false);
        return;
      }

      const parsedInterviewId =
        Number(interviewId);

      if (
        Number.isNaN(parsedInterviewId) ||
        parsedInterviewId <= 0
      ) {
        setError(
          "Invalid interview ID."
        );
        setLoadingInterview(false);
        return;
      }

      try {
        setLoadingInterview(true);
        setError("");

        const interview =
          await getInterviewById(
            parsedInterviewId
          );

        if (!interview) {
          setError(
            "Interview not found."
          );
          return;
        }

        setInterviewDate(
          interview.interview_date
            ? String(interview.interview_date)
            : ""
        );

        setInterviewTime(
          interview.interview_time
            ? String(interview.interview_time).slice(
                0,
                5
              )
            : ""
        );

        setMode(
          interview.mode || "Online"
        );

        setMeetingLink(
          interview.meeting_link || ""
        );

        setStatus(
          interview.status || "Scheduled"
        );
      } catch (err) {
        console.error(
          "Load interview error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load interview."
        );
      } finally {
        setLoadingInterview(false);
      }
    }

    loadInterview();
  }, [interviewId]);

  // =====================================================
  // SUBMIT
  // =====================================================

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess(false);

    // -------------------------------------------------
    // VALIDATE ID
    // -------------------------------------------------

    if (isEditMode) {
      if (!interviewId) {
        setError(
          "Interview ID is missing."
        );
        return;
      }

      const parsedInterviewId =
        Number(interviewId);

      if (
        Number.isNaN(parsedInterviewId) ||
        parsedInterviewId <= 0
      ) {
        setError(
          "Invalid interview ID."
        );
        return;
      }
    } else {
      if (!shortlistedId) {
        setError(
          "Shortlisted candidate ID is missing."
        );
        return;
      }

      const parsedShortlistedId =
        Number(shortlistedId);

      if (
        Number.isNaN(parsedShortlistedId) ||
        parsedShortlistedId <= 0
      ) {
        setError(
          "Invalid shortlisted candidate ID."
        );
        return;
      }
    }

    // -------------------------------------------------
    // VALIDATE DATE
    // -------------------------------------------------

    if (!interviewDate) {
      setError(
        "Please select an interview date."
      );
      return;
    }

    // -------------------------------------------------
    // VALIDATE TIME
    // -------------------------------------------------

    if (!interviewTime) {
      setError(
        "Please select an interview time."
      );
      return;
    }

    // -------------------------------------------------
    // ONLINE MEETING LINK
    // -------------------------------------------------

    if (
      mode === "Online" &&
      !meetingLink.trim()
    ) {
      setError(
        "Please enter a meeting link for an online interview."
      );
      return;
    }

    try {
      setLoading(true);

      // =================================================
      // EDIT / RESCHEDULE EXISTING INTERVIEW
      // =================================================

      if (isEditMode) {
        const parsedInterviewId =
          Number(interviewId);

        await updateInterview(
          parsedInterviewId,
          {
            interview_date:
              interviewDate,

            interview_time:
              interviewTime,

            mode,

            meeting_link:
              meetingLink.trim() || null,

            status,
          }
        );

        setSuccess(true);

        setTimeout(() => {
          navigate(
            `/hr/interviews/${parsedInterviewId}`
          );
        }, 700);

        return;
      }

      // =================================================
      // CREATE NEW INTERVIEW
      // =================================================

      const parsedShortlistedId =
        Number(shortlistedId);

      await createInterview({
        shortlisted_id:
          parsedShortlistedId,

        interview_date:
          interviewDate,

        interview_time:
          interviewTime,

        mode,

        meeting_link:
          meetingLink.trim() || null,

        status,
      });

      setSuccess(true);

      setTimeout(() => {
        navigate("/hr/interviews");
      }, 700);
    } catch (err) {
      console.error(
        isEditMode
          ? "Update interview error:"
          : "Create interview error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : isEditMode
          ? "Failed to reschedule interview."
          : "Failed to schedule interview."
      );
    } finally {
      setLoading(false);
    }
  }

  // =====================================================
  // LOADING EXISTING INTERVIEW
  // =====================================================

  if (loadingInterview) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">

        <header className="border-b border-slate-800 bg-[#0f172a]">

          <div className="max-w-4xl mx-auto px-6 py-5">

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

        <main className="max-w-4xl mx-auto px-6 py-10">

          <div className="flex items-center justify-center py-20">

            <Loader2
              size={28}
              className="animate-spin text-blue-400"
            />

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

      {/* HEADER */}

      <header className="border-b border-slate-800 bg-[#0f172a]">

        <div className="max-w-4xl mx-auto px-6 py-5">

          <Link
            to={
              isEditMode
                ? `/hr/interviews/${interviewId}`
                : "/hr/shortlisted"
            }
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />

            <span className="text-sm font-medium">
              {isEditMode
                ? "Back to Interview"
                : "Back to Shortlisted"}
            </span>

          </Link>

        </div>

      </header>

      {/* MAIN */}

      <main className="max-w-4xl mx-auto px-6 py-10">

        {/* TITLE */}

        <div className="mb-8">

          <div className="flex items-center gap-4">

            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">

              <Calendar
                size={24}
                className="text-blue-400"
              />

            </div>

            <div>

              <h1 className="text-3xl font-bold">
                {isEditMode
                  ? "Reschedule Interview"
                  : "Schedule Interview"}
              </h1>

              <p className="text-slate-400 mt-1">
                {isEditMode
                  ? `Update the interview details for interview #${interviewId}.`
                  : `Schedule an interview for shortlisted candidate #${shortlistedId}.`}
              </p>

            </div>

          </div>

        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl">

            <AlertCircle
              size={20}
              className="shrink-0 mt-0.5"
            />

            <p className="text-sm">
              {error}
            </p>

          </div>
        )}

        {/* SUCCESS */}

        {success && (
          <div className="mb-6 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-4 rounded-xl">

            <CheckCircle
              size={20}
            />

            <p className="text-sm">
              {isEditMode
                ? "Interview rescheduled successfully. Redirecting..."
                : "Interview scheduled successfully. Redirecting..."}
            </p>

          </div>
        )}

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="bg-[#111827] border border-slate-800 rounded-2xl p-7 space-y-6"
        >

          {/* DATE */}

          <div>

            <label
              htmlFor="interview-date"
              className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2"
            >
              <Calendar size={16} />
              Interview Date
            </label>

            <input
              id="interview-date"
              type="date"
              value={interviewDate}
              onChange={(e) =>
                setInterviewDate(
                  e.target.value
                )
              }
              required
              className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition"
            />

          </div>

          {/* TIME */}

          <div>

            <label
              htmlFor="interview-time"
              className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2"
            >
              <Clock size={16} />
              Interview Time
            </label>

            <input
              id="interview-time"
              type="time"
              value={interviewTime}
              onChange={(e) =>
                setInterviewTime(
                  e.target.value
                )
              }
              required
              className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition"
            />

          </div>

          {/* MODE */}

          <div>

            <label
              htmlFor="interview-mode"
              className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2"
            >
              <Video size={16} />
              Interview Mode
            </label>

            <select
              id="interview-mode"
              value={mode}
              onChange={(e) =>
                setMode(e.target.value)
              }
              className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition"
            >

              <option value="Online">
                Online
              </option>

              <option value="Offline">
                Offline
              </option>

            </select>

          </div>

          {/* MEETING LINK */}

          <div>

            <label
              htmlFor="meeting-link"
              className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2"
            >
              <LinkIcon size={16} />
              Meeting Link
            </label>

            <input
              id="meeting-link"
              type="url"
              value={meetingLink}
              onChange={(e) =>
                setMeetingLink(
                  e.target.value
                )
              }
              placeholder="https://meet.google.com/..."
              className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition"
            />

            <p className="text-xs text-slate-500 mt-2">
              Required for online interviews.
            </p>

          </div>

          {/* STATUS */}

          <div>

            <label
              htmlFor="interview-status"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              Status
            </label>

            <select
              id="interview-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value)
              }
              className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-xl px-4 py-3 outline-none focus:border-blue-500 transition"
            >

              <option value="Scheduled">
                Scheduled
              </option>

              <option value="Completed">
                Completed
              </option>

              <option value="Cancelled">
                Cancelled
              </option>

            </select>

          </div>

          {/* SUBMIT */}

          <button
            type="submit"
            disabled={loading || success}
            className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:cursor-not-allowed py-3.5 rounded-xl font-semibold transition"
          >

            {loading ? (
              <>
                <Loader2
                  size={19}
                  className="animate-spin"
                />

                {isEditMode
                  ? "Rescheduling..."
                  : "Scheduling..."}
              </>
            ) : success ? (
              <>
                <CheckCircle size={19} />

                {isEditMode
                  ? "Rescheduled"
                  : "Scheduled"}
              </>
            ) : (
              <>
                <Calendar size={19} />

                {isEditMode
                  ? "Reschedule Interview"
                  : "Schedule Interview"}
              </>
            )}

          </button>

        </form>

      </main>

    </div>
  );
}