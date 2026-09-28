import { supabase } from "../lib/supabase";

// =====================================================
// JOB TYPE
// =====================================================

export interface Job {
  job_id: number;
  admin_id: number;
  job_title: string;
  department: string;
  skills_required: string;
  experience_required: string;
  location: string;
  status: string;
  posted_date: string;
  closing_date: string;
}

// =====================================================
// APPLICATION TYPE
// =====================================================

export interface Application {
  application_id: number;
  candidate_id: number;
  job_id: number;
  resume_id: number;
  applied_date: string;
  status: string;
}

// =====================================================
// CANDIDATE TYPE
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
// AI SCREENING TYPE
// =====================================================

export interface AIScreening {
  screening_id: number;
  application_id: number;
  extracted_skills: string;
  ai_summary: string;
  ai_score: number;
}

// =====================================================
// SHORTLISTED TYPE
// =====================================================

export interface Shortlisted {
  shortlisted_id: number;
  screening_id: number;
  application_id: number;
  shortlisted_date: string;
  status: string;
}

// =====================================================
// INTERVIEW TYPE
// =====================================================

export interface Interview {
  interview_id: number;
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}

// =====================================================
// CREATE JOB DATA
// =====================================================

export interface CreateJobData {
  admin_id: number;
  job_title: string;
  department: string;
  skills_required: string;
  experience_required: string;
  location: string;
  status: string;
  closing_date: string;
}

// =====================================================
// UPDATE JOB DATA
// =====================================================

export interface UpdateJobData {
  job_title?: string;
  department?: string;
  skills_required?: string;
  experience_required?: string;
  location?: string;
  status?: string;
  closing_date?: string;
}

// =====================================================
// CREATE JOB
// =====================================================

export const createJob = async (
  jobData: CreateJobData
) => {
  const { data, error } = await supabase
    .from("job_posting")
    .insert([jobData])
    .select()
    .single();

  return {
    data: data as Job | null,
    error,
  };
};

// =====================================================
// GET JOBS BY ADMIN
// =====================================================

export const getJobsByAdmin = async (
  adminId: number
) => {
  const { data, error } = await supabase
    .from("job_posting")
    .select("*")
    .eq("admin_id", adminId)
    .order("posted_date", {
      ascending: false,
    });

  return {
    data: data as Job[] | null,
    error,
  };
};

// =====================================================
// GET SINGLE JOB
// =====================================================

export const getJobById = async (
  jobId: number
) => {
  const { data, error } = await supabase
    .from("job_posting")
    .select("*")
    .eq("job_id", jobId)
    .maybeSingle();

  return {
    data: data as Job | null,
    error,
  };
};

// =====================================================
// GET ACTIVE JOBS FOR CANDIDATES
// =====================================================

export const getActiveJobs = async () => {
  const { data, error } = await supabase
    .from("job_posting")
    .select("*")
    .eq("status", "Active")
    .order("posted_date", {
      ascending: false,
    });

  return {
    data: data as Job[] | null,
    error,
  };
};

// =====================================================
// UPDATE JOB
// =====================================================

export const updateJob = async (
  jobId: number,
  jobData: UpdateJobData
) => {
  const { data, error } = await supabase
    .from("job_posting")
    .update(jobData)
    .eq("job_id", jobId)
    .select()
    .single();

  return {
    data: data as Job | null,
    error,
  };
};

// =====================================================
// DELETE JOB
// =====================================================

export const deleteJob = async (
  jobId: number
) => {
  const { data, error } = await supabase
    .from("job_posting")
    .delete()
    .eq("job_id", jobId);

  return {
    data,
    error,
  };
};

// =====================================================
// APPLICATIONS
// =====================================================

// -----------------------------------------------------
// GET APPLICATIONS FOR ONE JOB
// -----------------------------------------------------

export const getApplicationsForJob = async (
  jobId: number
) => {
  const { data, error } = await supabase
    .from("application")
    .select("*")
    .eq("job_id", jobId)
    .order("application_id", {
      ascending: false,
    });

  return {
    data: data as Application[] | null,
    error,
  };
};

// -----------------------------------------------------
// GET ALL APPLICATIONS
// -----------------------------------------------------

export const getAllApplications = async () => {
  const { data, error } = await supabase
    .from("application")
    .select("*")
    .order("application_id", {
      ascending: false,
    });

  return {
    data: data as Application[] | null,
    error,
  };
};

// -----------------------------------------------------
// GET APPLICATION BY ID
// -----------------------------------------------------

export const getApplicationById = async (
  applicationId: number
) => {
  const { data, error } = await supabase
    .from("application")
    .select("*")
    .eq("application_id", applicationId)
    .maybeSingle();

  return {
    data: data as Application | null,
    error,
  };
};

// =====================================================
// CANDIDATES
// =====================================================

// -----------------------------------------------------
// GET CANDIDATE
// -----------------------------------------------------

export const getCandidate = async (
  candidateId: number
) => {
  const { data, error } = await supabase
    .from("candidate")
    .select(
      "candidate_id,name,email,phone,education,experience,skills"
    )
    .eq("candidate_id", candidateId)
    .maybeSingle();

  return {
    data: data as Candidate | null,
    error,
  };
};

// -----------------------------------------------------
// GET ALL CANDIDATES
// -----------------------------------------------------

