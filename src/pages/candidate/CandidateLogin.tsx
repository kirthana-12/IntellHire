import AuthLayout from "../../layouts/AuthLayout";
import LoginForm from "../../components/auth/LoginForm";

function CandidateLogin() {
  return (
    <AuthLayout
      title="Candidate Login"
      subtitle="Sign in to apply for jobs and track your applications."
    >
      <LoginForm
        signupPath="/candidate/signup"
        forgotPasswordPath="/candidate/forgot-password"
        dashboardPath="/candidate/dashboard"
        role="candidate"
      />
    </AuthLayout>
  );
}

export default CandidateLogin;