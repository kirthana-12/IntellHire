import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  Save,
  ArrowLeft,
  Loader2,
  LogOut,
  Sparkles,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

// =====================================================
// CANDIDATE PROFILE TYPE
// =====================================================

interface CandidateProfileData {
  candidate_id: number;
  name: string;
  email: string;
  phone: string;
  education: string;
  experience: string;
  skills: string;
}

// =====================================================
// CANDIDATE PROFILE
// =====================================================

export default function CandidateProfile() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [profile, setProfile] =
    useState<CandidateProfileData>({
      candidate_id: 0,
      name: "",
      email: "",
      phone: "",
      education: "",
      experience: "",
      skills: "",
    });

  // =====================================================
  // LOAD PROFILE
  // =====================================================

  useEffect(() => {
    const loadProfile = async (): Promise<void> => {
      try {
        setLoading(true);

        // -------------------------------------------------
        // 1. GET LOGGED-IN AUTH USER
        // -------------------------------------------------

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user?.email) {
          toast.error("Please login to view your profile.");

          navigate("/candidate/login", {
            replace: true,
          });

          return;
        }

        // -------------------------------------------------
        // 2. GET CANDIDATE PROFILE
        // -------------------------------------------------

        const {
          data,
          error,
        } = await supabase
          .from("candidate")
          .select(
            "candidate_id, name, email, phone, education, experience, skills"
          )
          .eq("email", user.email)
          .maybeSingle();

        if (error) {
          console.error(
            "Candidate profile loading error:",
            error
          );

          toast.error(
            "Unable to load candidate profile."
          );

          return;
        }

        // -------------------------------------------------
        // 3. PROFILE NOT FOUND
        // -------------------------------------------------

        if (!data) {
          toast.error(
            "Candidate profile not found."
          );

          return;
        }

        // -------------------------------------------------
        // 4. SET PROFILE
        // -------------------------------------------------

        setProfile({
          candidate_id: Number(
            data.candidate_id
          ),

          name: data.name ?? "",

          email:
            data.email ??
            user.email,

          phone: data.phone ?? "",

          education:
            data.education ?? "",

          experience:
            data.experience ?? "",

          skills:
            data.skills ?? "",
        });
      } catch (error: unknown) {
        console.error(
          "Profile loading error:",
          error
        );

        toast.error(
          "Something went wrong while loading your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadProfile();
  }, [navigate]);

  // =====================================================
  // HANDLE INPUT CHANGE
  // =====================================================

  const handleChange = (
    field:
      | "name"
      | "phone"
      | "education"
      | "experience"
      | "skills",
    value: string
  ): void => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =====================================================
  // SAVE PROFILE
  // =====================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    // -------------------------------------------------
    // VALIDATION
    // -------------------------------------------------

    if (!profile.name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    if (!profile.phone.trim()) {
      toast.error("Please enter your phone number.");
      return;
    }

    if (!profile.education.trim()) {
      toast.error("Please enter your education.");
      return;
    }

    if (!profile.experience.trim()) {
      toast.error("Please enter your experience.");
      return;
    }

    if (!profile.skills.trim()) {
      toast.error("Please enter your skills.");
      return;
    }

    setSaving(true);

    try {
      // -------------------------------------------------
      // UPDATE CANDIDATE TABLE
      // -------------------------------------------------

      const {
        error,
      } = await supabase
        .from("candidate")
        .update({
          name: profile.name.trim(),

          phone: profile.phone.trim(),

          education:
            profile.education.trim(),

          experience:
            profile.experience.trim(),

          skills:
            profile.skills.trim(),
        })
        .eq(
          "candidate_id",
          profile.candidate_id
        );

      // -------------------------------------------------
      // UPDATE ERROR
      // -------------------------------------------------

      if (error) {
        console.error(
          "Candidate profile update error:",
          error
        );

        toast.error(
          "Unable to update profile."
        );

        return;
      }

      // -------------------------------------------------
      // SUCCESS
      // -------------------------------------------------

      toast.success(
        "Profile updated successfully."
      );
    } catch (error: unknown) {
      console.error(
        "Profile save error:",
        error
      );

      toast.error(
        "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = async (): Promise<void> => {
    const {
      error,
    } = await supabase.auth.signOut();

    if (error) {
      console.error(
        "Logout error:",
        error
      );

      toast.error(
        "Unable to logout."
      );

      return;
    }

    toast.success(
      "Signed out successfully."
    );

    navigate(
      "/candidate/login",
      {
        replace: true,
      }
    );
  };

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">
        <div className="text-center">

          <Loader2
            size={40}
            className="animate-spin text-blue-500 mx-auto"
          />

          <p className="text-lg font-semibold mt-4">
            Loading profile...
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Fetching your candidate information
          </p>

        </div>
      </div>
    );
  }

  // =====================================================
  // PROFILE UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">

          {/* LOGO */}

          <button
            type="button"
            onClick={() =>
              navigate(
                "/candidate/dashboard"
              )
            }
            className="flex items-center gap-3"
          >

            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">

              <Sparkles
                size={20}
                className="text-white"
              />

            </div>

            <div className="text-left">

              <div className="text-xl font-bold text-white">

                Intell
                <span className="text-blue-500">
                  Hire
                </span>

              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                Candidate Portal
              </div>

            </div>

          </button>

          {/* LOGOUT */}

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition"
          >

            <LogOut size={16} />

            <span className="hidden sm:inline">
              Logout
            </span>

          </button>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-6xl mx-auto px-6 py-8">

        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() =>
            navigate(
              "/candidate/dashboard"
            )
          }
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-7"
        >

          <ArrowLeft size={16} />

          Back to Dashboard

        </button>

        {/* =================================================
            TITLE
        ================================================= */}

        <section className="mb-8">

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium mb-4">

            <User size={14} />

            Candidate Profile

          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Your Profile
          </h1>

          <p className="text-slate-400 mt-2">
            Keep your information updated for recruiters.
          </p>

        </section>

        {/* =================================================
            PROFILE FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl shadow-black/10"
        >

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* =================================================
                NAME
            ================================================= */}

            <div>

              <label
                htmlFor="candidate-name"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Full Name
              </label>

              <div className="relative">

                <User
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="candidate-name"
                  type="text"
                  value={profile.name}
                  onChange={(event) =>
                    handleChange(
                      "name",
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

              </div>

            </div>

            {/* =================================================
                EMAIL
            ================================================= */}

            <div>

              <label
                htmlFor="candidate-email"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="candidate-email"
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-11 py-3 text-sm text-slate-500 cursor-not-allowed"
                />

              </div>

              <p className="text-xs text-slate-600 mt-2">
                Email is linked to your login account.
              </p>

            </div>

            {/* =================================================
                PHONE
            ================================================= */}

            <div>

              <label
                htmlFor="candidate-phone"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Phone Number
              </label>

              <div className="relative">

                <Phone
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="candidate-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(event) =>
                    handleChange(
                      "phone",
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="Enter your phone number"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

              </div>

            </div>

            {/* =================================================
                EDUCATION
            ================================================= */}

            <div>

              <label
                htmlFor="candidate-education"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Education
              </label>

              <div className="relative">

                <GraduationCap
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="candidate-education"
                  type="text"
                  value={profile.education}
                  onChange={(event) =>
                    handleChange(
                      "education",
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="Degree / College"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

              </div>

            </div>

            {/* =================================================
                EXPERIENCE
            ================================================= */}

            <div>

              <label
                htmlFor="candidate-experience"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Experience
              </label>

              <div className="relative">

                <Briefcase
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="candidate-experience"
                  type="text"
                  value={profile.experience}
                  onChange={(event) =>
                    handleChange(
                      "experience",
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="Fresher / 1 year / 2 years"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-11 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                />

              </div>

            </div>

            {/* =================================================
                SKILLS
            ================================================= */}

            <div className="md:col-span-2">

              <label
                htmlFor="candidate-skills"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Skills
              </label>

              <textarea
                id="candidate-skills"
                value={profile.skills}
                onChange={(event) =>
                  handleChange(
                    "skills",
                    event.target.value
                  )
                }
                disabled={saving}
                rows={5}
                placeholder="React, TypeScript, Java, SQL..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none resize-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              />

              <p className="text-xs text-slate-600 mt-2">
                Add your main technical and professional skills.
              </p>

            </div>

          </div>

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-8 pt-6 border-t border-slate-800">

            <p className="text-xs text-slate-500">
              Your profile information is used for recruitment.
            </p>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg shadow-blue-600/20"
            >

              {saving ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />

                  Save Changes
                </>
              )}

            </button>

          </div>

        </form>

      </main>

    </div>
  );
}