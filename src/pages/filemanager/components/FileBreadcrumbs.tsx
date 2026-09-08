import { useRef, useState, useEffect } from "react";

interface FileBreadcrumbsProps {
  path: string;
  onNavigate: (path: string) => void;
}

export function FileBreadcrumbs({ path, onNavigate }: FileBreadcrumbsProps) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(path);
  const inputRef = useRef<HTMLInputElement>(null);
  const parts = path.split("/").filter(Boolean);
  let current = "";

  useEffect(() => {
    setEditValue(path);
  }, [path]);

  const startEdit = () => {
    setEditValue(path);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const submitEdit = () => {
    setEditing(false);
    const next = editValue.trim() || "/";
    if (next !== path) onNavigate(next.startsWith("/") ? next : `/${next}`);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="w-full px-2 py-1 text-sm border border-accent rounded bg-surface focus:outline-none focus:ring-1 focus:ring-accent"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={submitEdit}
        onKeyDown={(e) => {
          if (e.key === "Enter") submitEdit();
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <nav
      className="flex items-center flex-wrap gap-0.5 text-sm select-none min-w-0"
      onDoubleClick={startEdit}
      title="Double-click to edit path"
    >
      <button
        type="button"
        className={`px-2 py-0.5 rounded ${
          path === "/"
            ? "bg-accent-soft text-accent font-semibold"
            : "hover:bg-surface-2 text-fg"
        }`}
        onClick={() => onNavigate("/")}
      >
        /
      </button>
      {parts.map((part, idx) => {
        current += `/${part}`;
        const target = current;
        const isLast = idx === parts.length - 1;
        return (
          <span key={target} className="flex items-center min-w-0">
            <span className="text-gray-300 mx-0.5">/</span>
            <button
              type="button"
              className={`px-2 py-0.5 rounded truncate max-w-[10rem] ${
                isLast
                  ? "bg-accent-soft text-accent font-semibold"
                  : "hover:bg-surface-2 text-fg"
              }`}
              onClick={() => onNavigate(target)}
              disabled={isLast}
            >
              {part}
            </button>
          </span>
        );
      })}
    </nav>
  );
}
