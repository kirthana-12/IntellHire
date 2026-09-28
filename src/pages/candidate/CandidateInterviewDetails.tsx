import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  ExternalLink,
  AlertCircle,
  Loader2,
  CheckCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

interface Interview {
  interview_id: number;
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}

export default function CandidateInterviewDetails() {
  const { interviewId } = useParams<{
    interviewId: string;
  }>();

  const [interview, setInterview] =
    useState<Interview | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    const loadInterview = async () => {
      try {
        setLoading(true);
        setError("");

        if (!interviewId) {
          setError("Invalid interview ID.");
          return;
        }

        const numericId = Number(interviewId);

        if (
          !Number.isInteger(numericId) ||
          numericId <= 0
        ) {
          setError("Invalid interview ID.");
          return;
        }

        // ---------------------------------------------
        // CHECK LOGIN
        // ---------------------------------------------

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw userError;
        }

        if (!user?.email) {
          setError(
            "Please login as a candidate."
          );
          return;
        }

        // ---------------------------------------------
        // GET CANDIDATE
        // ---------------------------------------------

        const { data: candidate, error: candidateError } =
          await supabase
            .from("candidate")
            .select("candidate_id")
            .eq("email", user.email)
            .maybeSingle();

        if (candidateError) {
          throw candidateError;
        }

        if (!candidate) {
          setError(
            "Candidate profile not found."
          );
          return;
        }

        // ---------------------------------------------
        // GET INTERVIEW
        // ---------------------------------------------

        const { data: interviewData, error: interviewError } =
          await supabase
            .from("interview")
            .select(
              `
              interview_id,
              shortlisted_id,
              interview_date,
              interview_time,
              mode,
              meeting_link,
              status,
              shortlisted!inner (
                shortlisted_id,
                application!inner (
                  application_id,
                  candidate_id
                )
              )
              `
            )
            .eq("interview_id", numericId)
            .eq(
              "shortlisted.application.candidate_id",
              candidate.candidate_id
            )
            .maybeSingle();

        if (interviewError) {
          throw interviewError;
        }

        if (!interviewData) {
          setError(
            "Interview not found or you do not have permission to view it."
          );
          return;
        }

        setInterview({
          interview_id: Number(
            interviewData.interview_id
          ),
          shortlisted_id: Number(
            interviewData.shortlisted_id
          ),
          interview_date:
            interviewData.interview_date,
          interview_time:
            interviewData.interview_time,
          mode: interviewData.mode,
          meeting_link:
            interviewData.meeting_link ?? null,
          status: interviewData.status,
        });
      } catch (err) {
        console.error(
          "Candidate interview details error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load interview details."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadInterview();
  }, [interviewId]);

  // ---------------------------------------------
  // LOADING
  // ---------------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={40}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="text-slate-400 mt-4">
            Loading interview details...
          </p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------
  // ERROR
  // ---------------------------------------------

  if (error || !interview) {
    return (
      <div className="min-h-screen bg-[#020617] text-white p-6">
        <div className="max-w-3xl mx-auto">

          <Link
            to="/candidate/interviews"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />
            Back to My Interviews
          </Link>

          <div className="mt-8 bg-[#111827] border border-red-500/20 rounded-2xl p-8 text-center">

            <AlertCircle
              size={45}
              className="text-red-400 mx-auto"
            />

            <h1 className="text-2xl font-bold mt-4">
              Unable to Load Interview
            </h1>

            <p className="text-red-400 mt-3">
              {error || "Interview not found."}
            </p>

          </div>

        </div>
      </div>
    );
  }

  // ---------------------------------------------
  // MAIN PAGE
  // ---------------------------------------------

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6">

      <div className="max-w-4xl mx-auto">

        {/* BACK */}

        <Link
          to="/candidate/interviews"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition mb-8"
        >
          <ArrowLeft size={18} />
          Back to My Interviews
        </Link>

        {/* HEADER */}

        <div className="mb-8">

          <p className="text-sm text-blue-400 font-medium uppercase">
            Candidate Portal
          </p>

          <h1 className="text-3xl md:text-4xl font-bold mt-2">
            Interview #{interview.interview_id}
          </h1>

          <p className="text-slate-400 mt-2">
            Complete details for your scheduled interview.
          </p>

        </div>

        {/* STATUS */}

        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 mb-6">

          <div className="flex items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <CheckCircle
                size={25}
                className="text-emerald-400"
              />

              <div>

                <p className="text-sm text-slate-500">
                  Interview Status
                </p>

                <p className="font-semibold mt-1">
                  {interview.status}
                </p>

              </div>

            </div>

            <span className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold">
              {interview.status}
            </span>

          </div>

        </div>

        {/* DETAILS */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* DATE */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <Calendar
              size={25}
              className="text-blue-400"
            />

            <p className="text-sm text-slate-500 mt-4">
              Interview Date
            </p>

            <p className="text-xl font-semibold mt-2">
              {interview.interview_date}
            </p>

          </div>

          {/* TIME */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <Clock
              size={25}
              className="text-blue-400"
            />

            <p className="text-sm text-slate-500 mt-4">
              Interview Time
            </p>

            <p className="text-xl font-semibold mt-2">
              {interview.interview_time}
            </p>

          </div>

          {/* MODE */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <Video
              size={25}
              className="text-blue-400"
            />

            <p className="text-sm text-slate-500 mt-4">
              Interview Mode
            </p>

            <p className="text-xl font-semibold mt-2">
              {interview.mode}
            </p>

          </div>

          {/* SHORTLISTED */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <p className="text-sm text-slate-500">
              Shortlisted ID
            </p>

            <p className="text-xl font-semibold mt-3">
              #{interview.shortlisted_id}
            </p>

          </div>

        </div>

        {/* MEETING */}

        {interview.mode === "Online" && (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 mt-6">

            <div className="flex items-center gap-3">

              <Video
                size={23}
                className="text-blue-400"
              />

              <h2 className="text-xl font-semibold">
                Online Interview
              </h2>

            </div>

            {interview.meeting_link ? (
              <div className="mt-5">

                <p className="text-slate-400 text-sm mb-3">
                  Use the following link to join your interview.
                </p>

                <a
                  href={interview.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
                >
                  <ExternalLink size={18} />
                  Join Interview
                </a>

              </div>
            ) : (
              <div className="mt-5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">

                <p className="text-yellow-400 text-sm">
                  The meeting link has not been added by HR yet.
                </p>

              </div>
            )}

          </div>
        )}

        {/* OFFLINE */}

        {interview.mode === "Offline" && (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 mt-6">

            <div className="flex items-center gap-3">

              <Calendar
                size={23}
                className="text-blue-400"
              />

              <h2 className="text-xl font-semibold">
                Offline Interview
              </h2>

            </div>

            <p className="text-slate-400 text-sm mt-4">
              Please attend the interview at the location communicated by HR.
            </p>

          </div>
        )}

      </div>

    </div>
  );
}