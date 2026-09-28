import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../layouts/AuthLayout";
import { supabase } from "../../lib/supabase";
import { updatePassword } from "../../services/authService";
import { toast } from "react-hot-toast";

function ResetPassword() {
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkRecoverySession = async () => {
      try {
        // First check the current Supabase session
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("Session error:", error);
        }

        if (data.session) {
          if (mounted) {
            setCheckingSession(false);
          }

          return;
        }

        // Listen for the password recovery session
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (!mounted) return;

            if (
              event === "PASSWORD_RECOVERY" &&
              session
            ) {
              setCheckingSession(false);
            }
          }
        );

        // Give Supabase a short time to process the
        // recovery URL
        setTimeout(async () => {
          if (!mounted) return;

          const { data: latestData } =
            await supabase.auth.getSession();

          if (latestData.session) {
            setCheckingSession(false);
          } else {
            setCheckingSession(false);

            toast.error(
              "This reset link is invalid or has expired."
            );

            navigate("/hr/forgot-password", {
              replace: true,
            });
          }

          subscription.unsubscribe();
        }, 1500);
      } catch (error) {
        console.error(
          "Recovery session error:",
          error
        );

        if (mounted) {
          setCheckingSession(false);

          toast.error(
            "Unable to verify the reset link."
          );

          navigate("/hr/forgot-password", {
            replace: true,
          });
        }
      }
    };

    checkRecoverySession();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!password || !confirmPassword) {
      toast.error(
        "Please fill in both password fields."
      );
      return;
    }

    if (password.length < 6) {
      toast.error(
        "Password must be at least 6 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { error } = await updatePassword(password);

    setLoading(false);

    if (error) {
      console.error(
        "Password update error:",
        error
      );

      toast.error(error.message);
      return;
    }

    toast.success(
      "Password updated successfully!"
    );

    // Sign out after successfully changing password
    await supabase.auth.signOut();

    // Send user back to HR login
    navigate("/hr/login", {
      replace: true,
    });
  };

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#020617",
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontSize: "18px",
        }}
      >
        Checking reset link...
      </div>
    );
  }

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Create a new password for your HR account."
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <input
          type="password"
          placeholder="New Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <input
          type="password"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) =>
            setConfirmPassword(e.target.value)
          }
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Updating..."
            : "Update Password"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default ResetPassword;