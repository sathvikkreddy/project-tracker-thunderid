import { getDashboardData } from "@/lib/store";
import { Dashboard } from "@/components/dashboard";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ org?: string; project?: string }>;
}) {
  const params = await searchParams;
  try {
    const data = await getDashboardData(params.org, params.project);

    return <Dashboard data={data} />;
  } catch (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7fafc] px-6">
        <section className="max-w-xl rounded-lg border border-line bg-white p-6 shadow-panel">
          <p className="text-sm font-semibold uppercase tracking-normal text-coral">ThunderID access required</p>
          <h1 className="mt-2 text-2xl font-semibold text-ink">Project Tracker roles are missing</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error instanceof Error ? error.message : "This ThunderID token cannot access the demo workspace."}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Import the resources in <code>thunderid-config/project-tracker.yaml</code>, assign one of the
            Project Tracker roles to the signed-in user, then sign in again.
          </p>
          <Link
            className="mt-5 inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white"
            href="/"
          >
            Back home
          </Link>
        </section>
      </main>
    );
  }
}
