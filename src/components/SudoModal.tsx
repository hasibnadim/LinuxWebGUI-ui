import { useEffect, useRef, useState } from "react";
import { KeyRound, ShieldAlert, X } from "lucide-react";
import { Button } from "./ui";

interface SudoModalProps {
  open: boolean;
  title?: string;
  message?: string;
  onConfirm: (password: string, remember: boolean) => void;
  onCancel: () => void;
}

export function SudoModal({
  open,
  title = "Administrator access required",
  message = "This action needs elevated privileges. Enter the sudo password for the SSH user.",
  onConfirm,
  onCancel,
}: SudoModalProps) {
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPassword("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl">
        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-warning-soft text-warning flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-fg">{title}</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            className="p-1 rounded-md hover:bg-surface-2 text-muted"
            onClick={onCancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          className="p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!password) return;
            onConfirm(password, remember);
          }}
        >
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">
              Sudo password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-border bg-surface-2 text-fg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Enter sudo password"
                autoComplete="current-password"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-border"
            />
            Remember for this session
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!password}>
              Run with sudo
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
