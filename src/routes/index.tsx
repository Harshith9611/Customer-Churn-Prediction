import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, BarChart3, Brain, ShieldCheck, Sparkles, TrendingDown } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChurnGuard AI — Predict Customer Churn Before It Happens" },
      { name: "description", content: "End-to-end AI churn prediction with retention recommendations, analytics dashboards, and CSV ingestion." },
      { property: "og:title", content: "ChurnGuard AI" },
      { property: "og:description", content: "Predict customer churn and unlock retention insights." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><ShieldCheck className="h-5 w-5" /></div>
            <span className="text-lg font-semibold">ChurnGuard <span className="text-primary">AI</span></span>
          </div>
          <nav className="flex items-center gap-2">
            <Link to="/auth" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
            <Link to="/auth" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Get started</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-6 pt-20 pb-24 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> AI-powered retention intelligence
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-bold tracking-tight md:text-6xl">
            Predict churn. <span className="text-primary">Keep customers.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            An end-to-end dashboard for identifying customers at risk and surfacing the right retention play — backed by machine learning.
          </p>
          <div className="mt-10 flex justify-center gap-3">
            <Link to="/auth" className="rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">Launch dashboard</Link>
            <a href="#features" className="rounded-md border border-border bg-card px-6 py-3 text-sm font-medium hover:bg-accent">Learn more</a>
          </div>
        </section>

        <section id="features" className="mx-auto grid max-w-7xl gap-4 px-6 pb-24 md:grid-cols-3">
          {[
            { icon: Brain, title: "AI risk scoring", body: "Score every customer with churn probability, risk level, and confidence." },
            { icon: TrendingDown, title: "Retention playbook", body: "Get tailored actions for high, medium, and low risk segments." },
            { icon: BarChart3, title: "Executive analytics", body: "Trend, segmentation, revenue impact — all in one place." },
            { icon: Activity, title: "CSV ingestion", body: "Upload customer datasets and validate them in seconds." },
            { icon: ShieldCheck, title: "Role-based access", body: "Admins and analysts with JWT-secured protected routes." },
            { icon: Sparkles, title: "Power BI ready", body: "Export datasets compatible with Power BI Desktop." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass-card rounded-xl p-6">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} ChurnGuard AI
      </footer>
    </div>
  );
}
