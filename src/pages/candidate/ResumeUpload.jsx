import * as pdfjsLib from "pdfjs-dist";
import { supabase } from "../../lib/supabase";

// =====================================================
// EXTRACT TEXT FROM PDF
// =====================================================

async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument({
    data: arrayBuffer,
  }).promise;

  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);

    const content = await page.getTextContent();

    const pageText = content.items
      .map((item) => {
        if ("str" in item) {
          return item.str;
        }

        return "";
      })
      .join(" ");

    fullText += pageText + "\n";
  }

  return fullText;
}

// =====================================================
// HANDLE RESUME UPLOAD
// =====================================================

const handleResumeUpload = async (
  file,
  candidateId,
  jobId
) => {
  if (!file) {
    throw new Error("Please select a resume.");
  }

  if (!candidateId) {
    throw new Error("Candidate ID is missing.");
  }

  if (!jobId) {
    throw new Error("Job ID is missing.");
  }

  // ===================================================
  // 1. EXTRACT TEXT FROM PDF
  // ===================================================

  const resumeText = await extractTextFromPdf(file);

  if (!resumeText.trim()) {
    throw new Error(
      "Unable to extract text from this PDF. Please upload a text-based PDF."
    );
  }

  // ===================================================
  // 2. CREATE UNIQUE FILE NAME
  // ===================================================

  const timestamp = Date.now();

  const pdfPath =
    `candidate_${candidateId}/${timestamp}.pdf`;

  // ===================================================
  // 3. UPLOAD ORIGINAL PDF
  // ===================================================

  const { error: pdfError } =
    await supabase.storage
      .from("resumes")
      .upload(pdfPath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: "application/pdf",
      });

  if (pdfError) {
    throw pdfError;
  }

  // ===================================================
  // 4. CREATE TEXT FILE
  // ===================================================

  const txtPath =
    pdfPath.replace(".pdf", ".txt");

  const textBlob = new Blob(
    [resumeText],
    {
      type: "text/plain",
    }
  );

  // ===================================================
  // 5. UPLOAD EXTRACTED TEXT
  // ===================================================

  const { error: textError } =
    await supabase.storage
      .from("resumes")
      .upload(txtPath, textBlob, {
        cacheControl: "3600",
        upsert: false,
        contentType: "text/plain",
      });

  if (textError) {
    // Remove PDF if text upload fails
    await supabase.storage
      .from("resumes")
      .remove([pdfPath]);

    throw textError;
  }

  // ===================================================
  // 6. SAVE RESUME IN RESUME TABLE
  // ===================================================

  const today =
    new Date()
      .toISOString()
      .split("T")[0];

  const {
    data: resumeRow,
    error: resumeError,
  } = await supabase
    .from("resume")
    .insert([
      {
        candidate_id: Number(candidateId),
        file_name: file.name,
        file_path: txtPath,
        uploaded_date: today,
      },
    ])
    .select()
    .single();

  if (resumeError) {
    // Clean up both storage files
    await supabase.storage
      .from("resumes")
      .remove([
        pdfPath,
        txtPath,
      ]);

    throw resumeError;
  }

  // ===================================================
  // 7. CREATE APPLICATION
  // ===================================================

  const {
    data: applicationRow,
    error: applicationError,
  } = await supabase
    .from("application")
    .insert([
      {
        candidate_id: Number(candidateId),
        job_id: Number(jobId),
        resume_id: Number(
          resumeRow.resume_id
        ),
        applied_date: today,
        status: "Applied",
      },
    ])
    .select()
    .single();

  if (applicationError) {
    throw applicationError;
  }

  // ===================================================
  // 8. RETURN APPLICATION
  // ===================================================

  return {
    application: applicationRow,
    resume: resumeRow,
    resumeText: resumeText,
  };
};

export default handleResumeUpload;