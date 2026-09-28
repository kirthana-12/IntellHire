import { supabase } from "../lib/supabase";

// =====================================================
// AI RESUME SCREENING TYPE
// =====================================================

export interface AIResumeScreening {
  screening_id: number;
  application_id: number;
  ai_score: number | null;
  extracted_skills: string | null;
  ai_summary: string | null;
}

// =====================================================
// GET AI SCREENING RESULTS
// =====================================================

export const getAIScreeningResults = async () => {
  const { data, error } = await supabase
    .from("ai_resume_screening")
    .select(
      `
      screening_id,
      application_id,
      ai_score,
      extracted_skills,
      ai_summary
      `
    )
    .order("screening_id", {
      ascending: false,
    });

  return {
    data: data as AIResumeScreening[] | null,
    error,
  };
};

// =====================================================
// SHORTLIST CANDIDATE
// =====================================================

export const shortlistCandidate = async (
  applicationId: number,
  screeningId: number
) => {
  // ---------------------------------------------------
  // CHECK IF ALREADY SHORTLISTED
  // ---------------------------------------------------

  const { data: existing, error: existingError } =
    await supabase
      .from("shortlisted")
      .select("shortlisted_id")
      .eq("application_id", applicationId)
      .maybeSingle();

  if (existingError) {
    console.error(
      "Existing shortlist check error:",
      existingError
    );

    return {
      data: null,
      error: existingError,
      alreadyShortlisted: false,
    };
  }

  if (existing) {
    return {
      data: existing,
      error: null,
      alreadyShortlisted: true,
    };
  }

  // ---------------------------------------------------
  // INSERT INTO SHORTLISTED TABLE
  // ---------------------------------------------------

  const { data, error } = await supabase
    .from("shortlisted")
    .insert([
      {
        application_id: applicationId,
        screening_id: screeningId,
        shortlisted_date: new Date()
          .toISOString()
          .split("T")[0],
        status: "Shortlisted",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error(
      "Shortlist insert error:",
      error
    );
  }

  return {
    data,
    error,
    alreadyShortlisted: false,
  };
};