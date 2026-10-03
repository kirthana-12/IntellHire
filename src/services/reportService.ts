import { supabase } from "../lib/supabase";

/* =========================================================
   TYPES
========================================================= */

export interface ReportStats {
  activeJobs: number;
  totalApplications: number;
  aiScreened: number;
  shortlisted: number;
  interviews: number;
  selected: number;
  rejected: number;
  pending: number;
}

export interface ApplicationTrend {
  date: string;
  applications: number;
}

export interface RecruitmentPipeline {
  stage: string;
  count: number;
}

export interface CandidateReport {
  application_id: number;
  candidate_id: number;
  candidate_name: string;
  email: string;
  job_id: number;
  job_title: string;
  ai_score: number | null;

  /* Application status is the main recruitment status */
  application_status: string;

  shortlisted_status: string;
  interview_status: string;
  applied_date: string | null;
}

export interface HRReportData {
  stats: ReportStats;
  applicationTrend: ApplicationTrend[];
  recruitmentPipeline: RecruitmentPipeline[];
  candidates: CandidateReport[];
}

/* =========================================================
   HELPER - NORMALIZE STATUS
========================================================= */

function normalizeStatus(
  status: string | null | undefined
): string {
  return String(status ?? "")
    .trim()
    .toLowerCase();
}

/* =========================================================
   GET CURRENT HR ADMIN ID
========================================================= */

const getCurrentHRAdminId = async (): Promise<number> => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error(
      `Unable to get logged-in user: ${userError.message}`
    );
  }

  if (!user?.email) {
    throw new Error("No logged-in HR user found.");
  }

  const email = user.email.trim().toLowerCase();

  const {
    data: hrAdmin,
    error: hrError,
  } = await supabase
    .from("hr_admin")
    .select("admin_id")
    .ilike("email", email)
    .maybeSingle();

  if (hrError) {
    throw new Error(
      `Unable to find HR account: ${hrError.message}`
    );
  }

  if (!hrAdmin) {
    throw new Error(
      "This account is not registered as an HR account."
    );
  }

  return Number(hrAdmin.admin_id);
};

/* =========================================================
   GET REPORT STATISTICS
========================================================= */

