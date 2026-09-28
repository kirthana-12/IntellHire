import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

import { useNavigate, useParams, useLocation } from "react-router-dom";

import {
  ArrowLeft,
  CheckCircle,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";

import { toast } from "react-hot-toast";
import { supabase } from "../../lib/supabase";

interface Job {
  job_id: number;
  job_title: string;
  department: string;
  skills_required: string;
  experience_required: string;
  location: string;
  status: string;
  posted_date: string;
  closing_date: string | null;
}

interface Resume {
  resume_id: number;
  candidate_id: number;
  job_id: number | null;
  file_name: string;
  file_path: string;
  uploaded_date: string;
}

interface Application {
  application_id: number;
  candidate_id: number;
  job_id: number;
  resume_id: number;
  applied_date: string;
  status: string;
}

export default function CandidateApply() {
  const navigate = useNavigate();
  const { jobId } = useParams<{ jobId: string }>();
  const location = useLocation();

  const [job, setJob] = useState<Job | null>(null);
  const [resume, setResume] = useState<Resume | null>(null);
  const [application, setApplication] =
    useState<Application | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);

  const candidateIdFromState =
    location.state?.candidateId ??
    location.state?.candidate?.candidate_id;

  useEffect(() => {
    loadPage();
  }, [jobId]);

  // ============================================================
  // LOAD PAGE
  // ============================================================

  const loadPage = async () => {
    try {
      setLoading(true);

      // --------------------------------------------------------
      // Validate Job ID
      // --------------------------------------------------------

      if (!jobId) {
        toast.error("Job not found.");
        navigate("/candidate/jobs");
        return;
      }

      const parsedJobId = Number(jobId);

      if (!Number.isFinite(parsedJobId)) {
        toast.error("Invalid job.");
        navigate("/candidate/jobs");
        return;
      }

      // --------------------------------------------------------
      // Get logged-in user
      // --------------------------------------------------------

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      if (!user) {
        toast.error("Please login first.");
        navigate("/candidate/login");
        return;
      }

      // --------------------------------------------------------
      // Get Candidate ID
      // --------------------------------------------------------

      let candidateId: number | null = null;

      if (candidateIdFromState !== undefined && candidateIdFromState !== null) {
        const stateCandidateId = Number(candidateIdFromState);

        if (Number.isFinite(stateCandidateId)) {
          candidateId = stateCandidateId;
        }
      }

      // If candidate ID was not passed through navigation state,
      // find it using the logged-in user's email.
      if (candidateId === null) {
        if (!user.email) {
          throw new Error("Logged-in user email was not found.");
        }

        const {
          data: candidate,
          error: candidateError,
        } = await supabase
          .from("candidate")
          .select("candidate_id")
          .eq("email", user.email)
          .limit(1)
          .maybeSingle();

        if (candidateError) {
          throw candidateError;
        }

        // IMPORTANT:
        // Supabase can return null, so check it before
        // accessing candidate.candidate_id.
        if (!candidate) {
          throw new Error(
            "Candidate profile not found for this account."
          );
        }

        candidateId = candidate.candidate_id;
      }

      if (candidateId === null) {
        throw new Error("Candidate profile not found.");
      }

      // --------------------------------------------------------
      // Get Job
      // --------------------------------------------------------

      const {
        data: jobData,
        error: jobError,
      } = await supabase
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
        .eq("job_id", parsedJobId)
        .single();

      if (jobError) {
        throw jobError;
      }

      if (!jobData) {
        toast.error("Job not found.");
        navigate("/candidate/jobs");
        return;
      }

      setJob(jobData);

      // --------------------------------------------------------
      // Check Existing Application
      // --------------------------------------------------------

      const {
        data: existingApplication,
        error: applicationError,
      } = await supabase
        .from("application")
        .select(
          `
          application_id,
          candidate_id,
          job_id,
          resume_id,
          applied_date,
          status
        `
        )
        .eq("candidate_id", candidateId)
        .eq("job_id", parsedJobId)
        .order("application_id", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (applicationError) {
        throw applicationError;
      }

      // --------------------------------------------------------
      // Existing Application
      // --------------------------------------------------------

      if (existingApplication) {
        setApplication(existingApplication);

        // ------------------------------------------------------
        // Load exact submitted resume
        // ------------------------------------------------------

        const {
          data: submittedResume,
          error: submittedResumeError,
        } = await supabase
          .from("resume")
          .select(
            `
            resume_id,
            candidate_id,
            job_id,
            file_name,
            file_path,
            uploaded_date
          `
          )
          .eq("resume_id", existingApplication.resume_id)
          .limit(1)
          .maybeSingle();

        if (submittedResumeError) {
          throw submittedResumeError;
        }

        setResume(submittedResume ?? null);
      } else {
        // ------------------------------------------------------
        // No application yet.
        // Load latest resume for this candidate + job.
        // ------------------------------------------------------

        const {
          data: existingResume,
          error: resumeError,
        } = await supabase
          .from("resume")
          .select(
            `
            resume_id,
            candidate_id,
            job_id,
            file_name,
            file_path,
            uploaded_date
          `
          )
          .eq("candidate_id", candidateId)
          .eq("job_id", parsedJobId)
          .order("uploaded_date", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (resumeError) {
          throw resumeError;
        }

        setResume(existingResume ?? null);
      }
    } catch (error: any) {
      console.error("Load Candidate Apply Error:", error);

      toast.error(
        error?.message ||
          "Unable to load the application page."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // UPLOAD RESUME
  // ============================================================

  const handleResumeUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    try {
      const file = event.target.files?.[0];

      // Reset file input so the same file can be selected again.
      event.target.value = "";

      if (!file) {
        return;
      }

      // --------------------------------------------------------
      // Do not allow replacement after application
      // --------------------------------------------------------

      if (application) {
        toast.error(
          "You cannot replace the resume after applying."
        );
        return;
      }

      if (!jobId) {
        toast.error("Job not found.");
        return;
      }

      // --------------------------------------------------------
      // Validate PDF
      // --------------------------------------------------------

      if (!/\.pdf$/i.test(file.name)) {
        toast.error("Only PDF resumes are allowed.");
        return;
      }

      // --------------------------------------------------------
      // Maximum 5 MB
      // --------------------------------------------------------

      const maxSize = 5 * 1024 * 1024;

      if (file.size > maxSize) {
        toast.error("Resume must be less than 5 MB.");
        return;
      }

      setUploading(true);

      // --------------------------------------------------------
      // Get current user
      // --------------------------------------------------------

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      if (!user) {
        toast.error("Please login first.");
        navigate("/candidate/login");
        return;
      }

      if (!user.email) {
        throw new Error(
          "Logged-in user email was not found."
        );
      }

      // --------------------------------------------------------
      // Get candidate
      // --------------------------------------------------------

      const {
        data: candidate,
        error: candidateError,
      } = await supabase
        .from("candidate")
        .select("candidate_id")
        .eq("email", user.email)
        .limit(1)
        .maybeSingle();

      if (candidateError) {
        throw candidateError;
      }

      // IMPORTANT:
      // Fixes TS18047: candidate is possibly null.
      if (!candidate) {
        throw new Error(
          "Candidate profile not found for this account."
        );
      }

      const candidateId = candidate.candidate_id;
      const parsedJobId = Number(jobId);

      if (!Number.isFinite(parsedJobId)) {
        throw new Error("Invalid job ID.");
      }

      // --------------------------------------------------------
      // Create safe unique filename
      // --------------------------------------------------------

      const safeFileName = file.name
        .replace(/[^a-zA-Z0-9._-]/g, "_")
        .replace(/_+/g, "_");

      const timestamp = Date.now();

      const pdfPath = `${candidateId}/${timestamp}-${safeFileName}`;

      // --------------------------------------------------------
      // Upload original PDF
      // --------------------------------------------------------

      const { error: pdfUploadError } =
        await supabase.storage
          .from("resumes")
          .upload(pdfPath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: "application/pdf",
          });

      if (pdfUploadError) {
        throw pdfUploadError;
      }

      // --------------------------------------------------------
      // Create TXT version
      // --------------------------------------------------------

      const txtFileName = safeFileName.replace(
        /\.pdf$/i,
        ""
      );

      const txtPath = `${candidateId}/${timestamp}-${txtFileName}.txt`;

      const fileText = await file.text();

      const txtBlob = new Blob([fileText], {
        type: "text/plain",
      });

      const { error: txtUploadError } =
        await supabase.storage
          .from("resumes")
          .upload(txtPath, txtBlob, {
            cacheControl: "3600",
            upsert: false,
            contentType: "text/plain",
          });

      if (txtUploadError) {
        // Roll back PDF if TXT upload fails.
        await supabase.storage
          .from("resumes")
          .remove([pdfPath]);

        throw txtUploadError;
      }

      // --------------------------------------------------------
      // Delete previous unused resume
      // --------------------------------------------------------

      if (resume && !application) {
        const oldTxtPath = resume.file_path;

        if (oldTxtPath) {
          await supabase.storage
            .from("resumes")
            .remove([oldTxtPath]);

          const oldPdfPath = oldTxtPath.replace(
            /\.txt$/i,
            ".pdf"
          );

          await supabase.storage
            .from("resumes")
            .remove([oldPdfPath]);
        }

        const { error: oldResumeDeleteError } =
          await supabase
            .from("resume")
            .delete()
            .eq("resume_id", resume.resume_id);

        if (oldResumeDeleteError) {
          console.error(
            "Old resume database delete error:",
            oldResumeDeleteError
          );
        }
      }

      // --------------------------------------------------------
      // Save new resume record
      // --------------------------------------------------------

      const {
        data: savedResume,
        error: resumeInsertError,
      } = await supabase
        .from("resume")
        .insert({
          candidate_id: candidateId,
          job_id: parsedJobId,
          file_name: file.name,
          file_path: txtPath,
          uploaded_date: new Date().toISOString(),
        })
        .select(
          `
          resume_id,
          candidate_id,
          job_id,
          file_name,
          file_path,
          uploaded_date
        `
        )
        .single();

      if (resumeInsertError) {
        // Roll back uploaded files if DB insert fails.
        await supabase.storage
          .from("resumes")
          .remove([pdfPath, txtPath]);

        throw resumeInsertError;
      }

      if (!savedResume) {
        throw new Error(
          "Resume record was not created."
        );
      }

      setResume(savedResume);

      toast.success(
        "Resume uploaded successfully."
      );
    } catch (error: any) {
      console.error("Resume Upload Error:", error);

      toast.error(
        error?.message ||
          "Unable to upload resume."
      );
    } finally {
      setUploading(false);
    }
  };

  // ============================================================
  // DELETE RESUME
  // ============================================================

  const handleDeleteResume = async () => {
    try {
      if (!resume) {
        return;
      }

      if (application) {
        toast.error(
          "You cannot delete the resume after applying."
        );
        return;
      }

      setDeletingResume(true);

      // --------------------------------------------------------
      // Delete TXT
      // --------------------------------------------------------

      if (resume.file_path) {
        const { error: txtDeleteError } =
          await supabase.storage
            .from("resumes")
            .remove([resume.file_path]);

        if (txtDeleteError) {
          console.error(
            "TXT delete error:",
            txtDeleteError
          );
        }

        // ------------------------------------------------------
        // Delete matching PDF
        // ------------------------------------------------------

        const pdfPath = resume.file_path.replace(
          /\.txt$/i,
          ".pdf"
        );

        const { error: pdfDeleteError } =
          await supabase.storage
            .from("resumes")
            .remove([pdfPath]);

        if (pdfDeleteError) {
          console.error(
            "PDF delete error:",
            pdfDeleteError
          );
        }
      }

      // --------------------------------------------------------
      // Delete database record
      // --------------------------------------------------------

      const { error } = await supabase
        .from("resume")
        .delete()
        .eq("resume_id", resume.resume_id);

      if (error) {
        throw error;
      }

      setResume(null);

      toast.success("Resume deleted.");
    } catch (error: any) {
      console.error(
        "Delete Resume Error:",
        error
      );

      toast.error(
        error?.message ||
          "Unable to delete resume."
      );
    } finally {
      setDeletingResume(false);
    }
  };

  // ============================================================
  // APPLY FOR JOB
  // ============================================================

  const handleApply = async () => {
    try {
      if (!job) {
        toast.error(
          "Job information is unavailable."
        );
        return;
      }

      if (!resume) {
        toast.error(
          "Please upload your resume first."
        );
        return;
      }

      if (application) {
        toast.error(
          "You have already applied for this job."
        );
        return;
      }

      if (!jobId) {
        toast.error("Job not found.");
        return;
      }

      setApplying(true);

      // --------------------------------------------------------
      // Get current user
      // --------------------------------------------------------

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      if (!user) {
        toast.error("Please login first.");
        navigate("/candidate/login");
        return;
      }

      if (!user.email) {
        throw new Error(
          "Logged-in user email was not found."
        );
      }

      // --------------------------------------------------------
      // Get candidate
      // --------------------------------------------------------

      const {
        data: candidate,
        error: candidateError,
      } = await supabase
        .from("candidate")
        .select("candidate_id")
        .eq("email", user.email)
        .limit(1)
        .maybeSingle();

      if (candidateError) {
        throw candidateError;
      }

      // IMPORTANT:
      // Fixes TS18047 here as well.
      if (!candidate) {
        throw new Error(
          "Candidate profile not found for this account."
        );
      }

      const candidateId = candidate.candidate_id;

      const parsedJobId = Number(jobId);

      if (!Number.isFinite(parsedJobId)) {
        throw new Error("Invalid job ID.");
      }

      // --------------------------------------------------------
      // Check job status again
      // --------------------------------------------------------

      const {
        data: latestJob,
        error: latestJobError,
      } = await supabase
        .from("job_posting")
        .select(
          "job_id, status, closing_date"
        )
        .eq("job_id", parsedJobId)
        .single();

      if (latestJobError) {
        throw latestJobError;
      }

      if (!latestJob) {
        throw new Error("Job not found.");
      }

      if (
        latestJob.status.toLowerCase() !==
        "active"
      ) {
        toast.error(
          "This job is no longer active."
        );
        return;
      }

      // --------------------------------------------------------
      // Check closing date
      // --------------------------------------------------------

      if (
        latestJob.closing_date &&
        new Date(latestJob.closing_date) <
          new Date()
      ) {
        toast.error(
          "The application deadline has passed."
        );
        return;
      }

      // --------------------------------------------------------
      // Check duplicate application
      // --------------------------------------------------------

      const {
        data: duplicateApplication,
        error: duplicateError,
      } = await supabase
        .from("application")
        .select("application_id")
        .eq("candidate_id", candidateId)
        .eq("job_id", parsedJobId)
        .limit(1)
        .maybeSingle();

      if (duplicateError) {
        throw duplicateError;
      }

      if (duplicateApplication) {
        toast.error(
          "You have already applied for this job."
        );
        return;
      }

      // --------------------------------------------------------
      // Verify resume still exists
      // --------------------------------------------------------

      const {
        data: currentResume,
        error: currentResumeError,
      } = await supabase
        .from("resume")
        .select(
          `
          resume_id,
          candidate_id,
          job_id,
          file_name,
          file_path,
          uploaded_date
        `
        )
        .eq("resume_id", resume.resume_id)
        .eq("candidate_id", candidateId)
        .eq("job_id", parsedJobId)
        .limit(1)
        .maybeSingle();

      if (currentResumeError) {
        throw currentResumeError;
      }

      if (!currentResume) {
        throw new Error(
          "Resume could not be found. Please upload your resume again."
        );
      }

      // --------------------------------------------------------
      // Create application
      // --------------------------------------------------------

      const appliedDate =
        new Date().toISOString();

      const applicationPayload = {
        candidate_id: candidateId,
        job_id: parsedJobId,
        resume_id: currentResume.resume_id,
        applied_date: appliedDate,
        status: "Applied",
      };

      console.log(
        "Creating application with payload:",
        applicationPayload
      );

      // --------------------------------------------------------
      // Insert application
      // --------------------------------------------------------

      const {
        data: newApplication,
        error: applicationInsertError,
      } = await supabase
        .from("application")
        .insert(applicationPayload)
        .select(
          `
          application_id,
          candidate_id,
          job_id,
          resume_id,
          applied_date,
          status
        `
        )
        .single();

      if (applicationInsertError) {
        console.error(
          "Application Insert Error:",
          applicationInsertError
        );

        throw applicationInsertError;
      }

      if (!newApplication) {
        throw new Error(
          "Application was not created."
        );
      }

      // --------------------------------------------------------
      // Lock application/resume
      // --------------------------------------------------------

      setApplication(newApplication);

      setResume({
        ...currentResume,
      });

      toast.success(
        "Application submitted successfully."
      );

      // ========================================================
      // AUTOMATIC AI RESUME SCREENING
      // ========================================================

      try {
        console.log(
          "Starting automatic AI screening for application:",
          newApplication.application_id
        );

        const {
          data,
          error,
        } = await supabase.functions.invoke(
          "screen-resume",
          {
            body: {
              application_id:
                newApplication.application_id,
            },
          }
        );

        console.log(
          "Automatic AI screening response:",
          {
            data,
            error,
          }
        );

        // ------------------------------------------------------
        // Edge Function returned error
        // ------------------------------------------------------

        if (error) {
          console.error(
            "Automatic AI screening returned an error:",
            error
          );

          // Check database because the Edge Function
          // may have completed successfully even when
          // invoke() reports a fetch/function error.

          const {
            data: existingScreening,
            error: screeningCheckError,
          } = await supabase
            .from("ai_resume_screening")
            .select("screening_id")
            .eq(
              "application_id",
              newApplication.application_id
            )
            .order("screening_id", {
              ascending: false,
            })
            .limit(1)
            .maybeSingle();

          if (screeningCheckError) {
            console.error(
              "Unable to verify AI screening:",
              screeningCheckError
            );

            toast.error(
              "Application submitted, but AI screening could not be verified."
            );
          } else if (!existingScreening) {
            toast.error(
              "Application submitted, but AI screening could not start."
            );
          } else {
            console.log(
              "AI screening exists despite invoke response:",
              existingScreening
            );
          }
        }

        // ------------------------------------------------------
        // Successful AI screening
        // ------------------------------------------------------

        else if (data?.success) {
          console.log(
            "AI screening completed successfully:",
            data
          );
        }

        // ------------------------------------------------------
        // Unexpected response
        // ------------------------------------------------------

        else {
          console.warn(
            "AI screening returned unexpected response:",
            data
          );

          const {
            data: existingScreening,
          } = await supabase
            .from("ai_resume_screening")
            .select("screening_id")
            .eq(
              "application_id",
              newApplication.application_id
            )
            .order("screening_id", {
              ascending: false,
            })
            .limit(1)
            .maybeSingle();

          if (!existingScreening) {
            toast.error(
              "Application submitted, but AI screening could not start."
            );
          }
        }
      } catch (screeningInvokeError) {
        console.error(
          "AI Screening Invoke Error:",
          screeningInvokeError
        );

        // ------------------------------------------------------
        // Verify whether screening was actually created
        // ------------------------------------------------------

        const {
          data: existingScreening,
        } = await supabase
          .from("ai_resume_screening")
          .select("screening_id")
          .eq(
            "application_id",
            newApplication.application_id
          )
          .order("screening_id", {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();

        if (!existingScreening) {
          toast.error(
            "Application submitted, but AI screening could not start."
          );
        } else {
          console.log(
            "AI screening completed:",
            existingScreening
          );
        }
      }

      // --------------------------------------------------------
      // Refresh application data
      // --------------------------------------------------------

      await loadPage();
    } catch (error: any) {
      console.error(
        "Application Error:",
        error
      );

      toast.error(
        error?.message ||
          "Unable to submit application."
      );
    } finally {
      setApplying(false);
    }
  };

  // ============================================================
  // VIEW RESUME
  // ============================================================

  const handleViewResume = async () => {
    try {
      if (!resume?.file_path) {
        toast.error(
          "Resume file not found."
        );
        return;
      }

      // Database stores TXT path.
      // Convert it to the corresponding PDF path.
      const pdfPath = resume.file_path.replace(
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
    } catch (error: any) {
      console.error(
        "View Resume Error:",
        error
      );

      toast.error(
        error?.message ||
          "Unable to open resume."
      );
    }
  };

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  // ============================================================
  // JOB NOT FOUND
  // ============================================================

  if (!job) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">
            Job not found
          </h2>

          <button
            onClick={() =>
              navigate("/candidate/jobs")
            }
            className="text-blue-400 hover:text-blue-300"
          >
            Back to Jobs
          </button>
        </div>
      </div>
    );
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="border-b border-slate-800 bg-[#0F172A]">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <button
            onClick={() =>
              navigate("/candidate/jobs")
            }
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />

            Back to Jobs
          </button>
        </div>
      </header>

      {/* ======================================================
          MAIN
      ====================================================== */}

      <main className="max-w-6xl mx-auto px-6 py-8">

        {/* ====================================================
            JOB INFORMATION
        ==================================================== */}

        <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-6 mb-6">

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">

            <div>
              <h1 className="text-2xl font-bold text-white">
                {job.job_title}
              </h1>

              <p className="text-slate-400 mt-2">
                {job.department}
              </p>

              <div className="flex flex-wrap gap-3 mt-4">

                {job.location && (
                  <span className="text-sm text-slate-400">
                    📍 {job.location}
                  </span>
                )}

                {job.experience_required && (
                  <span className="text-sm text-slate-400">
                    💼 {job.experience_required}
                  </span>
                )}

              </div>
            </div>

            <span
              className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm border ${
                job.status.toLowerCase() ===
                "active"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-slate-500/10 text-slate-400 border-slate-500/20"
              }`}
            >
              {job.status}
            </span>
          </div>

          {job.skills_required && (
            <div className="mt-6">

              <h3 className="text-sm font-medium text-slate-300 mb-2">
                Required Skills
              </h3>

              <p className="text-slate-400 text-sm">
                {job.skills_required}
              </p>

            </div>
          )}

        </div>

        {/* ====================================================
            APPLICATION STATUS
        ==================================================== */}

        {application && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 mb-6">

            <div className="flex items-start gap-3">

              <CheckCircle className="w-6 h-6 text-emerald-400 mt-0.5" />

              <div>

                <h3 className="font-semibold text-emerald-400">
                  Application Submitted
                </h3>

                <p className="text-sm text-slate-400 mt-1">
                  Your application has been submitted successfully.
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Status: {application.status}
                </p>

              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            RESUME CARD
        ==================================================== */}

        <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-6">

          <div className="flex items-center justify-between mb-6">

            <div>

              <h2 className="text-lg font-semibold text-white">
                Resume
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                {application
                  ? "Your submitted resume is locked."
                  : "Upload one PDF resume for this application."}
              </p>

            </div>

            <FileText className="w-6 h-6 text-blue-400" />

          </div>

          {/* ==================================================
              EXISTING RESUME
          ================================================== */}

          {resume ? (
            <div className="border border-slate-800 bg-[#020617] rounded-xl p-4">

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div className="flex items-center gap-3 min-w-0">

                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">

                    <FileText className="w-5 h-5 text-blue-400" />

                  </div>

                  <div className="min-w-0">

                    <p className="text-sm font-medium text-white truncate">
                      {resume.file_name}
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      Uploaded{" "}
                      {new Date(
                        resume.uploaded_date
                      ).toLocaleDateString()}
                    </p>

                  </div>
                </div>

                <div className="flex items-center gap-2">

                  <button
                    onClick={handleViewResume}
                    className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 transition text-sm"
                  >
                    View
                  </button>

                  {!application && (
                    <button
                      onClick={handleDeleteResume}
                      disabled={deletingResume}
                      className="p-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
                      title="Delete resume"
                    >
                      {deletingResume ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Trash2 className="w-5 h-5" />
                      )}
                    </button>
                  )}

                </div>

              </div>

              {application && (
                <div className="mt-4 pt-4 border-t border-slate-800">

                  <p className="text-xs text-slate-500">
                    This resume is locked because it is attached to your submitted application.
                  </p>

                </div>
              )}

            </div>
          ) : (

            /* ==================================================
               NO RESUME
            ================================================== */

            <label
              className={`border border-dashed border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center text-center transition ${
                application
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer hover:border-blue-500 hover:bg-blue-500/5"
              }`}
            >

              <Upload className="w-8 h-8 text-slate-500 mb-3" />

              <p className="text-sm font-medium text-slate-300">
                Upload your resume
              </p>

              <p className="text-xs text-slate-500 mt-1">
                PDF only, maximum 5 MB
              </p>

              {!application && (
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleResumeUpload}
                  className="hidden"
                  disabled={uploading}
                />
              )}

            </label>
          )}

          {/* ==================================================
              UPLOAD BUTTON WHEN RESUME EXISTS
          ================================================== */}

          {!application && resume && (
            <div className="mt-4">

              <label
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 transition text-sm font-medium ${
                  uploading
                    ? "opacity-50 cursor-not-allowed"
                    : "cursor-pointer"
                }`}
              >

                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Replace Resume
                  </>
                )}

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleResumeUpload}
                  className="hidden"
                  disabled={uploading}
                />

              </label>

            </div>
          )}

          {/* ==================================================
              APPLY BUTTON
          ================================================== */}

          {!application && (
            <div className="mt-8 pt-6 border-t border-slate-800">

              <button
                onClick={handleApply}
                disabled={
                  applying ||
                  uploading ||
                  !resume ||
                  job.status.toLowerCase() !==
                    "active"
                }
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-medium py-3 rounded-xl transition flex items-center justify-center gap-2"
              >

                {applying ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Submitting Application...
                  </>
                ) : (
                  "Apply for this Job"
                )}

              </button>

              {!resume && (
                <p className="text-center text-xs text-slate-500 mt-3">
                  Upload your resume before applying.
                </p>
              )}

            </div>
          )}

        </div>
      </main>
    </div>
  );
}