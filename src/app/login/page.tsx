import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";
import { GraduationCap } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  // Server-side "already signed in" check — replaces the old middleware
  // redirect that caused loops on revoked sessions.
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="min-h-screen flex">
      <aside className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6" />
          <span className="font-semibold tracking-tight">Platform Funnel</span>
        </div>

        <div className="max-w-md">
          <h1 className="text-4xl font-bold leading-tight">
            Proctored exams that scale.
          </h1>
          <p className="mt-4 text-slate-300 text-lg">
            One login for masters, teachers, and candidates. Built for hundreds
            of concurrent tests without server-side AI.
          </p>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} Platform Funnel. All rights reserved.
        </p>
      </aside>

      <section className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <LoginForm />
      </section>
    </main>
  );
}
