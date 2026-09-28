import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Briefcase,
  Search,
  MapPin,
  Calendar,
  Award,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

// =====================================================
// JOB TYPE
// =====================================================

interface Job {
  job_id: number;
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
// CANDIDATE JOBS
// =====================================================

export default function CandidateJobs() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ===================================================
  // LOAD ACTIVE JOBS
  // ===================================================

  const loadJobs = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: supabaseError } = await supabase
        .from("job_posting")
        .select(
          `
          job_id,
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
        .eq("status", "active")
        .order("posted_date", {
          ascending: false,
        });

      if (supabaseError) {
        console.error(
          "Candidate jobs error:",
          supabaseError
        );

        setError("Unable to load available jobs.");
        setJobs([]);
        return;
      }

      setJobs((data ?? []) as Job[]);
    } catch (err) {
      console.error(
        "Unexpected candidate jobs error:",
        err
      );

      setError(
        "Something went wrong while loading jobs."
      );

      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // INITIAL LOAD
  // ===================================================

  useEffect(() => {
    loadJobs();
  }, []);

  // ===================================================
  // SEARCH
  // ===================================================

  const searchText = search
    .toLowerCase()
    .trim();

  const filteredJobs = jobs.filter((job) => {
    if (!searchText) {
      return true;
    }

    return (
      job.job_title
        ?.toLowerCase()
        .includes(searchText) ||
      job.department
        ?.toLowerCase()
        .includes(searchText) ||
      job.location
        ?.toLowerCase()
        .includes(searchText) ||
      job.skills_required
        ?.toLowerCase()
        .includes(searchText) ||
      job.experience_required
        ?.toLowerCase()
        .includes(searchText)
    );
  });

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (date: string | null) => {
    if (!date) {
      return "N/A";
    }

    const parsedDate = new Date(date);

    if (
      Number.isNaN(parsedDate.getTime())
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
  // RENDER
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="border-b border-slate-800 bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-6 py-5">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

            <div>
              <div className="flex items-center gap-3">

                <Briefcase
                  size={28}
                  className="text-blue-400"
                />

                <h1 className="text-3xl font-bold">
                  Available Jobs
                </h1>

              </div>

              <p className="text-slate-400 mt-2">
                Find opportunities that match
                your skills and experience.
              </p>
            </div>

            <button
              onClick={() =>
                navigate("/candidate/dashboard")
              }
              className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500 px-4 py-2.5 rounded-xl text-sm font-medium transition"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

          </div>

        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* SEARCH */}

        <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-5 mb-7">

          <div className="relative">

            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search by job title, department, location, skills..."
              className="w-full bg-[#020617] border border-slate-700 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-slate-500 outline-none focus:border-blue-500 transition"
            />

          </div>

          <div className="flex items-center justify-between mt-4">

            <p className="text-sm text-slate-400">
              {loading
                ? "Loading jobs..."
                : `${filteredJobs.length} job${
                    filteredJobs.length !== 1
                      ? "s"
                      : ""
                  } available`}
            </p>

            <button
              onClick={loadJobs}
              disabled={loading}
              className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

          </div>

        </div>

        {/* ERROR */}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-6">
            {error}
          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className="text-center py-20">

            <div className="w-10 h-10 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-5" />

            <p className="text-slate-400">
              Loading available jobs...
            </p>

          </div>
        )}

        {/* NO JOBS */}

        {!loading &&
          !error &&
          filteredJobs.length === 0 && (
            <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-12 text-center">

              <Briefcase
                size={50}
                className="mx-auto mb-5 text-slate-600"
              />

              <h2 className="text-xl font-semibold mb-2">
                No jobs found
              </h2>

              <p className="text-slate-400">
                {searchText
                  ? "Try a different search term."
                  : "There are currently no active job postings."}
              </p>

            </div>
          )}

        {/* JOB CARDS */}

        {!loading &&
          filteredJobs.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {filteredJobs.map((job) => (

                <div
                  key={job.job_id}
                  className="bg-[#0F172A] border border-slate-800 rounded-2xl p-6 hover:border-blue-500/50 transition flex flex-col"
                >

                  {/* TITLE */}

                  <div className="flex items-start justify-between gap-4">

                    <div>

                      <h2 className="text-xl font-semibold text-white">
                        {job.job_title}
                      </h2>

                      <span className="inline-block mt-2 bg-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-md">
                        {job.department || "General"}
                      </span>

                    </div>

                    <span className="shrink-0 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {job.status}
                    </span>

                  </div>

                  {/* INFORMATION */}

                  <div className="flex flex-wrap gap-5 mt-5 text-sm text-slate-400">

                    <div className="flex items-center gap-1.5">
                      <MapPin size={16} />

                      <span>
                        {job.location ||
                          "Not specified"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Award size={16} />

                      <span>
                        {job.experience_required ||
                          "Not specified"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Calendar size={16} />

                      <span>
                        Closes:{" "}
                        {formatDate(
                          job.closing_date
                        )}
                      </span>
                    </div>

                  </div>

                  {/* SKILLS */}

                  {job.skills_required && (
                    <div className="mt-5 pt-4 border-t border-slate-800">

                      <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
                        Skills Required
                      </p>

                      <p className="text-sm text-slate-300 line-clamp-2">
                        {job.skills_required}
                      </p>

                    </div>
                  )}

                  {/* FOOTER */}

                  <div className="mt-auto pt-5">

                    <div className="flex items-center justify-between mb-4">

                      <span className="text-xs text-slate-500">
                        Posted:{" "}
                        {formatDate(
                          job.posted_date
                        )}
                      </span>

                    </div>

                    <button
                      onClick={() =>
                        navigate(
                          `/candidate/jobs/${job.job_id}`
                        )
                      }
                      className="w-full bg-blue-600 hover:bg-blue-500 px-4 py-3 rounded-xl font-semibold transition"
                    >
                      View Job & Apply
                    </button>

                  </div>

                </div>

              ))}

            </div>
          )}

      </main>

    </div>
  );
}