import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { useMobileMenu } from "../../hooks/useMobileMenu";
import { navigation, type NavItem } from "../../config/navigation";
import { cn } from "../../lib/cn";
import { Button } from "../ui";

function pathMatches(item: NavItem, pathname: string): boolean {
  if (item.path && pathname === item.path) return true;
  return item.children?.some((c) => pathMatches(c, pathname)) ?? false;
}

const Sidebar = () => {
  const location = useLocation();
  const { isMobileMenuOpen, closeMobileMenu } = useMobileMenu();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    const next = new Set<string>();
    for (const item of navigation) {
      if (item.children && pathMatches(item, location.pathname)) {
        next.add(item.label);
      }
    }
    setExpanded((prev) => {
      const merged = new Set(prev);
      next.forEach((l) => merged.add(l));
      return merged;
    });
  }, [location.pathname]);

  const toggle = (label: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const renderItem = (item: NavItem, depth = 0) => {
    const Icon = item.icon;
    const active = item.path ? location.pathname === item.path : false;
    const hasChildren = Boolean(item.children?.length);
    const isOpen = expanded.has(item.label);
    const groupActive = hasChildren && pathMatches(item, location.pathname);

    if (hasChildren) {
      return (
        <div key={item.label} className="space-y-0.5">
          <button
            type="button"
            onClick={() => toggle(item.label)}
            className={cn(
              "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors",
              groupActive
                ? "text-fg bg-surface-2"
                : "text-muted hover:text-fg hover:bg-surface-2"
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="font-medium truncate">{item.label}</span>
            </span>
            <ChevronRight
              className={cn(
                "w-3.5 h-3.5 shrink-0 transition-transform",
                isOpen && "rotate-90"
              )}
            />
          </button>
          {isOpen && item.children && (
            <div className="ml-2 pl-2 border-l border-border space-y-0.5">
              {item.children.map((child) => renderItem(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item.path || item.label}
        to={item.disabled ? "#" : item.path || "#"}
        onClick={(e) => {
          if (item.disabled) e.preventDefault();
          else closeMobileMenu();
        }}
        className={cn(
          "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors",
          item.disabled && "opacity-40 cursor-not-allowed",
          !item.disabled && active && "bg-accent-soft text-accent font-semibold",
          !item.disabled &&
            !active &&
            "text-muted hover:text-fg hover:bg-surface-2",
          depth > 0 && "py-1.5"
        )}
        style={depth > 0 ? { paddingLeft: "0.625rem" } : undefined}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
          onClick={closeMobileMenu}
        />
      )}

      <aside
        className={cn(
          "fixed lg:sticky inset-y-0 left-0 z-50 w-56 bg-surface border-r border-border",
          "transform transition-transform duration-200 ease-out",
          "lg:translate-x-0 lg:top-0 lg:h-[calc(100vh-3rem)]",
          isMobileMenuOpen
            ? "translate-x-0 top-12 h-[calc(100vh-3rem)]"
            : "-translate-x-full"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="lg:hidden flex items-center justify-between px-3 py-2 border-b border-border">
            <span className="text-sm font-medium text-fg">Navigation</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeMobileMenu}
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <nav className="flex-1 overflow-y-auto p-2 space-y-1">
            {navigation.map((item) => renderItem(item))}
          </nav>

          <div className="p-3 border-t border-border">
            <p className="text-[11px] text-muted leading-relaxed">
              Manage remote Linux hosts over a live SSH session.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
