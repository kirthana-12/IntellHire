import { useState } from "react";
import type { ChangeEvent } from "react";
import { supabase } from "../lib/supabase";
import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface ResumeUploadFormProps {
  candidateId?: number | string;
  jobId?: number | string;
  onUploadSuccess?: (resume: any) => void;
}

// ============================================================
// LOAD PDF.JS
// ============================================================

const loadPdfJs = async () => {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf");

  // IMPORTANT:
  // This worker version MUST match pdfjs-dist@3.11.174
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  return pdfjsLib;
};

// ============================================================
// NORMAL PDF TEXT EXTRACTION
// ============================================================

const extractPdfText = async (
  selectedFile: File
): Promise<string> => {
  const pdfjsLib = await loadPdfJs();

  const arrayBuffer = await selectedFile.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  const pdf = await loadingTask.promise;

  let fullText = "";

  for (
    let pageNumber = 1;
    pageNumber <= pdf.numPages;
    pageNumber++
  ) {
    const page = await pdf.getPage(pageNumber);

    const textContent = await page.getTextContent();

    const pageText = textContent.items
      .map((item: any) => {
        if (item && typeof item.str === "string") {
          return item.str;
        }

        return "";
      })
      .join(" ");

    if (pageText.trim()) {
      fullText += pageText.trim() + "\n";
    }
  }

  return fullText.trim();
};

// ============================================================
// OCR FALLBACK
// ============================================================

const extractPdfWithOCR = async (
  selectedFile: File,
  setStatus: (message: string) => void
): Promise<string> => {
  const pdfjsLib = await loadPdfJs();

  const { createWorker } = await import("tesseract.js");

  const arrayBuffer = await selectedFile.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  const pdf = await loadingTask.promise;

  const worker = await createWorker("eng");

  let fullText = "";

  try {
    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      setStatus(
        `Reading resume page ${pageNumber} of ${pdf.numPages}...`
      );

      const page = await pdf.getPage(pageNumber);

      const viewport = page.getViewport({
        scale: 2,
      });

      const canvas = document.createElement("canvas");

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Could not create PDF canvas.");
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      const result = await worker.recognize(canvas);

      const pageText =
        result.data.text?.trim() || "";

      if (pageText) {
        fullText += pageText + "\n";
      }

      canvas.width = 1;
      canvas.height = 1;
    }
  } finally {
    await worker.terminate();
  }

  return fullText.trim();
};

// ============================================================
// EXTRACT RESUME TEXT
// ============================================================

const extractResumeText = async (
  selectedFile: File,
  setStatus: (message: string) => void
): Promise<string> => {
  setStatus("Reading your resume...");

  try {
    const extractedText =
      await extractPdfText(selectedFile);

    // If normal PDF text extraction worked
    if (extractedText.length >= 20) {
      return extractedText;
    }

    // Otherwise use OCR
    setStatus(
      "This PDF appears to be scanned. Reading it with OCR..."
    );

    const ocrText = await extractPdfWithOCR(
      selectedFile,
      setStatus
    );

    if (ocrText.length < 20) {
      throw new Error(
        "Could not extract enough text from the resume."
      );
    }

    return ocrText;
  } catch (normalExtractionError) {
    console.warn(
      "Normal PDF extraction failed:",
      normalExtractionError
    );

    setStatus(
      "Reading your resume with OCR..."
    );

    const ocrText = await extractPdfWithOCR(
      selectedFile,
      setStatus
    );

    if (ocrText.length < 20) {
      throw new Error(
        "Could not extract enough text from the resume."
      );
    }

    return ocrText;
  }
};

// ============================================================
// COMPONENT
// ============================================================

