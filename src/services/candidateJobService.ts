import { supabase } from "../lib/supabase";

// =====================================================
// TYPES
// =====================================================

export interface Job {
  job_id: number;
  admin_id: number | null;
  job_title: string;
  description: string;
  requirements: string;
  location: string;
  employment_type: string;
  salary: string;
  status: string;
  created_at: string | null;
  deadline: string | null;
}

export interface CandidateJob {
  job_id: number;
  admin_id: number | null;
  job_title: string;
  description: string;
  requirements: string;
  location: string;
  employment_type: string;
  salary: string;
  status: string;
  created_at: string | null;
  deadline: string | null;
}

// =====================================================
// GET ALL ACTIVE JOBS
// =====================================================

export async function getCandidateJobs(): Promise<CandidateJob[]> {
  const { data, error } = await supabase
    .from("job_posting")
    .select(`
      job_id,
      admin_id,
      job_title,
      description,
      requirements,
      location,
      employment_type,
      salary,
      status,
      created_at,
      deadline
    `)
    .eq("status", "Open")
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Get candidate jobs error:", error);
    throw new Error(error.message);
  }

  return (data ?? []).map((job) => ({
    job_id: Number(job.job_id),
    admin_id:
      job.admin_id === null || job.admin_id === undefined
        ? null
        : Number(job.admin_id),
    job_title: String(job.job_title ?? ""),
    description: String(job.description ?? ""),
    requirements: String(job.requirements ?? ""),
    location: String(job.location ?? ""),
    employment_type: String(job.employment_type ?? ""),
    salary: String(job.salary ?? ""),
    status: String(job.status ?? ""),
    created_at: job.created_at ?? null,
    deadline: job.deadline ?? null,
  }));
}

// =====================================================
// GET ALL JOBS
// =====================================================

export async function getAllJobs(): Promise<CandidateJob[]> {
  const { data, error } = await supabase
    .from("job_posting")
    .select(`
      job_id,
      admin_id,
      job_title,
      description,
      requirements,
      location,
      employment_type,
      salary,
      status,
      created_at,
      deadline
    `)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Get all jobs error:", error);
    throw new Error(error.message);
  }

  return (data ?? []).map((job) => ({
    job_id: Number(job.job_id),
    admin_id:
      job.admin_id === null || job.admin_id === undefined
        ? null
        : Number(job.admin_id),
    job_title: String(job.job_title ?? ""),
    description: String(job.description ?? ""),
    requirements: String(job.requirements ?? ""),
    location: String(job.location ?? ""),
    employment_type: String(job.employment_type ?? ""),
    salary: String(job.salary ?? ""),
    status: String(job.status ?? ""),
    created_at: job.created_at ?? null,
    deadline: job.deadline ?? null,
  }));
}

// =====================================================
// GET JOB BY ID
// =====================================================

export async function getJobById(
  jobId: number
): Promise<CandidateJob | null> {
  const { data, error } = await supabase
    .from("job_posting")
    .select(`
      job_id,
      admin_id,
      job_title,
      description,
      requirements,
      location,
      employment_type,
      salary,
      status,
      created_at,
      deadline
    `)
    .eq("job_id", jobId)
    .maybeSingle();

  if (error) {
    console.error("Get job by ID error:", error);
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return {
    job_id: Number(data.job_id),
    admin_id:
      data.admin_id === null || data.admin_id === undefined
        ? null
        : Number(data.admin_id),
    job_title: String(data.job_title ?? ""),
    description: String(data.description ?? ""),
    requirements: String(data.requirements ?? ""),
    location: String(data.location ?? ""),
    employment_type: String(data.employment_type ?? ""),
    salary: String(data.salary ?? ""),
    status: String(data.status ?? ""),
    created_at: data.created_at ?? null,
    deadline: data.deadline ?? null,
  };
}

// =====================================================
// SEARCH JOBS
// =====================================================

export async function searchJobs(
  searchTerm: string
): Promise<CandidateJob[]> {
  const search = searchTerm.trim();

  if (!search) {
    return getCandidateJobs();
  }

  const { data, error } = await supabase
    .from("job_posting")
    .select(`
      job_id,
      admin_id,
      job_title,
      description,
      requirements,
      location,
      employment_type,
      salary,
      status,
      created_at,
      deadline
    `)
    .eq("status", "Open")
    .or(
      `job_title.ilike.%${search}%,description.ilike.%${search}%,location.ilike.%${search}%,requirements.ilike.%${search}%`
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Search jobs error:", error);
    throw new Error(error.message);
  }

  return (data ?? []).map((job) => ({
    job_id: Number(job.job_id),
    admin_id:
      job.admin_id === null || job.admin_id === undefined
        ? null
        : Number(job.admin_id),
    job_title: String(job.job_title ?? ""),
    description: String(job.description ?? ""),
    requirements: String(job.requirements ?? ""),
    location: String(job.location ?? ""),
    employment_type: String(job.employment_type ?? ""),
    salary: String(job.salary ?? ""),
    status: String(job.status ?? ""),
    created_at: job.created_at ?? null,
    deadline: job.deadline ?? null,
  }));
}