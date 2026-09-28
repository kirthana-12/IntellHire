import { useEffect, useState } from "react";
import { getActiveJobs } from "../../services/dashboardService";

interface Job {
  job_id: string;
  job_title: string;
  department: string;
  location: string;
  status: string;
  posted_date: string;
  closing_date: string;
}

function JobTable() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadJobs() {
      setLoading(true);
      setError("");

      const result = await getActiveJobs();

      if (result.error) {
        console.error("Error loading jobs:", result.error);
        setError("Unable to load jobs");
        setLoading(false);
        return;
      }

      setJobs(result.data || []);
      setLoading(false);
    }

    loadJobs();
  }, []);

  const formatDate = (date: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <span className="inline-flex rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow">
          Active Job Postings
        </span>

        <button
          type="button"
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          + New Job
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="py-10 text-center text-sm text-slate-500">
          Loading jobs...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && jobs.length === 0 && (
        <div className="py-10 text-center">
          <p className="font-semibold text-slate-700">
            No active jobs found
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Active job postings will appear here.
          </p>
        </div>
      )}

      {/* Jobs Table */}
      {!loading && !error && jobs.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-3">
                  Role
                </th>

                <th className="px-3 py-3">
                  Department
                </th>

                <th className="px-3 py-3">
                  Location
                </th>

                <th className="px-3 py-3">
                  Posted
                </th>

                <th className="px-3 py-3">
                  Closing Date
                </th>

                <th className="px-3 py-3">
                  Status
                </th>

                <th className="px-3 py-3">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {jobs.map((job) => (
                <tr
                  key={job.job_id}
                  className="border-b border-slate-100 transition hover:bg-slate-50"
                >
                  {/* Role */}
                  <td className="px-3 py-4">
                    <p className="font-semibold text-slate-800">
                      {job.job_title}
                    </p>
                  </td>

                  {/* Department */}
                  <td className="px-3 py-4">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                      {job.department || "—"}
                    </span>
                  </td>

                  {/* Location */}
                  <td className="px-3 py-4 text-sm text-slate-700">
                    {job.location || "—"}
                  </td>

                  {/* Posted Date */}
                  <td className="px-3 py-4 text-sm text-slate-600">
                    {formatDate(job.posted_date)}
                  </td>

                  {/* Closing Date */}
                  <td className="px-3 py-4 text-sm text-slate-600">
                    {formatDate(job.closing_date)}
                  </td>

                  {/* Status */}
                  <td className="px-3 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        job.status?.toLowerCase() === "active"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-orange-50 text-orange-600"
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>

                  {/* Action */}
                  <td className="px-3 py-4">
                    <button
                      type="button"
                      className="rounded-lg border border-indigo-200 px-4 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default JobTable;