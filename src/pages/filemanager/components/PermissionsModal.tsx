import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "../../../components/ui";

interface PermissionsModalProps {
  open: boolean;
  path: string;
  initialMode?: string;
  initialOwner?: string;
  onClose: () => void;
  onSaveChmod: (mode: string, recursive: boolean) => void;
  onSaveChown: (owner: string, recursive: boolean) => void;
}

const PRESETS = ["644", "755", "600", "700", "664", "775", "777"];

export function PermissionsModal({
  open,
  path,
  initialMode = "644",
  initialOwner = "",
  onClose,
  onSaveChmod,
  onSaveChown,
}: PermissionsModalProps) {
  const [mode, setMode] = useState(initialMode);
  const [owner, setOwner] = useState(initialOwner);
  const [recursive, setRecursive] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode.replace(/\D/g, "").slice(-3) || "644");
      setOwner(initialOwner);
      setRecursive(false);
    }
  }, [open, initialMode, initialOwner]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-fg">Permissions & ownership</h2>
            <p className="text-xs text-muted font-mono truncate max-w-[20rem]">{path}</p>
          </div>
          <button
            type="button"
            className="p-1 rounded-md hover:bg-surface-2 text-muted"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">
              Mode (octal)
            </label>
            <input
              value={mode}
              onChange={(e) => setMode(e.target.value.replace(/[^\d]/g, "").slice(0, 4))}
              className="w-full h-9 px-3 rounded-lg border border-border bg-surface-2 text-fg text-sm font-mono"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMode(p)}
                  className="px-2 py-0.5 text-xs rounded-md border border-border hover:bg-surface-2 font-mono"
                >
                  {p}
                </button>
              ))}
            </div>
            <Button
              className="mt-2 w-full"
              size="sm"
              onClick={() => onSaveChmod(mode, recursive)}
              disabled={!/^[0-7]{3,4}$/.test(mode)}
            >
              Apply chmod
            </Button>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">
              Owner (user or user:group)
            </label>
            <input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="root:root"
              className="w-full h-9 px-3 rounded-lg border border-border bg-surface-2 text-fg text-sm font-mono"
            />
            <Button
              className="mt-2 w-full"
              size="sm"
              variant="secondary"
              onClick={() => onSaveChown(owner, recursive)}
              disabled={!owner.trim()}
            >
              Apply chown
            </Button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={recursive}
              onChange={(e) => setRecursive(e.target.checked)}
              className="rounded border-border"
            />
            Apply recursively to directory contents
          </label>
        </div>
      </div>
    </div>
  );
}