export const getCandidates = async () => {
  const { data, error } = await supabase
    .from("candidate")
    .select(
      "candidate_id,name,email,phone,education,experience,skills"
    )
    .order("candidate_id", {
      ascending: false,
    });

  return {
    data: data as Candidate[] | null,
    error,
  };
};

// =====================================================
// AI RESUME SCREENING
// =====================================================

// -----------------------------------------------------
// GET ALL AI SCREENINGS
// -----------------------------------------------------

export const getAIScreenings = async () => {
  const { data, error } = await supabase
    .from("ai_resume_screening")
    .select("*")
    .order("ai_score", {
      ascending: false,
    });

  return {
    data: data as AIScreening[] | null,
    error,
  };
};

// -----------------------------------------------------
// GET AI SCREENING BY APPLICATION
// -----------------------------------------------------

export const getAIScreeningById = async (
  applicationId: number
) => {
  const { data, error } = await supabase
    .from("ai_resume_screening")
    .select("*")
    .eq("application_id", applicationId)
    .maybeSingle();

  return {
    data: data as AIScreening | null,
    error,
  };
};

// =====================================================
// SHORTLISTED / SELECTED CANDIDATES
// =====================================================

// -----------------------------------------------------
// GET ALL SHORTLISTED
// -----------------------------------------------------

export const getShortlisted = async () => {
  const { data, error } = await supabase
    .from("shortlisted")
    .select("*")
    .order("shortlisted_id", {
      ascending: false,
    });

  return {
    data: data as Shortlisted[] | null,
    error,
  };
};

// -----------------------------------------------------
// GET SHORTLISTED BY ID
// -----------------------------------------------------

export const getShortlistedById = async (
  shortlistedId: number
) => {
  const { data, error } = await supabase
    .from("shortlisted")
    .select("*")
    .eq("shortlisted_id", shortlistedId)
    .maybeSingle();

  return {
    data: data as Shortlisted | null,
    error,
  };
};

// -----------------------------------------------------
// CREATE SHORTLIST
// -----------------------------------------------------

export const createShortlist = async (
  screeningId: number,
  applicationId: number
) => {
  // Check whether application is already shortlisted
  const {
    data: existing,
    error: existingError,
  } = await supabase
    .from("shortlisted")
    .select("shortlisted_id")
    .eq("application_id", applicationId)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  if (existing) {
    return existing;
  }

  const { data, error } = await supabase
    .from("shortlisted")
    .insert({
      screening_id: screeningId,
      application_id: applicationId,
      shortlisted_date: new Date()
        .toISOString()
        .split("T")[0],
      status: "Shortlisted",
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Shortlisted;
};

// -----------------------------------------------------
// UPDATE SHORTLIST STATUS
// -----------------------------------------------------

export const updateShortlistStatus = async (
  shortlistedId: number,
  status: string
) => {
  const { data, error } = await supabase
    .from("shortlisted")
    .update({
      status,
    })
    .eq("shortlisted_id", shortlistedId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Shortlisted;
};

// -----------------------------------------------------
// DELETE SHORTLIST
// -----------------------------------------------------

export const deleteShortlist = async (
  shortlistedId: number
) => {
  const { data, error } = await supabase
    .from("shortlisted")
    .delete()
    .eq("shortlisted_id", shortlistedId);

  return {
    data,
    error,
  };
};

// =====================================================
// INTERVIEWS
// =====================================================

// -----------------------------------------------------
// GET ALL INTERVIEWS
// -----------------------------------------------------

export const getInterviews = async () => {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .order("interview_date", {
      ascending: true,
    });

  return {
    data: data as Interview[] | null,
    error,
  };
};

// -----------------------------------------------------
// GET INTERVIEW BY ID
// -----------------------------------------------------

export const getInterviewById = async (
  interviewId: number
) => {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .eq("interview_id", interviewId)
    .maybeSingle();

  return {
    data: data as Interview | null,
    error,
  };
};

// -----------------------------------------------------
// GET INTERVIEWS FOR SHORTLISTED CANDIDATE
// -----------------------------------------------------

export const getInterviewsByShortlistedId = async (
  shortlistedId: number
) => {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .eq("shortlisted_id", shortlistedId)
    .order("interview_date", {
      ascending: true,
    });

  return {
    data: data as Interview[] | null,
    error,
  };
};

// -----------------------------------------------------
// CREATE INTERVIEW
// -----------------------------------------------------

export const createInterview = async (interview: {
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}) => {
  const { data, error } = await supabase
    .from("interview")
    .insert(interview)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Interview;
};

// -----------------------------------------------------
// UPDATE INTERVIEW
// -----------------------------------------------------

export const updateInterview = async (
  interviewId: number,
  interview: {
    interview_date: string;
    interview_time: string;
    mode: string;
    meeting_link: string | null;
    status: string;
  }
) => {
  const { data, error } = await supabase
    .from("interview")
    .update(interview)
    .eq("interview_id", interviewId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Interview;
};

// -----------------------------------------------------
// DELETE INTERVIEW
// -----------------------------------------------------

export const deleteInterview = async (
  interviewId: number
) => {
  const { data, error } = await supabase
    .from("interview")
    .delete()
    .eq("interview_id", interviewId);

  if (error) {
    throw error;
  }

  return data;
};