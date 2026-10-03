import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { CheckCircle2 } from "lucide-react";

import { supabase } from "../../lib/supabase";

import toast from "react-hot-toast";

// =====================================================
// COMPONENT
// =====================================================

export default function CandidateSelected() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [isSelected, setIsSelected] = useState(false);

  // ===================================================
  // CHECK WHETHER CANDIDATE IS SELECTED
  // ===================================================

  useEffect(() => {
    const checkSelectedApplication = async () => {
      try {
        setLoading(true);

        // -------------------------------------------------
        // 1. GET LOGGED-IN USER
        // -------------------------------------------------

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          navigate("/candidate/login", {
            replace: true,
          });

          return;
        }

        if (!user.email) {
          toast.error("Candidate email not found.");
          return;
        }

        // -------------------------------------------------
        // 2. FIND CANDIDATE
        // -------------------------------------------------

        const {
          data: candidate,
          error: candidateError,
        } = await supabase
          .from("candidate")
          .select("candidate_id")
          .eq("email", user.email)
          .maybeSingle();

        if (candidateError) {
          console.error(
            "Candidate lookup error:",
            candidateError
          );

          toast.error(
            "Unable to load candidate information."
          );

          return;
        }

        if (!candidate) {
          toast.error("Candidate profile not found.");
          return;
        }

        const candidateId = Number(
          candidate.candidate_id
        );

        // -------------------------------------------------
        // 3. GET CANDIDATE APPLICATIONS
        // -------------------------------------------------

        const {
          data: applications,
          error: applicationsError,
        } = await supabase
          .from("application")
          .select("application_id, status")
          .eq("candidate_id", candidateId);

        if (applicationsError) {
          console.error(
            "Applications error:",
            applicationsError
          );

          toast.error(
            "Unable to check your application status."
          );

          return;
        }

        // -------------------------------------------------
        // 4. CHECK FOR SELECTED APPLICATION
        // -------------------------------------------------

        const selected = (applications ?? []).some(
          (application) =>
            String(application.status ?? "")
              .trim()
              .toLowerCase() === "selected"
        );

        setIsSelected(selected);
      } catch (error) {
        console.error(
          "Candidate selected page error:",
          error
        );

        toast.error(
          "Unable to load your selection status."
        );
      } finally {
        setLoading(false);
      }
    };

    void checkSelectedApplication();
  }, [navigate]);

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto" />

          <p className="text-sm text-slate-400 mt-4">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  // ===================================================
  // SELECTED MESSAGE
  // ===================================================

  if (isSelected) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center px-6">
        <div className="text-center">
          <CheckCircle2
            size={70}
            strokeWidth={1.8}
            className="mx-auto text-emerald-400"
          />

          <h1 className="mt-6 text-3xl md:text-4xl font-bold text-white">
            You are selected for this job.
          </h1>
        </div>
      </div>
    );
  }

  // ===================================================
  // NO SELECTION
  // ===================================================

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center px-6">
      <div className="text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-white">
          You are not selected for any job yet.
        </h1>
      </div>
    </div>
  );
}