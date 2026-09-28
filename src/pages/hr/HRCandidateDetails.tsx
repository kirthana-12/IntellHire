import { useEffect, useState } from "react";

import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  FileText,
  Calendar,
  Brain,
  CheckCircle,
  Eye,
  Clock,
  UserCheck,
  AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import { supabase } from "../../lib/supabase";

import {
  manuallyShortlistApplication,
  rejectApplication,
} from "../../services/hrservice";

interface CandidateDetails {
  candidate_id: number;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;

  application_id: number;
  job_id: number;
  resume_id: number;

  application_status: string;
  applied_date: string;

  job_title: string;
  department: string | null;
  skills_required: string | null;
  experience_required: string | null;
  job_location: string | null;

  resume_file_name: string | null;
  resume_file_path: string | null;

  screening_id: number | null;
  extracted_skills: string | null;
  ai_summary: string | null;
  ai_score: number | null;

  shortlisted_id: number | null;
  shortlisted_date: string | null;
  shortlist_status: string | null;
}

export default function HRCandidateDetails() {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [candidate, setCandidate] =
    useState<CandidateDetails | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [actionLoading, setActionLoading] =
    useState<"shortlist" | "reject" | null>(null);

  // =====================================================
  // LOAD CANDIDATE
  // =====================================================

  const loadCandidate = async () => {
    try {
      setLoading(true);

      if (!candidateId) {
        throw new Error("Candidate ID is missing.");
      }

      const candidateIdNumber = Number(candidateId);

      if (Number.isNaN(candidateIdNumber)) {
        throw new Error("Invalid candidate ID.");
      }

      const state = location.state as
        | {
            applicationId?: number;
          }
        | null;

      const requestedApplicationId =
        state?.applicationId;

      // =================================================
      // CANDIDATE
      // =================================================

      const {
        data: candidateData,
        error: candidateError,
      } = await supabase
        .from("candidate")
        .select("*")
        .eq(
          "candidate_id",
          candidateIdNumber
        )
        .maybeSingle();

      if (candidateError) {
        throw candidateError;
      }

      if (!candidateData) {
        throw new Error("Candidate not found.");
      }

      // =================================================
      // APPLICATION
      // =================================================

      let applicationQuery = supabase
        .from("application")
        .select("*")
        .eq(
          "candidate_id",
          candidateIdNumber
        );

      if (requestedApplicationId) {
        applicationQuery =
          applicationQuery.eq(
            "application_id",
            Number(requestedApplicationId)
          );
      }

      const {
        data: applicationData,
        error: applicationError,
      } = await applicationQuery
        .order("application_id", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (applicationError) {
        throw applicationError;
      }

      if (!applicationData) {
        throw new Error(
          "No application found for this candidate."
        );
      }

      // =================================================
      // JOB
      // =================================================

      const {
        data: jobData,
        error: jobError,
      } = await supabase
        .from("job_posting")
        .select("*")
        .eq(
          "job_id",
          applicationData.job_id
        )
        .maybeSingle();

      if (jobError) {
        throw jobError;
      }

      // =================================================
      // RESUME
      // =================================================

      const {
        data: resumeData,
        error: resumeError,
      } = await supabase
        .from("resume")
        .select("*")
        .eq(
          "resume_id",
          applicationData.resume_id
        )
        .maybeSingle();

      if (resumeError) {
        throw resumeError;
      }

      // =================================================
      // AI SCREENING
      // =================================================

      const {
        data: screeningData,
        error: screeningError,
      } = await supabase
        .from("ai_resume_screening")
        .select("*")
        .eq(
          "application_id",
          applicationData.application_id
        )
        .order("screening_id", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (screeningError) {
        throw screeningError;
      }

      // =================================================
      // SHORTLIST
      // =================================================

      let shortlistedData: any = null;

      const {
        data: shortlistByApplication,
        error:
          shortlistApplicationError,
      } = await supabase
        .from("shortlisted")
        .select("*")
        .eq(
          "application_id",
          applicationData.application_id
        )
        .order("shortlisted_id", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (shortlistApplicationError) {
        throw shortlistApplicationError;
      }

      if (shortlistByApplication) {
        shortlistedData =
          shortlistByApplication;
      } else if (
        screeningData?.screening_id
      ) {
        const {
          data: shortlistByScreening,
          error:
            shortlistScreeningError,
        } = await supabase
          .from("shortlisted")
          .select("*")
          .eq(
            "screening_id",
            screeningData.screening_id
          )
          .order("shortlisted_id", {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();

        if (shortlistScreeningError) {
          throw shortlistScreeningError;
        }

        shortlistedData =
          shortlistByScreening;
      }

      // =================================================
      // COMBINE
      // =================================================

      const combinedCandidate: CandidateDetails = {
        candidate_id: Number(
          candidateData.candidate_id
        ),

        name:
          candidateData.name ??
          "Unknown Candidate",

        email:
          candidateData.email ?? "",

        phone:
          candidateData.phone ?? null,

        location:
          candidateData.location ?? null,

        application_id: Number(
          applicationData.application_id
        ),

        job_id: Number(
          applicationData.job_id
        ),

        resume_id: Number(
          applicationData.resume_id
        ),

        application_status:
          applicationData.status ??
          "Applied",

        applied_date:
          applicationData.applied_date ??
          "",

        job_title:
          jobData?.job_title ??
          "Unknown Job",

        department:
          jobData?.department ?? null,

        skills_required:
          jobData?.skills_required ??
          null,

        experience_required:
          jobData?.experience_required ??
          null,

        job_location:
          jobData?.location ?? null,

        resume_file_name:
          resumeData?.file_name ??
          null,

        resume_file_path:
          resumeData?.file_path ??
          null,

        screening_id:
          screeningData?.screening_id ??
          null,

        extracted_skills:
          screeningData?.extracted_skills ??
          null,

        ai_summary:
          screeningData?.ai_summary ??
          null,

        ai_score:
          screeningData?.ai_score !== null &&
          screeningData?.ai_score !== undefined
            ? Number(
                screeningData.ai_score
              )
            : null,

        shortlisted_id:
          shortlistedData
            ?.shortlisted_id ??
          null,

        shortlisted_date:
          shortlistedData
            ?.shortlisted_date ??
          null,

        shortlist_status:
          shortlistedData?.status ??
          null,
      };

      setCandidate(combinedCandidate);
    } catch (error) {
      console.error(
        "Error loading candidate details:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load candidate details."
      );

      setCandidate(null);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // EFFECT
  // =====================================================

  useEffect(() => {
    void loadCandidate();
  }, [
    candidateId,
    location.state,
  ]);

  // =====================================================
  // VIEW RESUME
  // =====================================================

  const handleViewResume = async () => {
    if (!candidate?.resume_file_path) {
      toast.error(
        "Resume is not available."
      );
      return;
    }

    try {
      const txtPath =
        candidate.resume_file_path;

      const pdfPath =
        txtPath.replace(
          /\.txt$/i,
          ".pdf"
        );

      const {
        data,
        error,
      } = await supabase.storage
        .from("resumes")
        .createSignedUrl(
          pdfPath,
          60 * 10
        );

      if (error) {
        throw error;
      }

      if (!data?.signedUrl) {
        throw new Error(
          "Unable to create resume URL."
        );
      }

      window.open(
        data.signedUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (error) {
      console.error(
        "Error opening resume:",
        error
      );

      toast.error(
        "Unable to open the resume."
      );
    }
  };

  // =====================================================
  // AI SCREENING
  // =====================================================

  const handleAIScreening = () => {
    if (!candidate) {
      return;
    }

    navigate(
      "/hr/ai-screening",
      {
        state: {
          candidateId:
            candidate.candidate_id,

          applicationId:
            candidate.application_id,

          jobId:
            candidate.job_id,

          screeningId:
            candidate.screening_id,
        },
      }
    );
  };

  // =====================================================
  // MANUAL SHORTLIST
  // =====================================================

  const handleManualShortlist =
    async () => {
      if (!candidate) {
        return;
      }

      if (!candidate.screening_id) {
        toast.error(
          "AI screening must be completed before shortlisting."
        );
        return;
      }

      if (candidate.shortlisted_id) {
        toast.success(
          "Candidate is already shortlisted."
        );
        return;
      }

      if (
        candidate.application_status ===
        "Rejected"
      ) {
        toast.error(
          "A rejected application cannot be shortlisted."
        );
        return;
      }

      try {
        setActionLoading("shortlist");

        console.log(
          "Shortlisting application:",
          candidate.application_id
        );

        const result =
          await manuallyShortlistApplication(
            Number(
              candidate.application_id
            )
          );

        console.log(
          "Shortlist successful:",
          result
        );

        toast.success(
          "Candidate shortlisted successfully."
        );

        await loadCandidate();
      } catch (error) {
        console.error(
          "Manual shortlist error:",
          error
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to shortlist candidate."
        );
      } finally {
        setActionLoading(null);
      }
    };

  // =====================================================
  // REJECT APPLICATION
  // =====================================================

  const handleRejectApplication =
    async () => {
      if (!candidate) {
        return;
      }

      if (
        candidate.application_status ===
        "Rejected"
      ) {
        toast.success(
          "Candidate is already rejected."
        );
        return;
      }

      if (
        candidate.application_status ===
        "Selected"
      ) {
        toast.error(
          "A selected candidate cannot be rejected."
        );
        return;
      }

      if (candidate.shortlisted_id) {
        toast.error(
          "A shortlisted candidate cannot be rejected."
        );
        return;
      }

      try {
        setActionLoading("reject");

        console.log(
          "Rejecting application:",
          candidate.application_id
        );

        const result =
          await rejectApplication(
            Number(
              candidate.application_id
            )
          );

        console.log(
          "Application rejected successfully:",
          result
        );

        toast.success(
          "Candidate rejected successfully."
        );

        await loadCandidate();
      } catch (error) {
        console.error(
          "Reject application error:",
          error
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to reject candidate."
        );
      } finally {
        setActionLoading(null);
      }
    };

  // =====================================================
  // SCHEDULE INTERVIEW
  // =====================================================

  const handleScheduleInterview =
    () => {
      if (!candidate) {
        return;
      }

      if (!candidate.shortlisted_id) {
        toast.error(
          "Candidate must be shortlisted before scheduling an interview."
        );
        return;
      }

      // FIX:
      // Use the existing route expected by HRInterviewForm
      // instead of /hr/interviews/schedule.
      navigate(
        `/hr/interviews/create/${candidate.shortlisted_id}`
      );
    };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />

          <p className="text-gray-400">
            Loading candidate details...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // NOT FOUND
  // =====================================================

  if (!candidate) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center px-6">
        <div className="text-center">
          <AlertCircle
            className="mx-auto h-12 w-12 text-red-400 mb-4"
          />

          <h2 className="text-xl font-semibold mb-2">
            Candidate not found
          </h2>

          <p className="text-gray-400 mb-6">
            Unable to load the candidate details.
          </p>

          <button
            onClick={() =>
              navigate(
                "/hr/candidates"
              )
            }
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 transition"
          >
            Back to Candidates
          </button>
        </div>
      </div>
    );
  }

  // =====================================================
  // SCORE
  // =====================================================

  const aiScore =
    candidate.ai_score !== null
      ? Number(candidate.ai_score)
      : null;

  const isAutoShortlisted =
    aiScore !== null &&
    aiScore >= 80;

  const canManuallyShortlist =
    !candidate.shortlisted_id &&
    !!candidate.screening_id &&
    candidate.application_status !==
      "Rejected";

  const canReject =
    candidate.application_status !==
      "Rejected" &&
    candidate.application_status !==
      "Selected" &&
    !candidate.shortlisted_id;

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#0b1120] text-white">
      {/* HEADER */}

      <div className="border-b border-white/10 bg-[#0f172a]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <button
            onClick={() =>
              navigate(
                "/hr/candidates"
              )
            }
            className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-5"
          >
            <ArrowLeft size={18} />

            <span>
              Back to Candidates
            </span>
          </button>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
                <User
                  size={30}
                  className="text-blue-400"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold">
                  {candidate.name}
                </h1>

                <p className="text-gray-400 mt-1">
                  Candidate Profile
                </p>
              </div>
            </div>

            {candidate.shortlisted_id && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <CheckCircle size={17} />

                <span className="text-sm font-medium">
                  Shortlisted
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CONTENT */}

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* PROFILE */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

          <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#111827] p-6">

            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <User
                  className="text-blue-400"
                  size={20}
                />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  Candidate Information
                </h2>

                <p className="text-sm text-gray-500">
                  Personal and contact details
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="flex items-start gap-3">
                <Mail
                  size={18}
                  className="text-gray-500 mt-0.5"
                />

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Email
                  </p>

                  <p className="text-sm text-gray-200">
                    {candidate.email ||
                      "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  size={18}
                  className="text-gray-500 mt-0.5"
                />

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Phone
                  </p>

                  <p className="text-sm text-gray-200">
                    {candidate.phone ||
                      "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin
                  size={18}
                  className="text-gray-500 mt-0.5"
                />

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Location
                  </p>

                  <p className="text-sm text-gray-200">
                    {candidate.location ||
                      "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Briefcase
                  size={18}
                  className="text-gray-500 mt-0.5"
                />

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Applied Position
                  </p>

                  <p className="text-sm text-gray-200">
                    {candidate.job_title}
                  </p>
                </div>
              </div>

            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-6">

            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <FileText
                  className="text-purple-400"
                  size={20}
                />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  Application
                </h2>

                <p className="text-sm text-gray-500">
                  Application summary
                </p>
              </div>
            </div>

            <div className="space-y-5">

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Job
                </p>

                <p className="text-sm text-gray-200">
                  {candidate.job_title}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Resume
                </p>

                <p className="text-sm text-gray-200 truncate">
                  {candidate.resume_file_name ||
                    "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Applied Date
                </p>

                <div className="flex items-center gap-2">
                  <Calendar
                    size={15}
                    className="text-gray-500"
                  />

                  <p className="text-sm text-gray-200">
                    {candidate.applied_date
                      ? new Date(
                          candidate.applied_date
                        ).toLocaleDateString()
                      : "Not available"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  AI Score
                </p>

                {aiScore !== null ? (
                  <div className="flex items-center gap-2">

                    <span
                      className={`text-lg font-bold ${
                        aiScore >= 80
                          ? "text-emerald-400"
                          : aiScore >= 60
                          ? "text-yellow-400"
                          : "text-red-400"
                      }`}
                    >
                      {aiScore}%
                    </span>

                    {isAutoShortlisted && (
                      <span className="text-xs text-emerald-400">
                        Auto-shortlisted
                      </span>
                    )}

                  </div>
                ) : (
                  <span className="text-sm text-gray-500">
                    Not screened
                  </span>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* AI SCREENING */}

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 mb-6">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">

            <div className="flex items-center gap-3">

              <div className="h-10 w-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                <Brain
                  className="text-cyan-400"
                  size={20}
                />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  AI Resume Screening
                </h2>

                <p className="text-sm text-gray-500">
                  AI-generated candidate evaluation
                </p>
              </div>

            </div>

            <button
              onClick={handleAIScreening}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition"
            >
              <Brain size={17} />

              <span>
                Open AI Screening
              </span>
            </button>

          </div>

          {candidate.screening_id ? (

            <div className="space-y-6">

              <div>
                <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  Extracted Skills
                </p>

                <div className="flex flex-wrap gap-2">

                  {candidate.extracted_skills
                    ? candidate.extracted_skills
                        .split(",")
                        .map(
                          (
                            skill,
                            index
                          ) => (
                            <span
                              key={`${skill}-${index}`}
                              className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm"
                            >
                              {skill.trim()}
                            </span>
                          )
                        )
                    : (
                      <span className="text-sm text-gray-500">
                        No skills extracted.
                      </span>
                    )}

                </div>
              </div>

              <div>

                <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  AI Summary
                </p>

                <div className="rounded-xl bg-[#0b1120] border border-white/5 p-5">

                  <p className="text-sm leading-7 text-gray-300">
                    {candidate.ai_summary ||
                      "No AI summary available."}
                  </p>

                </div>
              </div>

              {aiScore !== null && (

                <div className="rounded-xl bg-[#0b1120] border border-white/5 p-5">

                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">

                    <div>

                      <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">
                        AI Match Score
                      </p>

                      <p className="text-sm text-gray-400">
                        AI recommendation based on the resume and job requirements.
                      </p>

                    </div>

                    <div
                      className={`text-3xl font-bold ${
                        aiScore >= 80
                          ? "text-emerald-400"
                          : aiScore >= 60
                          ? "text-yellow-400"
                          : "text-red-400"
                      }`}
                    >
                      {aiScore}%
                    </div>

                  </div>

                </div>
              )}

              {canManuallyShortlist &&
                aiScore !== null &&
                aiScore < 80 && (

                  <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">

                    <div className="flex items-start gap-3">

                      <AlertCircle
                        size={18}
                        className="text-yellow-400 mt-0.5 shrink-0"
                      />

                      <div>

                        <p className="text-sm font-medium text-yellow-300">
                          HR Review Available
                        </p>

                        <p className="text-sm text-gray-400 mt-1">
                          The AI score is below 80%, but you can still manually shortlist this candidate if you believe they are suitable for the role.
                        </p>

                      </div>

                    </div>

                  </div>
                )}

            </div>

          ) : (

            <div className="rounded-xl border border-white/5 bg-[#0b1120] p-6 text-center">

              <Brain
                size={35}
                className="mx-auto text-gray-600 mb-3"
              />

              <p className="text-gray-400">
                AI screening is not available for this application yet.
              </p>

              <p className="text-sm text-gray-600 mt-1">
                The resume will be screened automatically after application submission.
              </p>

            </div>
          )}

        </div>

        {/* APPLICATION STATUS */}

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 mb-6">

          <div className="flex items-center gap-3 mb-5">

            <div className="h-10 w-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Clock
                className="text-orange-400"
                size={20}
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Application Status
              </h2>

              <p className="text-sm text-gray-500">
                Current recruitment stage
              </p>
            </div>

          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl bg-[#0b1120] border border-white/5 p-5">

            <span className="text-gray-400">
              Current Status
            </span>

            <span
              className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                candidate.application_status ===
                "Shortlisted"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : candidate.application_status ===
                    "Rejected"
                  ? "bg-red-500/10 text-red-400 border border-red-500/20"
                  : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
              }`}
            >
              {candidate.application_status}
            </span>

          </div>

        </div>

        {/* SHORTLIST INFORMATION */}

        {candidate.shortlisted_id && (

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 mb-6">

            <div className="flex items-center gap-3 mb-5">

              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle
                  className="text-emerald-400"
                  size={20}
                />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  Shortlist Information
                </h2>

                <p className="text-sm text-gray-500">
                  Candidate has been shortlisted
                </p>
              </div>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Shortlist ID
                </p>

                <p className="text-sm text-gray-200">
                  #{candidate.shortlisted_id}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Shortlisted Date
                </p>

                <p className="text-sm text-gray-200">
                  {candidate.shortlisted_date
                    ? new Date(
                        candidate.shortlisted_date
                      ).toLocaleDateString()
                    : "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Status
                </p>

                <p className="text-sm text-emerald-400">
                  {candidate.shortlist_status ||
                    "Shortlisted"}
                </p>
              </div>

            </div>

          </div>
        )}

        {/* ACTIONS */}

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6">

          <h2 className="text-lg font-semibold mb-5">
            Actions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">

            {/* VIEW RESUME */}

            <button
              onClick={handleViewResume}
              disabled={
                !candidate.resume_file_path
              }
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Eye size={18} />

              <span>
                View Resume
              </span>
            </button>

            {/* AI SCREENING */}

            <button
              onClick={handleAIScreening}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition"
            >
              <Brain size={18} />

              <span>
                AI Screening
              </span>
            </button>

            {/* MANUAL SHORTLIST */}

            <button
              onClick={
                handleManualShortlist
              }
              disabled={
                !canManuallyShortlist ||
                actionLoading ===
                  "shortlist"
              }
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              {actionLoading ===
              "shortlist" ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />

                  <span>
                    Shortlisting...
                  </span>
                </>
              ) : (
                <>
                  <UserCheck
                    size={18}
                  />

                  <span>
                    {candidate.shortlisted_id
                      ? "Shortlisted"
                      : "Manual Shortlist"}
                  </span>
                </>
              )}
            </button>

            {/* REJECT CANDIDATE */}

            <button
              onClick={
                handleRejectApplication
              }
              disabled={
                !canReject ||
                actionLoading === "reject"
              }
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              {actionLoading ===
              "reject" ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-red-400 border-t-transparent animate-spin" />

                  <span>
                    Rejecting...
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle
                    size={18}
                  />

                  <span>
                    {candidate.application_status ===
                    "Rejected"
                      ? "Rejected"
                      : "Reject Candidate"}
                  </span>
                </>
              )}
            </button>

            {/* SCHEDULE INTERVIEW */}

            <button
              onClick={
                handleScheduleInterview
              }
              disabled={
                !candidate.shortlisted_id
              }
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Calendar size={18} />

              <span>
                Schedule Interview
              </span>
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}