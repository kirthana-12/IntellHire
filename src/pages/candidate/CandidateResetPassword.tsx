import { ResetPasswordForm } from "../../components/auth/ResetPasswordForm";

export default function CandidateResetPassword() {
  return (
    <ResetPasswordForm
      loginPath="/candidate/login"
      forgotPasswordPath="/candidate/forgot-password"
      roleTitle="Candidate"
    />
  );
}