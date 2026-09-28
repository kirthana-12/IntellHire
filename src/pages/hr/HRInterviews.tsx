import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  RefreshCw,
  Calendar,
  Clock,
  Video,
  Loader2,
  AlertCircle,
} from "lucide-react";

import {
  getInterviews,
  type Interview,
} from "../../services/hrservice";

export default function HRInterviews() {
  const navigate = useNavigate();

  const [interviews, setInterviews] =
    useState<Interview[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // =====================================================
  // LOAD INTERVIEWS
  // =====================================================

  async function loadInterviews() {
    try {
      setLoading(true);
      setError("");

      const data =
        await getInterviews();

      setInterviews(data);
    } catch (err) {
      console.error(
        "Load interviews error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load interviews."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadInterviews();
  }, []);

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* HEADER */}

      <header className="border-b border-slate-800 bg-[#0f172a]">

        <div className="max-w-7xl mx-auto px-6 py-5">

          <button
            type="button"
            onClick={() =>
              navigate("/hr/dashboard")
            }
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />

            <span className="text-sm font-medium">
              Back to Dashboard
            </span>

          </button>

        </div>

      </header>

      {/* MAIN */}

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* TITLE */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">

          <div>

            <div className="flex items-center gap-3">

              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">

                <Calendar
                  size={25}
                  className="text-blue-400"
                />

              </div>

              <div>

                <h1 className="text-3xl font-bold">
                  Interviews
                </h1>

                <p className="text-slate-400 mt-1">
                  Manage scheduled candidate interviews.
                </p>

              </div>

            </div>

          </div>

          <button
            type="button"
            onClick={() =>
              void loadInterviews()
            }
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 border border-slate-700 px-5 py-3 rounded-xl hover:bg-slate-800 disabled:opacity-50 transition"
          >

            <RefreshCw
              size={18}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh

          </button>

        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl p-4">

            <AlertCircle
              size={20}
              className="shrink-0"
            />

            <p className="text-sm">
              {error}
            </p>

          </div>
        )}

        {/* LOADING */}

        {loading ? (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">

            <Loader2
              size={38}
              className="animate-spin text-blue-500 mx-auto"
            />

            <p className="text-slate-400 mt-4">
              Loading interviews...
            </p>

          </div>
        ) : interviews.length === 0 ? (

          /* EMPTY */

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center">

            <Calendar
              size={50}
              className="mx-auto text-slate-600 mb-4"
            />

            <h2 className="text-xl font-semibold">
              No interviews scheduled
            </h2>

            <p className="text-slate-400 mt-2">
              Scheduled interviews will appear here.
            </p>

            <Link
              to="/hr/shortlisted"
              className="inline-flex items-center gap-2 mt-6 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-xl font-semibold transition"
            >
              View Shortlisted Candidates
            </Link>

          </div>

        ) : (

          /* TABLE */

          <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">

            <div className="overflow-x-auto">

              <table className="w-full">

                <thead className="bg-[#0f172a]">

                  <tr>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Interview
                    </th>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Shortlisted
                    </th>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Date
                    </th>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Time
                    </th>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Mode
                    </th>

                    <th className="p-4 text-left text-xs font-semibold text-slate-400 uppercase">
                      Status
                    </th>

                    <th className="p-4 text-center text-xs font-semibold text-slate-400 uppercase">
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {interviews.map(
                    (interview) => (

                      <tr
                        key={
                          interview.interview_id
                        }
                        className="border-t border-slate-800 hover:bg-slate-800/40 transition"
                      >

                        <td className="p-4">

                          <div className="flex items-center gap-2">

                            <Calendar
                              size={16}
                              className="text-blue-400"
                            />

                            <span className="font-medium">
                              #
                              {
                                interview.interview_id
                              }
                            </span>

                          </div>

                        </td>

                        <td className="p-4 text-slate-300">
                          #
                          {
                            interview.shortlisted_id
                          }
                        </td>

                        <td className="p-4">

                          <div className="flex items-center gap-2 text-slate-300">

                            <Calendar
                              size={15}
                              className="text-slate-500"
                            />

                            {
                              interview.interview_date
                            }

                          </div>

                        </td>

                        <td className="p-4">

                          <div className="flex items-center gap-2 text-slate-300">

                            <Clock
                              size={15}
                              className="text-slate-500"
                            />

                            {
                              interview.interview_time
                            }

                          </div>

                        </td>

                        <td className="p-4">

                          <div className="flex items-center gap-2">

                            <Video
                              size={15}
                              className="text-blue-400"
                            />

                            <span>
                              {
                                interview.mode
                              }
                            </span>

                          </div>

                        </td>

                        <td className="p-4">

                          <span
                            className={
                              interview.status ===
                              "Scheduled"
                                ? "inline-flex px-3 py-1 rounded-lg bg-blue-500/10 text-blue-400 text-xs font-semibold"
                                : interview.status ===
                                  "Completed"
                                ? "inline-flex px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-semibold"
                                : "inline-flex px-3 py-1 rounded-lg bg-red-500/10 text-red-400 text-xs font-semibold"
                            }
                          >
                            {
                              interview.status
                            }
                          </span>

                        </td>

                        <td className="p-4 text-center">

                          <Link
                            to={`/hr/interviews/${interview.interview_id}`}
                            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition"
                          >

                            <Eye
                              size={17}
                            />

                            View

                          </Link>

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}