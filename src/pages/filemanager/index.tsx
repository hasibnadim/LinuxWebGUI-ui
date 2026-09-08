import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Home,
  ArrowLeft,
  ArrowUp,
  RefreshCw,
  Eye,
  EyeOff,
  Plus,
  FileText,
  Folder,
  FolderOpen,
  Download,
  Trash2,
  Pencil,
  Archive,
  PackageOpen,
  Copy,
  Scissors,
  ClipboardPaste,
  Loader2,
  AlertCircle,
  File as FileIcon,
  Search,
  Info,
  Lock,
  Link2,
  Star,
  ArrowDownAZ,
  ArrowUpAZ,
  HardDrive,
  TerminalSquare,
} from "lucide-react";
import {
  useSocketAction,
} from "../../hooks/useSocketAction";
import { useElevatedAction } from "../../hooks/useElevatedAction";
import { useTerminal } from "../../contexts/TerminalContext";
import { FileBreadcrumbs } from "./components/FileBreadcrumbs";
import { FileUpload } from "./components/FileUpload";
import { FileEditor } from "./components/FileEditor";
import { SudoModal } from "../../components/SudoModal";
import {
  PropertiesModal,
  type FileStat,
} from "./components/PropertiesModal";
import { PermissionsModal } from "./components/PermissionsModal";
import { SearchModal, type SearchHit } from "./components/SearchModal";
import { formatBytes } from "../../lib/format";

export interface FileItem {
  name: string;
  isDir: boolean;
  isLink?: boolean;
  size: number;
  mtime: string;
  permissions?: string;
  owner?: string;
  group?: string;
}

type SortKey = "name" | "size" | "mtime";
type ClipboardState = {
  mode: "copy" | "cut";
  paths: string[];
} | null;

const BOOKMARKS_KEY = "lxw-fm-bookmarks";

type MountedDevice = {
  name: string;
  device: string;
  path: string;
  fstype: string;
  size: number;
  label: string;
  removable: boolean;
};

type UnmountedDevice = {
  name: string;
  device: string;
  fstype: string;
  size: number;
  label: string;
  removable: boolean;
};

function joinPath(dir: string, name: string): string {
  if (dir === "/") return `/${name}`;
  return `${dir.replace(/\/$/, "")}/${name}`;
}

function parentPath(path: string): string {
  if (path === "/") return "/";
  const parts = path.split("/").filter(Boolean);
  return "/" + parts.slice(0, -1).join("/");
}

function isTextEditable(name: string): boolean {
  const ext = name.includes(".") ? name.split(".").pop()?.toLowerCase() : "";
  const textExts = new Set([
    "txt", "md", "json", "yml", "yaml", "xml", "html", "htm", "css", "scss",
    "js", "ts", "tsx", "jsx", "py", "sh", "bash", "conf", "cfg", "ini", "env",
    "log", "sql", "php", "rb", "go", "rs", "toml", "csv", "svg", "service",
  ]);
  return !ext || textExts.has(ext);
}

