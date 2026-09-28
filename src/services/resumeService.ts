import { supabase } from "../lib/supabase";

// =====================================================
// CONSTANTS
// =====================================================

const RESUME_BUCKET = "resumes";

// =====================================================
// TYPES
// =====================================================

export interface Resume {
  resume_id: number;
  candidate_id: number;
  file_name: string;
  file_path: string;
  uploaded_date: string | null;
}

// =====================================================
// GET CURRENT CANDIDATE ID
// =====================================================

async function getCurrentCandidateId(): Promise<number> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
    throw new Error("Please login again.");
  }

  const { data: candidate, error } = await supabase
    .from("candidate")
    .select("candidate_id")
    .eq("email", user.email)
    .maybeSingle();

  if (error) {
    console.error(
      "Get candidate ID error:",
      error
    );

    throw new Error(error.message);
  }

  if (!candidate) {
    throw new Error(
      "Candidate profile not found."
    );
  }

  return Number(candidate.candidate_id);
}

// =====================================================
// GET CURRENT CANDIDATE RESUMES
// =====================================================

export async function getMyResumes(): Promise<Resume[]> {
  const candidateId =
    await getCurrentCandidateId();

  const { data, error } = await supabase
    .from("resume")
    .select(`
      resume_id,
      candidate_id,
      file_name,
      file_path,
      uploaded_date
    `)
    .eq("candidate_id", candidateId)
    .order("resume_id", {
      ascending: false,
    });

  if (error) {
    console.error(
      "Get resumes error:",
      error
    );

    throw new Error(error.message);
  }

  return (data ?? []).map((resume) => ({
    resume_id: Number(resume.resume_id),
    candidate_id: Number(resume.candidate_id),
    file_name: String(
      resume.file_name ?? "Resume"
    ),
    file_path: String(
      resume.file_path ?? ""
    ),
    uploaded_date:
      resume.uploaded_date ?? null,
  }));
}

// =====================================================
// GET RESUME BY ID
// =====================================================

export async function getResumeById(
  resumeId: number
): Promise<Resume | null> {
  const { data, error } = await supabase
    .from("resume")
    .select(`
      resume_id,
      candidate_id,
      file_name,
      file_path,
      uploaded_date
    `)
    .eq("resume_id", resumeId)
    .maybeSingle();

  if (error) {
    console.error(
      "Get resume by ID error:",
      error
    );

    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return {
    resume_id: Number(data.resume_id),
    candidate_id: Number(data.candidate_id),
    file_name: String(
      data.file_name ?? "Resume"
    ),
    file_path: String(
      data.file_path ?? ""
    ),
    uploaded_date:
      data.uploaded_date ?? null,
  };
}

// =====================================================
// UPLOAD RESUME
// =====================================================

export async function uploadResume(
  file: File
): Promise<Resume> {
  if (!file) {
    throw new Error(
      "Please select a resume file."
    );
  }

  // ---------------------------------------------------
  // Validate file type
  // ---------------------------------------------------

  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  const allowedExtensions = [
    ".pdf",
    ".doc",
    ".docx",
  ];

  const fileNameLower =
    file.name.toLowerCase();

  const validType =
    allowedTypes.includes(file.type) ||
    allowedExtensions.some((extension) =>
      fileNameLower.endsWith(extension)
    );

  if (!validType) {
    throw new Error(
      "Only PDF, DOC, and DOCX files are allowed."
    );
  }

  // ---------------------------------------------------
  // Validate file size
  // ---------------------------------------------------

  const maxSize =
    10 * 1024 * 1024;

  if (file.size > maxSize) {
    throw new Error(
      "Resume size must be less than 10 MB."
    );
  }

  // ---------------------------------------------------
  // Candidate
  // ---------------------------------------------------

  const candidateId =
    await getCurrentCandidateId();

  // ---------------------------------------------------
  // Generate unique storage path
  // ---------------------------------------------------

  const extension =
    file.name.includes(".")
      ? file.name.substring(
          file.name.lastIndexOf(".")
        )
      : "";

  const uniqueName =
    `${Date.now()}-${crypto.randomUUID()}${extension}`;

  const filePath =
    `${candidateId}/${uniqueName}`;

  // ---------------------------------------------------
  // Upload to Supabase Storage
  // ---------------------------------------------------

  const { error: uploadError } =
    await supabase.storage
      .from(RESUME_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType:
          file.type ||
          "application/octet-stream",
      });

  if (uploadError) {
    console.error(
      "Resume storage upload error:",
      uploadError
    );

    throw new Error(
      uploadError.message
    );
  }

  // ---------------------------------------------------
  // Insert resume database record
  // ---------------------------------------------------

  const { data, error: databaseError } =
    await supabase
      .from("resume")
      .insert({
        candidate_id: candidateId,
        file_name: file.name,
        file_path: filePath,
        uploaded_date:
          new Date().toISOString(),
      })
      .select(`
        resume_id,
        candidate_id,
        file_name,
        file_path,
        uploaded_date
      `)
      .single();

  // ---------------------------------------------------
  // Rollback storage if DB insert fails
  // ---------------------------------------------------

  if (databaseError) {
    console.error(
      "Resume database insert error:",
      databaseError
    );

    await supabase.storage
      .from(RESUME_BUCKET)
      .remove([filePath]);

    throw new Error(
      databaseError.message
    );
  }

  return {
    resume_id: Number(data.resume_id),
    candidate_id: Number(data.candidate_id),
    file_name: String(
      data.file_name ?? file.name
    ),
    file_path: String(
      data.file_path ?? filePath
    ),
    uploaded_date:
      data.uploaded_date ?? null,
  };
}

// =====================================================
// CREATE SIGNED RESUME URL
// =====================================================

export async function getResumeUrl(
  filePath: string
): Promise<string> {
  if (!filePath) {
    throw new Error(
      "Resume file path is missing."
    );
  }

  const {
    data,
    error,
  } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(
      filePath,
      300
    );

  if (error || !data?.signedUrl) {
    console.error(
      "Create resume URL error:",
      error
    );

    throw new Error(
      error?.message ??
        "Unable to create resume URL."
    );
  }

  return data.signedUrl;
}

// =====================================================
// OPEN RESUME
// =====================================================

export async function openResume(
  filePath: string
): Promise<void> {
  const url =
    await getResumeUrl(filePath);

  window.open(
    url,
    "_blank",
    "noopener,noreferrer"
  );
}

// =====================================================
// DELETE RESUME
// =====================================================

export async function deleteResume(
  resumeId: number
): Promise<void> {
  const resume =
    await getResumeById(resumeId);

  if (!resume) {
    throw new Error(
      "Resume not found."
    );
  }

  // Remove storage file
  if (resume.file_path) {
    const {
      error: storageError,
    } = await supabase.storage
      .from(RESUME_BUCKET)
      .remove([
        resume.file_path,
      ]);

    if (storageError) {
      console.error(
        "Resume storage delete error:",
        storageError
      );
    }
  }

  // Remove database record
  const { error } =
    await supabase
      .from("resume")
      .delete()
      .eq(
        "resume_id",
        resumeId
      );

  if (error) {
    console.error(
      "Resume database delete error:",
      error
    );

    throw new Error(
      error.message
    );
  }
}