export default function ResumeUploadForm({
  candidateId,
  jobId,
  onUploadSuccess,
}: ResumeUploadFormProps) {
  const [uploading, setUploading] =
    useState(false);

  const [status, setStatus] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  // ============================================================
  // UPLOAD RESUME
  // ============================================================

  async function handleUpload(
    selectedFile: File
  ) {
    try {
      setUploading(true);
      setError("");
      setSuccess("");
      setStatus("");

      // --------------------------------------------------------
      // Validate file
      // --------------------------------------------------------

      if (
        selectedFile.type !== "application/pdf" &&
        !selectedFile.name
          .toLowerCase()
          .endsWith(".pdf")
      ) {
        throw new Error(
          "Please select a PDF resume."
        );
      }

      if (selectedFile.size > MAX_FILE_SIZE) {
        throw new Error(
          "Resume must be smaller than 5 MB."
        );
      }

      // --------------------------------------------------------
      // Get logged-in user
      // --------------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "Please log in before uploading your resume."
        );
      }

      // --------------------------------------------------------
      // Resolve candidate ID
      // --------------------------------------------------------

      let resolvedCandidateId =
        candidateId
          ? Number(candidateId)
          : null;

      if (!resolvedCandidateId) {
        const { data: candidate, error: candidateError } =
          await supabase
            .from("candidate")
            .select("candidate_id")
            .eq("email", user.email)
            .maybeSingle();

        if (candidateError) {
          throw candidateError;
        }

        if (!candidate) {
          throw new Error(
            "Candidate profile not found."
          );
        }

        resolvedCandidateId =
          Number(candidate.candidate_id);
      }

      // --------------------------------------------------------
      // Validate job
      // --------------------------------------------------------

      const resolvedJobId = jobId
        ? Number(jobId)
        : null;

      if (!resolvedJobId) {
        throw new Error(
          "Job ID is missing."
        );
      }

      // --------------------------------------------------------
      // Check existing resume for this candidate/job
      // --------------------------------------------------------

      const { data: existingResume, error: existingResumeError } =
        await supabase
          .from("resume")
          .select("*")
          .eq(
            "candidate_id",
            resolvedCandidateId
          )
          .eq("job_id", resolvedJobId)
          .maybeSingle();

      if (existingResumeError) {
        throw existingResumeError;
      }

      if (existingResume) {
        // Check whether it is already used by an application
        const {
          data: existingApplication,
          error: applicationCheckError,
        } = await supabase
          .from("application")
          .select("application_id")
          .eq(
            "resume_id",
            existingResume.resume_id
          )
          .limit(1)
          .maybeSingle();

        if (applicationCheckError) {
          throw applicationCheckError;
        }

        if (existingApplication) {
          throw new Error(
            "This resume has already been submitted and is locked."
          );
        }

        throw new Error(
          "A resume already exists for this job. Delete it first before uploading another."
        );
      }

      // --------------------------------------------------------
      // Extract PDF text
      // --------------------------------------------------------

      const extractedText =
        await extractResumeText(
          selectedFile,
          setStatus
        );

      // --------------------------------------------------------
      // Create unique storage names
      // --------------------------------------------------------

      const timestamp = Date.now();

      const safeFileName =
        selectedFile.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );

      const baseName =
        `${timestamp}-${safeFileName}`;

      const pdfPath =
        `${resolvedCandidateId}/${baseName}`;

      const txtPath =
        `${resolvedCandidateId}/${baseName.replace(
          /\.pdf$/i,
          ".txt"
        )}`;

      // --------------------------------------------------------
      // Upload PDF
      // --------------------------------------------------------

      setStatus("Uploading resume...");

      const { error: pdfUploadError } =
        await supabase.storage
          .from("resumes")
          .upload(
            pdfPath,
            selectedFile,
            {
              contentType:
                "application/pdf",
              upsert: false,
            }
          );

      if (pdfUploadError) {
        throw pdfUploadError;
      }

      // --------------------------------------------------------
      // Upload extracted TXT
      // --------------------------------------------------------

      const textBlob = new Blob(
        [extractedText],
        {
          type: "text/plain",
        }
      );

      const { error: txtUploadError } =
        await supabase.storage
          .from("resumes")
          .upload(
            txtPath,
            textBlob,
            {
              contentType:
                "text/plain",
              upsert: false,
            }
          );

      if (txtUploadError) {
        // Cleanup PDF if TXT upload fails
        await supabase.storage
          .from("resumes")
          .remove([pdfPath]);

        throw txtUploadError;
      }

      // --------------------------------------------------------
      // Insert resume database row
      // --------------------------------------------------------

      const { data: insertedResume, error: resumeInsertError } =
        await supabase
          .from("resume")
          .insert({
            candidate_id:
              resolvedCandidateId,
            job_id: resolvedJobId,
            file_name:
              selectedFile.name,
            // IMPORTANT:
            // screen-resume reads the TXT path
            file_path: txtPath,
            uploaded_date:
              new Date().toISOString(),
          })
          .select("*")
          .single();

      if (resumeInsertError) {
        // Cleanup storage if DB insert fails
        await supabase.storage
          .from("resumes")
          .remove([
            pdfPath,
            txtPath,
          ]);

        throw resumeInsertError;
      }

      // --------------------------------------------------------
      // SUCCESS
      // --------------------------------------------------------

      setStatus("");

      setSuccess(
        "Resume uploaded successfully."
      );

      if (onUploadSuccess) {
        onUploadSuccess(insertedResume);
      }
    } catch (err) {
      console.error(
        "Resume upload error:",
        err
      );

      setStatus("");

      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload resume."
      );
    } finally {
      setUploading(false);
    }
  }

  // ============================================================
  // FILE SELECT
  // ============================================================

  async function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile =
      event.target.files?.[0];

    // Allow selecting the same file again
    event.target.value = "";

    if (!selectedFile) {
      return;
    }

    // Automatically upload immediately.
    await handleUpload(selectedFile);
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/40 p-5">

      {/* Hidden file input */}
      <input
        id="resume-upload-input"
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        disabled={uploading}
        className="hidden"
      />

      {/* SINGLE UPLOAD BUTTON */}
      <label
        htmlFor="resume-upload-input"
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 ${
          uploading
            ? "pointer-events-none opacity-50"
            : ""
        }`}
      >
        {uploading ? (
          <>
            <Loader2
              size={19}
              className="animate-spin"
            />

            Processing Resume...
          </>
        ) : (
          <>
            <Upload size={19} />

            Upload Resume
          </>
        )}
      </label>

      {/* STATUS */}
      {status && (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-300">
          <Loader2
            size={16}
            className="animate-spin"
          />

          {status}
        </div>
      )}

      {/* SUCCESS */}
      {success && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          <CheckCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <span>{success}</span>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <span>{error}</span>
        </div>
      )}

      {/* INFO */}
      {!uploading && !success && !error && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <FileText size={15} />

          PDF only • Maximum 5 MB
        </div>
      )}
    </div>
  );
}