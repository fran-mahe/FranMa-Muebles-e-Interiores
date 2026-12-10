"use client";

import { useRef, useState } from "react";
import { getUploadSignatureAction } from "@/app/admin/actions";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

type Props = { name: string; initial: string[]; max?: number; folder?: string };

export default function ImageManager({ name, initial, max = 10, folder }: Props) {
  const [images, setImages] = useState<string[]>(initial);
  const [manualUrl, setManualUrl] = useState("");
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const add = (urls: string[]) => setImages((prev) => [...prev, ...urls].slice(0, max));
  const move = (from: number, to: number) =>
    setImages((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = Array.from(files).slice(0, max - images.length);
    const invalid = list.find((f) => !ACCEPTED.includes(f.type) || f.size > MAX_BYTES);
    if (invalid) {
      setError(`${invalid.name}: usa JPG, PNG, WebP o AVIF de máximo 5 MB`);
      return;
    }

    const signed = await getUploadSignatureAction(folder);
    if (!signed) {
      setError("Cloudinary no está configurado. Agrega las variables CLOUDINARY_* o pega la URL de la imagen.");
      return;
    }

    setUploading(list.length);
    const results = await Promise.allSettled(
      list.map(async (file) => {
        const body = new FormData();
        body.append("file", file);
        body.append("api_key", signed.apiKey);
        body.append("timestamp", String(signed.timestamp));
        body.append("folder", signed.folder);
        body.append("signature", signed.signature);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body });
        if (!res.ok) throw new Error(file.name);
        const json = (await res.json()) as { secure_url: string };
        return json.secure_url;
      })
    );
    setUploading(0);
    add(results.filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled").map((r) => r.value));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) setError(`${failed} imagen(es) no se pudieron subir`);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div>
      <input type="hidden" name={name} value={images.join("\n")} />
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((url, i) => (
            <li key={`${url}-${i}`} className="overflow-hidden rounded-xl border border-line bg-cream">
              <div className="relative aspect-[4/3]">
                <img src={url} alt="" className="h-full w-full object-cover" />
                {i === 0 && max > 1 && <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs text-white">Principal</span>}
              </div>
              <div className="flex justify-between px-2 py-1.5 text-xs">
                <div className="flex gap-2">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="disabled:opacity-30">Subir</button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === images.length - 1} className="disabled:opacity-30">Bajar</button>
                </div>
                <button type="button" onClick={() => setImages((p) => p.filter((_, j) => j !== i))} className="text-red-600">Quitar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {images.length < max && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-outline cursor-pointer py-2">
            {uploading ? `Subiendo ${uploading}...` : "Subir imágenes"}
            <input ref={fileRef} type="file" accept={ACCEPTED.join(",")} multiple={max > 1} className="hidden" disabled={uploading > 0} onChange={(e) => onFiles(e.target.files)} />
          </label>
          <input value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder="o pega una URL https://" className="input max-w-sm flex-1" />
          <button
            type="button"
            className="btn-outline py-2"
            onClick={() => {
              if (/^https:\/\/\S+$/.test(manualUrl)) {
                add([manualUrl]);
                setManualUrl("");
              } else setError("La URL debe empezar por https://");
            }}
          >
            Agregar URL
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
