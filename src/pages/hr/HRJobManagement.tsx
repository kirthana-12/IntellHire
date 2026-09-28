import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Briefcase,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

import { getCurrentHRAdmin } from "../../services/hrAdminService";
import {
  getJobsByAdmin,
  deleteJob,
  type Job,
} from "../../services/jobService";

export default function HRJobManagement() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  /* =====================================================
     LOAD JOBS
  ===================================================== */

  const loadJobs = async () => {
    try {
      setLoading(true);

      const {
        data: admin,
        error: adminError,
      } = await getCurrentHRAdmin();

      if (adminError || !admin) {
        console.error("HR admin error:", adminError);

        toast.error(
          "Unable to identify the logged-in HR admin."
        );

        return;
      }

      const adminId = Number(
        (admin as { admin_id: number }).admin_id
      );

      if (!adminId || Number.isNaN(adminId)) {
        toast.error("Invalid HR admin ID.");
        return;
      }

      const {
        data,
        error,
      } = await getJobsByAdmin(adminId);

      if (error) {
        console.error("Get jobs error:", error);

        toast.error(
          error.message || "Failed to load jobs."
        );

        return;
      }

      setJobs(data ?? []);
    } catch (error) {
      console.error("Unexpected error:", error);

      toast.error(
        "Something went wrong while loading jobs."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     LOAD ON PAGE OPEN
  ===================================================== */

  useEffect(() => {
    loadJobs();
  }, []);

  /* =====================================================
     DELETE JOB
  ===================================================== */

  const handleDelete = async (jobId: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const {
        error,
      } = await deleteJob(jobId);

      if (error) {
        console.error("Delete job error:", error);

        toast.error(
          error.message || "Failed to delete job."
        );

        return;
      }

      toast.success(
        "Job deleted successfully."
      );

      setJobs((currentJobs) =>
        currentJobs.filter(
          (job) => job.job_id !== jobId
        )
      );
    } catch (error) {
      console.error(
        "Unexpected delete error:",
        error
      );

      toast.error(
        "Something went wrong while deleting the job."
      );
    }
  };

  /* =====================================================
     FILTER JOBS
  ===================================================== */

  const filteredJobs = jobs.filter((job) => {
    const searchValue = search
      .trim()
      .toLowerCase();

    const matchesSearch =
      job.job_title
        .toLowerCase()
        .includes(searchValue) ||
      job.department
        .toLowerCase()
        .includes(searchValue) ||
      job.location
        .toLowerCase()
        .includes(searchValue) ||
      job.skills_required
        .toLowerCase()
        .includes(searchValue);

    const matchesStatus =
      statusFilter === "All" ||
      job.status.toLowerCase() ===
        statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  /* =====================================================
     DATE FORMAT
  ===================================================== */

  const formatDate = (
    dateValue: string
  ) => {
    if (!dateValue) {
      return "-";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  /* =====================================================
     UI
  ===================================================== */

  return (
    <div className="min-h-screen bg-[#020617] text-white px-4 py-8">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>
            <h1 className="text-3xl font-bold">
              Job Management
            </h1>

            <p className="mt-2 text-slate-400">
              Manage your recruitment job postings.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate("/hr/create-job")
            }
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 transition font-semibold"
          >
            <Plus size={20} />
            Create Job
          </button>

        </div>

        {/* SEARCH AND FILTER */}

        <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 mb-6">

          <div className="flex flex-col md:flex-row gap-4">

            <div className="relative flex-1">

              <Search
                size={20}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by job title, department, skills or location..."
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">
                All Status
              </option>

              <option value="Active">
                Active
              </option>

              <option value="Closed">
                Closed
              </option>
            </select>

          </div>

        </div>

        {/* JOB COUNT */}

        {!loading && (
          <p className="text-sm text-slate-400 mb-4">
            Showing {filteredJobs.length}{" "}
            {filteredJobs.length === 1
              ? "job"
              : "jobs"}
          </p>
        )}

        {/* LOADING */}

        {loading && (
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-12 text-center">
            <p className="text-slate-400">
              Loading jobs...
            </p>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading &&
          filteredJobs.length === 0 && (
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-12 text-center">

              <Briefcase
                size={48}
                className="mx-auto text-slate-600 mb-4"
              />

              <h2 className="text-xl font-semibold">
                No jobs found
              </h2>

              <p className="text-slate-400 mt-2">
                {jobs.length === 0
                  ? "You have not created any job postings yet."
                  : "No jobs match your search or filter."}
              </p>

              {jobs.length === 0 && (
                <button
                  type="button"
                  onClick={() =>
                    navigate("/hr/create-job")
                  }
                  className="mt-6 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold"
                >
                  Create Your First Job
                </button>
              )}

            </div>
          )}

        {/* JOB CARDS */}

        {!loading &&
          filteredJobs.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {filteredJobs.map((job) => (
                <div
                  key={job.job_id}
                  className="bg-[#111827] border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition"
                >

                  {/* TITLE AND STATUS */}

                  <div className="flex justify-between gap-4">

                    <div>
                      <h2 className="text-xl font-semibold">
                        {job.job_title}
                      </h2>

                      <p className="text-blue-400 mt-1">
                        {job.department}
                      </p>
                    </div>

                    <span
                      className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${
                        job.status.toLowerCase() ===
                        "active"
                          ? "bg-green-500/10 text-green-400"
                          : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      {job.status}
                    </span>

                  </div>

                  {/* JOB DETAILS */}

                  <div className="mt-5 space-y-3 text-sm">

                    <p>
                      <span className="text-slate-500">
                        Skills:
                      </span>{" "}
                      <span className="text-slate-300">
                        {job.skills_required}
                      </span>
                    </p>

                    <p>
                      <span className="text-slate-500">
                        Experience:
                      </span>{" "}
                      <span className="text-slate-300">
                        {job.experience_required}
                      </span>
                    </p>

                    <p>
                      <span className="text-slate-500">
                        Location:
                      </span>{" "}
                      <span className="text-slate-300">
                        {job.location}
                      </span>
                    </p>

                  </div>

                  {/* DATES */}

                  <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-sm">

                    <div>
                      <p className="text-slate-500">
                        Posted
                      </p>

                      <p className="text-slate-300 mt-1">
                        {formatDate(
                          job.posted_date
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">
                        Closing
                      </p>

                      <p className="text-slate-300 mt-1">
                        {formatDate(
                          job.closing_date
                        )}
                      </p>
                    </div>

                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="mt-5 flex flex-wrap gap-2">

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/hr/jobs/${job.job_id}`
                        )
                      }
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
                    >
                      <Eye size={16} />
                      View
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/hr/jobs/${job.job_id}/edit`
                        )
                      }
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600/10 text-blue-400 hover:bg-blue-600/20 text-sm"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(
                          job.job_id
                        )
                      }
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600/10 text-red-400 hover:bg-red-600/20 text-sm"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>

                  </div>

                </div>
              ))}

            </div>
          )}

      </div>
    </div>
  );
}