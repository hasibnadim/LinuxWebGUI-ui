import { useEffect, useState } from "react";
import { FolderOpen, Loader2, Search, X } from "lucide-react";
import { Button } from "../../../components/ui";

export interface SearchHit {
  path: string;
  name: string;
  isDir?: boolean;
}

interface SearchModalProps {
  open: boolean;
  root: string;
  loading: boolean;
  error?: string;
  results: SearchHit[];
  onSearch: (query: string, type: "all" | "file" | "dir") => void;
  onOpen: (path: string) => void;
  onClose: () => void;
}

export function SearchModal({
  open,
  root,
  loading,
  error,
  results,
  onSearch,
  onOpen,
  onClose,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | "file" | "dir">("all");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl bg-surface border border-border rounded-xl shadow-xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-fg">Find files</h2>
            <p className="text-xs text-muted font-mono">in {root}</p>
          </div>
          <button
            type="button"
            className="p-1 rounded-md hover:bg-surface-2 text-muted"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          className="p-3 border-b border-border flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) onSearch(query.trim(), type);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name contains…"
            className="flex-1 min-w-[12rem] h-9 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg"
            autoFocus
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className="h-9 rounded-lg border border-border bg-surface-2 text-sm px-2"
          >
            <option value="all">All</option>
            <option value="file">Files</option>
            <option value="dir">Folders</option>
          </select>
          <Button type="submit" size="sm" disabled={loading || !query.trim()}>
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            Search
          </Button>
        </form>

        <div className="flex-1 overflow-y-auto min-h-0">
          {error && (
            <div className="m-3 text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          {!loading && !results.length && !error && (
            <p className="p-6 text-sm text-muted text-center">
              Search up to 6 levels deep (timeout 20s).
            </p>
          )}
          <ul className="divide-y divide-border">
            {results.map((r) => (
              <li key={r.path}>
                <button
                  type="button"
                  className="w-full text-left px-4 py-2.5 hover:bg-surface-2 flex items-center gap-2"
                  onClick={() => onOpen(r.path)}
                >
                  <FolderOpen className="w-4 h-4 text-accent shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-sm text-fg truncate">{r.name}</span>
                    <span className="block text-[11px] font-mono text-muted truncate">
                      {r.path}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
