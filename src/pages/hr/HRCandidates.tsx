import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

import {
  Users,
  Search,
  Eye,
  ArrowLeft,
  LogOut,
  Sparkles,
  UserCheck,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

interface Candidate {
  candidate_id: number;
  name: string;
  email: string;
  phone: string;
  education: string;
  experience: string;
  skills: string;
}

interface Application {
  application_id: number;
  candidate_id: number | null;
  job_id: number | null;
  applied_date: string | null;
}

interface Job {
  job_id: number;
  job_title: string;
}

interface CandidateRow extends Candidate {
  application_id: number;
  job_id: number | null;
  job_title: string;
  applied_date: string | null;
}

export default function Candidates() {
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [filteredCandidates, setFilteredCandidates] = useState<
    CandidateRow[]
  >([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");

  const loadCandidates = async () => {
    setLoading(true);

    try {
      // -----------------------------------------------
      // GET CURRENT HR AUTH USER
      // -----------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Please login again.");
        navigate("/hr/login", { replace: true });
        return;
      }

      setUserEmail(user.email ?? "");

      // -----------------------------------------------
      // FIND HR ADMIN
      // -----------------------------------------------

      const { data: admin, error: adminError } = await supabase
        .from("hr_admin")
        .select("admin_id")
        .eq("email", user.email ?? "")
        .maybeSingle();

      if (adminError) {
        console.error("HR admin error:", adminError);
        toast.error("Unable to load HR admin information.");
        return;
      }

      if (!admin) {
        toast.error("HR admin profile not found.");
        return;
      }

      const adminId = Number(admin.admin_id);

      // -----------------------------------------------
      // GET JOBS CREATED BY THIS HR
      // -----------------------------------------------

      const { data: jobs, error: jobsError } = await supabase
        .from("job_posting")
        .select("job_id, job_title")
        .eq("admin_id", adminId);

      if (jobsError) {
        console.error("Jobs error:", jobsError);
        toast.error("Unable to load jobs.");
        return;
      }

      const safeJobs: Job[] = (jobs ?? []).map((job) => ({
        job_id: Number(job.job_id),
        job_title: String(job.job_title ?? "Untitled Job"),
      }));

      if (safeJobs.length === 0) {
        setCandidates([]);
        setFilteredCandidates([]);
        return;
      }

      // -----------------------------------------------
      // CREATE JOB MAP
      // -----------------------------------------------

      const jobMap = new Map<number, string>();

      safeJobs.forEach((job) => {
        jobMap.set(job.job_id, job.job_title);
      });

      const jobIds = safeJobs.map((job) => job.job_id);

      // -----------------------------------------------
      // GET APPLICATIONS
      // -----------------------------------------------

      const {
        data: applications,
        error: applicationsError,
      } = await supabase
        .from("application")
        .select(
          "application_id, candidate_id, job_id, applied_date, status"
        )
        .in("job_id", jobIds)
        .order("application_id", {
          ascending: false,
        });

      if (applicationsError) {
        console.error(
          "Applications error:",
          applicationsError
        );

        toast.error("Unable to load applications.");
        return;
      }

      const safeApplications: Application[] = (
        applications ?? []
      ).map((application) => ({
        application_id: Number(application.application_id),
        candidate_id:
          application.candidate_id === null ||
          application.candidate_id === undefined
            ? null
            : Number(application.candidate_id),
        job_id:
          application.job_id === null ||
          application.job_id === undefined
            ? null
            : Number(application.job_id),
        applied_date: application.applied_date ?? null,
      }));

      if (safeApplications.length === 0) {
        setCandidates([]);
        setFilteredCandidates([]);
        return;
      }

      // -----------------------------------------------
      // GET UNIQUE CANDIDATE IDS
      // -----------------------------------------------

      const candidateIds = Array.from(
        new Set(
          safeApplications
            .map((application) => application.candidate_id)
            .filter(
              (id): id is number =>
                id !== null && id !== undefined
            )
        )
      );

      if (candidateIds.length === 0) {
        setCandidates([]);
        setFilteredCandidates([]);
        return;
      }

      // -----------------------------------------------
      // GET CANDIDATES
      // -----------------------------------------------

      const {
        data: candidateData,
        error: candidateError,
      } = await supabase
        .from("candidate")
        .select(`
          candidate_id,
          name,
          email,
          phone,
          education,
          experience,
          skills
        `)
        .in("candidate_id", candidateIds);

      if (candidateError) {
        console.error(
          "Candidate error:",
          candidateError
        );

        toast.error("Unable to load candidates.");
        return;
      }

      // -----------------------------------------------
      // CREATE CANDIDATE MAP
      // -----------------------------------------------

      const candidateMap = new Map<
        number,
        Candidate
      >();

      (candidateData ?? []).forEach((candidate) => {
        candidateMap.set(Number(candidate.candidate_id), {
          candidate_id: Number(candidate.candidate_id),
          name: String(candidate.name ?? ""),
          email: String(candidate.email ?? ""),
          phone: String(candidate.phone ?? ""),
          education: String(candidate.education ?? ""),
          experience: String(candidate.experience ?? ""),
          skills: String(candidate.skills ?? ""),
        });
      });

      // -----------------------------------------------
      // COMBINE DATA
      // -----------------------------------------------

      const rows: CandidateRow[] = [];

      safeApplications.forEach((application) => {
        if (application.candidate_id === null) {
          return;
        }

        const candidate = candidateMap.get(
          application.candidate_id
        );

        if (!candidate) {
          return;
        }

        rows.push({
          ...candidate,
          application_id:
            application.application_id,
          job_id: application.job_id,
          job_title:
            application.job_id !== null
              ? jobMap.get(application.job_id) ??
                "Unknown Job"
              : "Unknown Job",
          applied_date: application.applied_date,
        });
      });

      // -----------------------------------------------
      // SORT NEWEST APPLICATION FIRST
      // -----------------------------------------------

      rows.sort((a, b) => {
        if (!a.applied_date && !b.applied_date) {
          return 0;
        }

        if (!a.applied_date) {
          return 1;
        }

        if (!b.applied_date) {
          return -1;
        }

        return (
          new Date(b.applied_date).getTime() -
          new Date(a.applied_date).getTime()
        );
      });

      setCandidates(rows);
      setFilteredCandidates(rows);
    } catch (error: unknown) {
      console.error(
        "Candidate loading error:",
        error
      );

      toast.error(
        "Unable to load candidate information."
      );
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------
  // INITIAL LOAD
  // -----------------------------------------------

  useEffect(() => {
    void loadCandidates();
  }, []);

  // -----------------------------------------------
  // SEARCH
  // -----------------------------------------------

  useEffect(() => {
    const search = searchTerm
      .trim()
      .toLowerCase();

    if (!search) {
      setFilteredCandidates(candidates);
      return;
    }

    const filtered = candidates.filter(
      (candidate) =>
        candidate.name
          .toLowerCase()
          .includes(search) ||
        candidate.email
          .toLowerCase()
          .includes(search) ||
        candidate.phone
          .toLowerCase()
          .includes(search) ||
        candidate.education
          .toLowerCase()
          .includes(search) ||
        candidate.experience
          .toLowerCase()
          .includes(search) ||
        candidate.skills
          .toLowerCase()
          .includes(search) ||
        candidate.job_title
          .toLowerCase()
          .includes(search)
    );

    setFilteredCandidates(filtered);
  }, [searchTerm, candidates]);

  // -----------------------------------------------
  // LOGOUT
  // -----------------------------------------------

  const handleSignOut = async () => {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      console.error(
        "Logout error:",
        error
      );

      toast.error("Unable to logout.");
      return;
    }

    toast.success(
      "Signed out successfully."
    );

    navigate("/hr/login", {
      replace: true,
    });
  };

  // -----------------------------------------------
  // VIEW CANDIDATE
  // -----------------------------------------------

  const viewCandidate = (
    candidate: CandidateRow
  ) => {
    navigate(
      `/hr/candidates/${candidate.candidate_id}`,
      {
        state: {
          candidate,
        },
      }
    );
  };

  // -----------------------------------------------
  // OPEN AI SCREENING
  // -----------------------------------------------

  const openAIScreening = (
    candidate: CandidateRow
  ) => {
    navigate("/hr/ai-screening", {
      state: {
        candidateId:
          candidate.candidate_id,
        applicationId:
          candidate.application_id,
        jobId: candidate.job_id,
      },
    });
  };

  // -----------------------------------------------
  // BACK TO DASHBOARD
  // -----------------------------------------------

  const goToDashboard = () => {
    navigate("/hr/dashboard");
  };

  // -----------------------------------------------
  // FORMAT DATE
  // -----------------------------------------------

  const formatDate = (
    date: string | null
  ) => {
    if (!date) {
      return "N/A";
    }

    const parsedDate = new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return "N/A";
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

  // -----------------------------------------------
  // UNIQUE CANDIDATE COUNT
  // -----------------------------------------------

  const uniqueCandidateCount =
    new Set(
      candidates.map(
        (candidate) =>
          candidate.candidate_id
      )
    ).size;

  // -----------------------------------------------
  // JOB COUNT
  // -----------------------------------------------

  const jobCount =
    new Set(
      candidates
        .map(
          (candidate) =>
            candidate.job_id
        )
        .filter(
          (id): id is number =>
            id !== null
        )
    ).size;

  // -----------------------------------------------
  // RENDER
  // -----------------------------------------------

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* HEADER */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          <button
            type="button"
            onClick={goToDashboard}
            className="flex items-center gap-3"
          >

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">

              <Sparkles
                size={20}
                className="text-white"
              />

            </div>

            <div className="text-left">

              <div className="text-xl font-bold tracking-tight text-white">

                Intell
                <span className="text-blue-500">
                  Hire
                </span>

              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                HR Portal
              </div>

            </div>

          </button>

          <div className="flex items-center gap-4">

            <div className="hidden md:block text-right">

              <p className="text-[11px] text-slate-500">
                Logged in as
              </p>

              <p className="text-sm text-slate-200 max-w-[220px] truncate">
                {userEmail || "HR Admin"}
              </p>

            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 border border-slate-700 text-sm transition"
            >

              <LogOut size={16} />

              <span className="hidden sm:inline">
                Logout
              </span>

            </button>

          </div>

        </div>

      </header>

      {/* MAIN */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* PAGE HEADER */}

        <section className="mb-8">

          <button
            type="button"
            onClick={goToDashboard}
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-5"
          >

            <ArrowLeft size={16} />

            Back to Dashboard

          </button>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">

            <div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-4">

                <Users size={13} />

                Candidate Management

              </div>

              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                Candidates
              </h1>

              <p className="text-slate-400 mt-2">
                View and manage candidates who applied to your jobs.
              </p>

            </div>

            <button
              type="button"
              onClick={() => void loadCandidates()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-sm font-medium transition disabled:opacity-50"
            >

              <RefreshCw
                size={16}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh

            </button>

          </div>

        </section>

        {/* SUMMARY */}

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

          {/* APPLICATIONS */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">

              <Users
                size={20}
                className="text-indigo-400"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Total Applications
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : candidates.length}
            </p>

          </div>

          {/* JOBS */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">

              <Briefcase
                size={20}
                className="text-blue-400"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Jobs Receiving Applications
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : jobCount}
            </p>

          </div>

          {/* UNIQUE CANDIDATES */}

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">

            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">

              <UserCheck
                size={20}
                className="text-emerald-400"
              />

            </div>

            <p className="text-xs uppercase tracking-wider text-slate-500 mt-5">
              Unique Candidates
            </p>

            <p className="text-3xl font-bold text-white mt-1">
              {loading
                ? "..."
                : uniqueCandidateCount}
            </p>

          </div>

        </section>

        {/* SEARCH */}

        <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 mb-6">

          <div className="relative">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value
                )
              }
              placeholder="Search candidates by name, email, skills, education, job..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
            />

          </div>

        </section>

        {/* CANDIDATE LIST */}

        {loading ? (

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-12 text-center">

            <RefreshCw
              size={28}
              className="mx-auto text-blue-400 animate-spin"
            />

            <p className="text-slate-400 mt-4">
              Loading candidates...
            </p>

          </div>

        ) : filteredCandidates.length === 0 ? (

          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-12 text-center">

            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center">

              <Users
                size={30}
                className="text-slate-500"
              />

            </div>

            <h2 className="text-xl font-bold text-white mt-5">
              No candidates found
            </h2>

            <p className="text-slate-500 mt-2">
              {searchTerm
                ? "Try a different search term."
                : "Candidates will appear here when they apply to your jobs."}
            </p>

          </div>

        ) : (

          <div className="space-y-4">

            {filteredCandidates.map(
              (candidate) => (

                <div
                  key={`${candidate.application_id}-${candidate.candidate_id}`}
                  className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition"
                >

                  <div className="flex flex-col xl:flex-row xl:items-center gap-5">

                    {/* CANDIDATE */}

                    <div className="flex items-start gap-4 flex-1 min-w-0">

                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">

                        <span className="text-lg font-bold text-indigo-400">

                          {candidate.name
                            .charAt(0)
                            .toUpperCase()}

                        </span>

                      </div>

                      <div className="min-w-0">

                        <h3 className="text-lg font-bold text-white truncate">
                          {candidate.name}
                        </h3>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-4 gap-y-1 mt-2">

                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">

                            <Mail size={13} />

                            {candidate.email}

                          </span>

                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">

                            <Phone size={13} />

                            {candidate.phone}

                          </span>

                        </div>

                      </div>

                    </div>

                    {/* JOB */}

                    <div className="xl:w-56">

                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Applied For
                      </p>

                      <div className="flex items-center gap-2 text-sm text-slate-200">

                        <Briefcase
                          size={15}
                          className="text-blue-400 shrink-0"
                        />

                        <span className="truncate">
                          {candidate.job_title}
                        </span>

                      </div>

                    </div>

                    {/* EDUCATION */}

                    <div className="xl:w-48">

                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Education
                      </p>

                      <div className="flex items-center gap-2 text-sm text-slate-300">

                        <GraduationCap
                          size={15}
                          className="text-purple-400 shrink-0"
                        />

                        <span className="truncate">
                          {candidate.education}
                        </span>

                      </div>

                    </div>

                    {/* EXPERIENCE */}

                    <div className="xl:w-40">

                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Experience
                      </p>

                      <p className="text-sm text-slate-300 truncate">
                        {candidate.experience}
                      </p>

                    </div>

                    {/* ACTIONS */}

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          viewCandidate(
                            candidate
                          )
                        }
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-400 text-sm font-medium transition"
                      >

                        <Eye size={16} />

                        View

                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openAIScreening(
                            candidate
                          )
                        }
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition shadow-lg shadow-blue-600/10"
                      >

                        <Sparkles size={16} />

                        AI Screen

                      </button>

                    </div>

                  </div>

                  {/* SKILLS */}

                  <div className="mt-5 pt-4 border-t border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3">

                    <div className="min-w-0">

                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                        Skills
                      </p>

                      <p className="text-sm text-slate-400">
                        {candidate.skills}
                      </p>

                    </div>

                    <div className="text-left md:text-right shrink-0">

                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        Applied Date
                      </p>

                      <p className="text-sm text-slate-300">
                        {formatDate(
                          candidate.applied_date
                        )}
                      </p>

                    </div>

                  </div>

                </div>

              )
            )}

          </div>

        )}

      </main>

    </div>
  );
}