import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";

interface CandidateState {
  candidate_id?: number;
  name?: string;
  email?: string;
}

interface ResumeRecord {
  resume_id?: number;
  candidate_id?: number;
  resume_url?: string | null;
  file_url?: string | null;
  resume_file?: string | null;
  file_path?: string | null;
  file_name?: string | null;
}

interface LocationState {
  candidate?: CandidateState;
  candidateId?: number;
  resumeUrl?: string;
}

export default function HRResumeViewer() {
  const navigate = useNavigate();
  const location = useLocation();
  const { candidateId } = useParams();

  const state = (location.state as LocationState | null) ?? null;

  const [loading, setLoading] = useState(true);
  const [resumeUrl, setResumeUrl] = useState<string | null>(
    state?.resumeUrl ?? null
  );
  const [fileName, setFileName] = useState("Candidate Resume");
  const [candidateName, setCandidateName] = useState(
    state?.candidate?.name ?? "Candidate"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // =====================================================
  // GET RESUME
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const loadResume = async () => {
      try {
        setLoading(true);
        setErrorMessage(null);

        // -------------------------------------------------
        // If URL was already passed from previous page
        // -------------------------------------------------

        if (state?.resumeUrl) {
          if (mounted) {
            setResumeUrl(state.resumeUrl);
            setLoading(false);
          }

          return;
        }

        // -------------------------------------------------
        // Get candidate ID
        // -------------------------------------------------

        const idFromUrl = candidateId
          ? Number(candidateId)
          : state?.candidateId ?? state?.candidate?.candidate_id;

        if (!idFromUrl || Number.isNaN(idFromUrl)) {
          if (mounted) {
            setErrorMessage("Candidate information was not found.");
            setLoading(false);
          }

          return;
        }

        // -------------------------------------------------
        // Candidate information
        // -------------------------------------------------

        const { data: candidate, error: candidateError } =
          await supabase
            .from("candidate")
            .select("candidate_id, name")
            .eq("candidate_id", idFromUrl)
            .maybeSingle();

        if (candidateError) {
          console.error(
            "Candidate loading error:",
            candidateError
          );
        }

        if (candidate?.name && mounted) {
          setCandidateName(String(candidate.name));
        }

        // -------------------------------------------------
        // Get resume record
        // -------------------------------------------------

        const { data: resume, error: resumeError } =
          await supabase
            .from("resume")
            .select("*")
            .eq("candidate_id", idFromUrl)
            .order("resume_id", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (resumeError) {
          console.error(
            "Resume loading error:",
            resumeError
          );

          if (mounted) {
            setErrorMessage(
              "Unable to load the candidate resume."
            );
          }

          return;
        }

        if (!resume) {
          if (mounted) {
            setErrorMessage(
              "No resume has been uploaded by this candidate."
            );
          }

          return;
        }

        const resumeRecord = resume as ResumeRecord;

        // -------------------------------------------------
        // Find resume URL/path
        // -------------------------------------------------

        const possibleUrl =
          resumeRecord.resume_url ??
          resumeRecord.file_url ??
          resumeRecord.resume_file ??
          resumeRecord.file_path ??
          null;

        if (!possibleUrl) {
          if (mounted) {
            setErrorMessage(
              "Resume record exists, but no resume file was found."
            );
          }

          return;
        }

        // -------------------------------------------------
        // If already a full public URL
        // -------------------------------------------------

        if (
          possibleUrl.startsWith("http://") ||
          possibleUrl.startsWith("https://")
        ) {
          if (mounted) {
            setResumeUrl(possibleUrl);
            setFileName(
              resumeRecord.file_name ??
                "Candidate Resume"
            );
          }

          return;
        }

        // -------------------------------------------------
        // Otherwise treat it as a Supabase Storage path
        // -------------------------------------------------

        const storagePath = possibleUrl.replace(/^\/+/, "");

        /*
         * IMPORTANT:
         *
         * Change "resumes" below ONLY if your Supabase
         * Storage bucket has a different name.
         */

        const { data: publicUrlData } = supabase.storage
          .from("resumes")
          .getPublicUrl(storagePath);

        if (
          !publicUrlData ||
          !publicUrlData.publicUrl
        ) {
          if (mounted) {
            setErrorMessage(
              "Unable to generate the resume URL."
            );
          }

          return;
        }

        if (mounted) {
          setResumeUrl(publicUrlData.publicUrl);

          setFileName(
            resumeRecord.file_name ??
              storagePath.split("/").pop() ??
              "Candidate Resume"
          );
        }
      } catch (error: unknown) {
        console.error(
          "Resume viewer error:",
          error
        );

        if (mounted) {
          setErrorMessage(
            "Something went wrong while loading the resume."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadResume();

    return () => {
      mounted = false;
    };
  }, [
    candidateId,
    state?.candidateId,
    state?.candidate?.candidate_id,
    state?.resumeUrl,
  ]);

  // =====================================================
  // BACK
  // =====================================================

  const goBack = () => {
    if (candidateId) {
      navigate(`/hr/candidates/${candidateId}`);
      return;
    }

    navigate("/hr/candidates");
  };

  // =====================================================
  // OPEN RESUME
  // =====================================================

  const openResume = () => {
    if (!resumeUrl) {
      toast.error("Resume is not available.");
      return;
    }

    window.open(
      resumeUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // =====================================================
  // DOWNLOAD RESUME
  // =====================================================

  const downloadResume = async () => {
    if (!resumeUrl) {
      toast.error("Resume is not available.");
      return;
    }

    try {
      const response = await fetch(resumeUrl);

      if (!response.ok) {
        throw new Error("Unable to download resume.");
      }

      const blob = await response.blob();

      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = blobUrl;
      link.download = fileName;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error(
        "Resume download error:",
        error
      );

      /*
       * Fallback: open the file if direct download
       * is blocked by browser/storage configuration.
       */

      window.open(
        resumeUrl,
        "_blank",
        "noopener,noreferrer"
      );

      toast(
        "Resume opened in a new tab."
      );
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
            size={36}
            className="mx-auto text-blue-400 animate-spin"
          />

          <p className="mt-4 text-lg font-semibold">
            Loading resume...
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Please wait
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // ERROR / NO RESUME
  // =====================================================

  if (!resumeUrl) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100">
        {/* HEADER */}

        <header className="border-b border-slate-800 bg-[#0b1120]">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
            >
              <ArrowLeft size={16} />

              Back to Candidate
            </button>
          </div>
        </header>

        {/* ERROR */}

        <main className="max-w-3xl mx-auto px-6 py-16">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-10 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
              <AlertCircle
                size={30}
                className="text-red-400"
              />
            </div>

            <h1 className="text-2xl font-bold text-white mt-5">
              Resume unavailable
            </h1>

            <p className="text-slate-400 mt-2">
              {errorMessage ??
                "No resume could be found for this candidate."}
            </p>

            <button
              type="button"
              onClick={goBack}
              className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
            >
              <ArrowLeft size={17} />

              Back to Candidate
            </button>
          </div>
        </main>
      </div>
    );
  }

  // =====================================================
  // MAIN VIEW
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">
      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          {/* LEFT */}

          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={goBack}
              className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center hover:bg-slate-700 transition shrink-0"
              title="Back"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20 shrink-0">
              <FileText
                size={20}
                className="text-white"
              />
            </div>

            <div className="min-w-0">
              <h1 className="text-lg font-bold text-white truncate">
                Resume Viewer
              </h1>

              <p className="text-xs text-slate-500 truncate">
                {candidateName}
              </p>
            </div>
          </div>

          {/* ACTIONS */}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openResume}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-sm font-medium transition"
            >
              <ExternalLink size={16} />

              <span className="hidden sm:inline">
                Open
              </span>
            </button>

            <button
              type="button"
              onClick={() => void downloadResume()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
            >
              <Download size={16} />

              <span className="hidden sm:inline">
                Download
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* PAGE INFO */}

        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-3">
            <Sparkles size={13} />

            Candidate Resume
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-white">
            {candidateName}
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            {fileName}
          </p>
        </div>

        {/* RESUME */}

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl overflow-hidden">
          {/* TOOLBAR */}

          <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FileText
                  size={18}
                  className="text-blue-400"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  Resume Document
                </p>

                <p className="text-xs text-slate-500">
                  View the uploaded candidate resume
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openResume}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium transition"
              >
                <ExternalLink size={14} />

                Open in new tab
              </button>

              <button
                type="button"
                onClick={() =>
                  void downloadResume()
                }
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
              >
                <Download size={14} />

                Download
              </button>
            </div>
          </div>

          {/* IFRAME */}

          <div className="bg-slate-950 min-h-[700px]">
            <iframe
              src={resumeUrl}
              title={`${candidateName} Resume`}
              className="w-full h-[80vh] min-h-[700px] border-0"
            />
          </div>
        </div>
      </main>
    </div>
  );
}