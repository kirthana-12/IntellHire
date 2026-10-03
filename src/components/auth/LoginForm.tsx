import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LogIn,
  Loader2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

interface LoginFormProps {
  signupPath: string;
  forgotPasswordPath: string;
  dashboardPath: string;
  role: "candidate" | "hr";
}

export default function LoginForm({
  signupPath,
  forgotPasswordPath,
  dashboardPath,
  role,
}: LoginFormProps) {
  const navigate = useNavigate();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] =
    useState<boolean>(false);
  const [loading, setLoading] =
    useState<boolean>(false);

  // =====================================================
  // ROLE CONFIGURATION
  // =====================================================

  const roleConfig = {
    candidate: {
      table: "candidate",
      title: "Candidate",
    },
    hr: {
      table: "hr_admin",
      title: "HR",
    },
  } as const;

  const currentRole = roleConfig[role];

  // =====================================================
  // LOGIN
  // =====================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    const trimmedEmail = email.trim().toLowerCase();

    // ===================================================
    // VALIDATION
    // ===================================================

    if (!trimmedEmail) {
      toast.error("Please enter your email.");
      return;
    }

    if (!password) {
      toast.error("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      // =================================================
      // 1. SUPABASE AUTH LOGIN
      // =================================================

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (authError) {
        console.error(
          "Supabase login error:",
          authError
        );

        toast.error(
          authError.message ||
            "Invalid email or password."
        );

        return;
      }

      const loggedInUser = authData.user;

      if (!loggedInUser) {
        toast.error(
          "Unable to verify your account."
        );

        return;
      }

      // =================================================
      // 2. GET EMAIL FROM AUTH USER
      // =================================================

      const authEmail = loggedInUser.email
        ?.trim()
        .toLowerCase();

      if (!authEmail) {
        await supabase.auth.signOut();

        toast.error(
          "Your account does not have a valid email address."
        );

        return;
      }

      console.log(
        "Authenticated user:",
        loggedInUser.id
      );

      console.log(
        "Authenticated email:",
        authEmail
      );

      console.log(
        "Checking role table:",
        currentRole.table
      );

      // =================================================
      // 3. CHECK ROLE TABLE
      // =================================================

      const {
        data: roleUser,
        error: roleError,
      } = await supabase
        .from(currentRole.table)
        .select("*")
        .eq("email", authEmail)
        .maybeSingle();

      if (roleError) {
        console.error(
          `${currentRole.title} role lookup error:`,
          roleError
        );

        await supabase.auth.signOut();

        toast.error(
          "Unable to verify your account role."
        );

        return;
      }

      console.log(
        "Role profile:",
        roleUser
      );

      // =================================================
      // 4. ROLE NOT FOUND
      // =================================================

      if (!roleUser) {
        await supabase.auth.signOut();

        if (role === "candidate") {
          toast.error(
            "This account is not registered as a candidate."
          );
        } else {
          toast.error(
            "This account is not registered as an HR account."
          );
        }

        return;
      }

      // =================================================
      // 5. ROLE VERIFIED
      // =================================================

      toast.success(
        `Welcome back, ${currentRole.title}!`
      );

      // =================================================
      // 6. NAVIGATE
      // =================================================

      navigate(dashboardPath, {
        replace: true,
      });
    } catch (error: unknown) {
      console.error(
        "Unexpected login error:",
        error
      );

      await supabase.auth.signOut();

      toast.error(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* =================================================
          EMAIL
      ================================================= */}

      <div>
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-slate-200 mb-2"
        >
          Email Address
        </label>

        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          placeholder="Enter your email"
          autoComplete="email"
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
        />
      </div>

      {/* =================================================
          PASSWORD
      ================================================= */}

      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-slate-200"
          >
            Password
          </label>

          <Link
            to={forgotPasswordPath}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 transition"
          >
            Forgot Password?
          </Link>
        </div>

        <div className="relative">
          <input
            id="login-password"
            type={
              showPassword
                ? "text"
                : "password"
            }
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={loading}
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 pr-12 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword(
                (previous) => !previous
              )
            }
            disabled={loading}
            aria-label={
              showPassword
                ? "Hide password"
                : "Show password"
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff size={19} />
            ) : (
              <Eye size={19} />
            )}
          </button>
        </div>
      </div>

      {/* =================================================
          LOGIN BUTTON
      ================================================= */}

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold py-3.5 px-4 transition shadow-lg shadow-blue-600/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
            />
            Signing in...
          </>
        ) : (
          <>
            <LogIn size={18} />
            Sign In
          </>
        )}
      </button>

      {/* =================================================
          SIGN UP
      ================================================= */}

      <p className="text-center text-sm text-slate-400">
        Don't have an account?{" "}

        <Link
          to={signupPath}
          className="font-semibold text-blue-400 hover:text-blue-300 transition"
        >
          Create Account
        </Link>
      </p>
    </form>
  );
}