import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { signUp } from "../../services/authService";

function SignupForm() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    /* =========================
       REQUIRED FIELD VALIDATION
    ========================= */

    if (
      !fullName.trim() ||
      !companyName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password ||
      !confirmPassword
    ) {
      toast.error("Please fill all fields");
      return;
    }

    /* =========================
       FULL NAME VALIDATION
       Letters and spaces only
    ========================= */

    const nameRegex = /^[A-Za-z\s]+$/;

    if (!nameRegex.test(fullName.trim())) {
      toast.error("Full Name can contain letters and spaces only");
      return;
    }

    if (fullName.trim().length < 2) {
      toast.error("Full Name must be at least 2 characters");
      return;
    }

    /* =========================
       COMPANY NAME VALIDATION
       Letters and spaces only
    ========================= */

    const companyRegex = /^[A-Za-z\s]+$/;

    if (!companyRegex.test(companyName.trim())) {
      toast.error(
        "Company Name can contain letters and spaces only"
      );
      return;
    }

    if (companyName.trim().length < 2) {
      toast.error("Company Name must be at least 2 characters");
      return;
    }

    /* =========================
       EMAIL VALIDATION

       Must:
       - Start with a letter
       - Allow letters/numbers after first character
       - Have @
       - Have a valid domain
       - Have a valid extension
    ========================= */

    const emailRegex =
      /^[A-Za-z][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

    if (!emailRegex.test(email.trim())) {
      toast.error(
        "Email must start with a letter and be a valid email address"
      );
      return;
    }

    /* =========================
       PHONE VALIDATION
       Exactly 10 digits
    ========================= */

    const phoneRegex = /^[0-9]{10}$/;

    if (!phoneRegex.test(phone.trim())) {
      toast.error(
        "Phone number must contain exactly 10 digits"
      );
      return;
    }

    /* =========================
       PASSWORD VALIDATION
    ========================= */

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    /* =========================
       SIGN UP WITH SUPABASE
    ========================= */

    const { error } = await signUp(
      email.trim(),
      password
    );

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Account created successfully!");

    navigate("/hr/login");
  };

  return (
    <form onSubmit={handleSignup}>

      {/* =========================
          FULL NAME
      ========================= */}

      <input
        type="text"
        placeholder="Full Name"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        style={inputStyle}
        autoComplete="name"
      />

      {/* =========================
          COMPANY NAME
      ========================= */}

      <input
        type="text"
        placeholder="Company Name"
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
        style={inputStyle}
        autoComplete="organization"
      />

      {/* =========================
          EMAIL
      ========================= */}

      <input
        type="email"
        placeholder="Company Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={inputStyle}
        autoComplete="email"
      />

      {/* =========================
          PHONE
      ========================= */}

      <input
        type="tel"
        placeholder="Phone Number"
        value={phone}
        onChange={(e) => {
          const value = e.target.value;

          // Allow only digits
          if (/^\d*$/.test(value) && value.length <= 10) {
            setPhone(value);
          }
        }}
        style={inputStyle}
        inputMode="numeric"
        maxLength={10}
        autoComplete="tel"
      />

      {/* =========================
          PASSWORD
      ========================= */}

      <div style={passwordContainer}>
        <input
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
          autoComplete="new-password"
        />

        <button
          type="button"
          onClick={() =>
            setShowPassword(!showPassword)
          }
          style={eyeButton}
          aria-label={
            showPassword
              ? "Hide password"
              : "Show password"
          }
        >
          {showPassword ? (
            <EyeOff size={20} />
          ) : (
            <Eye size={20} />
          )}
        </button>
      </div>

      {/* =========================
          CONFIRM PASSWORD
      ========================= */}

      <div style={passwordContainer}>
        <input
          type={
            showConfirmPassword
              ? "text"
              : "password"
          }
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) =>
            setConfirmPassword(e.target.value)
          }
          style={inputStyle}
          autoComplete="new-password"
        />

        <button
          type="button"
          onClick={() =>
            setShowConfirmPassword(
              !showConfirmPassword
            )
          }
          style={eyeButton}
          aria-label={
            showConfirmPassword
              ? "Hide confirm password"
              : "Show confirm password"
          }
        >
          {showConfirmPassword ? (
            <EyeOff size={20} />
          ) : (
            <Eye size={20} />
          )}
        </button>
      </div>

      {/* =========================
          TERMS & CONDITIONS
      ========================= */}

      <label
        style={{
          color: "white",
          display: "block",
          marginBottom: "20px",
        }}
      >
        <input type="checkbox" required /> I agree to
        the Terms & Conditions
      </label>

      {/* =========================
          CREATE ACCOUNT
      ========================= */}

      <button
        type="submit"
        style={buttonStyle}
      >
        Create Account
      </button>

      {/* =========================
          LOGIN
      ========================= */}

      <p
        style={{
          textAlign: "center",
          marginTop: "20px",
          color: "#cbd5e1",
        }}
      >
        Already have an account?{" "}

        <Link
          to="/hr/login"
          style={{
            color: "#60a5fa",
            textDecoration: "none",
          }}
        >
          Login
        </Link>
      </p>
    </form>
  );
}

/* =========================
   INPUT STYLE
========================= */

const inputStyle = {
  width: "100%",
  padding: "14px",
  marginBottom: "18px",
  borderRadius: "10px",
  border: "1px solid #475569",
  background: "#0f172a",
  color: "white",
  fontSize: "15px",
  boxSizing: "border-box" as const,
};

/* =========================
   PASSWORD CONTAINER
========================= */

const passwordContainer = {
  position: "relative" as const,
};

/* =========================
   EYE BUTTON
========================= */

const eyeButton = {
  position: "absolute" as const,
  right: "15px",
  top: "40%",
  transform: "translateY(-50%)",
  background: "none",
  border: "none",
  color: "#94a3b8",
  cursor: "pointer",
};

/* =========================
   BUTTON
========================= */

const buttonStyle = {
  width: "100%",
  padding: "14px",
  borderRadius: "10px",
  border: "none",
  background: "#2563eb",
  color: "white",
  fontSize: "16px",
  cursor: "pointer",
};

export default SignupForm;