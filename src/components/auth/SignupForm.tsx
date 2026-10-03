import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";

function SignupForm() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);

  const [fullName, setFullName] = useState<string>("");
  const [companyName, setCompanyName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] =
    useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);

  const handleSignup = async (
    e: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedCompany = companyName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    // =====================================================
    // REQUIRED FIELD VALIDATION
    // =====================================================

    if (
      !trimmedName ||
      !trimmedCompany ||
      !trimmedEmail ||
      !trimmedPhone ||
      !password ||
      !confirmPassword
    ) {
      toast.error("Please fill all fields.");
      return;
    }

    // =====================================================
    // FULL NAME VALIDATION
    // =====================================================

    const nameRegex = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;

    if (!nameRegex.test(trimmedName)) {
      toast.error(
        "Full Name can contain letters and spaces only."
      );
      return;
    }

    if (trimmedName.length < 2) {
      toast.error(
        "Full Name must be at least 2 characters."
      );
      return;
    }

    // =====================================================
    // COMPANY NAME VALIDATION
    // =====================================================

    const companyRegex =
      /^[A-Za-z0-9]+(?:[\s&.,'-][A-Za-z0-9]+)*$/;

    if (!companyRegex.test(trimmedCompany)) {
      toast.error(
        "Company Name contains invalid characters."
      );
      return;
    }

    if (trimmedCompany.length < 2) {
      toast.error(
        "Company Name must be at least 2 characters."
      );
      return;
    }

    // =====================================================
    // EMAIL VALIDATION
    // =====================================================

    const emailRegex =
      /^[A-Za-z][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

    if (!emailRegex.test(trimmedEmail)) {
      toast.error(
        "Please enter a valid email address starting with a letter."
      );
      return;
    }

    // =====================================================
    // PHONE VALIDATION
    // =====================================================

    const phoneRegex = /^[0-9]{10}$/;

    if (!phoneRegex.test(trimmedPhone)) {
      toast.error(
        "Phone number must contain exactly 10 digits."
      );
      return;
    }

    // =====================================================
    // PASSWORD VALIDATION
    // =====================================================

    if (password.length < 8) {
      toast.error(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (!/[A-Z]/.test(password)) {
      toast.error(
        "Password must contain at least one uppercase letter."
      );
      return;
    }

    if (!/[a-z]/.test(password)) {
      toast.error(
        "Password must contain at least one lowercase letter."
      );
      return;
    }

    if (!/[0-9]/.test(password)) {
      toast.error(
        "Password must contain at least one number."
      );
      return;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      toast.error(
        "Password must contain at least one special character."
      );
      return;
    }

    // =====================================================
    // CONFIRM PASSWORD
    // =====================================================

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // ===================================================
      // 1. CHECK WHETHER HR ALREADY EXISTS
      // ===================================================

      const {
        data: existingHR,
        error: existingHRError,
      } = await supabase
        .from("hr_admin")
        .select("admin_id")
        .eq("email", trimmedEmail)
        .maybeSingle();

      if (existingHRError) {
        console.error(
          "Existing HR check error:",
          existingHRError
        );

        toast.error(
          "Unable to check existing HR account."
        );

        return;
      }

      if (existingHR) {
        toast.error(
          "An HR account with this email already exists."
        );

        return;
      }

      // ===================================================
      // 2. CREATE SUPABASE AUTH ACCOUNT
      // ===================================================
      // The database trigger will automatically create
      // the matching hr_admin record.
      // ===================================================

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            role: "hr",
            name: trimmedName,
            company_name: trimmedCompany,
            phone: trimmedPhone,
          },
        },
      });

      if (authError) {
        console.error(
          "Supabase Auth signup error:",
          authError
        );

        toast.error(
          authError.message ||
            "Unable to create HR account."
        );

        return;
      }

      if (!authData.user) {
        toast.error(
          "HR account could not be created."
        );

        return;
      }

      // ===================================================
      // 3. VERIFY HR PROFILE WAS CREATED
      // ===================================================

      const {
        data: createdHR,
        error: createdHRError,
      } = await supabase
        .from("hr_admin")
        .select(
          "admin_id, name, email, phone, company_name"
        )
        .eq("email", trimmedEmail)
        .maybeSingle();

      if (createdHRError) {
        console.error(
          "HR profile verification error:",
          createdHRError
        );

        toast.error(
          "Authentication account was created, but the HR profile could not be verified."
        );

        return;
      }

      if (!createdHR) {
        console.error(
          "HR profile was not created for:",
          trimmedEmail
        );

        toast.error(
          "Authentication account was created, but the HR profile was not created."
        );

        return;
      }

      console.log(
        "HR profile created successfully:",
        createdHR
      );

      // ===================================================
      // 4. SIGN OUT AFTER SIGNUP
      // ===================================================

      await supabase.auth.signOut();

      // ===================================================
      // 5. SUCCESS
      // ===================================================

      toast.success(
        "HR account created successfully!"
      );

      navigate("/hr/login", {
        replace: true,
      });
    } catch (error: unknown) {
      console.error(
        "Unexpected HR signup error:",
        error
      );

      toast.error(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSignup}>
      {/* =================================================
          FULL NAME
      ================================================= */}

      <input
        type="text"
        placeholder="Full Name"
        value={fullName}
        onChange={(e) =>
          setFullName(e.target.value)
        }
        style={inputStyle}
        autoComplete="name"
        disabled={loading}
      />

      {/* =================================================
          COMPANY NAME
      ================================================= */}

      <input
        type="text"
        placeholder="Company Name"
        value={companyName}
        onChange={(e) =>
          setCompanyName(e.target.value)
        }
        style={inputStyle}
        autoComplete="organization"
        disabled={loading}
      />

      {/* =================================================
          EMAIL
      ================================================= */}

      <input
        type="email"
        placeholder="Company Email"
        value={email}
        onChange={(e) =>
          setEmail(e.target.value)
        }
        style={inputStyle}
        autoComplete="email"
        disabled={loading}
      />

      {/* =================================================
          PHONE
      ================================================= */}

      <input
        type="tel"
        placeholder="Phone Number"
        value={phone}
        onChange={(e) => {
          const value = e.target.value;

          if (/^\d*$/.test(value) && value.length <= 10) {
            setPhone(value);
          }
        }}
        style={inputStyle}
        inputMode="numeric"
        maxLength={10}
        autoComplete="tel"
        disabled={loading}
      />

      {/* =================================================
          PASSWORD
      ================================================= */}

      <div style={passwordContainer}>
        <input
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          style={inputStyle}
          autoComplete="new-password"
          disabled={loading}
        />

        <button
          type="button"
          onClick={() =>
            setShowPassword(
              (previous) => !previous
            )
          }
          style={eyeButton}
          aria-label={
            showPassword
              ? "Hide password"
              : "Show password"
          }
          disabled={loading}
        >
          {showPassword ? (
            <EyeOff size={20} />
          ) : (
            <Eye size={20} />
          )}
        </button>
      </div>

      {/* =================================================
          CONFIRM PASSWORD
      ================================================= */}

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
          disabled={loading}
        />

        <button
          type="button"
          onClick={() =>
            setShowConfirmPassword(
              (previous) => !previous
            )
          }
          style={eyeButton}
          aria-label={
            showConfirmPassword
              ? "Hide confirm password"
              : "Show confirm password"
          }
          disabled={loading}
        >
          {showConfirmPassword ? (
            <EyeOff size={20} />
          ) : (
            <Eye size={20} />
          )}
        </button>
      </div>

      {/* =================================================
          TERMS & CONDITIONS
      ================================================= */}

      <label
        style={{
          color: "white",
          display: "block",
          marginBottom: "20px",
        }}
      >
        <input
          type="checkbox"
          required
          disabled={loading}
        />{" "}
        I agree to the Terms & Conditions
      </label>

      {/* =================================================
          CREATE ACCOUNT
      ================================================= */}

      <button
        type="submit"
        style={{
          ...buttonStyle,
          opacity: loading ? 0.6 : 1,
          cursor: loading
            ? "not-allowed"
            : "pointer",
        }}
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
              style={{
                display: "inline",
                marginRight: "8px",
                verticalAlign: "middle",
              }}
            />
            Creating Account...
          </>
        ) : (
          "Create Account"
        )}
      </button>

      {/* =================================================
          LOGIN
      ================================================= */}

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

/* =====================================================
   INPUT STYLE
===================================================== */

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

/* =====================================================
   PASSWORD CONTAINER
===================================================== */

const passwordContainer = {
  position: "relative" as const,
};

/* =====================================================
   EYE BUTTON
===================================================== */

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

/* =====================================================
   BUTTON
===================================================== */

const buttonStyle = {
  width: "100%",
  padding: "14px",
  borderRadius: "10px",
  border: "none",
  background: "#2563eb",
  color: "white",
  fontSize: "16px",
};

export default SignupForm;