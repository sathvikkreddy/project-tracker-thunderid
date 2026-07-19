import { HomeAuthActions } from "@/components/home-auth-actions";
import { Bot, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f7fafc]">
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-10">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-sm font-medium text-fern shadow-panel">
              <ShieldCheck size={16} />
              ThunderID IAM demo
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold tracking-normal text-ink sm:text-6xl">
              Project Tracker
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              A compact Jira-style workspace for explaining how ThunderID protects organizations,
              projects, permissions, and AI agents that act on behalf of users.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <HomeAuthActions />
              <Link
                className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-panel"
                href="https://thunderid.dev/docs/next/guides/getting-started/connect-your-application/nextjs/"
              >
                <Sparkles size={17} />
                ThunderID docs
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-white p-5 shadow-panel">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">AI workflow authorization</p>
                <h2 className="mt-1 text-xl font-semibold text-ink">Assistant tool call</h2>
              </div>
              <Bot className="text-fern" size={26} />
            </div>
            <div className="mt-5 space-y-4">
              {[
                ["Human principal", "Milo Manager"],
                ["Agent identity", "PROJECT-TRACKER-ASSISTANT"],
                ["Requested action", "Create issue from chat"],
                ["Required scopes", "ai-issue:create + issue:create"],
                ["Decision", "Allowed, with audit event"]
              ].map(([label, value]) => (
                <div className="grid grid-cols-[150px_1fr] gap-3 text-sm" key={label}>
                  <span className="font-medium text-slate-500">{label}</span>
                  <span className="font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
