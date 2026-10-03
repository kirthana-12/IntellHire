import { supabase } from "../lib/supabase";

// =====================================================
// TYPES
// =====================================================

export interface Candidate {
  candidate_id: number;
  name: string;
  email: string;
  phone: string;
  education: string;
  experience: string;
  skills: string;
}

// =====================================================
// APPLICATION TRACKING TYPE
// =====================================================

export interface CandidateApplicationTracking {
  totalApplications: number;
  aiScreened: number;
  shortlisted: number;
  interviews: number;
  selected: number;
  rejected: number;
  pending: number;
}

// =====================================================
// GET CURRENT CANDIDATE
// =====================================================

export async function getCurrentCandidate(): Promise<Candidate | null> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error(
      "Get current user error:",
      userError
    );

    throw new Error(userError.message);
  }

  if (!user?.email) {
    return null;
  }

  const email = user.email.trim().toLowerCase();

  const { data, error } = await supabase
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
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error(
      "Get current candidate error:",
      error
    );

    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return {
    candidate_id: Number(data.candidate_id),
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    education: String(data.education ?? ""),
    experience: String(data.experience ?? ""),
    skills: String(data.skills ?? ""),
  };
}

// =====================================================
// GET CANDIDATE BY ID
// =====================================================

export async function getCandidateById(
  candidateId: number
): Promise<Candidate | null> {
  const { data, error } = await supabase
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
    .eq("candidate_id", candidateId)
    .maybeSingle();

  if (error) {
    console.error(
      "Get candidate by ID error:",
      error
    );

    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return {
    candidate_id: Number(data.candidate_id),
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    education: String(data.education ?? ""),
    experience: String(data.experience ?? ""),
    skills: String(data.skills ?? ""),
  };
}

// =====================================================
// UPDATE CANDIDATE PROFILE
// =====================================================

export interface UpdateCandidateData {
  name?: string;
  phone?: string;
  education?: string;
  experience?: string;
  skills?: string;
}

export async function updateCandidateProfile(
  candidateId: number,
  updates: UpdateCandidateData
): Promise<Candidate> {
  const { data, error } = await supabase
    .from("candidate")
    .update({
      name: updates.name,
      phone: updates.phone,
      education: updates.education,
      experience: updates.experience,
      skills: updates.skills,
    })
    .eq("candidate_id", candidateId)
    .select(`
      candidate_id,
      name,
      email,
      phone,
      education,
      experience,
      skills
    `)
    .single();

  if (error) {
    console.error(
      "Update candidate profile error:",
      error
    );

    throw new Error(error.message);
  }

  return {
    candidate_id: Number(data.candidate_id),
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    education: String(data.education ?? ""),
    experience: String(data.experience ?? ""),
    skills: String(data.skills ?? ""),
  };
}

// =====================================================
// GET CURRENT CANDIDATE ID
// =====================================================

export async function getCurrentCandidateId(): Promise<number | null> {
  const candidate = await getCurrentCandidate();

  if (!candidate) {
    return null;
  }

  return candidate.candidate_id;
}

// =====================================================
// GET CANDIDATE APPLICATION TRACKING
// =====================================================

export async function getCandidateApplicationTracking(): Promise<CandidateApplicationTracking> {
  // ---------------------------------------------------
  // 1. GET LOGGED-IN CANDIDATE
  // ---------------------------------------------------

  const candidate =
    await getCurrentCandidate();

  if (!candidate) {
    throw new Error(
      "No candidate account found. Please login again."
    );
  }

  const candidateId =
    candidate.candidate_id;

  // ---------------------------------------------------
  // 2. GET ALL APPLICATIONS FOR THIS CANDIDATE
  // ---------------------------------------------------

  const {
    data: applications,
    error: applicationError,
  } = await supabase
    .from("application")
    .select(`
      application_id,
      candidate_id,
      job_id
    `)
    .eq("candidate_id", candidateId);

  if (applicationError) {
    console.error(
      "Get candidate applications error:",
      applicationError
    );

    throw new Error(
      `Unable to load applications: ${applicationError.message}`
    );
  }

  const applicationRows =
    applications ?? [];

  const totalApplications =
    applicationRows.length;

  // ---------------------------------------------------
  // NO APPLICATIONS
  // ---------------------------------------------------

  if (applicationRows.length === 0) {
    return {
      totalApplications: 0,
      aiScreened: 0,
      shortlisted: 0,
      interviews: 0,
      selected: 0,
      rejected: 0,
      pending: 0,
    };
  }

  // ---------------------------------------------------
  // 3. GET ALL APPLICATION IDS
  // ---------------------------------------------------

  const applicationIds =
    applicationRows.map(
      (application) =>
        Number(application.application_id)
    );

  // ---------------------------------------------------
  // 4. GET AI SCREENING RECORDS
  // ---------------------------------------------------

  const {
    data: screeningRows,
    error: screeningError,
  } = await supabase
    .from("ai_resume_screening")
    .select(`
      screening_id,
      application_id,
      ai_score
    `)
    .in(
      "application_id",
      applicationIds
    );

  if (screeningError) {
    console.error(
      "Get AI screening error:",
      screeningError
    );

    throw new Error(
      `Unable to load AI screening data: ${screeningError.message}`
    );
  }

  const aiScreeningRows =
    screeningRows ?? [];

  // Count unique applications that have
  // an AI screening record.
  const screenedApplicationIds =
    new Set<number>();

  aiScreeningRows.forEach(
    (row) => {
      if (row.application_id !== null) {
        screenedApplicationIds.add(
          Number(row.application_id)
        );
      }
    }
  );

  const aiScreened =
    screenedApplicationIds.size;

  // ---------------------------------------------------
  // 5. GET ALL SHORTLISTED RECORDS
  // ---------------------------------------------------

  const {
    data: shortlistedRows,
    error: shortlistedError,
  } = await supabase
    .from("shortlisted")
    .select(`
      shortlisted_id,
      application_id,
      screening_id,
      status
    `)
    .in(
      "application_id",
      applicationIds
    );

  if (shortlistedError) {
    console.error(
      "Get shortlisted error:",
      shortlistedError
    );

    throw new Error(
      `Unable to load shortlisted data: ${shortlistedError.message}`
    );
  }

  const shortlistedRecords =
    shortlistedRows ?? [];

  // ---------------------------------------------------
  // 6. SHORTLISTED COUNT
  // ---------------------------------------------------
  //
  // IMPORTANT:
  // We count UNIQUE application IDs.
  //
  // Example:
  //
  // Application 1 -> shortlisted
  // Application 2 -> shortlisted
  // Application 3 -> applied
  //
  // Shortlisted = 2
  //
  // ---------------------------------------------------

  const shortlistedApplicationIds =
    new Set<number>();

  shortlistedRecords.forEach(
    (row) => {
      if (row.application_id !== null) {
        shortlistedApplicationIds.add(
          Number(row.application_id)
        );
      }
    }
  );

  const shortlisted =
    shortlistedApplicationIds.size;

  // ---------------------------------------------------
  // 7. SELECTED COUNT
  // ---------------------------------------------------

  const selectedApplicationIds =
    new Set<number>();

  shortlistedRecords.forEach(
    (row) => {
      const status =
        String(row.status ?? "")
          .trim()
          .toLowerCase();

      if (
        status === "selected" ||
        status === "hired"
      ) {
        selectedApplicationIds.add(
          Number(row.application_id)
        );
      }
    }
  );

  const selected =
    selectedApplicationIds.size;

  // ---------------------------------------------------
  // 8. REJECTED COUNT
  // ---------------------------------------------------

  const rejectedApplicationIds =
    new Set<number>();

  shortlistedRecords.forEach(
    (row) => {
      const status =
        String(row.status ?? "")
          .trim()
          .toLowerCase();

      if (status === "rejected") {
        rejectedApplicationIds.add(
          Number(row.application_id)
        );
      }
    }
  );

  const rejected =
    rejectedApplicationIds.size;

  // ---------------------------------------------------
  // 9. GET INTERVIEWS
  // ---------------------------------------------------

  const shortlistedIds =
    shortlistedRecords.map(
      (row) =>
        Number(row.shortlisted_id)
    );

  let interviews = 0;

  if (shortlistedIds.length > 0) {
    const {
      data: interviewRows,
      error: interviewError,
    } = await supabase
      .from("interview")
      .select(`
        interview_id,
        shortlisted_id,
        status
      `)
      .in(
        "shortlisted_id",
        shortlistedIds
      );

    if (interviewError) {
      console.error(
        "Get interview error:",
        interviewError
      );

      throw new Error(
        `Unable to load interview data: ${interviewError.message}`
      );
    }

    // Count unique shortlisted records
    // that have an interview.
    const interviewShortlistedIds =
      new Set<number>();

    (interviewRows ?? []).forEach(
      (row) => {
        if (row.shortlisted_id !== null) {
          interviewShortlistedIds.add(
            Number(row.shortlisted_id)
          );
        }
      }
    );

    interviews =
      interviewShortlistedIds.size;
  }

  // ---------------------------------------------------
  // 10. PENDING COUNT
  // ---------------------------------------------------
  //
  // Pending = applications that have not
  // yet been AI screened.
  // ---------------------------------------------------

  const pending = Math.max(
    totalApplications -
      aiScreened,
    0
  );

  // ---------------------------------------------------
  // 11. RETURN TRACKING COUNTS
  // ---------------------------------------------------

  return {
    totalApplications,
    aiScreened,
    shortlisted,
    interviews,
    selected,
    rejected,
    pending,
  };
}

// =====================================================
// CHECK WHETHER CANDIDATE EXISTS
// =====================================================

export async function candidateExists(
  email: string
): Promise<boolean> {
  const cleanEmail =
    email.trim().toLowerCase();

  const { data, error } = await supabase
    .from("candidate")
    .select("candidate_id")
    .eq("email", cleanEmail)
    .maybeSingle();

  if (error) {
    console.error(
      "Candidate exists error:",
      error
    );

    throw new Error(error.message);
  }

  return Boolean(data);
}