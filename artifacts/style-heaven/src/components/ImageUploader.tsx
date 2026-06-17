import { useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, X, ImagePlus, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_OUTPUT_DIMENSION = 1200; // resize if wider/taller than this

interface UploadedImage {
  url: string;
  file?: File;
  status: "done" | "uploading" | "error";
  progress: number;
  error?: string;
  localPreview?: string;
}

interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
}

// Compress image client-side using Canvas
async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_OUTPUT_DIMENSION || height > MAX_OUTPUT_DIMENSION) {
        const ratio = Math.min(MAX_OUTPUT_DIMENSION / width, MAX_OUTPUT_DIMENSION / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("Canvas not supported")); return; }
      ctx.drawImage(img, 0, 0, width, height);
      const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";
      canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("Compression failed")),
        mimeType,
        0.82
      );
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Failed to load image")); };
    img.src = objectUrl;
  });
}

async function uploadFile(file: File, token: string | null, onProgress: (p: number) => void): Promise<string> {
  const compressed = await compressImage(file);
  const formData = new FormData();
  const ext = file.name.split(".").pop() ?? "jpg";
  formData.append("images", new File([compressed], `image.${ext}`, { type: compressed.type }));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.urls[0]);
        } catch {
          reject(new Error("Invalid server response"));
        }
      } else {
        try {
          const data = JSON.parse(xhr.responseText);
          reject(new Error(data.error ?? `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      }
    });
    xhr.addEventListener("error", () => reject(new Error("Network error during upload")));
    xhr.addEventListener("abort", () => reject(new Error("Upload cancelled")));
    xhr.open("POST", "/api/upload");
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.send(formData);
  });
}

export function ImageUploader({ value, onChange, maxImages = 10 }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<UploadedImage[]>(() =>
    value.map(url => ({ url, status: "done" as const, progress: 100 }))
  );
  const [isDragging, setIsDragging] = useState(false);

  const getToken = () => localStorage.getItem("style_heaven_token");

  const updateImages = useCallback((updater: (prev: UploadedImage[]) => UploadedImage[]) => {
    setImages(prev => {
      const next = updater(prev);
      onChange(next.filter(i => i.status === "done").map(i => i.url));
      return next;
    });
  }, [onChange]);

  const processFiles = useCallback(async (files: File[]) => {
    const token = getToken();
    const remaining = maxImages - images.filter(i => i.status !== "error").length;
    const toProcess = files.slice(0, remaining);

    for (const file of toProcess) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        const preview = URL.createObjectURL(file);
        updateImages(prev => [...prev, { url: "", localPreview: preview, status: "error", progress: 0, error: `${file.name}: Sirf JPG, PNG, WEBP allowed hai` }]);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        const preview = URL.createObjectURL(file);
        updateImages(prev => [...prev, { url: "", localPreview: preview, status: "error", progress: 0, error: `${file.name}: Size 5MB se zyada hai` }]);
        continue;
      }

      const localPreview = URL.createObjectURL(file);
      const id = Date.now() + Math.random();
      updateImages(prev => [...prev, { url: "", localPreview, status: "uploading", progress: 0, file }]);

      try {
        const url = await uploadFile(file, token, (progress) => {
          setImages(prev => prev.map(img =>
            img.localPreview === localPreview ? { ...img, progress } : img
          ));
        });
        updateImages(prev => prev.map(img =>
          img.localPreview === localPreview ? { ...img, url, status: "done", progress: 100 } : img
        ));
        URL.revokeObjectURL(localPreview);
      } catch (err) {
        updateImages(prev => prev.map(img =>
          img.localPreview === localPreview ? { ...img, status: "error", progress: 0, error: err instanceof Error ? err.message : "Upload failed" } : img
        ));
      }
    }
  }, [images, maxImages, updateImages]);

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;
    processFiles(Array.from(fileList));
  }, [processFiles]);

  const removeImage = (index: number) => {
    const img = images[index];
    if (img.localPreview) URL.revokeObjectURL(img.localPreview);

    // Optionally delete from server
    if (img.status === "done" && img.url.startsWith("/api/uploads/")) {
      const filename = img.url.split("/").pop();
      const token = getToken();
      fetch(`/api/upload/${filename}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => {});
    }

    updateImages(prev => prev.filter((_, i) => i !== index));
  };

  const retryUpload = (index: number) => {
    const img = images[index];
    if (img.file) {
      updateImages(prev => prev.filter((_, i) => i !== index));
      processFiles([img.file!]);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const canAddMore = images.filter(i => i.status !== "error").length < maxImages;
  const hasUploading = images.some(i => i.status === "uploading");

  return (
    <div className="space-y-3">
      {/* Drag & drop / upload button zone */}
      {canAddMore && (
        <div
          className={cn(
            "border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer",
            isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/50"
          )}
          onClick={() => inputRef.current?.click()}
          onDragEnter={e => { e.preventDefault(); setIsDragging(true); }}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={e => { e.preventDefault(); setIsDragging(false); }}
          onDrop={handleDrop}
        >
          <UploadCloud className={cn("w-10 h-10 mx-auto mb-3 transition-colors", isDragging ? "text-primary" : "text-muted-foreground")} />
          <p className="text-sm font-medium mb-1">
            {isDragging ? "Yahan chod do!" : "Tap karke ya drag karke images upload karo"}
          </p>
          <p className="text-xs text-muted-foreground">JPG, PNG, WEBP • Max 5MB each • Max {maxImages} images</p>
          <Button type="button" variant="outline" size="sm" className="mt-3 gap-2 pointer-events-none">
            <ImagePlus className="w-4 h-4" />
            Images Choose Karo
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={e => handleFiles(e.target.files)}
            onClick={e => ((e.target as HTMLInputElement).value = "")}
          />
        </div>
      )}

      {/* Image preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((img, index) => (
            <div key={index} className="relative group aspect-square rounded-lg overflow-hidden bg-muted border">
              <img
                src={img.localPreview ?? img.url}
                alt={`Image ${index + 1}`}
                className={cn("w-full h-full object-cover", img.status !== "done" && "opacity-60")}
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=100";
                }}
              />

              {/* Upload progress overlay */}
              {img.status === "uploading" && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1 p-2">
                  <p className="text-white text-xs font-medium">{img.progress}%</p>
                  <Progress value={img.progress} className="w-full h-1.5" />
                </div>
              )}

              {/* Done checkmark */}
              {img.status === "done" && (
                <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="bg-green-500 rounded-full p-0.5">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                </div>
              )}

              {/* Error overlay */}
              {img.status === "error" && (
                <div className="absolute inset-0 bg-destructive/80 flex flex-col items-center justify-center gap-1 p-1">
                  <AlertCircle className="w-5 h-5 text-white" />
                  <p className="text-white text-[10px] text-center leading-tight line-clamp-3">{img.error}</p>
                  {img.file && (
                    <button
                      type="button"
                      onClick={() => retryUpload(index)}
                      className="text-white text-[10px] underline mt-0.5"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {/* Remove button */}
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 bg-black/60 hover:bg-destructive rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          ))}

          {/* Add more button (inside grid) */}
          {canAddMore && images.length > 0 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-colors"
            >
              <ImagePlus className="w-5 h-5" />
              <span className="text-xs">Add More</span>
            </button>
          )}
        </div>
      )}

      {/* Upload count */}
      {images.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {images.filter(i => i.status === "done").length} image{images.filter(i => i.status === "done").length !== 1 ? "s" : ""} ready
          {hasUploading && " · Uploading..."}
          {images.some(i => i.status === "error") && " · Kuch images fail ho gayi"}
        </p>
      )}
    </div>
  );
}
