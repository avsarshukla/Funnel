import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

const roleLabel: Record<string, string> = {
  MASTER: "Master Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
};

const roleTone: Record<string, string> = {
  MASTER: "bg-rose-50 text-rose-700 ring-rose-200",
  TEACHER: "bg-amber-50 text-amber-700 ring-amber-200",
  STUDENT: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        {user.mustResetPw && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Password change required.</strong> You&apos;re using a
            temporary password. A reset flow will be enforced before exam
            access (Phase 2).
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Signed in as
              </p>
              <h1 className="mt-1 text-xl font-semibold text-slate-900">
                {user.fullName}
              </h1>
              <p className="text-sm text-slate-600">{user.email}</p>
            </div>
            <LogoutButton />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${roleTone[user.role]}`}
            >
              {roleLabel[user.role]}
            </span>
            <span className="text-xs text-slate-400">
              ID: {user.id.slice(0, 8)}…
            </span>
          </div>

          <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Authentication is live. Next modules (exam engine, question bank,
            proctoring, reports) will attach under this dashboard.
          </div>
        </div>
      </div>
    </main>
  );
}
