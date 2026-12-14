import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAvatarUrl, useObjectUrl } from "@/components/useObjectUrl";
import { Button } from "@/components/Button";
import { AVATAR_SIZE, placement, renderAvatar, type CropState } from "./crop";

/** What the editor keeps until Save: the stored photo, a new one, or none. */
export type AvatarChoice =
  { kind: "stored"; id: string } | { kind: "new"; blob: Blob } | { kind: "none" };

interface AvatarPickerProps {
  value: AvatarChoice;
  onChange: (value: AvatarChoice) => void;
  initialsNode: React.ReactNode;
}

/** Picks a photo (button or drop), crops it square in a dialog and compresses it in the browser. */
export function AvatarPicker({ value, onChange, initialsNode }: AvatarPickerProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [error, setError] = useState(false);
  const storedUrl = useAvatarUrl(value.kind === "stored" ? value.id : undefined);
  const newUrl = useObjectUrl(value.kind === "new" ? value.blob : undefined);
  const url = value.kind === "new" ? newUrl : storedUrl;

  const open = async (file: File | undefined) => {
    if (!file?.type.startsWith("image/")) return;
    try {
      setError(false);
      setImage(await createImageBitmap(file));
    } catch {
      setError(true);
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void open(e.dataTransfer.files[0]);
      }}
    >
      {url ? (
        <img src={url} alt={t("avatar.current")} className="size-20 rounded-full object-cover" />
      ) : (
        initialsNode
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" className="size-4" />
          {url ? t("avatar.change") : t("avatar.add")}
        </Button>
        {url ? (
          <Button variant="ghost" onClick={() => onChange({ kind: "none" })}>
            <Trash2 aria-hidden="true" className="size-4" />
            {t("avatar.remove")}
          </Button>
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={t("avatar.add")}
          onChange={(e) => {
            void open(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <p className="w-full text-sm text-muted">{error ? t("avatar.error") : t("avatar.hint")}</p>
      {image ? (
        <CropDialog
          image={image}
          onCancel={() => setImage(null)}
          onDone={(blob) => {
            setImage(null);
            onChange({ kind: "new", blob });
          }}
        />
      ) : null}
    </div>
  );
}

const VIEW = 240;
const STEP = 12;

function CropDialog({
  image,
  onCancel,
  onDone,
}: {
  image: ImageBitmap;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [crop, setCrop] = useState<CropState>({ zoom: 1, x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const p = placement(image.width, image.height, crop);
    ctx.clearRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    ctx.drawImage(image, p.dx, p.dy, p.dw, p.dh);
  }, [image, crop]);

  // keep the stored shift inside the image, so a later zoom-out does not jump
  const move = (x: number, y: number) => {
    setCrop((c) => {
      const p = placement(image.width, image.height, { ...c, x, y });
      return { ...c, x: p.x, y: p.y };
    });
  };
  const ratio = AVATAR_SIZE / VIEW;

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: crop.x, y: crop.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    move(d.x + (e.clientX - d.px) * ratio, d.y + (e.clientY - d.py) * ratio);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [STEP, 0],
      ArrowRight: [-STEP, 0],
      ArrowUp: [0, STEP],
      ArrowDown: [0, -STEP],
    };
    const d = delta[e.key];
    if (!d) return;
    e.preventDefault();
    move(crop.x + d[0], crop.y + d[1]);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="crop-title"
      onCancel={onCancel}
      className="m-auto rounded-2xl border border-line bg-card p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id="crop-title" className="mb-1 text-xl font-semibold">
        {t("avatar.cropTitle")}
      </h2>
      <p className="mb-4 max-w-xs text-sm text-muted">{t("avatar.cropHint")}</p>
      <canvas
        ref={canvas}
        width={AVATAR_SIZE}
        height={AVATAR_SIZE}
        tabIndex={0}
        role="img"
        aria-label={t("avatar.cropArea")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onKeyDown={onKeyDown}
        style={{ width: VIEW, height: VIEW }}
        className="mx-auto block cursor-move touch-none rounded-full bg-sunken focus-visible:outline-focus"
      />
      <label className="mt-4 grid gap-1 text-sm font-medium">
        {t("avatar.zoom")}
        <input
          type="range"
          min={1}
          max={4}
          step={0.05}
          value={crop.zoom}
          onChange={(e) => {
            const zoom = Number(e.target.value);
            setCrop((c) => {
              const p = placement(image.width, image.height, { ...c, zoom });
              return { zoom, x: p.x, y: p.y };
            });
          }}
          className="accent-accent"
        />
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t("editor.cancel")}
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            void renderAvatar(image, crop).then(onDone);
          }}
        >
          {t("avatar.use")}
        </Button>
      </div>
    </dialog>
  );
}
