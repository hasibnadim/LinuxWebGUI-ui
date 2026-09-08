import { Link } from "react-router-dom";
import {
  ArrowRight,
  FolderOpen,
  Network,
  Server,
  Shield,
  Terminal,
  Activity,
} from "lucide-react";
import { ThemeToggle } from "../components/ui";

const features = [
  {
    icon: Shield,
    title: "Secure SSH sessions",
    description:
      "Connect with password or private key and keep a live session for every action.",
  },
  {
    icon: Activity,
    title: "System monitoring",
    description:
      "Inspect CPU, memory, and disk with clear, operational views.",
  },
  {
    icon: FolderOpen,
    title: "Remote file manager",
    description:
      "Browse, edit, upload, and archive files without leaving the browser.",
  },
  {
    icon: Network,
    title: "Network & apps",
    description:
      "Review listening ports, TLS certificates, Nginx sites, and databases.",
  },
  {
    icon: Terminal,
    title: "Operator-first UI",
    description:
      "Dense, professional controls designed for day-to-day server work.",
  },
  {
    icon: Server,
    title: "Light & dark modes",
    description:
      "A cohesive theme that stays readable in any environment.",
  },
];

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-canvas text-fg">
      <nav className="border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent text-accent-fg flex items-center justify-center">
              <Server className="w-4 h-4" />
            </div>
            <span className="font-semibold tracking-tight">LinuxWeb</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/connect"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-accent text-accent-fg text-sm font-medium hover:opacity-90"
            >
              Connect
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -right-16 w-[28rem] h-[28rem] rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[22rem] h-[22rem] rounded-full bg-accent/5 blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 lg:pt-28 lg:pb-24">
          <p className="text-sm font-medium text-accent mb-4">
            Linux server control panel
          </p>
          <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-fg leading-[1.08]">
            Operate your Linux hosts from a clear, modern web console.
          </h1>
          <p className="mt-5 max-w-2xl text-base sm:text-lg text-muted leading-relaxed">
            Connect over SSH, then manage files, services, certificates, and
            system resources without juggling terminals.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/connect"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-accent text-accent-fg font-medium hover:opacity-90"
            >
              Start managing
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center h-11 px-5 rounded-lg border border-border bg-surface text-fg font-medium hover:bg-surface-2"
            >
              Explore features
            </a>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-border bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Built for real server work
            </h2>
            <p className="mt-2 text-muted">
              One session, consistent tools, and a theme that works day or night.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-border bg-canvas/60 p-5"
                >
                  <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-fg">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-canvas">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Server className="w-4 h-4 text-accent" />
            <span className="font-medium text-fg">LinuxWeb</span>
          </div>
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} LinuxWeb GUI
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
