import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { ThemeToggle } from "@/components/theme-toggle";

export default function ResetPasswordPage() {
  return (
    <>
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
