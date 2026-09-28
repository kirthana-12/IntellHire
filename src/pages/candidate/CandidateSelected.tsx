import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock3,
  LogOut,
  Mail,
  Sparkles,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabase";

import toast from "react-hot-toast";

// =====================================================
// TYPES
// =====================================================

interface SelectedApplication {
  application_id: number;
  candidate_id: number;
  job_id: number;
  applied_date: string | null;
  status: string;
}

interface Job {
  job_id: number;
  title: string;
  department: string | null;
  location: string | null;
  employment_type: string | null;
}

// =====================================================
// COMPONENT
// =====================================================

export default function CandidateSelected() {

  const navigate = useNavigate();

  const [userEmail, setUserEmail] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [
    selectedApplications,
    setSelectedApplications,
  ] = useState<SelectedApplication[]>(
    []
  );

  const [jobs, setJobs] =
    useState<Record<number, Job>>({});


  // ===================================================
  // LOAD SELECTED APPLICATIONS
  // ===================================================

  useEffect(() => {

    const loadSelectedApplications =
      async () => {

        try {

          setLoading(true);

          // =================================================
          // 1. GET LOGGED-IN USER
          // =================================================

          const {
            data: { user },
            error: userError,
          } =
            await supabase.auth.getUser();

          if (
            userError ||
            !user
          ) {

            navigate(
              "/candidate/login",
              {
                replace: true,
              }
            );

            return;
          }

          setUserEmail(
            user.email ?? ""
          );

          if (!user.email) {

            toast.error(
              "Candidate email not found."
            );

            return;
          }


          // =================================================
          // 2. FIND CANDIDATE
          // =================================================

          const {
            data: candidate,
            error: candidateError,
          } =
            await supabase
              .from("candidate")
              .select(
                "candidate_id"
              )
              .eq(
                "email",
                user.email
              )
              .maybeSingle();


          if (candidateError) {

            console.error(
              "Candidate lookup error:",
              candidateError
            );

            toast.error(
              "Unable to load candidate information."
            );

            return;
          }


          if (!candidate) {

            toast.error(
              "Candidate profile not found."
            );

            return;
          }


          const candidateId =
            Number(
              candidate.candidate_id
            );


          // =================================================
          // 3. GET APPLICATIONS
          //
          // IMPORTANT:
          // We now use application.status.
          // This is the same source used by
          // CandidateDashboard.
          // =================================================

          const {
            data: applications,
            error: applicationsError,
          } =
            await supabase
              .from("application")
              .select(
                "application_id, candidate_id, job_id, applied_date, status"
              )
              .eq(
                "candidate_id",
                candidateId
              )
              .order(
                "application_id",
                {
                  ascending: false,
                }
              );


          if (applicationsError) {

            console.error(
              "Applications error:",
              applicationsError
            );

            toast.error(
              "Unable to load applications."
            );

            return;
          }


          // =================================================
          // 4. FILTER SELECTED APPLICATIONS
          //
          // Case-insensitive so:
          // Selected
          // selected
          // SELECTED
          //
          // all work.
          // =================================================

          const selected =
            (applications ?? [])
              .filter(
                (application) =>
                  String(
                    application.status ??
                      ""
                  )
                    .trim()
                    .toLowerCase() ===
                  "selected"
              )
              .map(
                (application) => ({
                  application_id:
                    Number(
                      application.application_id
                    ),

                  candidate_id:
                    Number(
                      application.candidate_id
                    ),

                  job_id:
                    Number(
                      application.job_id
                    ),

                  applied_date:
                    application.applied_date ??
                    null,

                  status:
                    application.status ??
                    "Selected",
                })
              );


          setSelectedApplications(
            selected
          );


          // =================================================
          // 5. GET JOB DETAILS
          // =================================================

          const jobIds =
            selected
              .map(
                (application) =>
                  application.job_id
              )
              .filter(
                (id) =>
                  Number.isFinite(id) &&
                  id > 0
              );


          if (
            jobIds.length === 0
          ) {

            setJobs({});

            return;
          }


          const {
            data: jobData,
            error: jobError,
          } =
            await supabase
              .from("job_posting")
              .select(
                "job_id, title, department, location, employment_type"
              )
              .in(
                "job_id",
                jobIds
              );


          if (jobError) {

            console.error(
              "Job lookup error:",
              jobError
            );

          } else {

            const jobMap:
              Record<number, Job> =
              {};


            (
              jobData ?? []
            ).forEach(
              (job) => {

                jobMap[
                  Number(
                    job.job_id
                  )
                ] = {

                  job_id:
                    Number(
                      job.job_id
                    ),

                  title:
                    job.title ??
                    `Job #${job.job_id}`,

                  department:
                    job.department ??
                    null,

                  location:
                    job.location ??
                    null,

                  employment_type:
                    job.employment_type ??
                    null,
                };

              }
            );


            setJobs(
              jobMap
            );
          }


        } catch (error) {

          console.error(
            "Candidate selected page error:",
            error
          );

          toast.error(
            "Unable to load selected applications."
          );

        } finally {

          setLoading(false);

        }

      };


    void loadSelectedApplications();

  }, [navigate]);


  // ===================================================
  // LOGOUT
  // ===================================================

  const handleLogout =
    async () => {

      const {
        error,
      } =
        await supabase.auth.signOut();


      if (error) {

        console.error(
          "Logout error:",
          error
        );

        toast.error(
          "Unable to logout."
        );

        return;
      }


      toast.success(
        "Signed out successfully."
      );


      navigate(
        "/candidate/login",
        {
          replace: true,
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

          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="text-lg font-medium mt-4">
            Loading selected applications...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Checking your recruitment status
          </p>

        </div>

      </div>

    );
  }


  // ===================================================
  // MAIN PAGE
  // ===================================================

  return (

    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          {/* LOGO */}

          <button
            type="button"
            onClick={() =>
              navigate(
                "/candidate/dashboard"
              )
            }
            className="flex items-center gap-3"
          >

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">

              <Sparkles
                size={20}
                className="text-white"
              />

            </div>


            <div className="text-left">

              <div className="text-xl font-bold text-white">

                Intell
                <span className="text-blue-500">
                  Hire
                </span>

              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                Candidate Portal
              </div>

            </div>

          </button>


          {/* USER */}

          <div className="flex items-center gap-4">

            <div className="hidden sm:block text-right">

              <p className="text-[10px] text-slate-500">
                Logged in as
              </p>

              <p className="text-sm text-slate-200 max-w-[220px] truncate">
                {userEmail ||
                  "Candidate"}
              </p>

            </div>


            <button
              type="button"
              onClick={
                handleLogout
              }
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 border border-slate-700 text-sm transition"
            >

              <LogOut
                size={16}
              />

              <span className="hidden sm:inline">
                Logout
              </span>

            </button>

          </div>

        </div>

      </header>


      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* BACK */}

        <button
          type="button"
          onClick={() =>
            navigate(
              "/candidate/dashboard"
            )
          }
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6"
        >

          <ArrowLeft
            size={16}
          />

          Back to Dashboard

        </button>


        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#10251d] via-[#0f172a] to-[#080d18] p-7 md:p-9 mb-8">

          <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">

            <div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">

                <CheckCircle2
                  size={13}
                />

                Final Selection

              </div>


              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                Selected Applications
              </h1>


              <p className="text-slate-400 mt-2 max-w-2xl">
                Congratulations! These are the
                applications where you have been
                selected for the position.
              </p>

            </div>


            {/* COUNT */}

            <div className="px-5 py-4 rounded-2xl bg-slate-950/60 border border-emerald-500/20">

              <p className="text-xs text-slate-500">
                Selected
              </p>

              <p className="text-3xl font-bold text-emerald-400 mt-1">
                {
                  selectedApplications.length
                }
              </p>

            </div>

          </div>

        </section>


        {/* =================================================
            NO SELECTION
        ================================================= */}

        {
          selectedApplications.length ===
          0 ? (

            <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-10 text-center">

              <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto">

                <CheckCircle2
                  size={30}
                  className="text-slate-500"
                />

              </div>


              <h2 className="text-xl font-semibold text-white mt-5">
                No final selections yet
              </h2>


              <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
                Your selected applications will
                appear here once the recruitment
                team marks your application as
                selected.
              </p>


              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/candidate/jobs"
                  )
                }
                className="mt-6 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-3 rounded-xl font-semibold transition"
              >

                <Briefcase
                  size={17}
                />

                Browse Jobs

              </button>

            </section>

          ) : (

            /* =================================================
               SELECTED APPLICATIONS
            ================================================= */

            <section className="space-y-4">

              {
                selectedApplications.map(
                  (application) => {

                    const job =
                      jobs[
                        application.job_id
                      ];


                    return (

                      <article
                        key={
                          application.application_id
                        }
                        className="relative overflow-hidden bg-[#0f172a] border border-emerald-500/20 rounded-2xl p-6 hover:border-emerald-500/40 transition"
                      >

                        <div className="absolute -right-20 -top-20 w-56 h-56 bg-emerald-500/5 rounded-full blur-3xl" />


                        <div className="relative">

                          {/* JOB TITLE */}

                          <div className="flex items-start gap-4">

                            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">

                              <Briefcase
                                size={23}
                                className="text-emerald-400"
                              />

                            </div>


                            <div className="flex-1">

                              <div className="flex flex-wrap items-center gap-2">

                                <h2 className="text-xl font-bold text-white">

                                  {
                                    job?.title ??
                                    `Job #${application.job_id}`
                                  }

                                </h2>


                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">

                                  <CheckCircle2
                                    size={12}
                                  />

                                  Selected

                                </span>

                              </div>


                              <p className="text-xs text-slate-500 mt-2">

                                Application #
                                {
                                  application.application_id
                                }

                              </p>

                            </div>

                          </div>


                          {/* JOB INFORMATION */}

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">

                            {/* DEPARTMENT */}

                            <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4">

                              <p className="text-xs text-slate-500">
                                Department
                              </p>

                              <p className="text-sm text-white font-medium mt-1">

                                {
                                  job?.department ??
                                  "Not specified"
                                }

                              </p>

                            </div>


                            {/* LOCATION */}

                            <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4">

                              <p className="text-xs text-slate-500">
                                Location
                              </p>

                              <p className="text-sm text-white font-medium mt-1">

                                {
                                  job?.location ??
                                  "Not specified"
                                }

                              </p>

                            </div>


                            {/* EMPLOYMENT */}

                            <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4">

                              <p className="text-xs text-slate-500">
                                Employment
                              </p>

                              <p className="text-sm text-white font-medium mt-1">

                                {
                                  job?.employment_type ??
                                  "Not specified"
                                }

                              </p>

                            </div>


                            {/* APPLIED DATE */}

                            <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4">

                              <p className="text-xs text-slate-500">
                                Applied On
                              </p>

                              <p className="text-sm text-white font-medium mt-1">

                                {
                                  application.applied_date
                                    ? new Date(
                                        application.applied_date
                                      ).toLocaleDateString(
                                        "en-IN",
                                        {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        }
                                      )
                                    : "Not available"
                                }

                              </p>

                            </div>

                          </div>


                          {/* SUCCESS MESSAGE */}

                          <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

                            <div className="flex items-start gap-3">

                              <CheckCircle2
                                size={19}
                                className="text-emerald-400 mt-0.5"
                              />

                              <div>

                                <p className="text-sm font-semibold text-emerald-300">
                                  You have been selected
                                </p>

                                <p className="text-sm text-slate-400 mt-1">
                                  The recruitment team has
                                  marked this application as
                                  selected. Please check your
                                  email and interview section
                                  for further instructions.
                                </p>

                              </div>

                            </div>

                          </div>


                          {/* FOOTER */}

                          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-5 border-t border-slate-800">

                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">

                              <span className="inline-flex items-center gap-1.5">

                                <Clock3
                                  size={14}
                                />

                                Status:

                                <span className="text-emerald-400">
                                  Selected
                                </span>

                              </span>

                            </div>


                            <div className="flex flex-wrap gap-2">

                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    "/candidate/interviews"
                                  )
                                }
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
                              >

                                <Calendar
                                  size={15}
                                />

                                View Interviews

                              </button>


                              <a
                                href={`mailto:${userEmail}`}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition"
                              >

                                <Mail
                                  size={15}
                                />

                                Email

                              </a>

                            </div>

                          </div>

                        </div>

                      </article>

                    );

                  }
                )
              }

            </section>

          )
        }

      </main>

    </div>

  );
}