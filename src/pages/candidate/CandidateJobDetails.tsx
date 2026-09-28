import { useEffect, useState } from "react";
import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

// =====================================================
// JOB TYPE
// =====================================================

interface Job {
  job_id: number;
  admin_id: number;
  job_title: string;
  department: string | null;
  skills_required: string | null;
  experience_required: string | null;
  location: string | null;
  status: string;
  posted_date: string;
  closing_date: string | null;
}

// =====================================================
// CANDIDATE JOB DETAILS
// =====================================================

export default function CandidateJobDetails() {
  const navigate = useNavigate();

  const { jobId } =
    useParams<{ jobId: string }>();

  const [job, setJob] =
    useState<Job | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ===================================================
  // LOAD JOB
  // ===================================================

  useEffect(() => {
    const loadJob = async () => {
      if (!jobId) {
        setError("Invalid job ID.");
        setLoading(false);
        return;
      }

      const numericJobId = Number(jobId);

      if (!Number.isInteger(numericJobId)) {
        setError("Invalid job ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const {
          data,
          error: supabaseError,
        } = await supabase
          .from("job_posting")
          .select(
            `
            job_id,
            admin_id,
            job_title,
            department,
            skills_required,
            experience_required,
            location,
            status,
            posted_date,
            closing_date
            `
          )
          .eq("job_id", numericJobId)
          .single();

        if (supabaseError) {
          console.error(
            "Candidate job details error:",
            supabaseError
          );

          setError(
            "Unable to load job details."
          );

          setJob(null);
          return;
        }

        if (!data) {
          setError("Job not found.");
          setJob(null);
          return;
        }

        setJob(data as Job);
      } catch (err) {
        console.error(
          "Unexpected job details error:",
          err
        );

        setError(
          "Unable to load job details."
        );

        setJob(null);
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, [jobId]);

  // ===================================================
  // APPLY
  // ===================================================

  const handleApply = () => {
    if (!job) {
      return;
    }

    navigate(
      `/candidate/jobs/${job.job_id}/apply`
    );
  };

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (
    date: string | null
  ) => {
    if (!date) {
      return "Not specified";
    }

    const parsedDate = new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">

        <div className="text-center">

          <div className="w-10 h-10 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-5" />

          <div className="text-lg font-medium">
            Loading job details...
          </div>

          <p className="text-sm text-slate-400 mt-2">
            Please wait
          </p>

        </div>

      </div>
    );
  }

  // ===================================================
  // ERROR
  // ===================================================

  if (error || !job) {
    return (
      <div className="min-h-screen bg-[#020617] text-white p-6 flex items-center justify-center">

        <div className="w-full max-w-lg bg-[#111827] border border-slate-800 rounded-2xl p-8 text-center">

          <Briefcase
            size={48}
            className="mx-auto mb-4 text-slate-500"
          />

          <h1 className="text-2xl font-bold mb-2">
            Job Not Found
          </h1>

          <p className="text-slate-400 mb-6">
            {error ||
              "The job you are looking for does not exist."}
          </p>

          <button
            onClick={() =>
              navigate("/candidate/jobs")
            }
            className="bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
          >
            Back to Available Jobs
          </button>

        </div>

      </div>
    );
  }

  // ===================================================
  // CHECK JOB ACTIVE STATUS
  // ===================================================

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const closingDate = job.closing_date
    ? new Date(job.closing_date)
    : null;

  if (closingDate) {
    closingDate.setHours(0, 0, 0, 0);
  }

  const isActive =
    job.status.toLowerCase() === "active" &&
    (!closingDate ||
      closingDate >= today);

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="border-b border-slate-800 bg-[#0F172A] px-6 py-4">

        <div className="max-w-5xl mx-auto flex items-center justify-between">

          <button
            onClick={() =>
              navigate("/candidate/jobs")
            }
            className="flex items-center gap-2 text-slate-300 hover:text-white transition"
          >
            <ArrowLeft size={18} />

            <span className="text-sm font-medium">
              Back to Jobs
            </span>
          </button>

          <div className="font-bold text-xl">
            Intell
            <span className="text-blue-500">
              Hire
            </span>
          </div>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-5xl mx-auto p-6 md:p-8">

        {/* JOB HEADER */}

        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 md:p-8">

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">

            <div>

              <div className="flex items-center gap-3 mb-3">

                <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
                  <Briefcase size={24} />
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : "bg-red-500/10 text-red-400 border-red-500/20"
                  }`}
                >
                  {isActive
                    ? "Active"
                    : "Closed"}
                </span>

              </div>

              <h1 className="text-3xl font-bold">
                {job.job_title}
              </h1>

              <p className="text-slate-400 mt-2">
                {job.department ||
                  "General Department"}
              </p>

            </div>

            {/* APPLY */}

            <button
              onClick={handleApply}
              disabled={!isActive}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 px-6 py-3 rounded-xl font-semibold transition shadow-lg shadow-blue-600/20 disabled:shadow-none"
            >
              {isActive
                ? "Apply Now"
                : "Applications Closed"}
            </button>

          </div>

          {/* JOB INFORMATION */}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800">

            {/* LOCATION */}

            <div className="flex items-center gap-3">

              <MapPin
                size={20}
                className="text-blue-400"
              />

              <div>

                <p className="text-xs text-slate-500">
                  Location
                </p>

                <p className="text-sm text-slate-200">
                  {job.location ||
                    "Not specified"}
                </p>

              </div>

            </div>

            {/* EXPERIENCE */}

            <div className="flex items-center gap-3">

              <Clock
                size={20}
                className="text-indigo-400"
              />

              <div>

                <p className="text-xs text-slate-500">
                  Experience
                </p>

                <p className="text-sm text-slate-200">
                  {job.experience_required ||
                    "Not specified"}
                </p>

              </div>

            </div>

            {/* DEADLINE */}

            <div className="flex items-center gap-3">

              <Calendar
                size={20}
                className="text-amber-400"
              />

              <div>

                <p className="text-xs text-slate-500">
                  Application Deadline
                </p>

                <p className="text-sm text-slate-200">
                  {formatDate(
                    job.closing_date
                  )}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            SKILLS + SUMMARY
        ================================================= */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">

          {/* SKILLS */}

          <div className="md:col-span-2 bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <h2 className="text-xl font-semibold mb-5">
              Skills Required
            </h2>

            {job.skills_required ? (
              <div className="flex flex-wrap gap-2">

                {job.skills_required
                  .split(",")
                  .map(
                    (
                      skill,
                      index
                    ) => (
                      <span
                        key={`${skill}-${index}`}
                        className="px-3 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm"
                      >
                        {skill.trim()}
                      </span>
                    )
                  )}

              </div>
            ) : (
              <p className="text-slate-400">
                No specific skills listed.
              </p>
            )}

          </div>

          {/* SUMMARY */}

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">

            <h2 className="text-xl font-semibold mb-5">
              Job Summary
            </h2>

            <div className="space-y-4">

              {/* STATUS */}

              <div className="flex items-start gap-3">

                <CheckCircle
                  size={18}
                  className={
                    isActive
                      ? "text-emerald-400 mt-0.5"
                      : "text-red-400 mt-0.5"
                  }
                />

                <div>

                  <p className="text-xs text-slate-500">
                    Status
                  </p>

                  <p className="text-sm text-slate-200">
                    {isActive
                      ? "Active"
                      : "Closed"}
                  </p>

                </div>

              </div>

              {/* POSTED */}

              <div className="flex items-start gap-3">

                <Calendar
                  size={18}
                  className="text-blue-400 mt-0.5"
                />

                <div>

                  <p className="text-xs text-slate-500">
                    Posted
                  </p>

                  <p className="text-sm text-slate-200">
                    {formatDate(
                      job.posted_date
                    )}
                  </p>

                </div>

              </div>

              {/* DEPARTMENT */}

              <div className="flex items-start gap-3">

                <Briefcase
                  size={18}
                  className="text-indigo-400 mt-0.5"
                />

                <div>

                  <p className="text-xs text-slate-500">
                    Department
                  </p>

                  <p className="text-sm text-slate-200">
                    {job.department ||
                      "General"}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            BOTTOM APPLY
        ================================================= */}

        <div className="mt-6 bg-blue-600/10 border border-blue-500/20 rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          <div>

            <h2 className="text-lg font-semibold">
              Interested in this position?
            </h2>

            <p className="text-sm text-slate-400 mt-1">
              Submit your application to be
              considered for this role.
            </p>

          </div>

          <button
            onClick={handleApply}
            disabled={!isActive}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 px-6 py-3 rounded-xl font-semibold transition"
          >
            {isActive
              ? "Apply for this Job"
              : "Applications Closed"}
          </button>

        </div>

      </main>

    </div>
  );
}