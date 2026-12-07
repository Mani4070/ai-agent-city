import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign In — Creator City",
  description: "Sign in to your Creator City account.",
};

export default function SignInPage() {
  return <AuthForm mode="sign-in" />;
}
