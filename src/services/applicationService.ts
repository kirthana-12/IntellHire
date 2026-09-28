
import { supabase } from "../lib/supabase";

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
// GET LOGGED-IN CANDIDATE ID
// =====================================================

export const getCurrentCandidateId = async () => {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      console.error("Supabase user error:", userError);

      return {
        candidateId: null,
        error: userError,
      };
    }

    if (!user) {
      return {
        candidateId: null,
        error: new Error("No authenticated user found."),
      };
    }

    if (!user.email) {
      return {
        candidateId: null,
        error: new Error(
          "Authenticated user does not have an email."
        ),
      };
    }

    const email = user.email.trim().toLowerCase();

    console.log("Logged-in candidate email:", email);

    const {
      data: candidate,
      error: candidateError,
    } = await supabase
      .from("candidate")
      .select("candidate_id, email")
      .ilike("email", email)
      .maybeSingle();

    if (candidateError) {
      console.error(
        "Candidate table lookup error:",
        candidateError
      );

      return {
        candidateId: null,
        error: candidateError,
      };
    }

    if (!candidate) {
      console.error(
        "Candidate profile not found for:",
        email
      );

      return {
        candidateId: null,
        error: new Error(
          "Candidate profile not found."
        ),
      };
    }

    console.log(
      "Candidate profile found:",
      candidate
    );

    return {
      candidateId: Number(candidate.candidate_id),
      error: null,
    };
  } catch (error) {
    console.error(
      "Unexpected candidate lookup error:",
      error
    );

    return {
      candidateId: null,
      error:
        error instanceof Error
          ? error
          : new Error(
              "Unable to identify candidate."
            ),
    };
  }
};

// =====================================================
// CHECK EXISTING APPLICATION
// =====================================================

export const checkExistingApplication = async (
  candidateId: number,
  jobId: number
) => {
  const { data, error } = await supabase
    .from("application")
    .select("application_id")
    .eq("candidate_id", candidateId)
    .eq("job_id", jobId)
    .maybeSingle();

  return {
    exists: Boolean(data),
    data,
    error,
  };
};

// =====================================================
// APPLY FOR JOB
// =====================================================

export const applyForJob = async (
  candidateId: number,
  jobId: number,
  resumeId: number
) => {
  // ---------------------------------------------------
  // CHECK DUPLICATE APPLICATION
  // ---------------------------------------------------

  const existing =
    await checkExistingApplication(
      candidateId,
      jobId
    );

  if (existing.error) {
    return {
      data: null,
      error: existing.error,
      alreadyApplied: false,
    };
  }

  if (existing.exists) {
    return {
      data: null,
      error: null,
      alreadyApplied: true,
    };
  }

  // ---------------------------------------------------
  // CREATE APPLICATION
  // ---------------------------------------------------

  const today =
    new Date().toISOString().split("T")[0];

  const {
    data,
    error,
  } = await supabase
    .from("application")
    .insert([
      {
        candidate_id: candidateId,
        job_id: jobId,
        resume_id: resumeId,
        applied_date: today,
        status: "Applied",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error(
      "Create application error:",
      error
    );
  }

  return {
    data: data as Application | null,
    error,
    alreadyApplied: false,
  };
};

// =====================================================
// GET CANDIDATE APPLICATIONS
// =====================================================

export const getCandidateApplications = async (
  candidateId: number
) => {
  const {
    data,
    error,
  } = await supabase
    .from("application")
    .select("*")
    .eq("candidate_id", candidateId)
    .order("applied_date", {
      ascending: false,
    });

  return {
    data: data as Application[] | null,
    error,
  };
};