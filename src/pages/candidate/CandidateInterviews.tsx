import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  Video,
  ExternalLink,
  Eye,
  AlertCircle,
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

interface Candidate {
  candidate_id: number;
}

interface Application {
  application_id: number;
}

interface Shortlisted {
  shortlisted_id: number;
}

function CandidateInterviews() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const loadInterviews = async (): Promise<void> => {
      try {
        setLoading(true);
        setError("");

        // Get logged-in user
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw new Error(userError.message);
        }

        if (!user || !user.email) {
          throw new Error("Candidate is not logged in.");
        }

        // Get candidate
        const { data: candidateData, error: candidateError } =
          await supabase
            .from("candidate")
            .select("candidate_id")
            .eq("email", user.email)
            .maybeSingle();

        if (candidateError) {
          throw new Error(candidateError.message);
        }

        const candidate = candidateData as Candidate | null;

        if (!candidate) {
          throw new Error(
            "Candidate profile was not found."
          );
        }

        // Get applications
        const {
          data: applicationData,
          error: applicationError,
        } = await supabase
          .from("application")
          .select("application_id")
          .eq(
            "candidate_id",
            candidate.candidate_id
          );

        if (applicationError) {
          throw new Error(applicationError.message);
        }

        const applications =
          (applicationData ?? []) as Application[];

        if (applications.length === 0) {
          setInterviews([]);
          return;
        }

        const applicationIds = applications.map(
          (application) =>
            application.application_id
        );

        // Get shortlisted records
        const {
          data: shortlistedData,
          error: shortlistedError,
        } = await supabase
          .from("shortlisted")
          .select("shortlisted_id")
          .in(
            "application_id",
            applicationIds
          );

        if (shortlistedError) {
          throw new Error(
            shortlistedError.message
          );
        }

        const shortlisted =
          (shortlistedData ?? []) as Shortlisted[];

        if (shortlisted.length === 0) {
          setInterviews([]);
          return;
        }

        const shortlistedIds = shortlisted.map(
          (item) => item.shortlisted_id
        );

        // Get interviews
        const {
          data: interviewData,
          error: interviewError,
        } = await supabase
          .from("interview")
          .select(
            "interview_id, shortlisted_id, interview_date, interview_time, mode, meeting_link, status"
          )
          .in(
            "shortlisted_id",
            shortlistedIds
          )
          .order("interview_date", {
            ascending: true,
          })
          .order("interview_time", {
            ascending: true,
          });

        if (interviewError) {
          throw new Error(
            interviewError.message
          );
        }

        const result =
          (interviewData ?? []) as Interview[];

        setInterviews(result);
      } catch (err: unknown) {
        console.error(
          "Candidate interviews error:",
          err
        );

        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError(
            "Unable to load interviews."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    void loadInterviews();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="text-slate-400 mt-4">
            Loading interviews...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <p className="text-sm text-blue-400 font-medium">
            CANDIDATE PORTAL
          </p>

          <h1 className="text-3xl font-bold mt-2">
            My Interviews
          </h1>

          <p className="text-slate-400 mt-2">
            View your scheduled interviews and meeting details.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-xl p-5 flex items-start gap-3">
            <AlertCircle
              size={20}
              className="text-red-400 mt-0.5"
            />

            <p className="text-red-400">
              {error}
            </p>
          </div>
        )}

        {!error && interviews.length === 0 && (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center">
            <Calendar
              size={40}
              className="text-slate-600 mx-auto"
            />

            <h2 className="text-xl font-semibold mt-4">
              No interviews scheduled
            </h2>

            <p className="text-slate-500 mt-2">
              You don't have any scheduled interviews yet.
            </p>

            <Link
              to="/candidate/dashboard"
              className="inline-flex mt-6 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition font-semibold"
            >
              Back to Dashboard
            </Link>
          </div>
        )}

        {interviews.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {interviews.map((interview) => (
              <div
                key={interview.interview_id}
                className="bg-[#111827] border border-slate-800 rounded-2xl p-6"
              >

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      INTERVIEW
                    </p>

                    <h2 className="text-xl font-bold mt-1">
                      Interview #{interview.interview_id}
                    </h2>
                  </div>

                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold">
                    {interview.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                  <div className="bg-[#020617] rounded-xl p-4">
                    <Calendar
                      size={20}
                      className="text-blue-400"
                    />

                    <p className="text-xs text-slate-500 mt-3">
                      DATE
                    </p>

                    <p className="font-semibold mt-1">
                      {interview.interview_date}
                    </p>
                  </div>

                  <div className="bg-[#020617] rounded-xl p-4">
                    <Clock
                      size={20}
                      className="text-blue-400"
                    />

                    <p className="text-xs text-slate-500 mt-3">
                      TIME
                    </p>

                    <p className="font-semibold mt-1">
                      {interview.interview_time}
                    </p>
                  </div>

                  <div className="bg-[#020617] rounded-xl p-4">
                    <Video
                      size={20}
                      className="text-blue-400"
                    />

                    <p className="text-xs text-slate-500 mt-3">
                      MODE
                    </p>

                    <p className="font-semibold mt-1">
                      {interview.mode}
                    </p>
                  </div>

                  <div className="bg-[#020617] rounded-xl p-4">
                    <p className="text-xs text-slate-500">
                      SHORTLISTED ID
                    </p>

                    <p className="font-semibold mt-2">
                      #{interview.shortlisted_id}
                    </p>
                  </div>

                </div>

                <div className="flex flex-wrap gap-3 mt-6">

                  <Link
                    to={`/candidate/interviews/${interview.interview_id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition font-medium"
                  >
                    <Eye size={17} />
                    View Details
                  </Link>

                  {interview.meeting_link && (
                    <a
                      href={interview.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 transition font-semibold"
                    >
                      <ExternalLink size={17} />
                      Join Interview
                    </a>
                  )}

                </div>

                {!interview.meeting_link &&
                  interview.mode === "Online" && (
                    <div className="mt-5 rounded-xl bg-yellow-500/5 border border-yellow-500/20 p-4">
                      <p className="text-sm text-yellow-400">
                        Meeting link has not been added yet.
                      </p>
                    </div>
                  )}

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}

export default CandidateInterviews;