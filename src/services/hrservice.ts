import { supabase } from "../lib/supabase";

// =====================================================
// TYPES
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

export interface Application {
  application_id: number;
  candidate_id: number;
  job_id: number;
  resume_id: number;
  applied_date: string;
  status: string;
}

export interface Candidate {
  candidate_id: number;
  name: string;
  email: string;
  phone: string;
  education: string;
  experience: string;
  skills: string;
}

export interface AIScreening {
  screening_id: number;
  application_id: number;
  extracted_skills: string;
  ai_summary: string;
  ai_score: number;
}

export interface Shortlisted {
  shortlisted_id: number;
  screening_id: number;
  application_id: number;
  shortlisted_date: string;
  status: string;
}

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
// HR ADMIN
// =====================================================

export async function getCurrentAdminId(): Promise<number> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user?.email) {
    throw new Error("No authenticated HR user found.");
  }

  const { data, error } = await supabase
    .from("hr_admin")
    .select("admin_id")
    .eq("email", user.email)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "HR admin record not found. Add this user to hr_admin first."
    );
  }

  return Number(data.admin_id);
}

// =====================================================
// JOBS
// =====================================================

export async function getJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from("job_posting")
    .select("*")
    .order("job_id", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getJobById(
  jobId: number
): Promise<Job | null> {
  const { data, error } = await supabase
    .from("job_posting")
    .select("*")
    .eq("job_id", jobId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function createJob(job: {
  job_title: string;
  department: string;
  skills_required: string;
  experience_required: string;
  location: string;
  status: string;
  closing_date: string;
}) {
  const adminId = await getCurrentAdminId();

  const { data, error } = await supabase
    .from("job_posting")
    .insert({
      admin_id: adminId,
      job_title: job.job_title,
      department: job.department,
      skills_required: job.skills_required,
      experience_required: job.experience_required,
      location: job.location,
      status: job.status,
      posted_date: new Date().toISOString().split("T")[0],
      closing_date: job.closing_date,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateJob(
  jobId: number,
  job: {
    job_title: string;
    department: string;
    skills_required: string;
    experience_required: string;
    location: string;
    status: string;
    closing_date: string;
  }
) {
  const { data, error } = await supabase
    .from("job_posting")
    .update(job)
    .eq("job_id", jobId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteJob(jobId: number) {
  const { error } = await supabase
    .from("job_posting")
    .delete()
    .eq("job_id", jobId);

  if (error) {
    throw error;
  }
}

// =====================================================
// APPLICATIONS
// =====================================================

export async function getApplicationsForJob(
  jobId: number
): Promise<Application[]> {
  const { data, error } = await supabase
    .from("application")
    .select("*")
    .eq("job_id", jobId)
    .order("application_id", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getAllApplications(): Promise<Application[]> {
  const { data, error } = await supabase
    .from("application")
    .select("*")
    .order("application_id", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data ?? [];
}

// =====================================================
// CANDIDATES
// =====================================================

export async function getCandidate(
  candidateId: number
): Promise<Candidate | null> {
  const { data, error } = await supabase
    .from("candidate")
    .select(
      "candidate_id,name,email,phone,education,experience,skills"
    )
    .eq("candidate_id", candidateId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// AI SCREENING
// =====================================================

export async function getAIScreenings(): Promise<AIScreening[]> {
  const { data, error } = await supabase
    .from("ai_resume_screening")
    .select("*")
    .order("ai_score", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getAIScreeningById(
  applicationId: number
): Promise<AIScreening | null> {
  const { data, error } = await supabase
    .from("ai_resume_screening")
    .select("*")
    .eq("application_id", applicationId)
    .order("screening_id", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function screenResume(
  applicationId: number
) {
  const { data, error } = await supabase.functions.invoke(
    "screen-resume",
    {
      body: {
        application_id: applicationId,
      },
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// SHORTLISTED
// =====================================================

export async function getShortlisted(): Promise<Shortlisted[]> {
  const { data, error } = await supabase
    .from("shortlisted")
    .select("*")
    .order("shortlisted_id", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data ?? [];
}

// =====================================================
// MANUAL SHORTLIST
// =====================================================

export async function manuallyShortlistApplication(
  applicationId: number
) {
  if (!applicationId || Number.isNaN(Number(applicationId))) {
    throw new Error("Invalid application ID.");
  }

  const numericApplicationId = Number(applicationId);

  console.log(
    "Manual shortlist started for application:",
    numericApplicationId
  );

  // Check authenticated HR user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user?.email) {
    throw new Error("Please login again as HR.");
  }

  console.log("Authenticated HR:", user.email);

  // Call secure database function
  const { data, error } = await supabase.rpc(
    "hr_shortlist_application",
    {
      p_application_id: numericApplicationId,
    }
  );

  if (error) {
    console.error(
      "hr_shortlist_application RPC error:",
      error
    );

    throw new Error(
      error.message ||
        "Unable to shortlist candidate."
    );
  }

  console.log(
    "Manual shortlist RPC result:",
    data
  );

  if (!data) {
    throw new Error(
      "Shortlist operation returned no result."
    );
  }

  return data;
}

// =====================================================
// CREATE SHORTLIST
// =====================================================

export async function createShortlist(
  screeningId: number,
  applicationId: number
) {
  // Check if already shortlisted
  const {
    data: existing,
    error: existingError,
  } = await supabase
    .from("shortlisted")
    .select("*")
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

  // Also update application status
  const {
    error: applicationError,
  } = await supabase
    .from("application")
    .update({
      status: "Shortlisted",
    })
    .eq("application_id", applicationId);

  if (applicationError) {
    throw applicationError;
  }

  return data;
}

// =====================================================
// UPDATE SHORTLIST STATUS
// =====================================================

export async function updateShortlistStatus(
  shortlistedId: number,
  status: string
) {
  const { data, error } = await supabase
    .from("shortlisted")
    .update({ status })
    .eq("shortlisted_id", shortlistedId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// INTERVIEWS
// =====================================================

export async function getInterviews(): Promise<Interview[]> {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .order("interview_date", {
      ascending: true,
    });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getInterviewById(
  interviewId: number
): Promise<Interview | null> {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .eq("interview_id", interviewId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function getInterviewByShortlistedId(
  shortlistedId: number
): Promise<Interview | null> {
  const { data, error } = await supabase
    .from("interview")
    .select("*")
    .eq("shortlisted_id", shortlistedId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// CREATE INTERVIEW
// =====================================================

export async function createInterview(interview: {
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}) {
  const { data, error } = await supabase
    .from("interview")
    .insert(interview)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// UPDATE INTERVIEW
// =====================================================

export async function updateInterview(
  interviewId: number,
  interview: {
    interview_date: string;
    interview_time: string;
    mode: string;
    meeting_link: string | null;
    status: string;
  }
) {
  const { data, error } = await supabase
    .from("interview")
    .update(interview)
    .eq("interview_id", interviewId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// =====================================================
// DELETE INTERVIEW
// =====================================================

export async function deleteInterview(
  interviewId: number
) {
  const { error } = await supabase
    .from("interview")
    .delete()
    .eq("interview_id", interviewId);

  if (error) {
    throw error;
  }
}
export async function rejectApplication(
  applicationId: number
) {
  const { data, error } = await supabase.rpc(
    "hr_reject_application",
    {
      p_application_id: applicationId,
    }
  );

  if (error) {
    console.error(
      "Reject application error:",
      error
    );
    throw error;
  }

  return data;
}
