import { useState } from "react";
import AuthLayout from "../../layouts/AuthLayout";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { resetPassword } from "../../services/authService";

function CandidateForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);

    const { error } = await resetPassword(
      email,
      "/candidate/reset-password"
    );

    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(
      "Reset link sent! Please check your email."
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
        {/* Email */}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          autoComplete="email"
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
        />

        {/* Send Reset Link */}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Sending..."
            : "Send Reset Link"}
        </button>

        {/* Login */}
        <p className="text-center text-slate-300">
          Remember your password?{" "}
          <Link
            to="/candidate/login"
            className="font-semibold text-blue-400 hover:text-blue-500"
          >
            Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default CandidateForgotPassword;