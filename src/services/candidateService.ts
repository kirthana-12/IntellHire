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
// GET CURRENT CANDIDATE
// =====================================================

export async function getCurrentCandidate(): Promise<Candidate | null> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error("Get current user error:", userError);
    throw new Error(userError.message);
  }

  if (!user?.email) {
    return null;
  }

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
    .eq("email", user.email)
    .maybeSingle();

  if (error) {
    console.error("Get current candidate error:", error);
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
    console.error("Get candidate by ID error:", error);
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
    console.error("Update candidate profile error:", error);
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
// GET CANDIDATE ID FROM LOGGED-IN USER
// =====================================================

export async function getCurrentCandidateId(): Promise<number | null> {
  const candidate = await getCurrentCandidate();

  if (!candidate) {
    return null;
  }

  return candidate.candidate_id;
}

// =====================================================
// CHECK WHETHER CANDIDATE EXISTS
// =====================================================

export async function candidateExists(
  email: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("candidate")
    .select("candidate_id")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error("Candidate exists error:", error);
    throw new Error(error.message);
  }

  return Boolean(data);
}