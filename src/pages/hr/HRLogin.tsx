import AuthLayout from "../../layouts/AuthLayout";
import LoginForm from "../../components/auth/LoginForm";

function HRLogin() {
  return (
    <AuthLayout
      title="HR Login"
      subtitle="Sign in to manage recruitment."
    >
      <LoginForm
        signupPath="/hr/signup"
        forgotPasswordPath="/hr/forgot-password"
        dashboardPath="/hr/dashboard"
        role="hr"
      />
    </AuthLayout>
  );
}

export default HRLogin;