'use client';

import { useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Move, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { saveHeroBanner } from '@/app/(admin)/admin/actions';

export interface HeroBannerInit {
  imageUrl: string;
  title: string | null;
  subtitle: string | null;
  cta: string | null;
  linkUrl: string | null;
  focalX: number;
  focalY: number;
  scale: number;
  active: boolean;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const DEFAULT_IMAGE = '/images/hero-welcome.jpg';
const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

/**
 * Main homepage banner editor. The admin uploads a photo, then drags it to
 * reposition and zooms to refit inside the fixed hero frame. The right-hand
 * preview shows the home page exactly as shoppers will see it. The chosen
 * image + framing (focalX/focalY as object-position %, scale as a CSS zoom) are
 * applied identically by the live <Hero>, so the preview is faithful.
 */
export function HeroEditor({ init }: { init: HeroBannerInit | null }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);

  const [imageUrl, setImageUrl] = useState(init?.imageUrl || DEFAULT_IMAGE);
  const [focalX, setFocalX] = useState(init?.focalX ?? 50);
  const [focalY, setFocalY] = useState(init?.focalY ?? 50);
  const [scale, setScale] = useState(init?.scale ?? 1);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const imgStyle = {
    objectPosition: `${focalX}% ${focalY}%`,
    transform: `scale(${scale})`,
  } as const;

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Upload failed');
      setImageUrl(json.url as string);
      setFocalX(50);
      setFocalY(50);
      setScale(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, fx: focalX, fy: focalY };
    },
    [focalX, focalY],
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    // Drag the photo with the cursor: moving right reveals more of its left side.
    setFocalX(clamp(drag.current.fx - (dx / rect.width) * 100, 0, 100));
    setFocalY(clamp(drag.current.fy - (dy / rect.height) * 100, 0, 100));
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  }, []);

  function reset() {
    setFocalX(50);
    setFocalY(50);
    setScale(1);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      await saveHeroBanner(new FormData(e.currentTarget));
      setSavedMsg('Saved — your home page banner is updated.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-2">
      {/* ---- Editor ---- */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 border border-maroon-600 px-3 py-2 text-sm font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading…' : 'Upload banner photo'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files)} />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 border border-ivory-400 px-3 py-2 text-sm text-ink-800 hover:bg-ivory-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Recenter
          </button>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-ink-500">
          <Move className="h-3.5 w-3.5" /> Drag the photo to reposition it inside the frame, then use the zoom slider to refit.
        </p>

        {/* Draggable frame — same 4:5 arch as the live hero image */}
        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="arch relative aspect-[4/5] w-full max-w-xs cursor-grab touch-none select-none overflow-hidden border-[5px] border-b-0 border-gold-300 bg-ivory-200 shadow-soft active:cursor-grabbing"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="" draggable={false} className="h-full w-full object-cover" style={imgStyle} />
          <div className="pointer-events-none absolute inset-0 border border-white/30" aria-hidden />
        </div>

        <label className="block text-xs font-medium text-ink-800">
          Zoom (refit) — {scale.toFixed(2)}×
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="mt-2 block w-full max-w-xs accent-maroon-600"
          />
        </label>

        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            Tagline (optional — replaces &ldquo;A Little PYAR in Every Outfit&rdquo;)
            <input name="subtitle" defaultValue={init?.subtitle ?? ''} maxLength={200} placeholder="A Little PYAR in Every Outfit" className={field} />
          </label>
          <label className={labelCls}>
            Button text (optional)
            <input name="cta" defaultValue={init?.cta ?? ''} maxLength={60} placeholder="Shop now" className={field} />
          </label>
          <label className={labelCls}>
            Button link (optional)
            <input name="linkUrl" defaultValue={init?.linkUrl ?? ''} maxLength={300} placeholder="/collections/all" className={field} />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink-800">
          <input name="active" type="checkbox" defaultChecked={init ? init.active : true} className="h-4 w-4" />
          Show this banner on the home page
        </label>

        {/* Hidden fields submitted to the server action */}
        <input type="hidden" name="imageUrl" value={imageUrl} />
        <input type="hidden" name="focalX" value={focalX} />
        <input type="hidden" name="focalY" value={focalY} />
        <input type="hidden" name="scale" value={scale} />

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" variant="primary" disabled={saving || uploading}>
            {saving ? 'Saving…' : 'Save banner'}
          </Button>
          {savedMsg && <span className="text-sm text-green-700">{savedMsg}</span>}
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      </div>

      {/* ---- Live home-page preview ---- */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">Home page preview</p>
        <div className="overflow-hidden border border-ivory-300 bg-ivory-200">
          <div className="px-4 pt-4">
            <div className="grid grid-cols-2 items-center gap-3">
              <div className="text-left">
                <p className="text-[8px] font-semibold uppercase tracking-[0.25em] text-gold-500">Welcome to</p>
                <div className="font-display text-3xl leading-[0.95] text-maroon-600">PYAR</div>
                <p className="mt-1 font-display text-xs italic text-maroon-500">
                  {init?.subtitle || 'A Little PYAR in Every Outfit'}
                </p>
                <span className="mt-3 inline-flex items-center bg-maroon-600 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide text-ivory-100">
                  {init?.cta || 'Shop now'} →
                </span>
              </div>
              <div className="arch relative aspect-[4/5] overflow-hidden border-[4px] border-b-0 border-gold-300 shadow-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="" className="h-full w-full object-cover" style={imgStyle} />
              </div>
            </div>
            <div className="h-6" />
          </div>
        </div>
      </div>
    </form>
  );
}
