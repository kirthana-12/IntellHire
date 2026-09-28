import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link } from "react-router-dom";

function CandidateSignupForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <form className="space-y-4">

      <input
        type="text"
        placeholder="Full Name"
        className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
      />

      <input
        type="email"
        placeholder="Email Address"
        className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
      />

      <input
        type="tel"
        placeholder="Phone Number"
        className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
      />

      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 pr-12 text-white outline-none focus:border-blue-500"
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>

      <div className="relative">
        <input
          type={showConfirmPassword ? "text" : "password"}
          placeholder="Confirm Password"
          className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 pr-12 text-white outline-none focus:border-blue-500"
        />

        <button
          type="button"
          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
        >
          {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" />
        I agree to the Terms & Conditions
      </label>

      <button
        type="submit"
        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700"
      >
        Create Candidate Account
      </button>

      <p className="text-center text-slate-300">
        Already have an account?{" "}
        <Link
          to="/candidate/login"
          className="font-semibold text-blue-400 hover:text-blue-500"
        >
          Login
        </Link>
      </p>

    </form>
  );
}

export default CandidateSignupForm;

