import { supabase } from "../lib/supabase";

/* =========================================
   SHORTLISTED TYPE
========================================= */

export interface ShortlistedCandidate {
  shortlisted_id: number;
  screening_id: number;
  application_id: number;
  shortlisted_date: string;
  status: string;
}

/* =========================================
   GET ALL SHORTLISTED CANDIDATES
========================================= */

export async function getShortlistedCandidates() {
  const { data, error } = await supabase
    .from("shortlisted")
    .select("*")
    .order("shortlisted_id", {
      ascending: false,
    });

  if (error) {
    console.error(
      "Get shortlisted candidates error:",
      error
    );
  }

  return {
    data: data as ShortlistedCandidate[] | null,
    error,
  };
}

/* =========================================
   ADD CANDIDATE TO SHORTLIST
========================================= */

export async function addToShortlist(
  screeningId: number,
  applicationId: number
) {
  /* -----------------------------------------
     CHECK IF ALREADY SHORTLISTED
  ----------------------------------------- */

  const {
    data: existing,
    error: existingError,
  } = await supabase
    .from("shortlisted")
    .select("shortlisted_id")
    .eq("application_id", applicationId)
    .maybeSingle();

  if (existingError) {
    console.error(
      "Check existing shortlist error:",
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
      data: existing as ShortlistedCandidate,
      error: null,
      alreadyShortlisted: true,
    };
  }

  /* -----------------------------------------
     INSERT SHORTLIST
  ----------------------------------------- */

  const { data, error } = await supabase
    .from("shortlisted")
    .insert([
      {
        screening_id: screeningId,
        application_id: applicationId,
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
      "Add to shortlist error:",
      error
    );
  }

  return {
    data: data as ShortlistedCandidate | null,
    error,
    alreadyShortlisted: false,
  };
}

/* =========================================
   UPDATE SHORTLIST STATUS
========================================= */

export async function updateShortlistStatus(
  shortlistedId: number,
  status: string
) {
  /*
    IMPORTANT:
    Do NOT use .select().single() here.

    Supabase can return 406 when the update
    does not return exactly one JSON object.
  */

  const { error } = await supabase
    .from("shortlisted")
    .update({
      status: status,
    })
    .eq("shortlisted_id", shortlistedId);

  if (error) {
    console.error(
      "Update shortlist status error:",
      error
    );

    return {
      data: null,
      error,
    };
  }

  return {
    data: null,
    error: null,
  };
}

/* =========================================
   REMOVE FROM SHORTLIST
========================================= */

export async function removeFromShortlist(
  shortlistedId: number
) {
  const { error } = await supabase
    .from("shortlisted")
    .delete()
    .eq("shortlisted_id", shortlistedId);

  if (error) {
    console.error(
      "Remove from shortlist error:",
      error
    );
  }

  return {
    data: null,
    error,
  };
}