import { createFileRoute, Outlet, useNavigate, Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard, Users, Upload, Brain, LogOut, ShieldCheck, BarChart3, HeartHandshake, Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthedLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/analytics", label: "Analytics Center", icon: BarChart3 },
  { to: "/retention", label: "Success Hub", icon: HeartHandshake },
  { to: "/ml-center", label: "MLOps Center", icon: Cpu },
  { to: "/upload", label: "Upload CSV", icon: Upload },
  { to: "/predict", label: "Predict", icon: Brain },
] as const;

import { ErrorBoundary } from "@/components/shared/ErrorBoundary";

function AuthedLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: s => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading…</div>;
  }

  async function signOut() {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="grid min-h-screen grid-cols-[260px_1fr] bg-background text-foreground">
      <aside className="flex flex-col border-r border-border bg-sidebar text-sidebar-foreground">
        <Link to="/dashboard" className="flex items-center gap-2 px-6 py-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <div className="text-sm font-semibold">ChurnGuard <span className="text-primary">AI</span></div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Retention OS</div>
          </div>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || pathname.startsWith(to + "/");
            return (
              <Link key={to} to={to} className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${active ? "bg-primary text-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent"}`}>
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <div className="mb-3 truncate text-xs text-muted-foreground">{user.email}</div>
          <Button onClick={signOut} variant="outline" size="sm" className="w-full"><LogOut className="mr-2 h-4 w-4" /> Sign out</Button>
        </div>
      </aside>
      <main className="overflow-auto">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}

