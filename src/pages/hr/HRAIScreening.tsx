import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";

interface LocationState {
  candidateId?: number;
  applicationId?: number;
  jobId?: number;
  screeningId?: number;
}

interface AIScreening {
  screening_id: number;
  application_id: number;
  extracted_skills: string | null;
  ai_score: number | null;
  ai_summary: string | null;
}

export default function HRAIScreening() {
  const location = useLocation();

  const state =
    (location.state as LocationState | null) ?? null;

  const [screenings, setScreenings] = useState<
    AIScreening[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // =========================================================
  // LOAD AI SCREENING
  // =========================================================

  useEffect(() => {
    const loadAIScreening = async () => {
      try {
        setLoading(true);
        setMessage("");
        setScreenings([]);

        // =====================================================
        // SPECIFIC APPLICATION
        // =====================================================

        if (
          state?.applicationId !== undefined &&
          state?.applicationId !== null
        ) {
          const applicationId = Number(
            state.applicationId
          );

          console.log(
            "======================================"
          );

          console.log(
            "Loading AI screening"
          );

          console.log(
            "Application ID:",
            applicationId
          );

          console.log(
            "Candidate ID:",
            state.candidateId
          );

          console.log(
            "Job ID:",
            state.jobId
          );

          console.log(
            "======================================"
          );

          // IMPORTANT:
          //
          // Search by APPLICATION ID.
          //
          // Do NOT search by candidate_id.
          // Do NOT search by resume_id.
          // Do NOT treat application_id as screening_id.

          const {
            data,
            error,
          } = await supabase
            .from("ai_resume_screening")
            .select(
              `
                screening_id,
                application_id,
                extracted_skills,
                ai_score,
                ai_summary
              `
            )
            .eq(
              "application_id",
              applicationId
            )
            .order("screening_id", {
              ascending: false,
            })
            .limit(1);

          if (error) {
            console.error(
              "AI screening database error:",
              error
            );

            setMessage(
              "Unable to load AI screening results. Please try again."
            );

            return;
          }

          console.log(
            "AI screening result:",
            data
          );

          // ===================================================
          // NO SCREENING FOUND
          // ===================================================

          if (
            !data ||
            data.length === 0
          ) {
            setMessage(
              "AI screening is not available for this application yet.\n\n" +
                "The resume will be screened automatically after application submission."
            );

            return;
          }

          // ===================================================
          // VERIFY APPLICATION ID
          // ===================================================

          const screening =
            data.find(
              (item) =>
                Number(
                  item.application_id
                ) === applicationId
            );

          if (!screening) {
            console.error(
              "Screening does not belong to application:",
              applicationId
            );

            setMessage(
              "No AI screening result was found for this application."
            );

            return;
          }

          // ===================================================
          // CONVERT DATA TO SAFE FORMAT
          // ===================================================

          const safeScreening: AIScreening =
            {
              screening_id: Number(
                screening.screening_id
              ),

              application_id: Number(
                screening.application_id
              ),

              extracted_skills:
                screening.extracted_skills ??
                null,

              ai_score:
                screening.ai_score !==
                  null &&
                screening.ai_score !==
                  undefined
                  ? Number(
                      screening.ai_score
                    )
                  : null,

              ai_summary:
                screening.ai_summary ??
                null,
            };

          // ===================================================
          // SET ONLY THIS APPLICATION'S SCREENING
          // ===================================================

          setScreenings([
            safeScreening,
          ]);

          return;
        }

        // =====================================================
        // NO APPLICATION ID
        // SHOW ALL SCREENINGS
        // =====================================================

        console.log(
          "No application ID supplied."
        );

        console.log(
          "Loading all AI screenings."
        );

        const {
          data,
          error,
        } = await supabase
          .from("ai_resume_screening")
          .select(
            `
              screening_id,
              application_id,
              extracted_skills,
              ai_score,
              ai_summary
            `
          )
          .order("screening_id", {
            ascending: false,
          });

        if (error) {
          console.error(
            "All AI screenings error:",
            error
          );

          setMessage(
            "Unable to load AI screening results. Please try again."
          );

          return;
        }

        const safeData: AIScreening[] =
          (data ?? []).map(
            (item) => ({
              screening_id: Number(
                item.screening_id
              ),

              application_id: Number(
                item.application_id
              ),

              extracted_skills:
                item.extracted_skills ??
                null,

              ai_score:
                item.ai_score !==
                  null &&
                item.ai_score !==
                  undefined
                  ? Number(
                      item.ai_score
                    )
                  : null,

              ai_summary:
                item.ai_summary ??
                null,
            })
          );

        setScreenings(
          safeData
        );
      } catch (error) {
        console.error(
          "Failed to load AI screenings:",
          error
        );

        setMessage(
          "Unable to load AI screening results. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadAIScreening();
  }, [state?.applicationId]);

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">

      <div className="max-w-7xl mx-auto">

        {/* ===================================================
            HEADER
        =================================================== */}

        <div className="mb-8">

          <h1 className="text-3xl font-bold">
            AI Resume Screening
          </h1>

          <p className="text-slate-400 mt-1">
            Review AI-generated resume screening
            results.
          </p>

          {/* SPECIFIC APPLICATION */}

          {state?.applicationId !==
            undefined &&
            state?.applicationId !==
              null && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20">

                <span className="text-sm text-blue-400">
                  Application #
                  {
                    state.applicationId
                  }
                </span>

                {state.jobId !==
                  undefined && (
                  <span className="text-sm text-slate-500">
                    •
                  </span>
                )}

                {state.jobId !==
                  undefined && (
                  <span className="text-sm text-slate-400">
                    Job #
                    {state.jobId}
                  </span>
                )}

              </div>
            )}

        </div>

        {/* ===================================================
            LOADING
        =================================================== */}

        {loading ? (

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">

            <div className="flex justify-center">

              <div className="w-8 h-8 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin" />

            </div>

            <p className="text-slate-400 mt-4">
              Loading screening results...
            </p>

          </div>

        ) : message ? (

          /* =================================================
             MESSAGE
          ================================================= */

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">

            <p className="text-slate-300 whitespace-pre-line">
              {message}
            </p>

            <Link
              to="/hr/candidates"
              className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-lg transition"
            >
              Back to Candidates
            </Link>

          </div>

        ) : screenings.length ===
          0 ? (

          /* =================================================
             NO RESULTS
          ================================================= */

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">

            <p className="text-slate-400">
              No AI screening results
              available.
            </p>

            <Link
              to="/hr/candidates"
              className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-lg transition"
            >
              Back to Candidates
            </Link>

          </div>

        ) : (

          /* =================================================
             RESULTS
          ================================================= */

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

            <div className="overflow-x-auto">

              <table className="w-full">

                {/* TABLE HEADER */}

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

                {/* TABLE BODY */}

                <tbody>

                  {screenings.map(
                    (item) => (

                      <tr
                        key={
                          item.screening_id
                        }
                        className="border-t border-slate-800 hover:bg-slate-800/40 transition"
                      >

                        {/* SCREENING */}

                        <td className="p-4">

                          <span className="text-slate-300">
                            #
                            {
                              item.screening_id
                            }
                          </span>

                        </td>

                        {/* APPLICATION */}

                        <td className="p-4">

                          <span className="text-blue-400 font-medium">
                            #
                            {
                              item.application_id
                            }
                          </span>

                        </td>

                        {/* SKILLS */}

                        <td className="p-4 max-w-xs">

                          <p className="text-slate-300 break-words">

                            {item.extracted_skills ||
                              "Not available"}

                          </p>

                        </td>

                        {/* AI SCORE */}

                        <td className="p-4">

                          {item.ai_score !==
                          null ? (

                            <span className="text-blue-400 font-bold text-lg">
                              {
                                item.ai_score
                              }
                            </span>

                          ) : (

                            <span className="text-slate-500">
                              N/A
                            </span>

                          )}

                        </td>

                        {/* SUMMARY */}

                        <td className="p-4 max-w-md">

                          <p className="text-slate-300">

                            {item.ai_summary ||
                              "No summary available"}

                          </p>

                        </td>

                        {/* ACTION */}

                        <td className="p-4">

                          <Link
                            to="/hr/shortlisted"
                            state={{
                              applicationId:
                                item.application_id,
                            }}
                            className="inline-block bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition"
                          >
                            Shortlist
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

      </div>

    </div>
  );
}