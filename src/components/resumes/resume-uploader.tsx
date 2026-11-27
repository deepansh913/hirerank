"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, Loader2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ResumeUploader({ maxMb }: { maxMb: number }) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [dragOver, setDragOver] = React.useState(false);

  const upload = async (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes/upload", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
        parsingStatus?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Upload failed.");
        toast.error(data.error ?? "Upload failed.");
        return;
      }
      if (data.parsingStatus === "FAILED") {
        toast.warning(data.error ?? "The file was saved but could not be parsed automatically.");
      } else {
        toast.success(data.message ?? "Resume uploaded and parsed.");
      }
      router.refresh();
    } catch {
      setError("Network error during upload.");
      toast.error("Network error during upload.");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload resume"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void upload(e.dataTransfer.files?.[0]);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragOver ? "border-primary bg-accent" : "border-border hover:border-foreground/30"
        }`}
      >
        {loading ? <Loader2 className="size-8 animate-spin text-muted-foreground" /> : <UploadCloud className="size-8 text-muted-foreground" />}
        <p className="mt-2 text-sm font-medium">{loading ? "Uploading & parsing…" : "Click to upload or drag a file here"}</p>
        <p className="mt-1 text-xs text-muted-foreground">PDF or DOCX · max {maxMb} MB · stored privately, never publicly accessible</p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => void upload(e.target.files?.[0])}
          disabled={loading}
        />
      </div>
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">{error}</p>
      )}
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <FileText className="size-3.5" />
        By uploading, you consent to HireRank parsing this resume locally to extract skills and experience for matching. See the Privacy Policy.
      </div>
      <div className="mt-3">
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => inputRef.current?.click()}>
          {loading ? "Uploading…" : "Choose file"}
        </Button>
      </div>
    </div>
  );
}
