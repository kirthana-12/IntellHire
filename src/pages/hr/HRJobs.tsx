import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
} from "lucide-react";

import {
  getJobs,
  deleteJob,
  type Job,
} from "../../services/hrservice";

export default function HRJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadJobs() {
    try {
      setLoading(true);
      setError("");

      const data = await getJobs();
      setJobs(data);
    } catch (err) {
      console.error(err);
      setError("Unable to load jobs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadJobs();
  }, []);

  async function handleDelete(jobId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job?"
    );

    if (!confirmed) return;

    try {
      await deleteJob(jobId);
      setJobs((current) =>
        current.filter((job) => job.job_id !== jobId)
      );
    } catch (err) {
      console.error(err);
      alert("Unable to delete job.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Job Management
            </h1>

            <p className="text-slate-400 mt-1">
              Create and manage your recruitment jobs.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => void loadJobs()}
              className="flex items-center gap-2 border border-slate-700 px-4 py-2 rounded-xl hover:bg-slate-800"
            >
              <RefreshCw size={18} />
              Refresh
            </button>

            <Link
              to="/hr/jobs/create"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl"
            >
              <Plus size={18} />
              Create Job
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-slate-400">
            Loading jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
            <h2 className="text-xl font-semibold">
              No jobs found
            </h2>

            <p className="text-slate-400 mt-2">
              Create your first recruitment job.
            </p>

            <Link
              to="/hr/jobs/create"
              className="inline-flex mt-5 bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-xl"
            >
              Create Job
            </Link>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-800">
                  <tr>
                    <th className="p-4 text-left">Job</th>
                    <th className="p-4 text-left">Department</th>
                    <th className="p-4 text-left">Location</th>
                    <th className="p-4 text-left">Status</th>
                    <th className="p-4 text-left">Posted</th>
                    <th className="p-4 text-left">Closing</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {jobs.map((job) => (
                    <tr
                      key={job.job_id}
                      className="border-t border-slate-800 hover:bg-slate-800/50"
                    >
                      <td className="p-4">
                        <div className="font-semibold">
                          {job.job_title}
                        </div>

                        <div className="text-xs text-slate-500">
                          Job #{job.job_id}
                        </div>
                      </td>

                      <td className="p-4 text-slate-300">
                        {job.department}
                      </td>

                      <td className="p-4 text-slate-300">
                        {job.location}
                      </td>

                      <td className="p-4">
                        <span className="px-3 py-1 rounded-full text-sm bg-blue-500/10 text-blue-400">
                          {job.status}
                        </span>
                      </td>

                      <td className="p-4 text-slate-400">
                        {job.posted_date}
                      </td>

                      <td className="p-4 text-slate-400">
                        {job.closing_date}
                      </td>

                      <td className="p-4">
                        <div className="flex justify-center gap-2">

                          <Link
                            to={`/hr/jobs/${job.job_id}`}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
                            title="View"
                          >
                            <Eye size={18} />
                          </Link>

                          <Link
                            to={`/hr/jobs/${job.job_id}/edit`}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
                            title="Edit"
                          >
                            <Pencil size={18} />
                          </Link>

                          <button
                            onClick={() =>
                              void handleDelete(job.job_id)
                            }
                            className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}