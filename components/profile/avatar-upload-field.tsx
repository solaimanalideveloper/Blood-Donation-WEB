"use client";

import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2, Upload, UserRound } from "lucide-react";

const maxFileSize = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"]);

export function AvatarUploadField({
  id,
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (file: File, input: HTMLInputElement) => {
    setError(null);
    if (!allowedTypes.has(file.type)) {
      setError("Choose a JPG, PNG, GIF, WEBP, or AVIF image.");
      input.value = "";
      return;
    }
    if (file.size > maxFileSize) {
      setError("The image must be 5 MB or smaller.");
      input.value = "";
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
      if (!apiKey) {
        throw new Error("ImageBB is not configured. Set NEXT_PUBLIC_IMAGEBB_API_KEY.");
      }

      const formData = new FormData();
      formData.append("image", file);
      const response = await fetch(
        `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
        { method: "POST", body: formData },
      );
      const result = await response.json() as {
        success?: boolean;
        data?: { url?: unknown; display_url?: unknown };
        error?: { message?: unknown };
      };
      const uploadedUrl = result.data?.display_url ?? result.data?.url;
      if (!response.ok || result.success !== true || typeof uploadedUrl !== "string") {
        const message = typeof result.error?.message === "string"
          ? result.error.message.split(apiKey).join("[hidden]")
          : "Unable to upload this image.";
        throw new Error(message);
      }
      const imageUrl = new URL(uploadedUrl);
      if (imageUrl.protocol !== "https:") {
        throw new Error("The image service returned an insecure image URL.");
      }
      onChange(imageUrl.toString());
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to upload this image.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      input.value = "";
    }
  };

  return (
    <div className="text-sm font-medium text-[#172B43]">
      <span className="mb-1.5 block">Profile image <span className="font-normal text-slate-400">(optional)</span></span>
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <span
          className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400"
          style={value ? { backgroundImage: `url("${value}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}
          aria-label={value ? "Profile image preview" : undefined}
          role={value ? "img" : undefined}
        >
          {!value && <UserRound className="size-6" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={disabled || uploading}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {uploading ? "Uploading..." : value ? "Change image" : "Choose image"}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => { setError(null); onChange(""); }}
                disabled={disabled || uploading}
                className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-4" />Remove
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs font-normal text-slate-500">JPG, PNG, GIF, WEBP or AVIF · Up to 5 MB</p>
        </div>
        <ImagePlus className="hidden size-5 shrink-0 text-slate-300 sm:block" aria-hidden="true" />
      </div>
      <input
        ref={fileInput}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void uploadFile(file, event.currentTarget);
        }}
      />
      {error && <p className="mt-1.5 text-xs font-normal text-red-700" role="alert">{error}</p>}
    </div>
  );
}
