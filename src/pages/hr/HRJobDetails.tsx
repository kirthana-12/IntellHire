import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  getJobById,
  type Job,
} from "../../services/hrservice";

export default function HRJobDetails() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadJob() {
      if (!jobId) {
        setError("Job ID is missing.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getJobById(Number(jobId));

        if (!data) {
          setError("Job not found.");
          setJob(null);
        } else {
          setJob(data);
        }
      } catch (err) {
        console.error("Error loading job:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load job details."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadJob();
  }, [jobId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">

          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="mt-4 text-slate-400">
            Loading job details...
          </p>

        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-slate-950 text-white p-6">

        <div className="max-w-4xl mx-auto">

          <Link
            to="/hr/jobs"
            className="text-blue-400 hover:text-blue-300"
          >
            ← Back to Jobs
          </Link>

          <div className="mt-8 bg-slate-900 border border-red-500/30 rounded-2xl p-8">

            <h1 className="text-2xl font-bold text-red-400">
              Job Not Found
            </h1>

            <p className="text-slate-400 mt-2">
              {error || "The requested job could not be found."}
            </p>

          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">

      <div className="max-w-5xl mx-auto">

        {/* HEADER */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>

            <Link
              to="/hr/jobs"
              className="text-blue-400 hover:text-blue-300 text-sm"
            >
              ← Back to Jobs
            </Link>

            <h1 className="text-3xl font-bold mt-3">
              {job.job_title}
            </h1>

            <p className="text-slate-400 mt-1">
              Job ID: #{job.job_id}
            </p>

          </div>

          <button
            type="button"
            onClick={() =>
              navigate(`/hr/jobs/${job.job_id}/edit`)
            }
            className="bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-xl font-medium"
          >
            Edit Job
          </button>

        </div>

        {/* INFORMATION */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

            <h2 className="text-xl font-semibold mb-6">
              Job Information
            </h2>

            <div className="space-y-5">

              <div>
                <p className="text-sm text-slate-500">
                  Job Title
                </p>

                <p className="text-lg font-medium mt-1">
                  {job.job_title}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Department
                </p>

                <p className="text-lg mt-1">
                  {job.department}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Location
                </p>

                <p className="text-lg mt-1">
                  {job.location}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Experience Required
                </p>

                <p className="text-lg mt-1">
                  {job.experience_required}
                </p>
              </div>

            </div>

          </div>

          {/* POSTING DETAILS */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

            <h2 className="text-xl font-semibold mb-6">
              Posting Details
            </h2>

            <div className="space-y-5">

              <div>

                <p className="text-sm text-slate-500">
                  Status
                </p>

                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                  {job.status}
                </span>

              </div>

              <div>

                <p className="text-sm text-slate-500">
                  Posted Date
                </p>

                <p className="text-lg mt-1">
                  {job.posted_date}
                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">
                  Closing Date
                </p>

                <p className="text-lg mt-1">
                  {job.closing_date}
                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">
                  Admin ID
                </p>

                <p className="text-lg mt-1">
                  #{job.admin_id}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* SKILLS */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-6">

          <h2 className="text-xl font-semibold mb-4">
            Required Skills
          </h2>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-300 whitespace-pre-wrap">
            {job.skills_required || "No skills specified."}
          </div>

        </div>

        {/* ACTIONS */}

        <div className="flex flex-wrap gap-4 mt-8">

          <button
            type="button"
            onClick={() =>
              navigate(`/hr/jobs/${job.job_id}/edit`)
            }
            className="bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-xl font-medium"
          >
            Edit Job
          </button>

          <Link
            to="/hr/jobs"
            className="border border-slate-700 hover:bg-slate-900 px-5 py-3 rounded-xl font-medium"
          >
            Back to Jobs
          </Link>

        </div>

      </div>
    </div>
  );
}