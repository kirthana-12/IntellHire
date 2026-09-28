import AuthLayout from "../../layouts/AuthLayout";
import SignupForm from "../../components/auth/SignupForm";

function HRSignup() {
  return (
    <AuthLayout
      title="Create HR Account"
      subtitle="Register your company to start hiring smarter."
    >
      <SignupForm />
    </AuthLayout>
  );
}

export default HRSignup;