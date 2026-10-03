import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { supabase } from "../lib/supabase";

/* =====================================================
   HR PAGES
===================================================== */

import HRLogin from "../pages/hr/HRLogin";
import HRSignup from "../pages/hr/HRSignup";
import ForgotPassword from "../pages/hr/ForgotPassword";
import ResetPassword from "../pages/hr/ResetPassword";

import HRDashboard from "../pages/hr/HRDashboard";
import HRJobs from "../pages/hr/HRJobs";
import HRCreateJob from "../pages/hr/HRCreateJob";
import HRJobDetails from "../pages/hr/HRJobDetails";
import HREditJob from "../pages/hr/HREditJob";

import HRAIScreening from "../pages/hr/HRAIScreening";

import HRCandidates from "../pages/hr/HRCandidates";
import HRCandidateDetails from "../pages/hr/HRCandidateDetails";
import HRResumeViewer from "../pages/hr/HRResumeViewer";

import HRShortlistedCandidates from "../pages/hr/HRShortlistedCandidates";
import SelectedCandidates from "../pages/hr/SelectedCandidates";

import HRGenerateQuestions from "../pages/hr/HRGenerateQuestions";

import HRInterviews from "../pages/hr/HRInterviews";
import HRInterviewForm from "../pages/hr/HRInterviewForm";
import HRInterviewDetails from "../pages/hr/HRInterviewDetails";

import HRNotifications from "../pages/hr/HRNotifications";

/* =====================================================
   HR REPORTS
===================================================== */

import HRReports from "../pages/hr/HRReports";

/* =====================================================
   CANDIDATE HOME
===================================================== */

import CandidateHome from "../pages/candidate/CandidateHome";

/* =====================================================
   CANDIDATE AUTH
===================================================== */

import CandidateLogin from "../pages/candidate/CandidateLogin";
import CandidateSignup from "../pages/candidate/CandidateSignup";
import CandidateForgotPassword from "../pages/candidate/CandidateForgotPassword";
import CandidateResetPassword from "../pages/candidate/CandidateResetPassword";

/* =====================================================
   CANDIDATE PAGES
===================================================== */

import CandidateDashboard from "../pages/candidate/CandidateDashboard";
import CandidateJobs from "../pages/candidate/CandidateJobs";
import CandidateJobDetails from "../pages/candidate/CandidateJobDetails";
import CandidateApply from "../pages/candidate/CandidateApply";

import CandidateResumeUpload from "../pages/candidate/CandidateResumeUpload";
import CandidateApplications from "../pages/candidate/CandidateApplications";
import CandidateShortlisted from "../pages/candidate/CandidateShortlisted";

import CandidateSelected from "../pages/candidate/CandidateSelected";

import CandidateInterviews from "../pages/candidate/CandidateInterviews";
import CandidateInterviewDetails from "../pages/candidate/CandidateInterviewDetails";

import CandidateProfile from "../pages/candidate/CandidateProfile";
import CandidateNotifications from "../pages/candidate/CandidateNotifications";

/* =====================================================
   PROTECTED ROUTE
===================================================== */

interface ProtectedRouteProps {
  children: ReactNode;
  loginPath: string;
}

function ProtectedRoute({
  children,
  loginPath,
}: ProtectedRouteProps) {
  const [loading, setLoading] = useState<boolean>(true);

  const [isAuthenticated, setIsAuthenticated] =
    useState<boolean>(false);

  useEffect(() => {
    let mounted = true;

    const checkSession = async (): Promise<void> => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (!mounted) {
          return;
        }

        if (error) {
          console.error(
            "Session check error:",
            error
          );

          setIsAuthenticated(false);
        } else {
          setIsAuthenticated(Boolean(session));
        }
      } catch (error) {
        console.error(
          "Authentication check failed:",
          error
        );

        if (mounted) {
          setIsAuthenticated(false);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) {
          return;
        }

        setIsAuthenticated(Boolean(session));
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /* =====================================================
     LOADING
  ===================================================== */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />

          <p className="text-lg font-medium mt-4">
            Loading...
          </p>

          <p className="text-sm text-slate-500 mt-1">
            Checking your session
          </p>
        </div>
      </div>
    );
  }

  /* =====================================================
     NOT AUTHENTICATED
  ===================================================== */

  if (!isAuthenticated) {
    return (
      <Navigate
        to={loginPath}
        replace
      />
    );
  }

  return <>{children}</>;
}