function ContextMenu({
  x,
  y,
  file,
  selectedCount,
  hasClipboard,
  onAction,
}: {
  x: number;
  y: number;
  file: FileItem | null;
  selectedCount: number;
  hasClipboard: boolean;
  onAction: (action: string) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  const label =
    selectedCount > 1
      ? `${selectedCount} items`
      : file?.name || "Current folder";

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;

    const pad = 8;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = x;
    let top = y;

    if (left + rect.width > vw - pad) {
      left = Math.max(pad, vw - rect.width - pad);
    }
    if (left < pad) left = pad;

    if (top + rect.height > vh - pad) {
      top = Math.max(pad, vh - rect.height - pad);
    }
    if (top < pad) top = pad;

    setPos({ left, top });
  }, [x, y, file, selectedCount, hasClipboard]);

  const Item = ({
    action,
    icon: Icon,
    children,
    danger,
  }: {
    action: string;
    icon: typeof Download;
    children: React.ReactNode;
    danger?: boolean;
  }) => (
    <button
      className={`flex w-full items-center gap-2 px-3 py-1.5 hover:bg-surface-2 text-left shrink-0 ${
        danger ? "text-danger" : ""
      }`}
      onClick={() => onAction(action)}
    >
      <Icon className="w-4 h-4 shrink-0" /> {children}
    </button>
  );

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-surface border border-border rounded-md shadow-lg text-sm py-1 min-w-[200px] max-h-[calc(100vh-16px)] overflow-y-auto overscroll-contain"
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="sticky top-0 z-[1] px-3 py-1.5 font-semibold text-fg border-b border-border truncate max-w-[240px] bg-surface">
        {label}
      </div>
      {file && !file.isDir && isTextEditable(file.name) && (
        <Item action="edit" icon={FileText}>
          Open / Edit
        </Item>
      )}
      <Item action="open-in-terminal" icon={TerminalSquare}>
        Open In Terminal
      </Item>
      {file && (
        <>
          <Item action="properties" icon={Info}>
            Properties
          </Item>
          <Item action="permissions" icon={Lock}>
            Permissions
          </Item>
          <Item action="download" icon={Download}>
            Download
          </Item>
          <Item action="rename" icon={Pencil}>
            Rename
          </Item>
          <div className="border-t border-border my-1" />
          <Item action="cut" icon={Scissors}>
            Cut
          </Item>
          <Item action="clipboard-copy" icon={Copy}>
            Copy
          </Item>
        </>
      )}
      {hasClipboard && (
        <Item action="paste" icon={ClipboardPaste}>
          Paste here
        </Item>
      )}
      {file && (
        <>
          <Item action="duplicate" icon={Copy}>
            Duplicate
          </Item>
          <Item action="symlink" icon={Link2}>
            Create symlink…
          </Item>
          <div className="border-t border-border my-1" />
          <Item action="compress" icon={Archive}>
            Compress
          </Item>
          <Item action="extract" icon={PackageOpen}>
            Extract
          </Item>
          <Item action="delete" icon={Trash2} danger>
            Delete
          </Item>
        </>
      )}
      <div className="border-t border-border my-1" />
      <Item action="new-folder" icon={Folder}>
        New Folder
      </Item>
      <Item action="new-file" icon={FileText}>
        New File
      </Item>
    </div>
  );
}

