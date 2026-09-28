import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";

interface ResetPasswordFormProps {
  loginPath: string;
  forgotPasswordPath: string;
  roleTitle: "HR / Admin" | "Candidate";
}

export function ResetPasswordForm({
  loginPath,
  forgotPasswordPath,
  roleTitle,
}: ResetPasswordFormProps) {
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  /* =========================================================
     CHECK PASSWORD RECOVERY SESSION
  ========================================================= */

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("AUTH EVENT:", event);
      console.log("SESSION:", session);

      if (!mounted) return;

      // When the user clicks the email link, Supabase emits PASSWORD_RECOVERY or SIGNED_IN
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setCheckingSession(false);
        return;
      }

      if (event === "INITIAL_SESSION") {
        setTimeout(async () => {
          if (!mounted) return;

          const {
            data: { session: currentSession },
          } = await supabase.auth.getSession();

          if (!mounted) return;

          if (currentSession) {
            setCheckingSession(false);
          } else {
            toast.error("This password reset link is invalid or has expired.");
            navigate(forgotPasswordPath, { replace: true });
          }
        }, 1000); // 1000ms delay gives Supabase time to parse URL hash
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate, forgotPasswordPath]);

  /* =========================================================
     UPDATE PASSWORD
  ========================================================= */

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();

    if (!password || !confirmPassword) {
      toast.error("Please fill in both password fields");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    setLoading(false);

    if (error) {
      console.error("PASSWORD UPDATE ERROR:", error);
      toast.error(error.message);
      return;
    }

    toast.success("Password updated successfully!");

    // Sign out after password update so user re-authenticates with new password
    await supabase.auth.signOut();

    setTimeout(() => {
      navigate(loginPath, { replace: true });
    }, 1200);
  };

  /* =========================================================
     LOADING SCREEN
  ========================================================= */

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020617] px-4">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
          <p className="text-slate-400">Verifying password reset link...</p>
        </div>
      </div>
    );
  }

  /* =========================================================
     RESET PASSWORD FORM
  ========================================================= */

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#020617] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0F172A] p-8 shadow-2xl">
        {/* Logo & Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-4 text-3xl font-bold text-white">
            Intell<span className="text-blue-500">Hire</span>
          </h1>

          <h2 className="text-2xl font-bold text-white">
            Reset {roleTitle} Password
          </h2>

          <p className="mt-2 text-slate-400">
            Create a new password for your IntellHire account.
          </p>
        </div>

        <form onSubmit={handleResetPassword} className="space-y-5">
          {/* New Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              New Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-600 bg-[#0B1120] px-4 py-3 pr-12 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Confirm Password
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-600 bg-[#0B1120] px-4 py-3 pr-12 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />

              <button
                type="button"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Requirement Info Box */}
          <div className="rounded-xl border border-slate-700 bg-slate-900/50 p-3">
            <p className="text-sm text-slate-400">
              Password must contain at least{" "}
              <span className="font-semibold text-slate-300">
                8 characters
              </span>
              .
            </p>
          </div>

          {/* Update Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        {/* Back to Login */}
        <button
          type="button"
          onClick={() => navigate(loginPath)}
          className="mt-5 w-full text-sm font-medium text-slate-400 transition hover:text-white"
        >
          ← Back to Login
        </button>
      </div>
    </div>
  );
}