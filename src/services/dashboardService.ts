import { supabase } from "../lib/supabase";

// =====================================================
// TYPES
// =====================================================

export interface ActiveJob {
  job_id: string;
  job_title: string;
  department: string;
  location: string;
  status: string;
  posted_date: string;
  closing_date: string;
}

// =====================================================
// GET ACTIVE JOBS
// =====================================================

export async function getActiveJobs(): Promise<{
  data: ActiveJob[] | null;
  error: unknown;
}> {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      return {
        data: null,
        error: userError,
      };
    }

    if (!user?.email) {
      return {
        data: null,
        error: new Error("User is not authenticated"),
      };
    }

    // -------------------------------------------------
    // FIND HR ADMIN
    // -------------------------------------------------

    const {
      data: admin,
      error: adminError,
    } = await supabase
      .from("hr_admin")
      .select("admin_id")
      .eq("email", user.email)
      .maybeSingle();

    if (adminError) {
      return {
        data: null,
        error: adminError,
      };
    }

    if (!admin) {
      return {
        data: null,
        error: new Error("HR admin not found"),
      };
    }

    // -------------------------------------------------
    // GET ACTIVE JOBS
    // -------------------------------------------------

    const {
      data,
      error,
    } = await supabase
      .from("job_posting")
      .select(
        `
        job_id,
        job_title,
        department,
        location,
        status,
        posted_date,
        closing_date
        `
      )
      .eq("admin_id", admin.admin_id)
      .eq("status", "Active")
      .order("posted_date", {
        ascending: false,
      });

    if (error) {
      return {
        data: null,
        error,
      };
    }

    return {
      data: (data ?? []) as ActiveJob[],
      error: null,
    };
  } catch (error) {
    console.error(
      "getActiveJobs error:",
      error
    );

    return {
      data: null,
      error,
    };
  }
}