/* =====================================================
   APP ROUTES
===================================================== */

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =================================================
            PUBLIC CANDIDATE HOME
        ================================================= */}

        <Route
          path="/"
          element={<CandidateHome />}
        />

        <Route
          path="/candidate"
          element={<CandidateHome />}
        />

        {/* =================================================
            HR AUTH
        ================================================= */}

        <Route
          path="/hr/login"
          element={<HRLogin />}
        />

        <Route
          path="/hr/signup"
          element={<HRSignup />}
        />

        <Route
          path="/hr/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/hr/reset-password"
          element={<ResetPassword />}
        />

        {/* =================================================
            HR DASHBOARD
        ================================================= */}

        <Route
          path="/hr/dashboard"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRDashboard />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR JOBS
        ================================================= */}

        <Route
          path="/hr/jobs"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRJobs />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/jobs/create"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRCreateJob />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/create-job"
          element={
            <Navigate
              to="/hr/jobs/create"
              replace
            />
          }
        />

        <Route
          path="/hr/jobs/:jobId/edit"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HREditJob />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/jobs/:jobId"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRJobDetails />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR CANDIDATES
        ================================================= */}

        <Route
          path="/hr/candidates"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRCandidates />
            </ProtectedRoute>
          }
        />

        {/* IMPORTANT:
            View Candidate route
        */}

        <Route
          path="/hr/candidates/:candidateId"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRCandidateDetails />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR RESUME VIEWER
        ================================================= */}

        <Route
          path="/hr/candidates/:candidateId/resume"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRResumeViewer />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR AI SCREENING
        ================================================= */}

        <Route
          path="/hr/ai-screening"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRAIScreening />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR SHORTLISTED
        ================================================= */}

        <Route
          path="/hr/shortlisted"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRShortlistedCandidates />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR SELECTED CANDIDATES
        ================================================= */}

        <Route
          path="/hr/selected-candidates"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <SelectedCandidates />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR GENERATE QUESTIONS
        ================================================= */}

        <Route
          path="/hr/shortlisted/:shortlistedId/generate-questions"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRGenerateQuestions />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR INTERVIEWS
        ================================================= */}

        <Route
          path="/hr/interviews"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRInterviews />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/interviews/create/:shortlistedId"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRInterviewForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/interviews/:interviewId/edit"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRInterviewForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/interviews/:interviewId"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRInterviewDetails />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR NOTIFICATIONS
        ================================================= */}

        <Route
          path="/hr/notifications"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRNotifications />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            HR REPORTS
        ================================================= */}

        <Route
          path="/hr/reports"
          element={
            <ProtectedRoute loginPath="/hr/login">
              <HRReports />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE AUTH
        ================================================= */}

        <Route
          path="/candidate/login"
          element={<CandidateLogin />}
        />

        <Route
          path="/candidate/signup"
          element={<CandidateSignup />}
        />

        <Route
          path="/candidate/forgot-password"
          element={<CandidateForgotPassword />}
        />

        <Route
          path="/candidate/reset-password"
          element={<CandidateResetPassword />}
        />

        {/* =================================================
            CANDIDATE DASHBOARD
        ================================================= */}

        <Route
          path="/candidate/dashboard"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateDashboard />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE JOBS
        ================================================= */}

        <Route
          path="/candidate/jobs"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateJobs />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/jobs/:jobId"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateJobDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/jobs/:jobId/apply"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateApply />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE APPLICATIONS
        ================================================= */}

        <Route
          path="/candidate/applications"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateApplications />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE SHORTLISTED
        ================================================= */}

        <Route
          path="/candidate/shortlisted"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateShortlisted />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE SELECTED
        ================================================= */}

        <Route
          path="/candidate/selected"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateSelected />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE RESUME
        ================================================= */}

        <Route
          path="/candidate/resume"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateResumeUpload />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE INTERVIEWS
        ================================================= */}

        <Route
          path="/candidate/interviews"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateInterviews />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/interviews/:interviewId"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateInterviewDetails />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE PROFILE
        ================================================= */}

        <Route
          path="/candidate/profile"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateProfile />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CANDIDATE NOTIFICATIONS
        ================================================= */}

        <Route
          path="/candidate/notifications"
          element={
            <ProtectedRoute loginPath="/candidate/login">
              <CandidateNotifications />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            UNKNOWN HR URL
        ================================================= */}

        <Route
          path="/hr/*"
          element={
            <Navigate
              to="/hr/dashboard"
              replace
            />
          }
        />

        {/* =================================================
            UNKNOWN CANDIDATE URL
        ================================================= */}

        <Route
          path="/candidate/*"
          element={
            <Navigate
              to="/candidate"
              replace
            />
          }
        />

        {/* =================================================
            UNKNOWN URL
        ================================================= */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;