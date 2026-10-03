import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  User,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  Code2,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Loader2,
  Sparkles,
  ArrowLeft,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

export default function CandidateSignup() {
  const navigate = useNavigate();

  // =====================================================
  // FORM STATE
  // =====================================================

  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [education, setEducation] = useState<string>("");
  const [experience, setExperience] = useState<string>("");
  const [skills, setSkills] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] =
    useState<string>("");

  const [showPassword, setShowPassword] =
    useState<boolean>(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);

  // =====================================================
  // VALIDATION REGEX
  // =====================================================

  // Full Name
  // Only letters and spaces are allowed.
  const nameRegex: RegExp =
    /^[A-Za-z]+(?:[A-Za-z ]*[A-Za-z])?$/;

  // Email
  // Requirements:
  // - At least one letter
  // - At least one number
  // - Must contain @
  // - Must contain a valid domain
  //
  // Example:
  // john123@gmail.com      VALID
  // abc12@yahoo.com        VALID
  // john@gmail.com         INVALID - no number
  // 123456@gmail.com       INVALID - no letter
  const emailRegex: RegExp =
    /^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

  // Phone
  // Exactly 10 digits.
  // Numbers only.
  const phoneRegex: RegExp =
    /^[0-9]{10}$/;

  // Education
  // Letters, spaces and common academic symbols.
  const educationRegex: RegExp =
    /^[A-Za-z]+(?:[A-Za-z .,&/()'-]*[A-Za-z.)'-])?$/;

  // Experience
  // Examples:
  // Fresher
  // 1 year
  // 2 years
  // 1.5 years
  // 3+ years
  const experienceRegex: RegExp =
    /^(fresher|[0-9]+(?:\.[0-9]+)?\s*(?:year|years)(?:\s*\+)?)$/i;

  // Skills
  // Letters and common separators.
  const skillsRegex: RegExp =
    /^[A-Za-z]+(?:[A-Za-z ,.&/+#-]*[A-Za-z+#-])?$/;

  // Strong Password
  // Minimum 8 characters
  // At least 1 uppercase
  // At least 1 lowercase
  // At least 1 number
  // At least 1 special character
  const strongPasswordRegex: RegExp =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

  // =====================================================
  // SIGNUP FUNCTION
  // =====================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    // ===================================================
    // TRIM VALUES
    // ===================================================

    const trimmedName: string = name.trim();
    const trimmedEmail: string =
      email.trim().toLowerCase();
    const trimmedPhone: string = phone.trim();
    const trimmedEducation: string =
      education.trim();
    const trimmedExperience: string =
      experience.trim();
    const trimmedSkills: string =
      skills.trim();

    // ===================================================
    // NAME VALIDATION
    // ===================================================

    if (!trimmedName) {
      toast.error("Please enter your full name.");
      return;
    }

    if (!nameRegex.test(trimmedName)) {
      toast.error(
        "Name can contain letters and spaces only. Numbers are not allowed."
      );
      return;
    }

    // ===================================================
    // EMAIL VALIDATION
    // ===================================================

    if (!trimmedEmail) {
      toast.error(
        "Please enter your email address."
      );
      return;
    }

    if (!emailRegex.test(trimmedEmail)) {
      toast.error(
        "Email must contain at least one letter, one number, and a valid email format."
      );
      return;
    }

    // ===================================================
    // PHONE VALIDATION
    // ===================================================

    if (!trimmedPhone) {
      toast.error(
        "Please enter your phone number."
      );
      return;
    }

    if (!phoneRegex.test(trimmedPhone)) {
      toast.error(
        "Phone number must contain exactly 10 digits."
      );
      return;
    }

    // ===================================================
    // EDUCATION VALIDATION
    // ===================================================

    if (!trimmedEducation) {
      toast.error(
        "Please enter your education."
      );
      return;
    }

    if (!educationRegex.test(trimmedEducation)) {
      toast.error(
        "Education can contain letters and common academic symbols only. Numbers are not allowed."
      );
      return;
    }

    // ===================================================
    // EXPERIENCE VALIDATION
    // ===================================================

    if (!trimmedExperience) {
      toast.error(
        "Please enter your experience."
      );
      return;
    }

    if (!experienceRegex.test(trimmedExperience)) {
      toast.error(
        'Enter experience as "Fresher", "1 year", "2 years", etc.'
      );
      return;
    }

    // ===================================================
    // SKILLS VALIDATION
    // ===================================================

    if (!trimmedSkills) {
      toast.error(
        "Please enter your skills."
      );
      return;
    }

    if (!skillsRegex.test(trimmedSkills)) {
      toast.error(
        "Skills can contain letters and common skill symbols only. Numbers are not allowed."
      );
      return;
    }

    // ===================================================
    // PASSWORD VALIDATION
    // ===================================================

    if (!password) {
      toast.error(
        "Please create a password."
      );
      return;
    }

    if (!strongPasswordRegex.test(password)) {
      toast.error(
        "Password must be at least 8 characters and contain uppercase, lowercase, number and special character."
      );
      return;
    }

    // ===================================================
    // CONFIRM PASSWORD VALIDATION
    // ===================================================

    if (!confirmPassword) {
      toast.error(
        "Please confirm your password."
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error(
        "Passwords do not match."
      );
      return;
    }

    // ===================================================
    // START LOADING
    // =====================================================

    setLoading(true);

    try {
      // =================================================
      // 1. CHECK IF CANDIDATE PROFILE ALREADY EXISTS
      // =================================================

      const {
        data: existingCandidate,
        error: existingCandidateError,
      } = await supabase
        .from("candidate")
        .select("candidate_id")
        .eq("email", trimmedEmail)
        .maybeSingle();

      if (existingCandidateError) {
        console.error(
          "Candidate check error:",
          existingCandidateError
        );

        toast.error(
          "Unable to check candidate account."
        );

        return;
      }

      if (existingCandidate) {
        toast.error(
          "A candidate account with this email already exists."
        );

        return;
      }

      // =================================================
      // 2. CREATE SUPABASE AUTH ACCOUNT
      // =================================================

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: password,
        options: {
          data: {
            role: "candidate",
            name: trimmedName,
          },
        },
      });

      if (authError) {
        console.error(
          "Candidate signup auth error:",
          authError
        );

        toast.error(
          authError.message ||
            "Unable to create candidate account."
        );

        return;
      }

      if (!authData.user) {
        toast.error(
          "Candidate account could not be created."
        );

        return;
      }

      // =================================================
      // 3. INSERT CANDIDATE PROFILE
      // =================================================

      const {
        error: candidateInsertError,
      } = await supabase
        .from("candidate")
        .insert({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          education: trimmedEducation,
          experience: trimmedExperience,
          skills: trimmedSkills,

          // Kept because your existing candidate table
          // contains a password column.
          password: password,
        });

      if (candidateInsertError) {
        console.error(
          "Candidate profile insert error:",
          candidateInsertError
        );

        // Sign out if profile creation fails.
        await supabase.auth.signOut();

        toast.error(
          candidateInsertError.message ||
            "Account created but candidate profile could not be saved."
        );

        return;
      }

      // =================================================
      // 4. SUCCESS
      // =================================================

      toast.success(
        "Candidate account created successfully!"
      );

      navigate("/candidate/login", {
        replace: true,
      });

    } catch (error: unknown) {
      console.error(
        "Candidate signup error:",
        error
      );

      toast.error(
        "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INPUT CLASS
  // =====================================================

  const inputClass: string =
    "w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-3.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60";

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex items-center justify-center px-4 py-10">

      {/* BACKGROUND EFFECTS */}

      <div className="fixed inset-0 overflow-hidden pointer-events-none">

        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />

        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />

        <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-cyan-500/5 rounded-full blur-3xl" />

      </div>

      {/* MAIN CARD */}

      <div className="relative w-full max-w-2xl">

        {/* LOGO */}

        <div className="flex justify-center mb-7">

          <button
            type="button"
            onClick={() =>
              navigate("/candidate/login")
            }
            className="flex items-center gap-3"
          >

            <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">

              <Sparkles
                size={21}
                className="text-white"
              />

            </div>

            <div className="text-left">

              <div className="text-2xl font-bold text-white">
                Intell
                <span className="text-blue-500">
                  Hire
                </span>
              </div>

              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
                Candidate Portal
              </div>

            </div>

          </button>

        </div>

        {/* CARD */}

        <div className="rounded-3xl border border-slate-800 bg-[#0b1120]/95 shadow-2xl shadow-black/40 backdrop-blur-xl overflow-hidden">

          {/* CARD HEADER */}

          <div className="px-7 pt-7 pb-5 md:px-9 md:pt-9">

            <Link
              to="/candidate/login"
              className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-blue-400 transition mb-6"
            >
              <ArrowLeft size={14} />
              Back to login
            </Link>

            <div className="flex items-start gap-4">

              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">

                <UserPlus
                  size={22}
                  className="text-blue-400"
                />

              </div>

              <div>

                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  Create Candidate Account
                </h1>

                <p className="text-sm text-slate-400 mt-1.5">
                  Create your profile and start applying
                  for jobs.
                </p>

              </div>

            </div>

          </div>

          {/* FORM */}

          <form
            onSubmit={handleSubmit}
            className="px-7 pb-8 md:px-9 md:pb-9 space-y-5"
          >

            {/* PERSONAL INFORMATION */}

            <div>

              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">
                Personal Information
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* NAME */}

                <div className="md:col-span-2">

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
                      value={name}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setName(
                          event.target.value
                        )
                      }
                      placeholder="Enter your full name"
                      autoComplete="name"
                      disabled={loading}
                      className={`${inputClass} pl-11`}
                    />

                  </div>

                </div>

                {/* EMAIL */}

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
                      value={email}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setEmail(
                          event.target.value
                        )
                      }
                      placeholder="e.g. john123@gmail.com"
                      autoComplete="email"
                      disabled={loading}
                      className={`${inputClass} pl-11`}
                    />

                  </div>

                  <p className="text-xs text-slate-500 mt-1.5">
                    Email must contain at least one letter and one number.
                  </p>

                </div>

                {/* PHONE */}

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
                      value={phone}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) => {

                        const value =
                          event.target.value;

                        // Only numbers are allowed.
                        // Maximum 10 digits.
                        if (
                          /^[0-9]*$/.test(value) &&
                          value.length <= 10
                        ) {
                          setPhone(value);
                        }

                      }}
                      placeholder="Enter 10 digit phone number"
                      autoComplete="tel"
                      inputMode="numeric"
                      maxLength={10}
                      disabled={loading}
                      className={`${inputClass} pl-11`}
                    />

                  </div>

                  <p className="text-xs text-slate-500 mt-1.5">
                    Phone number must contain exactly 10 digits.
                  </p>

                </div>

              </div>

            </div>

            {/* EDUCATION & EXPERIENCE */}

            <div>

              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">
                Professional Information
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* EDUCATION */}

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
                      value={education}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setEducation(
                          event.target.value
                        )
                      }
                      placeholder="e.g. BCA, B.Tech, MBA"
                      disabled={loading}
                      className={`${inputClass} pl-11`}
                    />

                  </div>

                </div>

                {/* EXPERIENCE */}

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
                      value={experience}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setExperience(
                          event.target.value
                        )
                      }
                      placeholder="e.g. Fresher, 1 year"
                      disabled={loading}
                      className={`${inputClass} pl-11`}
                    />

                  </div>

                </div>

                {/* SKILLS */}

                <div className="md:col-span-2">

                  <label
                    htmlFor="candidate-skills"
                    className="block text-sm font-medium text-slate-200 mb-2"
                  >
                    Skills
                  </label>

                  <div className="relative">

                    <Code2
                      size={18}
                      className="absolute left-4 top-4 text-slate-500"
                    />

                    <textarea
                      id="candidate-skills"
                      value={skills}
                      onChange={(
                        event: React.ChangeEvent<HTMLTextAreaElement>
                      ) =>
                        setSkills(
                          event.target.value
                        )
                      }
                      placeholder="e.g. React, TypeScript, Java, SQL"
                      rows={3}
                      disabled={loading}
                      className={`${inputClass} pl-11 resize-none`}
                    />

                  </div>

                </div>

              </div>

            </div>

            {/* SECURITY */}

            <div>

              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">
                Account Security
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* PASSWORD */}

                <div>

                  <label
                    htmlFor="candidate-password"
                    className="block text-sm font-medium text-slate-200 mb-2"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="candidate-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      value={password}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setPassword(
                          event.target.value
                        )
                      }
                      placeholder="Create a strong password"
                      autoComplete="new-password"
                      disabled={loading}
                      className={`${inputClass} pl-11 pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(
                          (
                            previous: boolean
                          ) => !previous
                        )
                      }
                      disabled={loading}
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>

                  </div>

                </div>

                {/* CONFIRM PASSWORD */}

                <div>

                  <label
                    htmlFor="candidate-confirm-password"
                    className="block text-sm font-medium text-slate-200 mb-2"
                  >
                    Confirm Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="candidate-confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      value={confirmPassword}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) =>
                        setConfirmPassword(
                          event.target.value
                        )
                      }
                      placeholder="Confirm your password"
                      autoComplete="new-password"
                      disabled={loading}
                      className={`${inputClass} pl-11 pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(
                          (
                            previous: boolean
                          ) => !previous
                        )
                      }
                      disabled={loading}
                      aria-label={
                        showConfirmPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>

                  </div>

                </div>

              </div>

              <p className="text-xs text-slate-500 mt-2">
                Password must contain at least 8
                characters, including uppercase,
                lowercase, number and special
                character.
              </p>

            </div>

            {/* CREATE ACCOUNT BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold py-3.5 px-4 transition shadow-lg shadow-blue-600/20 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {loading ? (
                <>
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus size={19} />
                  Create Candidate Account
                </>
              )}

            </button>

            {/* LOGIN */}

            <p className="text-center text-sm text-slate-500">

              Already have an account?{" "}

              <Link
                to="/candidate/login"
                className="font-semibold text-blue-400 hover:text-blue-300 transition"
              >
                Sign In
              </Link>

            </p>

          </form>

        </div>

        {/* FOOTER */}

        <p className="text-center text-xs text-slate-600 mt-5">
          © {new Date().getFullYear()} IntellHire · Candidate Portal
        </p>

      </div>
    </div>
  );
}