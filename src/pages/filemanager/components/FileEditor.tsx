import { useEffect, useState } from "react";
import { Save, X, Loader2 } from "lucide-react";
import type { ActionResponse } from "../../../hooks/useSocketAction";

type FsRunner = <T = unknown>(
  event: string,
  params?: Record<string, unknown>
) => Promise<ActionResponse<T>>;

interface FileEditorProps {
  path: string;
  runFs: FsRunner;
  onClose: () => void;
  onSaved?: () => void;
}

export function FileEditor({ path, runFs, onClose, onSaved }: FileEditorProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      setDirty(false);
      const res = await runFs<{ content: string }>("fs:action:read", { path });
      if (cancelled) return;
      setLoading(false);
      if (res.success) setContent(res.data?.content ?? "");
      else setError(res.error || "Failed to read file");
    })();
    return () => {
      cancelled = true;
    };
  }, [path, runFs]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    const res = await runFs("fs:action:write", { path, content });
    setSaving(false);
    if (res.success) {
      setDirty(false);
      onSaved?.();
    } else {
      setError(res.error || "Failed to save file");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-surface border border-border rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-fg truncate">{path}</h2>
            {dirty && (
              <span className="text-xs text-warning">Unsaved changes</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading || !dirty}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-accent-fg bg-accent rounded-md hover:opacity-90 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-surface-2 text-muted"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-3 text-sm text-danger bg-danger-soft rounded px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex-1 min-h-0 p-4">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-muted gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading…
            </div>
          ) : (
            <textarea
              className="w-full h-[60vh] font-mono text-sm border border-border rounded-md p-3 bg-surface-2 text-fg focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setDirty(true);
              }}
              spellCheck={false}
            />
          )}
        </div>
      </div>
    </div>
  );
}