export const getReportStats = async (): Promise<ReportStats> => {
  const adminId = await getCurrentHRAdminId();

  /* =======================================================
     LOAD HR JOBS
  ======================================================= */

  const {
    data: jobs,
    error: jobsError,
  } = await supabase
    .from("job_posting")
    .select("job_id,status")
    .eq("admin_id", adminId);

  if (jobsError) {
    throw new Error(
      `Unable to load jobs: ${jobsError.message}`
    );
  }

  const jobRows = jobs ?? [];

  const jobIds = jobRows.map((job) =>
    Number(job.job_id)
  );

  const activeJobs = jobRows.filter((job) => {
    return (
      normalizeStatus(job.status) === "active"
    );
  }).length;

  /* =======================================================
     NO JOBS
  ======================================================= */

  if (jobIds.length === 0) {
    return {
      activeJobs,
      totalApplications: 0,
      aiScreened: 0,
      shortlisted: 0,
      interviews: 0,
      selected: 0,
      rejected: 0,
      pending: 0,
    };
  }

  /* =======================================================
     APPLICATIONS

     IMPORTANT:
     application.status is the source of truth.
  ======================================================= */

  const {
    data: applications,
    error: applicationsError,
  } = await supabase
    .from("application")
    .select(
      "application_id,job_id,status,applied_date"
    )
    .in("job_id", jobIds);

  if (applicationsError) {
    throw new Error(
      `Unable to load applications: ${applicationsError.message}`
    );
  }

  const applicationRows = applications ?? [];

  const applicationIds = applicationRows.map(
    (application) =>
      Number(application.application_id)
  );

  if (applicationIds.length === 0) {
    return {
      activeJobs,
      totalApplications: 0,
      aiScreened: 0,
      shortlisted: 0,
      interviews: 0,
      selected: 0,
      rejected: 0,
      pending: 0,
    };
  }

  /* =======================================================
     AI SCREENING
  ======================================================= */

  const {
    data: screenings,
    error: screeningError,
  } = await supabase
    .from("ai_resume_screening")
    .select(
      "screening_id,application_id"
    )
    .in(
      "application_id",
      applicationIds
    );

  if (screeningError) {
    throw new Error(
      `Unable to load AI screening data: ${screeningError.message}`
    );
  }

  const screeningRows = screenings ?? [];

  /* =======================================================
     SHORTLISTED
  ======================================================= */

  const {
    data: shortlistedRows,
    error: shortlistedError,
  } = await supabase
    .from("shortlisted")
    .select(
      "shortlisted_id,application_id,status"
    )
    .in(
      "application_id",
      applicationIds
    );

  if (shortlistedError) {
    throw new Error(
      `Unable to load shortlisted data: ${shortlistedError.message}`
    );
  }

  const shortlistedData = shortlistedRows ?? [];

  const shortlistedIds = shortlistedData.map(
    (item) =>
      Number(item.shortlisted_id)
  );

  /* =======================================================
     INTERVIEWS
  ======================================================= */

  let interviewRows: Array<{
    interview_id: number;
    shortlisted_id: number;
    status: string | null;
  }> = [];

  if (shortlistedIds.length > 0) {
    const {
      data: interviews,
      error: interviewError,
    } = await supabase
      .from("interview")
      .select(
        "interview_id,shortlisted_id,status"
      )
      .in(
        "shortlisted_id",
        shortlistedIds
      );

    if (interviewError) {
      throw new Error(
        `Unable to load interview data: ${interviewError.message}`
      );
    }

    interviewRows = (interviews ?? []).map(
      (interview) => ({
        interview_id: Number(
          interview.interview_id
        ),

        shortlisted_id: Number(
          interview.shortlisted_id
        ),

        status: interview.status ?? null,
      })
    );
  }

  /* =======================================================
     SELECTED

     Read application.status.
  ======================================================= */

  const selected = applicationRows.filter(
    (application) => {
      const status = normalizeStatus(
        application.status
      );

      return (
        status === "selected" ||
        status === "hired"
      );
    }
  ).length;

  /* =======================================================
     REJECTED

     Read application.status.
  ======================================================= */

  const rejected = applicationRows.filter(
    (application) => {
      const status = normalizeStatus(
        application.status
      );

      return status === "rejected";
    }
  ).length;

  /* =======================================================
     PENDING

     Candidates who are not yet Selected or Rejected.
  ======================================================= */

  const pending = applicationRows.filter(
    (application) => {
      const status = normalizeStatus(
        application.status
      );

      return (
        status !== "selected" &&
        status !== "hired" &&
        status !== "rejected"
      );
    }
  ).length;

  /* =======================================================
     RETURN STATISTICS
  ======================================================= */

  return {
    activeJobs,

    totalApplications:
      applicationRows.length,

    aiScreened:
      screeningRows.length,

    shortlisted:
      shortlistedData.length,

    interviews:
      interviewRows.length,

    selected,

    rejected,

    pending,
  };
};

/* =========================================================
   APPLICATION TREND
========================================================= */

export const getApplicationTrend =
  async (): Promise<ApplicationTrend[]> => {
    const adminId =
      await getCurrentHRAdminId();

    /* =======================================================
       LOAD HR JOBS
    ======================================================= */

    const {
      data: jobs,
      error: jobsError,
    } = await supabase
      .from("job_posting")
      .select("job_id")
      .eq("admin_id", adminId);

    if (jobsError) {
      throw new Error(
        `Unable to load jobs for trend: ${jobsError.message}`
      );
    }

    const jobRows = jobs ?? [];

    const jobIds = jobRows.map(
      (job) => Number(job.job_id)
    );

    /* =======================================================
       CREATE LAST 7 DAYS
    ======================================================= */

    const dates: Array<{
      key: string;
      label: string;
    }> = [];

    const today = new Date();

    for (let index = 6; index >= 0; index--) {
      const date = new Date(today);

      date.setHours(0, 0, 0, 0);

      date.setDate(
        today.getDate() - index
      );

      const key =
        `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}-${String(
          date.getDate()
        ).padStart(2, "0")}`;

      const label =
        date.toLocaleDateString(
          "en-US",
          {
            weekday: "short",
          }
        );

      dates.push({
        key,
        label,
      });
    }

    /* =======================================================
       NO JOBS
    ======================================================= */

    if (jobIds.length === 0) {
      return dates.map((item) => ({
        date: item.label,
        applications: 0,
      }));
    }

    /* =======================================================
       LOAD APPLICATIONS
    ======================================================= */

    const {
      data: applications,
      error: applicationError,
    } = await supabase
      .from("application")
      .select(
        "application_id,applied_date"
      )
      .in("job_id", jobIds);

    if (applicationError) {
      throw new Error(
        `Unable to load application trend: ${applicationError.message}`
      );
    }

    const applicationRows =
      applications ?? [];

    /* =======================================================
       COUNT APPLICATIONS BY DATE
    ======================================================= */

    return dates.map((dateItem) => {
      const count =
        applicationRows.filter(
          (application) => {
            if (!application.applied_date) {
              return false;
            }

            const rawDate =
              String(
                application.applied_date
              );

            const applicationDate =
              rawDate.substring(0, 10);

            return (
              applicationDate ===
              dateItem.key
            );
          }
        ).length;

      return {
        date: dateItem.label,
        applications: count,
      };
    });
  };

