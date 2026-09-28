import { supabase } from "../lib/supabase";

/* =====================================================
   INTERVIEW TYPE
===================================================== */

export interface Interview {
  interview_id: number;
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link: string | null;
  status: string;
}

/* =====================================================
   GET ALL INTERVIEWS
===================================================== */

export const getInterviews = async () => {
  const { data, error } = await supabase
    .from("interview")
    .select(`
      interview_id,
      shortlisted_id,
      interview_date,
      interview_time,
      mode,
      meeting_link,
      status
    `)
    .order("interview_date", {
      ascending: true,
    })
    .order("interview_time", {
      ascending: true,
    });

  return {
    data: data as Interview[] | null,
    error,
  };
};

/* =====================================================
   GET SINGLE INTERVIEW
===================================================== */

export const getInterviewById = async (
  interviewId: number
) => {
  const { data, error } = await supabase
    .from("interview")
    .select(`
      interview_id,
      shortlisted_id,
      interview_date,
      interview_time,
      mode,
      meeting_link,
      status
    `)
    .eq("interview_id", interviewId)
    .maybeSingle();

  return {
    data: data as Interview | null,
    error,
  };
};

/* =====================================================
   CREATE INTERVIEW
===================================================== */

interface CreateInterviewInput {
  shortlisted_id: number;
  interview_date: string;
  interview_time: string;
  mode: string;
  meeting_link?: string | null;
  status?: string;
}

export const createInterview = async (
  interview: CreateInterviewInput
) => {
  /* -----------------------------------------------
     CHECK IF ALREADY SCHEDULED
  ------------------------------------------------ */

  const { data: existingInterview, error: checkError } =
    await supabase
      .from("interview")
      .select("interview_id")
      .eq(
        "shortlisted_id",
        interview.shortlisted_id
      )
      .in("status", [
        "Scheduled",
        "Rescheduled",
      ])
      .maybeSingle();

  if (checkError) {
    return {
      data: null,
      error: checkError,
      alreadyScheduled: false,
    };
  }

  if (existingInterview) {
    return {
      data: null,
      error: null,
      alreadyScheduled: true,
    };
  }

  /* -----------------------------------------------
     INSERT INTERVIEW
  ------------------------------------------------ */

  const { data, error } = await supabase
    .from("interview")
    .insert({
      shortlisted_id:
        interview.shortlisted_id,

      interview_date:
        interview.interview_date,

      interview_time:
        interview.interview_time,

      mode:
        interview.mode,

      meeting_link:
        interview.meeting_link ?? null,

      status:
        interview.status ?? "Scheduled",
    })
    .select(`
      interview_id,
      shortlisted_id,
      interview_date,
      interview_time,
      mode,
      meeting_link,
      status
    `)
    .single();

  return {
    data: data as Interview | null,
    error,
    alreadyScheduled: false,
  };
};

/* =====================================================
   DELETE INTERVIEW
===================================================== */

export const deleteInterview = async (
  interviewId: number
) => {
  const { error } = await supabase
    .from("interview")
    .delete()
    .eq("interview_id", interviewId);

  return {
    error,
  };
};