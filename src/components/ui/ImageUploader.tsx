"use client";

import React, { useState } from "react";
import { Upload, Image as ImageIcon, Loader2 } from "lucide-react";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getClientStorage, isFirebaseConfigured } from "@/lib/firebase/client";
import { useToast } from "@/components/providers/ToastProvider";

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  label?: string;
}

export function ImageUploader({
  value,
  onChange,
  folder = "uploads",
  label = "Image URL or Upload",
}: ImageUploaderProps) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isFirebaseConfigured()) {
      toast({
        type: "warning",
        title: "Firebase Storage not configured",
        description: "Configure NEXT_PUBLIC_FIREBASE_* keys or paste an image URL.",
      });
      return;
    }

    setUploading(true);
    try {
      const storage = getClientStorage();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `blazex-media/${folder}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const storageRef = ref(storage, filePath);
      await uploadBytes(storageRef, file);
      const publicUrl = await getDownloadURL(storageRef);

      onChange(publicUrl);
      toast({ type: "success", title: "Media uploaded to Firebase Storage" });
    } catch (err) {
      toast({
        type: "error",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload image",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-zinc-400">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <ImageIcon className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl bg-black/50 border border-white/10 pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-blaze-500/60"
          />
        </div>
        <label className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer transition shrink-0">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin text-blaze-400" />
          ) : (
            <Upload className="h-4 w-4 text-blaze-400" />
          )}
          <span>{uploading ? "Uploading..." : "Upload File"}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        </label>
      </div>
      {value && (
        <div className="mt-2 relative rounded-xl overflow-hidden border border-white/10 bg-black/60 max-h-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Preview"
            className="w-full max-h-40 object-contain"
          />
        </div>
      )}
    </div>
  );
}