/* =========================================================
   RECRUITMENT PIPELINE
========================================================= */

export const getRecruitmentPipeline =
  async (): Promise<
    RecruitmentPipeline[]
  > => {
    const stats =
      await getReportStats();

    return [
      {
        stage: "Applications",
        count:
          stats.totalApplications,
      },

      {
        stage: "AI Screened",
        count:
          stats.aiScreened,
      },

      {
        stage: "Shortlisted",
        count:
          stats.shortlisted,
      },

      {
        stage: "Interviews",
        count:
          stats.interviews,
      },

      {
        stage: "Selected",
        count:
          stats.selected,
      },
    ];
  };

/* =========================================================
   CANDIDATE REPORT
========================================================= */

export const getCandidateReports =
  async (): Promise<
    CandidateReport[]
  > => {
    const adminId =
      await getCurrentHRAdminId();

    /* =======================================================
       LOAD HR JOBS
    ======================================================= */

    const {
      data: jobs,
      error: jobsError,
    } = await supabase
      .from("job_posting")
      .select(
        "job_id,job_title"
      )
      .eq(
        "admin_id",
        adminId
      );

    if (jobsError) {
      throw new Error(
        `Unable to load jobs: ${jobsError.message}`
      );
    }

    const jobRows = jobs ?? [];

    const jobIds = jobRows.map(
      (job) =>
        Number(job.job_id)
    );

    if (jobIds.length === 0) {
      return [];
    }

    /* =======================================================
       JOB MAP
    ======================================================= */

    const jobMap =
      new Map<number, string>();

    jobRows.forEach((job) => {
      jobMap.set(
        Number(job.job_id),
        job.job_title ??
          "Untitled Job"
      );
    });

    /* =======================================================
       APPLICATIONS

       IMPORTANT:
       status and applied_date are loaded.
    ======================================================= */

    const {
      data: applications,
      error: applicationError,
    } = await supabase
      .from("application")
      .select(
        "application_id,candidate_id,job_id,status,applied_date"
      )
      .in(
        "job_id",
        jobIds
      );

    if (applicationError) {
      throw new Error(
        `Unable to load applications: ${applicationError.message}`
      );
    }

    const applicationRows =
      applications ?? [];

    if (
      applicationRows.length === 0
    ) {
      return [];
    }

    const candidateIds =
      applicationRows.map(
        (application) =>
          Number(
            application.candidate_id
          )
      );

    const applicationIds =
      applicationRows.map(
        (application) =>
          Number(
            application.application_id
          )
      );

    /* =======================================================
       LOAD RELATED DATA
    ======================================================= */

    const [
      candidatesResult,
      screeningsResult,
      shortlistedResult,
    ] = await Promise.all([
      supabase
        .from("candidate")
        .select(
          "candidate_id,name,email"
        )
        .in(
          "candidate_id",
          candidateIds
        ),

      supabase
        .from(
          "ai_resume_screening"
        )
        .select(
          "application_id,ai_score"
        )
        .in(
          "application_id",
          applicationIds
        ),

      supabase
        .from("shortlisted")
        .select(
          "application_id,shortlisted_id,status"
        )
        .in(
          "application_id",
          applicationIds
        ),
    ]);

    /* =======================================================
       CHECK ERRORS
    ======================================================= */

    if (
      candidatesResult.error
    ) {
      throw new Error(
        `Unable to load candidates: ${candidatesResult.error.message}`
      );
    }

    if (
      screeningsResult.error
    ) {
      throw new Error(
        `Unable to load screening data: ${screeningsResult.error.message}`
      );
    }

    if (
      shortlistedResult.error
    ) {
      throw new Error(
        `Unable to load shortlisted data: ${shortlistedResult.error.message}`
      );
    }

    /* =======================================================
       CANDIDATE MAP
    ======================================================= */

    const candidateMap =
      new Map<
        number,
        {
          name: string;
          email: string;
        }
      >();

    (
      candidatesResult.data ?? []
    ).forEach((candidate) => {
      candidateMap.set(
        Number(
          candidate.candidate_id
        ),
        {
          name:
            candidate.name ??
            "Unknown Candidate",

          email:
            candidate.email ??
            "",
        }
      );
    });

    /* =======================================================
       SCREENING MAP
    ======================================================= */

    const screeningMap =
      new Map<
        number,
        number | null
      >();

    (
      screeningsResult.data ?? []
    ).forEach((screening) => {
      screeningMap.set(
        Number(
          screening.application_id
        ),

        screening.ai_score !== null
          ? Number(
              screening.ai_score
            )
          : null
      );
    });

    /* =======================================================
       SHORTLISTED MAP
    ======================================================= */

    const shortlistedMap =
      new Map<
        number,
        {
          shortlisted_id: number;
          status: string;
        }
      >();

    (
      shortlistedResult.data ?? []
    ).forEach((item) => {
      shortlistedMap.set(
        Number(
          item.application_id
        ),
        {
          shortlisted_id:
            Number(
              item.shortlisted_id
            ),

          status:
            item.status ??
            "Shortlisted",
        }
      );
    });

    /* =======================================================
       INTERVIEW MAP
    ======================================================= */

    const shortlistedIds =
      Array.from(
        shortlistedMap.values()
      ).map(
        (item) =>
          item.shortlisted_id
      );

    const interviewMap =
      new Map<
        number,
        string
      >();

    if (
      shortlistedIds.length > 0
    ) {
      const {
        data: interviews,
        error: interviewError,
      } = await supabase
        .from("interview")
        .select(
          "shortlisted_id,status,interview_id"
        )
        .in(
          "shortlisted_id",
          shortlistedIds
        )
        .order(
          "interview_id",
          {
            ascending: false,
          }
        );

      if (interviewError) {
        throw new Error(
          `Unable to load interviews: ${interviewError.message}`
        );
      }

      (
        interviews ?? []
      ).forEach((interview) => {
        const shortlistedId =
          Number(
            interview.shortlisted_id
          );

        /* Keep the latest interview */
        if (
          !interviewMap.has(
            shortlistedId
          )
        ) {
          interviewMap.set(
            shortlistedId,
            interview.status ??
              "Pending"
          );
        }
      });
    }

    /* =======================================================
       BUILD CANDIDATE REPORT
    ======================================================= */

    return applicationRows.map(
      (application) => {
        const applicationId =
          Number(
            application.application_id
          );

        const candidateId =
          Number(
            application.candidate_id
          );

        const jobId =
          Number(
            application.job_id
          );

        const candidate =
          candidateMap.get(
            candidateId
          );

        const shortlisted =
          shortlistedMap.get(
            applicationId
          );

        return {
          application_id:
            applicationId,

          candidate_id:
            candidateId,

          candidate_name:
            candidate?.name ??
            "Unknown Candidate",

          email:
            candidate?.email ??
            "",

          job_id:
            jobId,

          job_title:
            jobMap.get(jobId) ??
            "Untitled Job",

          ai_score:
            screeningMap.get(
              applicationId
            ) ?? null,

          /*
           * IMPORTANT:
           * application.status is the
           * main recruitment status.
           */
          application_status:
            String(
              application.status ??
                "Applied"
            ),

          shortlisted_status:
            shortlisted?.status ??
            "Not Shortlisted",

          interview_status:
            shortlisted
              ? interviewMap.get(
                  shortlisted.shortlisted_id
                ) ??
                "No Interview"
              : "No Interview",

          applied_date:
            application.applied_date ??
            null,
        };
      }
    );
  };

/* =========================================================
   COMPLETE HR REPORT
========================================================= */

export const getHRReport =
  async (): Promise<HRReportData> => {
    const stats =
      await getReportStats();

    const applicationTrend =
      await getApplicationTrend();

    const recruitmentPipeline =
      await getRecruitmentPipeline();

    const candidates =
      await getCandidateReports();

    return {
      stats,
      applicationTrend,
      recruitmentPipeline,
      candidates,
    };
  };