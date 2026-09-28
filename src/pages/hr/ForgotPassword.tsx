import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../../layouts/AuthLayout";
import { resetPassword } from "../../services/authService";
import { toast } from "react-hot-toast";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    setLoading(true);

    const { error } = await resetPassword(
      email,
      "/hr/reset-password"
    );

    setLoading(false);

    if (error) {
      console.error("Password reset error:", error);
      toast.error(error.message);
      return;
    }

    toast.success(
      "Password reset link sent! Check your email."
    );
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your registered email to receive a reset link."
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <input
          type="email"
          placeholder="Company Email"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Sending..."
            : "Send Reset Link"}
        </button>

        <p className="text-center text-slate-300">
          Remember your password?{" "}
          <Link
            to="/hr/login"
            className="font-semibold text-blue-400 hover:text-blue-500"
          >
            Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ForgotPassword;