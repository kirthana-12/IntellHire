import { supabase } from "../lib/supabase";

export interface HRAdmin {
  admin_id: number;
  name: string;
  email: string;
  phone: string | null;
}

export async function getCurrentHRAdmin(): Promise<{
  data: HRAdmin | null;
  error: any;
}> {
  try {
    // Get currently logged-in Supabase user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);

      return {
        data: null,
        error: authError,
      };
    }

    if (!user || !user.email) {
      return {
        data: null,
        error: new Error("No authenticated user found."),
      };
    }

    console.log("Logged-in Supabase user:", user.email);

    // Find HR admin using the authenticated user's email
    const { data, error } = await supabase
      .from("hr_admin")
      .select("admin_id, name, email, phone")
      .eq("email", user.email)
      .maybeSingle();

    if (error) {
      console.error("HR admin fetch error:", error);

      return {
        data: null,
        error,
      };
    }

    if (!data) {
      return {
        data: null,
        error: new Error(
          `No HR admin found for ${user.email}`
        ),
      };
    }

    console.log("HR admin found:", data);

    return {
      data: data as HRAdmin,
      error: null,
    };
  } catch (error) {
    console.error("getCurrentHRAdmin error:", error);

    return {
      data: null,
      error,
    };
  }
}