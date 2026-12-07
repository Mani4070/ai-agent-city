import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign Up — Creator City",
  description: "Create a new Creator City account.",
};

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
