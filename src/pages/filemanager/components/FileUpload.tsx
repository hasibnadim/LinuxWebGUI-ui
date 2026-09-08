import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { ActionResponse } from "../../../hooks/useSocketAction";

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;

type FsRunner = <T = unknown>(
  event: string,
  params?: Record<string, unknown>
) => Promise<ActionResponse<T>>;

interface FileUploadProps {
  currentPath: string;
  runFs: FsRunner;
  onUpload: () => void;
  disabled?: boolean;
}

export function FileUpload({
  currentPath,
  runFs,
  onUpload,
  disabled,
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > MAX_UPLOAD_SIZE) {
        setError(`${file.name}: exceeds 50MB limit`);
        continue;
      }

      setUploading(true);
      setFileName(file.name);
      setProgress(5);

      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(",")[1] || "");
          };
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });

        setProgress(40);
        const response = await runFs("fs:action:upload", {
          path: currentPath,
          fileName: file.name,
          contentBase64: base64,
        });
        setProgress(100);
        if (!response.success) {
          setError(response.error || `Failed to upload ${file.name}`);
        } else {
          onUpload();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setTimeout(() => {
          setProgress(null);
          setUploading(false);
          setFileName("");
        }, 600);
      }
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="inline-flex items-center gap-1 px-2 py-1 text-sm font-medium text-accent-fg bg-accent rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading || disabled}
        title="Upload files"
      >
        <Upload className="w-4 h-4" />
        {uploading && progress !== null
          ? `${fileName.slice(0, 12)}${fileName.length > 12 ? "…" : ""} ${progress}%`
          : "Upload"}
      </button>
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
      />
      {error && (
        <span className="text-xs text-warning bg-warning-soft border border-transparent rounded px-2 py-1 max-w-xs truncate">
          {error}
        </span>
      )}
    </div>
  );
}
