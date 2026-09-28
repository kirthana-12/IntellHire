import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  FileText,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

interface ResumeRecord {
  resume_id: number;
  candidate_id: number;
  file_name: string;
  file_path: string;
  uploaded_date: string;
}

export default function CandidateResumeUpload() {
  const navigate = useNavigate();

  const [candidateId, setCandidateId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [existingResume, setExistingResume] =
    useState<ResumeRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // =====================================================
  // LOAD CANDIDATE
  // =====================================================

  useEffect(() => {
    const loadCandidate = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user?.email) {
          navigate("/candidate/login", {
            replace: true,
          });
          return;
        }

        const { data: candidate, error: candidateError } =
          await supabase
            .from("candidate")
            .select("candidate_id")
            .eq("email", user.email)
            .maybeSingle();

        if (candidateError) {
          console.error(
            "Candidate lookup error:",
            candidateError
          );

          toast.error("Unable to load candidate information.");
          return;
        }

        if (!candidate) {
          toast.error("Candidate profile not found.");
          return;
        }

        const id = Number(candidate.candidate_id);

        if (!Number.isInteger(id) || id <= 0) {
          toast.error("Invalid candidate ID.");
          return;
        }

        setCandidateId(id);

        // Load existing resume
        const { data: resume, error: resumeError } =
          await supabase
            .from("resume")
            .select(
              "resume_id, candidate_id, file_name, file_path, uploaded_date"
            )
            .eq("candidate_id", id)
            .order("uploaded_date", {
              ascending: false,
            })
            .limit(1)
            .maybeSingle();

        if (resumeError) {
          console.error(
            "Resume lookup error:",
            resumeError
          );
        } else if (resume) {
          setExistingResume({
            resume_id: Number(resume.resume_id),
            candidate_id: Number(resume.candidate_id),
            file_name: resume.file_name,
            file_path: resume.file_path,
            uploaded_date: resume.uploaded_date,
          });
        }
      } catch (error) {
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

    void loadCandidate();
  }, [navigate]);

  // =====================================================
  // FILE SELECT
  // =====================================================

  const handleFileChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error("Please select a PDF resume.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Resume must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setErrorMessage("");
  };

  // =====================================================
  // UPLOAD
  // =====================================================

  const handleUpload = async () => {
    if (!candidateId) {
      toast.error("Candidate information is not available.");
      return;
    }

    if (!selectedFile) {
      toast.error("Please select a resume first.");
      return;
    }

    try {
      setUploading(true);
      setErrorMessage("");

      // -----------------------------------------------
      // CHECK SESSION
      // -----------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Please log in again.");
        navigate("/candidate/login", {
          replace: true,
        });
        return;
      }

      // -----------------------------------------------
      // FILE NAME
      // -----------------------------------------------

      const extension =
        selectedFile.name
          .split(".")
          .pop()
          ?.toLowerCase() || "pdf";

      const uniqueFileName =
        `resume_${Date.now()}.${extension}`;

      const filePath =
        `${candidateId}/${uniqueFileName}`;

      // -----------------------------------------------
      // UPLOAD TO STORAGE
      // -----------------------------------------------

      const { error: storageError } =
        await supabase.storage
          .from("resumes")
          .upload(
            filePath,
            selectedFile,
            {
              cacheControl: "3600",
              upsert: false,
              contentType: "application/pdf",
            }
          );

      if (storageError) {
        console.error(
          "Storage upload error:",
          storageError
        );

        setErrorMessage(storageError.message);

        toast.error(
          storageError.message ||
            "Unable to upload resume."
        );

        return;
      }

      // -----------------------------------------------
      // SAVE DATABASE RECORD
      // -----------------------------------------------

      const { data: resumeData, error: databaseError } =
        await supabase
          .from("resume")
          .insert({
            candidate_id: candidateId,
            file_name: selectedFile.name,
            file_path: filePath,
            uploaded_date: new Date()
              .toISOString()
              .split("T")[0],
          })
          .select()
          .single();

      if (databaseError) {
        console.error(
          "Resume database error:",
          databaseError
        );

        // Remove uploaded file if database insert fails
        await supabase.storage
          .from("resumes")
          .remove([filePath]);

        setErrorMessage(databaseError.message);

        toast.error(
          databaseError.message ||
            "Unable to save resume."
        );

        return;
      }

      // -----------------------------------------------
      // SUCCESS
      // -----------------------------------------------

      setExistingResume({
        resume_id: Number(resumeData.resume_id),
        candidate_id: Number(resumeData.candidate_id),
        file_name: resumeData.file_name,
        file_path: resumeData.file_path,
        uploaded_date: resumeData.uploaded_date,
      });

      setSelectedFile(null);

      toast.success(
        "Resume uploaded successfully!"
      );
    } catch (error) {
      console.error(
        "Resume upload error:",
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong.";

      setErrorMessage(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  // =====================================================
  // DELETE RESUME
  // =====================================================

  const handleDelete = async () => {
    if (!existingResume) {
      return;
    }

    try {
      setDeleting(true);

      // Delete storage file
      const { error: storageError } =
        await supabase.storage
          .from("resumes")
          .remove([
            existingResume.file_path,
          ]);

      if (storageError) {
        console.error(
          "Storage delete error:",
          storageError
        );
      }

      // Delete database record
      const { error: databaseError } =
        await supabase
          .from("resume")
          .delete()
          .eq(
            "resume_id",
            existingResume.resume_id
          );

      if (databaseError) {
        console.error(
          "Resume delete error:",
          databaseError
        );

        toast.error(
          databaseError.message ||
            "Unable to delete resume."
        );

        return;
      }

      setExistingResume(null);

      toast.success(
        "Resume deleted successfully."
      );
    } catch (error) {
      console.error(
        "Delete resume error:",
        error
      );

      toast.error(
        "Unable to delete resume."
      );
    } finally {
      setDeleting(false);
    }
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={40}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="mt-4 text-lg font-medium">
            Loading resume page...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* HEADER */}

      <header className="border-b border-slate-800 bg-[#0b1120]">
        <div className="max-w-5xl mx-auto px-6 py-4">

          <button
            type="button"
            onClick={() =>
              navigate("/candidate/dashboard")
            }
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

        </div>
      </header>

      {/* MAIN */}

      <main className="max-w-3xl mx-auto px-6 py-12">

        {/* TITLE */}

        <div className="text-center mb-8">

          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto">

            <FileText
              size={30}
              className="text-blue-400"
            />

          </div>

          <h1 className="text-3xl font-bold text-white mt-5">
            My Resume
          </h1>

          <p className="text-slate-400 mt-2">
            Upload your resume to apply for jobs.
          </p>

        </div>

        {/* CARD */}

        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-8">

          {/* EXISTING RESUME */}

          {existingResume && (
            <div className="mb-6 p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">

              <div className="flex items-start justify-between gap-4">

                <div className="flex items-center gap-3 min-w-0">

                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2
                      size={21}
                      className="text-emerald-400"
                    />
                  </div>

                  <div className="min-w-0">

                    <p className="text-sm font-semibold text-white">
                      Resume uploaded
                    </p>

                    <p className="text-sm text-slate-400 truncate mt-1">
                      {existingResume.file_name}
                    </p>

                    <p className="text-xs text-slate-600 mt-1">
                      Uploaded on{" "}
                      {existingResume.uploaded_date}
                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />
                  ) : (
                    <Trash2 size={15} />
                  )}

                  <span className="hidden sm:inline">
                    Delete
                  </span>
                </button>

              </div>

            </div>
          )}

          {/* FILE SELECT */}

          <label
            htmlFor="resume-upload"
            className="block cursor-pointer"
          >

            <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/60 rounded-2xl p-10 text-center transition">

              <div className="w-14 h-14 rounded-xl bg-blue-500/10 flex items-center justify-center mx-auto">

                <Upload
                  size={26}
                  className="text-blue-400"
                />

              </div>

              <h2 className="text-lg font-semibold text-white mt-5">
                Choose your resume
              </h2>

              <p className="text-sm text-slate-400 mt-2">
                Click here to select a PDF file
              </p>

              <p className="text-xs text-slate-500 mt-2">
                PDF only • Maximum 5 MB
              </p>

              <input
                id="resume-upload"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />

            </div>

          </label>

          {/* SELECTED FILE */}

          {selectedFile && (
            <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between gap-4">

              <div className="flex items-center gap-3 min-w-0">

                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">

                  <FileText
                    size={19}
                    className="text-blue-400"
                  />

                </div>

                <div className="min-w-0">

                  <p className="text-sm font-medium text-white truncate">
                    {selectedFile.name}
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    {(
                      selectedFile.size /
                      1024 /
                      1024
                    ).toFixed(2)}{" "}
                    MB
                  </p>

                </div>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedFile(null)
                }
                className="text-xs text-red-400 hover:text-red-300"
              >
                Remove
              </button>

            </div>
          )}

          {/* ERROR */}

          {errorMessage && (
            <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">

              <AlertCircle
                size={20}
                className="text-red-400 flex-shrink-0"
              />

              <p className="text-sm text-red-400">
                {errorMessage}
              </p>

            </div>
          )}

          {/* UPLOAD */}

          <button
            type="button"
            onClick={handleUpload}
            disabled={
              !selectedFile ||
              uploading ||
              !candidateId
            }
            className="w-full mt-6 inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold py-3.5 rounded-xl transition"
          >

            {uploading ? (
              <>
                <Loader2
                  size={18}
                  className="animate-spin"
                />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload Resume
              </>
            )}

          </button>

        </div>

      </main>

    </div>
  );
}