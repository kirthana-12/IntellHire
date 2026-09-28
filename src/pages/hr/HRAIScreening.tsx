import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  getAIScreenings,
  getAIScreeningById,
  type AIScreening,
} from "../../services/hrservice";

interface LocationState {
  candidateId?: number;
  applicationId?: number;
  jobId?: number;
  screeningId?: number;
}

export default function HRAIScreening() {
  const location = useLocation();

  const state = (location.state as LocationState | null) ?? null;

  const [screenings, setScreenings] = useState<AIScreening[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setMessage("");

        /*
         * If this page was opened from Candidate Details / Candidates,
         * use the exact application ID that was passed.
         */
        if (state?.applicationId) {
          const screening = await getAIScreeningById(
            Number(state.applicationId)
          );

          if (screening) {
            setScreenings([screening]);
          } else {
            setScreenings([]);
            setMessage(
              "AI screening is not available for this application yet.\n\n" +
                "The resume will be screened automatically after application submission."
            );
          }

          return;
        }

        /*
         * If the page was opened directly without an application ID,
         * show all screening results.
         */
        const data = await getAIScreenings();
        setScreenings(data);
      } catch (error) {
        console.error("Failed to load AI screenings:", error);
        setMessage(
          "Unable to load AI screening results. Please try again."
        );
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [state?.applicationId]);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold">
          AI Resume Screening
        </h1>

        <p className="text-slate-400 mt-1 mb-8">
          Review AI-generated resume screening results.
        </p>

        {loading ? (
          <p className="text-slate-400">
            Loading screening results...
          </p>
        ) : message ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
            <p className="text-slate-300 whitespace-pre-line">
              {message}
            </p>

            <Link
              to="/hr/candidates"
              className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-lg"
            >
              Back to Candidates
            </Link>
          </div>
        ) : screenings.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
            No AI screening results available.
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-800">
                  <tr>
                    <th className="p-4 text-left">
                      Screening
                    </th>

                    <th className="p-4 text-left">
                      Application
                    </th>

                    <th className="p-4 text-left">
                      Skills
                    </th>

                    <th className="p-4 text-left">
                      AI Score
                    </th>

                    <th className="p-4 text-left">
                      Summary
                    </th>

                    <th className="p-4 text-left">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {screenings.map((item) => (
                    <tr
                      key={item.screening_id}
                      className="border-t border-slate-800"
                    >
                      <td className="p-4">
                        #{item.screening_id}
                      </td>

                      <td className="p-4">
                        #{item.application_id}
                      </td>

                      <td className="p-4 max-w-xs text-slate-300">
                        {item.extracted_skills || "Not available"}
                      </td>

                      <td className="p-4">
                        <span className="text-blue-400 font-bold">
                          {item.ai_score}
                        </span>
                      </td>

                      <td className="p-4 max-w-md text-slate-300">
                        {item.ai_summary || "No summary available"}
                      </td>

                      <td className="p-4">
                        <Link
                          to="/hr/shortlisted"
                          className="inline-block bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
                        >
                          Shortlist
                        </Link>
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