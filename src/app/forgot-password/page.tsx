"use client";
import { useLanguage, T } from "@/i18n/LanguageProvider";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
export default function ForgotPasswordPage() {
  const { tr } = useLanguage();
  return (
    <AuthShell
      title={tr("Need help signing in?")}
      subtitle={tr(
        "Ask your programme administrator to reset your password. You do not need a verification code.",
      )}
    >
      <Link className="sr-auth-link" href="/login">
        <T text={"Back to sign in"} />
      </Link>
    </AuthShell>
  );
}
