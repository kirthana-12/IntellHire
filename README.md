# IntellHire — AI-Powered Recruitment Management System

IntellHire is a web-based recruitment platform that connects HR recruiters and job seekers through a centralized hiring workflow. It supports job posting, resume submission, AI-assisted resume screening, shortlisting, interview management and recruitment tracking.

**Live demo:** [IntellHire](https://intell-hire.vercel.app)

## Objectives

- Reduce repetitive manual resume screening.
- Organize candidate applications and recruitment records.
- Provide AI-assisted insights into candidate skills and job suitability.
- Enable candidates to track their recruitment progress.
- Support HR decision-making through dashboards and reports.

## Features

| HR portal | Candidate portal |
| --- | --- |
| Registration, login and password recovery | Registration, login and password recovery |
| Recruitment dashboard | Candidate home and job browsing |
| Create and manage job postings | View job details |
| Review applications and resumes | Upload resumes and apply for jobs |
| AI screening results and candidate shortlisting | Track application status |
| Interview management and final selection | View interview information and outcomes |
| Recruitment reports and notifications | Recruitment updates |

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Icons and charts | Lucide React, Recharts |
| UI feedback | React Hot Toast |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Access control | PostgreSQL Row Level Security (RLS) |
| Deployment | Vercel |
| Version control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    HR[HR Portal] --> UI[React and TypeScript Frontend]
    C[Candidate Portal] --> UI
    UI --> S[Supabase Backend]
    S --> A[Supabase Auth]
    S --> DB[PostgreSQL and RLS]
    S --> ST[Resume Storage]
    DB --> SC[AI Screening Records]
    SC --> SL[Shortlisting Trigger]
    SL --> DB
```

Supabase provides authentication, database access, storage and database-side automation. A separate Express backend is not required for these core operations. AI processing produces screening results that are stored in PostgreSQL; the exact AI provider and execution configuration should be checked against the repository.

## Recruitment Workflow

```mermaid
flowchart TD
    A[HR creates and activates a job] --> B[Candidate browses jobs]
    B --> C[Candidate uploads resume and applies]
    C --> D[Application recorded in Supabase]
    D --> E[AI resume screening]
    E --> F{AI score at least 80?}
    F -- Yes --> G[Automatic shortlisting]
    F -- No --> H[Not automatically shortlisted]
    G --> I[HR reviews shortlisted candidate]
    I --> J[HR schedules interview]
    J --> K[Interview and HR decision]
    K --> L[Candidate tracks outcome]
```

### HR Workflow

HR registration/login → Dashboard → Create job → Manage applications → Review AI screening → Review shortlisted candidates → Schedule interviews → Record recruitment outcome → Reports.

### Candidate Workflow

Candidate registration/login → Browse jobs → View job details → Upload resume → Submit application → Track application → View interview details and final outcome.

## AI Resume Screening

Screening is associated with an individual application rather than only a candidate, allowing the same candidate to be evaluated for different jobs. Screening records contain extracted skills, an AI-generated summary and an AI score.

The project uses a PostgreSQL trigger, `trigger_auto_shortlist`, and the function `auto_shortlist_candidate()` to automatically shortlist applications with an AI score of **80 or above** and update their application status. Scores below 80 do not automatically imply rejection. AI scores are decision-support signals, not proof of candidate suitability; HR should review results before final hiring decisions.

## Database Design

| Table | Responsibility |
| --- | --- |
| `hr_admin` | HR profile information |
| `candidate` | Candidate profile information |
| `job_posting` | Job requirements and posting status |
| `resume` | Resume file metadata |
| `application` | Links candidate, job and resume |
| `ai_resume_screening` | Extracted skills, summary and score |
| `shortlisted` | Shortlisting records and status |
| `interview` | Interview records |
| `notification` | Recruitment notifications |

```mermaid
erDiagram
    HR_ADMIN ||--o{ JOB_POSTING : creates
    CANDIDATE ||--o{ RESUME : uploads
    CANDIDATE ||--o{ APPLICATION : submits
    JOB_POSTING ||--o{ APPLICATION : receives
    RESUME ||--o{ APPLICATION : supports
    APPLICATION ||--o| AI_RESUME_SCREENING : screened_by
    AI_RESUME_SCREENING ||--o| SHORTLISTED : qualifies_for
    APPLICATION ||--o| SHORTLISTED : has
    SHORTLISTED ||--o{ INTERVIEW : schedules
    CANDIDATE ||--o{ NOTIFICATION : receives
    APPLICATION ||--o{ NOTIFICATION : generates
```

The diagram represents the intended logical design. The screening relationship requires database uniqueness enforcement if exactly one screening per application is intended; earlier test data included repeated screening records.

## Getting Started

### Prerequisites

- Node.js and npm (versions compatible with the project's Vite configuration)
- Git
- A configured Supabase project

### Local Installation

1. Clone the IntellHire repository using its actual GitHub clone URL.
2. Open a terminal in the repository root.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the project root:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_KEY=YOUR_SUPABASE_PUBLIC_KEY
   ```

5. Configure the Supabase database tables, foreign keys, grants, RLS policies, authentication settings, shortlisting trigger and `resumes` storage bucket using the project's existing schema and SQL scripts, if available.
6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open the local URL printed by Vite.

### Production Build

```bash
npm run build
npm run preview
```

For Vercel deployment, configure the same public environment variables and retain the SPA routing rewrite in `vercel.json` so React Router routes work on refresh.

## Security and Privacy

- Supabase Auth manages user credentials and sessions.
- RLS policies and database grants should restrict HR and candidate access to authorized records.
- Resume files are stored in the `resumes` bucket, using candidate-specific paths and authorized signed URLs for viewing.
- Never commit `.env` files, private API credentials or Supabase service-role keys.
- Any privileged AI API credentials must remain server-side, not in `VITE_` environment variables.
- Recruitment data and AI screening results should be handled confidentially.

## Testing Checklist

- [ ] Verify HR and candidate registration, login and password recovery.
- [ ] Create a job and confirm it appears in the candidate portal.
- [ ] Upload a resume and submit an application.
- [ ] Verify screening records and the automatic shortlisting threshold.
- [ ] Verify repeated screening does not create duplicate shortlist entries.
- [ ] Schedule an interview and verify candidate visibility.
- [ ] Verify final selection, reports and notifications.
- [ ] Test cross-account access restrictions and production route refreshes.

## Future Enhancements

- Explainable AI screening and bias evaluation.
- Improved candidate-job matching and screening audit trails.
- Enhanced interview scheduling and calendar integration.
- More detailed recruitment analytics and automated reminders.

## Project Status

IntellHire was developed as an academic recruitment management project. This README describes the established project design and previously discussed functionality; the current repository, live deployment and end-to-end test results have not been independently inspected for this document.
