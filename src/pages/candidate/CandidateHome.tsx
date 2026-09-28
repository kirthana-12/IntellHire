import { Link } from "react-router-dom";
import "./CandidateHome.css";

const CandidateHome = () => {
  return (
    <div className="candidate-home">

      {/* =========================================
          YOUR ACTUAL HOMEPAGE IMAGE
      ========================================= */}

      <img
        src="/images/final-front-page.png"
        alt="IntellHire Candidate Home"
        className="candidate-home-image"
      />

      {/* =========================================
          CLICKABLE LOGIN BUTTON
          This sits directly over the Login
          button already present in the image.
      ========================================= */}

      <Link
        to="/candidate/login"
        className="candidate-login-overlay"
        aria-label="Candidate Login"
      >
        <span className="sr-only">
          Candidate Login
        </span>
      </Link>

      {/* =========================================
          CLICKABLE SIGN UP BUTTON
          This sits directly over the Sign Up
          button already present in the image.
      ========================================= */}

      <Link
        to="/candidate/signup"
        className="candidate-signup-overlay"
        aria-label="Candidate Sign Up"
      >
        <span className="sr-only">
          Candidate Sign Up
        </span>
      </Link>

    </div>
  );
};

export default CandidateHome;