export default function FileManagerPage() {
  const emitFs = useSocketAction();
  const { runElevated: runFs, sudoModalProps, sudoActive } =
    useElevatedAction();
  const { openInPath } = useTerminal();
  const [path, setPath] = useState("/");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [clipboard, setClipboard] = useState<ClipboardState>(null);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [mountedDevices, setMountedDevices] = useState<MountedDevice[]>([]);
  const [unmountedDevices, setUnmountedDevices] = useState<
    UnmountedDevice[]
  >([]);
  const [userHome, setUserHome] = useState("/home");

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    file: FileItem | null;
  } | null>(null);
  const [editorPath, setEditorPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sizeLoading, setSizeLoading] = useState<Record<string, boolean>>({});
  const sizeQueue = useRef(Promise.resolve());

  // Modals
  const [propsOpen, setPropsOpen] = useState(false);
  const [propsLoading, setPropsLoading] = useState(false);
  const [propsError, setPropsError] = useState("");
  const [propsStat, setPropsStat] = useState<FileStat | null>(null);
  const [checksum, setChecksum] = useState<{
    algo: string;
    hash: string;
  } | null>(null);
  const [checksumLoading, setChecksumLoading] = useState(false);

  const [permOpen, setPermOpen] = useState(false);
  const [permPath, setPermPath] = useState("");
  const [permMode, setPermMode] = useState("644");
  const [permOwner, setPermOwner] = useState("");

  const [findOpen, setFindOpen] = useState(false);
  const [findLoading, setFindLoading] = useState(false);
  const [findError, setFindError] = useState("");
  const [findResults, setFindResults] = useState<SearchHit[]>([]);

  const listRef = useRef<HTMLDivElement>(null);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    setError("");
    setSizeLoading({});
    const res = await runFs<{ path: string; files: FileItem[] }>(
      "fs:action:list",
      { path }
    );
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to list directory");
      setFiles([]);
      return;
    }
    // Folders start with size -1 (unknown) — load on demand via the eye button
    setFiles(
      (res.data?.files || []).map((f) => (f.isDir ? { ...f, size: -1 } : f))
    );
    setSelected([]);
  }, [runFs, path]);

  const loadFolderSize = useCallback(
    (name: string) => {
      if (sizeLoading[name]) return;

      setSizeLoading((prev) => ({ ...prev, [name]: true }));

      sizeQueue.current = sizeQueue.current
        .catch(() => undefined)
        .then(async () => {
          const res = await runFs<{
            path: string;
            sizes: Array<{ name: string; size: number | null }>;
          }>(
            "fs:action:dirSizes",
            {
              path,
              names: [name],
              requestId: `one-${path}-${name}-${Date.now()}`,
            },
            180000
          );

          if (res.success) {
            const entry = res.data?.sizes?.find((s) => s.name === name);
            const nextSize =
              typeof entry?.size === "number" && entry.size >= 0
                ? entry.size
                : -2;
            setFiles((prev) =>
              prev.map((f) =>
                f.isDir && f.name === name ? { ...f, size: nextSize } : f
              )
            );
          } else if (!/cancelled/i.test(res.error || "")) {
            setFiles((prev) =>
              prev.map((f) =>
                f.isDir && f.name === name ? { ...f, size: -2 } : f
              )
            );
          }
        })
        .finally(() => {
          setSizeLoading((prev) => {
            const next = { ...prev };
            delete next[name];
            return next;
          });
        });
    },
    [runFs, path, sizeLoading]
  );

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles, refreshKey]);

  useEffect(() => {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [homeRes, devicesRes] = await Promise.all([
        emitFs<{ path: string }>("fs:action:home", {}, 15000),
        emitFs<{
          mounted: MountedDevice[];
          unmounted: UnmountedDevice[];
        }>("fs:action:devices", {}, 20000),
      ]);
      if (cancelled) return;
      if (homeRes.success && homeRes.data?.path) {
        setUserHome(homeRes.data.path);
      }
      if (devicesRes.success && devicesRes.data) {
        setMountedDevices(devicesRes.data.mounted || []);
        setUnmountedDevices(devicesRes.data.unmounted || []);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [emitFs, refreshKey]);

  useEffect(() => {
    if (!contextMenu) return;
    const close = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-context-menu]")) return;
      setContextMenu(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [contextMenu]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement)?.tagName === "INPUT" ||
        (e.target as HTMLElement)?.tagName === "TEXTAREA"
      )
        return;
      if (e.key === "Delete" && selected.length) {
        e.preventDefault();
        void handleContextAction("delete", { selection: selected });
      }
      if (e.ctrlKey && e.key === "c" && selected.length) {
        e.preventDefault();
        setClipboard({
          mode: "copy",
          paths: selected.map((n) => joinPath(path, n)),
        });
      }
      if (e.ctrlKey && e.key === "x" && selected.length) {
        e.preventDefault();
        setClipboard({
          mode: "cut",
          paths: selected.map((n) => joinPath(path, n)),
        });
      }
      if (e.ctrlKey && e.key === "v" && clipboard) {
        e.preventDefault();
        void handleContextAction("paste");
      }
      if (e.ctrlKey && e.key === "f") {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, clipboard, path]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const navigateTo = (next: string) => {
    setPath(next || "/");
    setSelected([]);
    setContextMenu(null);
  };

  const openDir = (name: string) => {
    if (name === "..") navigateTo(parentPath(path));
    else navigateTo(joinPath(path, name));
  };

  const filteredFiles = useMemo(() => {
    let list = files.filter((file) => {
      const matchesSearch = file.name
        .toLowerCase()
        .includes(search.toLowerCase());
      const isHidden = file.name.startsWith(".");
      return matchesSearch && (showHidden || !isHidden);
    });
    list = [...list].sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      let cmp = 0;
      if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else if (sortKey === "size")
        cmp = Math.max(a.size, 0) - Math.max(b.size, 0);
      else cmp = a.mtime.localeCompare(b.mtime);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [files, search, showHidden, sortKey, sortAsc]);

  const getTargets = (opts?: {
    file?: FileItem | null;
    selection?: string[];
  }) => {
    if (opts?.selection && opts.selection.length > 0) return opts.selection;
    if (opts?.file) return [opts.file.name];
    if (selected.length > 0) return selected;
    if (contextMenu?.file) return [contextMenu.file.name];
    return [] as string[];
  };

  const toggleBookmark = () => {
    setBookmarks((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const openProperties = async (filePath: string) => {
    setPropsOpen(true);
    setPropsLoading(true);
    setPropsError("");
    setPropsStat(null);
    setChecksum(null);
    const res = await runFs<FileStat>("fs:action:stat", { path: filePath });
    setPropsLoading(false);
    if (res.success && res.data) setPropsStat(res.data);
    else setPropsError(res.error || "Failed to load properties");
  };

  const handleContextAction = async (
    act: string,
    opts?: { file?: FileItem | null; selection?: string[] }
  ) => {
    setContextMenu(null);
    const targets = getTargets(opts);
    const fullPaths = targets.map((name) => joinPath(path, name));

    try {
      setBusy(true);

      if (act === "edit") {
        const file = opts?.file || contextMenu?.file;
        if (!file || file.isDir) return;
        setEditorPath(joinPath(path, file.name));
        return;
      }

      if (act === "open-in-terminal") {
        const file = opts?.file || contextMenu?.file;
        const target =
          file?.isDir && file.name
            ? joinPath(path, file.name)
            : path;
        openInPath(target);
        return;
      }

      if (act === "properties") {
        const p = fullPaths[0];
        if (!p) return;
        await openProperties(p);
        return;
      }

      if (act === "permissions") {
        const p = fullPaths[0];
        if (!p) return;
        const file = files.find((f) => joinPath(path, f.name) === p);
        setPermPath(p);
        setPermMode(
          file?.permissions
            ? // rough: use 644 default; better from stat
              "755"
            : "644"
        );
        setPermOwner(
          file?.owner && file?.group
            ? `${file.owner}:${file.group}`
            : file?.owner || ""
        );
        // enrich from stat
        const st = await runFs<FileStat>("fs:action:stat", { path: p });
        if (st.success && st.data) {
          setPermMode(st.data.modeOctal || "644");
          setPermOwner(`${st.data.owner}:${st.data.group}`);
        }
        setPermOpen(true);
        return;
      }

      if (act === "cut") {
        if (!fullPaths.length) return;
        setClipboard({ mode: "cut", paths: fullPaths });
        return;
      }

      if (act === "clipboard-copy") {
        if (!fullPaths.length) return;
        setClipboard({ mode: "copy", paths: fullPaths });
        return;
      }

      if (act === "paste") {
        if (!clipboard?.paths.length) return;
        for (const src of clipboard.paths) {
          const name = src.split("/").filter(Boolean).pop() || "item";
          let dest = joinPath(path, name);
          if (src === dest) dest = joinPath(path, `${name}.copy`);
          const event =
            clipboard.mode === "cut" ? "fs:action:move" : "fs:action:copy";
          const res = await runFs(event, { src, dest });
          if (!res.success) {
            alert(res.error);
            break;
          }
        }
        if (clipboard.mode === "cut") setClipboard(null);
        refresh();
        return;
      }

      if (act === "symlink") {
        const target = fullPaths[0];
        if (!target) return alert("Select one item.");
        const linkName = prompt(
          "Symlink name:",
          `${targets[0]}.link`
        );
        if (!linkName) return;
        const res = await runFs("fs:action:symlink", {
          target,
          linkPath: joinPath(path, linkName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "delete") {
        if (fullPaths.length === 0) return alert("No file(s) selected.");
        if (
          !confirm(
            `Delete ${fullPaths.length} item(s)? This cannot be undone.`
          )
        )
          return;
        const res = await runFs("fs:action:delete", { paths: fullPaths });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "download") {
        if (fullPaths.length === 0) return alert("No file(s) selected.");
        for (const filePath of fullPaths) {
          const fileMeta = files.find(
            (f) => joinPath(path, f.name) === filePath
          );
          if (fileMeta?.isDir) {
            alert(`Skipping directory: ${fileMeta.name}`);
            continue;
          }
          const res = await runFs<{ name: string; content: string }>(
            "fs:action:download",
            { path: filePath }
          );
          if (res.success && res.data) {
            const a = document.createElement("a");
            a.href = `data:application/octet-stream;base64,${res.data.content}`;
            a.download = res.data.name;
            a.click();
          } else {
            alert(res.error || `Failed to download ${filePath}`);
          }
        }
        return;
      }

      if (act === "rename") {
        const target = targets[0];
        if (!target) return alert("Select one item to rename.");
        const newName = prompt("New name:", target);
        if (!newName || newName === target) return;
        const res = await runFs("fs:action:rename", {
          oldPath: joinPath(path, target),
          newPath: joinPath(path, newName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "duplicate") {
        const target = targets[0];
        if (!target) return alert("Select one item to duplicate.");
        const destName = prompt("Duplicate as:", `${target}.copy`);
        if (!destName) return;
        const res = await runFs("fs:action:copy", {
          src: joinPath(path, target),
          dest: joinPath(path, destName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "compress") {
        if (fullPaths.length === 0) return alert("No file(s) selected.");
        const archiveName = prompt("Archive name:", "archive.tar.gz");
        if (!archiveName) return;
        const res = await runFs("fs:action:compress", {
          paths: fullPaths,
          destArchive: joinPath(path, archiveName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "extract") {
        const archivePath =
          fullPaths[0] ||
          (contextMenu?.file
            ? joinPath(path, contextMenu.file.name)
            : "");
        if (!archivePath) return alert("No archive selected.");
        const destDir = prompt("Extract to directory:", path);
        if (!destDir) return;
        const res = await runFs("fs:action:extract", {
          archivePath,
          destDir,
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "new-folder") {
        const folderName = prompt("New folder name:");
        if (!folderName) return;
        const res = await runFs("fs:action:mkdir", {
          path: joinPath(path, folderName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }

      if (act === "new-file") {
        const fileName = prompt("New file name:");
        if (!fileName) return;
        const res = await runFs("fs:action:touch", {
          path: joinPath(path, fileName),
        });
        if (!res.success) alert(res.error);
        else refresh();
        return;
      }
    } finally {
      setBusy(false);
      setSelected([]);
    }
  };

  const handleRowClick = (file: FileItem, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      setSelected((prev) =>
        prev.includes(file.name)
          ? prev.filter((n) => n !== file.name)
          : [...prev, file.name]
      );
      return;
    }
    if (file.isDir) openDir(file.name);
    else if (isTextEditable(file.name))
      setEditorPath(joinPath(path, file.name));
  };

  const handleContextMenu = (file: FileItem | null, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (file) {
      if (!selected.includes(file.name)) setSelected([file.name]);
    } else {
      setSelected([]);
    }
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };

  const iconBtn =
    "p-1.5 rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40 disabled:cursor-not-allowed";

  const sidebarBtn = (active: boolean) =>
    `flex items-center gap-1.5 px-2 py-1 text-sm text-left w-full min-w-0 ${
      active
        ? "bg-accent-soft text-accent font-semibold"
        : "text-fg hover:bg-accent-soft"
    }`;

  const sectionLabel =
    "px-2 pt-2 pb-0.5 text-[10px] font-bold text-muted tracking-wide";

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-surface overflow-hidden">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <aside className="hidden md:flex w-44 flex-col border-r border-border bg-surface-2 py-1 shrink-0 overflow-y-auto">
          <button
            type="button"
            className={sidebarBtn(path === "/")}
            onClick={() => navigateTo("/")}
            title="/"
          >
            <Folder className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Root</span>
          </button>
          <button
            type="button"
            className={sidebarBtn(path === userHome)}
            onClick={() => navigateTo(userHome)}
            title={userHome}
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Home</span>
          </button>

          <div className={sectionLabel}>BOOKMARKS</div>
          {bookmarks.length === 0 ? (
            <p className="px-2 py-1 text-[11px] text-muted leading-snug">
              Star a folder to bookmark it
            </p>
          ) : (
            bookmarks.map((b) => {
              const label = b.split("/").filter(Boolean).pop() || b;
              const active = path === b;
              return (
                <button
                  key={b}
                  type="button"
                  className={sidebarBtn(active)}
                  onClick={() => navigateTo(b)}
                  title={b}
                >
                  <Star className="w-3.5 h-3.5 shrink-0 text-warning fill-current" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })
          )}

          <div className="mx-2 my-2 border-t border-border" />

          <div className={sectionLabel}>MOUNTED</div>
          {mountedDevices.length === 0 ? (
            <p className="px-2 py-1 text-[11px] text-muted">No mounts</p>
          ) : (
            mountedDevices.map((d) => {
              const active = path === d.path;
              return (
                <button
                  key={`${d.device}:${d.path}`}
                  type="button"
                  className={sidebarBtn(active)}
                  onClick={() => navigateTo(d.path)}
                  title={`${d.device} · ${d.fstype || "fs"} · ${formatBytes(d.size)}\n${d.path}`}
                >
                  <HardDrive className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate min-w-0">
                    {d.label || d.path || d.name}
                  </span>
                </button>
              );
            })
          )}

          {unmountedDevices.length > 0 && (
            <>
              <div className={`${sectionLabel} pt-2`}>UNMOUNTED</div>
              {unmountedDevices.map((d) => (
                <div
                  key={d.device}
                  className="flex items-center gap-1.5 px-2 py-1 text-sm text-muted w-full min-w-0"
                  title={`${d.device} · ${d.fstype || "fs"} · ${formatBytes(d.size)}`}
                >
                  <HardDrive className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  <span className="truncate min-w-0">
                    {d.label || d.name}
                  </span>
                </div>
              ))}
            </>
          )}
        </aside>

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex items-center gap-1 px-2 py-1 border-b border-border bg-surface flex-wrap shrink-0">
            <button
              type="button"
              className={iconBtn}
              onClick={() => navigateTo(parentPath(path))}
              disabled={path === "/"}
              title="Up"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => navigateTo(parentPath(path))}
              disabled={path === "/"}
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={refresh}
              title="Refresh"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => navigateTo(userHome)}
              title="Home"
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={toggleBookmark}
              title={
                bookmarks.includes(path)
                  ? "Remove bookmark"
                  : "Bookmark this path"
              }
            >
              <Star
                className={`w-4 h-4 ${
                  bookmarks.includes(path) ? "text-warning fill-current" : ""
                }`}
              />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => setFindOpen(true)}
              title="Find files (Ctrl+F)"
            >
              <Search className="w-4 h-4" />
            </button>

            <div className="flex-1 min-w-[10rem] mx-1">
              <FileBreadcrumbs path={path} onNavigate={navigateTo} />
            </div>

            <input
              className="w-32 lg:w-40 px-2 py-1 rounded border border-border bg-surface-2 text-sm focus:border-accent focus:ring-1 focus:ring-accent"
              placeholder="Filter…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button
              type="button"
              className={iconBtn}
              onClick={() => {
                if (sortKey === "name") setSortAsc((v) => !v);
                else {
                  setSortKey("name");
                  setSortAsc(true);
                }
              }}
              title="Sort by name"
            >
              {sortAsc ? (
                <ArrowDownAZ className="w-4 h-4" />
              ) : (
                <ArrowUpAZ className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => {
                setSortKey("size");
                setSortAsc((v) => (sortKey === "size" ? !v : false));
              }}
              title="Sort by size"
            >
              <HardDrive className="w-4 h-4" />
            </button>

            <button
              type="button"
              className={iconBtn}
              onClick={() => setShowHidden((v) => !v)}
              title={showHidden ? "Hide hidden files" : "Show hidden files"}
            >
              {showHidden ? (
                <Eye className="w-4 h-4 text-accent" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => handleContextAction("new-folder")}
              title="New Folder"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={iconBtn}
              onClick={() => handleContextAction("new-file")}
              title="New File"
            >
              <FileText className="w-4 h-4" />
            </button>
            {clipboard && (
              <button
                type="button"
                className={iconBtn}
                onClick={() => handleContextAction("paste")}
                title={`Paste (${clipboard.mode})`}
              >
                <ClipboardPaste className="w-4 h-4 text-accent" />
              </button>
            )}
            <FileUpload
              currentPath={path}
              runFs={runFs}
              onUpload={refresh}
              disabled={busy}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-danger bg-danger-soft border-b border-transparent px-2 py-1 shrink-0">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </div>
          )}

          <div
            ref={listRef}
            className="flex-1 overflow-auto relative min-h-0 flex flex-col"
            onContextMenu={(e) => {
              const row = (e.target as HTMLElement).closest("tr[data-file-row]");
              if (row) return;
              handleContextMenu(null, e);
            }}
          >
            <table className="w-full text-sm text-left select-none table-fixed">
              <thead className="bg-surface-2 sticky top-0 z-10">
                <tr className="h-8">
                  <th className="px-2 py-0 border-b w-8">
                    <input
                      type="checkbox"
                      checked={
                        filteredFiles.length > 0 &&
                        filteredFiles.every((f) => selected.includes(f.name))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelected(filteredFiles.map((f) => f.name));
                        } else setSelected([]);
                      }}
                    />
                  </th>
                  <th className="px-2 py-0 border-b font-medium text-muted">
                    Name
                  </th>
                  <th className="px-2 py-0 border-b font-medium text-muted w-20">
                    Perms
                  </th>
                  <th className="px-2 py-0 border-b font-medium text-muted w-24">
                    Owner
                  </th>
                  <th className="px-2 py-0 border-b font-medium text-muted w-24">
                    Size
                  </th>
                  <th className="px-2 py-0 border-b font-medium text-muted w-36">
                    Modified
                  </th>
                </tr>
              </thead>
              <tbody>
                {path !== "/" && (
                  <tr
                    className="h-8 hover:bg-accent-soft cursor-pointer"
                    onClick={() => openDir("..")}
                  >
                    <td className="px-2 py-0 border-b border-border" colSpan={6}>
                      <span className="inline-flex items-center gap-1.5 text-muted">
                        <FolderOpen className="w-3.5 h-3.5 text-accent" />
                        .. (Parent Directory)
                      </span>
                    </td>
                  </tr>
                )}
                {!loading && filteredFiles.length === 0 && (
                  <tr className="h-8">
                    <td
                      colSpan={6}
                      className="px-2 py-0 text-center text-muted text-xs"
                    >
                      {error
                        ? "Unable to load this directory"
                        : "Empty directory"}
                    </td>
                  </tr>
                )}
                {filteredFiles.map((file, idx) => {
                  const isSelected = selected.includes(file.name);
                  return (
                    <tr
                      key={file.name}
                      data-file-row
                      className={`h-8 cursor-pointer ${
                        isSelected
                          ? "bg-accent-soft"
                          : idx % 2 === 0
                            ? "bg-surface"
                            : "bg-surface-2"
                      } hover:bg-accent-soft`}
                      onClick={(e) => handleRowClick(file, e)}
                      onDoubleClick={() => {
                        if (file.isDir) openDir(file.name);
                        else if (isTextEditable(file.name)) {
                          setEditorPath(joinPath(path, file.name));
                        } else {
                          void openProperties(joinPath(path, file.name));
                        }
                      }}
                      onContextMenu={(e) => handleContextMenu(file, e)}
                    >
                      <td className="px-2 py-0 border-b border-border align-middle">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            setSelected((prev) =>
                              e.target.checked
                                ? [...prev, file.name]
                                : prev.filter((n) => n !== file.name)
                            );
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="px-2 py-0 border-b border-border align-middle">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {file.isDir ? (
                            <Folder className="w-3.5 h-3.5 text-accent shrink-0" />
                          ) : file.isLink ? (
                            <Link2 className="w-3.5 h-3.5 text-accent shrink-0" />
                          ) : (
                            <FileIcon className="w-3.5 h-3.5 text-muted shrink-0" />
                          )}
                          <span className="truncate">{file.name}</span>
                        </span>
                      </td>
                      <td className="px-2 py-0 border-b border-border text-muted font-mono text-xs align-middle">
                        {file.permissions || "—"}
                      </td>
                      <td className="px-2 py-0 border-b border-border text-muted text-xs truncate align-middle">
                        {file.owner || "—"}
                      </td>
                      <td className="px-2 py-0 border-b border-border text-muted align-middle">
                        {file.isDir ? (
                          sizeLoading[file.name] ? (
                            <span className="inline-flex items-center gap-1 text-muted">
                              <Loader2 className="w-3 h-3 animate-spin" />
                            </span>
                          ) : file.size >= 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <span>{formatBytes(file.size)}</span>
                              <button
                                type="button"
                                className="p-0.5 rounded hover:bg-surface-2 text-muted hover:text-fg"
                                title="Refresh folder size"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  loadFolderSize(file.name);
                                }}
                              >
                                <Eye className="w-3 h-3" />
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 px-1 py-0 rounded text-[11px] text-muted hover:text-fg hover:bg-surface-2"
                              title={
                                file.size === -2
                                  ? "Failed — click to retry"
                                  : "Show folder size"
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                loadFolderSize(file.name);
                              }}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{file.size === -2 ? "Retry" : "Size"}</span>
                            </button>
                          )
                        ) : (
                          formatBytes(file.size)
                        )}
                      </td>
                      <td className="px-2 py-0 border-b border-border text-muted whitespace-nowrap align-middle">
                        {file.mtime}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Fills leftover space so empty-area right-click works without stretching rows */}
            <div className="flex-1 min-h-[3rem]" aria-hidden />

            {contextMenu && (
              <div data-context-menu>
                <ContextMenu
                  x={contextMenu.x}
                  y={contextMenu.y}
                  file={contextMenu.file}
                  selectedCount={selected.length}
                  hasClipboard={Boolean(clipboard)}
                  onAction={(a) =>
                    handleContextAction(a, {
                      file: contextMenu.file,
                      selection: selected,
                    })
                  }
                />
              </div>
            )}
          </div>

          <div className="h-6 px-2 flex items-center text-xs bg-surface-2 border-t text-muted gap-3 shrink-0">
            <span>{filteredFiles.length} items</span>
            {selected.length > 0 && <span>{selected.length} selected</span>}
            {clipboard && (
              <span className="text-accent">
                Clipboard: {clipboard.mode} ({clipboard.paths.length})
              </span>
            )}
            {sudoActive && (
              <span className="text-warning inline-flex items-center gap-1">
                <Lock className="w-3 h-3" /> sudo session
              </span>
            )}
            {(loading || busy) && (
              <span className="inline-flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                Working…
              </span>
            )}
            <span className="ml-auto truncate">{path}</span>
          </div>
        </div>
      </div>

      {editorPath && (
        <FileEditor
          path={editorPath}
          runFs={runFs}
          onClose={() => setEditorPath(null)}
          onSaved={refresh}
        />
      )}

      <SudoModal {...sudoModalProps} />

      <PropertiesModal
        open={propsOpen}
        loading={propsLoading}
        error={propsError}
        stat={propsStat}
        checksum={checksum}
        checksumLoading={checksumLoading}
        onChecksum={async (algo) => {
          if (!propsStat?.path) return;
          setChecksumLoading(true);
          const res = await runFs<{ algo: string; hash: string }>(
            "fs:action:checksum",
            { path: propsStat.path, algo }
          );
          setChecksumLoading(false);
          if (res.success && res.data) setChecksum(res.data);
          else setPropsError(res.error || "Checksum failed");
        }}
        onClose={() => setPropsOpen(false)}
      />

      <PermissionsModal
        open={permOpen}
        path={permPath}
        initialMode={permMode}
        initialOwner={permOwner}
        onClose={() => setPermOpen(false)}
        onSaveChmod={async (mode, recursive) => {
          const res = await runFs("fs:action:chmod", {
            path: permPath,
            mode,
            recursive,
          });
          if (!res.success) alert(res.error);
          else {
            setPermOpen(false);
            refresh();
          }
        }}
        onSaveChown={async (owner, recursive) => {
          const res = await runFs("fs:action:chown", {
            path: permPath,
            owner,
            recursive,
          });
          if (!res.success) alert(res.error);
          else {
            setPermOpen(false);
            refresh();
          }
        }}
      />

      <SearchModal
        open={findOpen}
        root={path}
        loading={findLoading}
        error={findError}
        results={findResults}
        onSearch={async (query, type) => {
          setFindLoading(true);
          setFindError("");
          const res = await runFs<{ results: SearchHit[] }>(
            "fs:action:search",
            { path, query, type }
          );
          setFindLoading(false);
          if (res.success) setFindResults(res.data?.results || []);
          else setFindError(res.error || "Search failed");
        }}
        onOpen={(hitPath) => {
          setFindOpen(false);
          navigateTo(parentPath(hitPath) || "/");
        }}
        onClose={() => setFindOpen(false)}
      />
    </div>
  );
}
