import { Server } from "lucide-react";

const Footer = () => {
  return (
    <footer className="shrink-0 border-t border-border bg-surface">
      <div className="px-4 lg:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Server className="w-3.5 h-3.5 text-accent" />
          <span className="font-medium text-fg">LinuxWeb</span>
          <span className="hidden sm:inline">· Server control panel</span>
        </div>
        <p className="text-xs text-muted">
          © {new Date().getFullYear()} LinuxWeb GUI
        </p>
      </div>
    </footer>
  );
};

export default Footer;
