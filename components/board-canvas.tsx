"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Link2,
  Loader2,
  Palette,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { deleteBoardAction } from "@/app/actions";
import type { BoardItem } from "@/lib/types";

const SURFACE_W = 3000;
const SURFACE_H = 2200;
const MAX_IMAGE_EDGE = 420;

const NOTE_COLORS = {
  amber: "#e8d5a6",
  blush: "#e6c9bd",
  sage: "#cfd8c4",
  slate: "#c9d2da",
} as const;
type NoteColor = keyof typeof NOTE_COLORS;
const NOTE_COLOR_KEYS = Object.keys(NOTE_COLORS) as NoteColor[];
const DEFAULT_PALETTE = ["#c8a15f", "#e7d3a8", "#4a4238", "#152025"];

export type BoardInfo = {
  id: number;
  title: string;
  project_id: number | null;
  project_title: string | null;
};

type SaveState = "idle" | "saving" | "saved" | "error";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

function parsePalette(color: string | null): string[] {
  if (!color) return [...DEFAULT_PALETTE];
  try {
    const parsed: unknown = JSON.parse(color);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 4).map((value) => String(value));
    }
  } catch {
    // fall through to default
  }
  return [...DEFAULT_PALETTE];
}

export function BoardCanvas({
  board,
  initialItems,
}: {
  board: BoardInfo;
  initialItems: BoardItem[];
}) {
  const [items, setItems] = useState(initialItems);
  const [title, setTitle] = useState(board.title);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [uploading, setUploading] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [pendingDelete, startDelete] = useTransition();

  const itemsRef = useRef(items);
  const titleRef = useRef(board.title);
  const scrollRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll || initialItems.length === 0) return;
    if (scroll.clientWidth >= 768) return;
    const minX = Math.min(...initialItems.map((item) => item.x));
    const maxX = Math.max(...initialItems.map((item) => item.x + item.width));
    const minY = Math.min(...initialItems.map((item) => item.y));
    const maxY = Math.max(...initialItems.map((item) => item.y + item.height));
    scroll.scrollLeft = Math.max(0, (minX + maxX) / 2 - scroll.clientWidth / 2);
    scroll.scrollTop = Math.max(0, (minY + maxY) / 2 - scroll.clientHeight / 2);
    // Intentionally mount-only: this is the initial framing for small screens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dragRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    z: number;
    moved: boolean;
  } | null>(null);
  const panRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const paletteTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }

  async function api<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, init);
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? "Something went wrong. Try again.");
    }
    return (await response.json()) as T;
  }

  function jsonApi<T>(url: string, method: string, body: unknown): Promise<T> {
    return api<T>(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  function markSaved() {
    setSaveState("saved");
  }

  function markError(error: unknown) {
    setSaveState("error");
    showToast(error instanceof Error ? error.message : "Something went wrong.");
  }

  function viewportCenter(width: number, height: number): { x: number; y: number } {
    const scroll = scrollRef.current;
    if (!scroll) return { x: 120, y: 120 };
    return {
      x: Math.round(clamp(scroll.scrollLeft + scroll.clientWidth / 2 - width / 2, 0, SURFACE_W - width)),
      y: Math.round(clamp(scroll.scrollTop + scroll.clientHeight / 2 - height / 2, 0, SURFACE_H - height)),
    };
  }

  async function addItem(kind: "note" | "palette") {
    const size = kind === "note" ? { width: 260, height: 200 } : { width: 240, height: 150 };
    const point = viewportCenter(size.width, size.height);
    setSaveState("saving");
    try {
      const { item } = await jsonApi<{ item: BoardItem }>(`/api/boards/${board.id}/items`, "POST", {
        kind,
        ...point,
      });
      setItems((prev) => [...prev, item]);
      markSaved();
    } catch (error) {
      markError(error);
    }
  }

  async function addImageUrl() {
    const url = window.prompt("Paste an image URL (https://…)");
    if (!url) return;
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      showToast("Image URLs must start with http:// or https://");
      return;
    }
    const point = viewportCenter(320, 240);
    setSaveState("saving");
    try {
      const { item } = await jsonApi<{ item: BoardItem }>(`/api/boards/${board.id}/items`, "POST", {
        kind: "image_url",
        url: trimmed,
        ...point,
      });
      setItems((prev) => [...prev, item]);
      markSaved();
    } catch (error) {
      markError(error);
    }
  }

  async function addFiles(files: File[], at: { x: number; y: number }) {
    const images = files.filter(
      (file) => file.type.startsWith("image/") && file.type !== "image/svg+xml",
    );
    if (images.length === 0) {
      showToast("Only image files (JPEG, PNG, WebP, GIF, AVIF) can go on a board.");
      return;
    }
    if (images.length < files.length) {
      showToast("Some files were skipped — images only for now.");
    }

    setUploading((count) => count + images.length);
    setSaveState("saving");
    let failed = false;

    for (const [index, file] of images.entries()) {
      const x = Math.round(clamp(at.x + index * 30, 0, SURFACE_W - 120));
      const y = Math.round(clamp(at.y + index * 30, 0, SURFACE_H - 120));
      try {
        const dims = await imageSize(file);
        let width = 320;
        let height = 240;
        if (dims && dims.width > 0 && dims.height > 0) {
          const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(dims.width, dims.height));
          width = Math.max(80, Math.round(dims.width * scale));
          height = Math.max(80, Math.round(dims.height * scale));
        }

        const form = new FormData();
        form.append("file", file);
        form.append("x", String(x));
        form.append("y", String(y));
        form.append("width", String(width));
        form.append("height", String(height));

        const { item } = await api<{ item: BoardItem }>(`/api/boards/${board.id}/upload`, {
          method: "POST",
          body: form,
        });
        setItems((prev) => [...prev, item]);
      } catch (error) {
        failed = true;
        showToast(error instanceof Error ? error.message : "Upload failed.");
      } finally {
        setUploading((count) => count - 1);
      }
    }

    setSaveState(failed ? "error" : "saved");
  }

  function deleteItem(item: BoardItem) {
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    setSaveState("saving");
    void fetch(`/api/boards/${board.id}/items/${item.id}`, { method: "DELETE" })
      .then((response) => {
        if (!response.ok) throw new Error("Could not delete that item.");
        markSaved();
      })
      .catch((error: unknown) => {
        setItems((prev) => [...prev, item]);
        markError(error);
      });
  }

  function updateText(item: BoardItem, text: string) {
    setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, text } : entry)));
  }

  function saveText(item: BoardItem) {
    const current = itemsRef.current.find((entry) => entry.id === item.id);
    if (!current) return;
    setSaveState("saving");
    void jsonApi(`/api/boards/${board.id}/items/${item.id}`, "PATCH", { text: current.text ?? "" })
      .then(markSaved)
      .catch(markError);
  }

  function setNoteColor(item: BoardItem, color: NoteColor) {
    setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, color } : entry)));
    setSaveState("saving");
    void jsonApi(`/api/boards/${board.id}/items/${item.id}`, "PATCH", { color })
      .then(markSaved)
      .catch(markError);
  }

  function updatePaletteColor(item: BoardItem, index: number, value: string) {
    const colors = parsePalette(item.color);
    colors[index] = value;
    const color = JSON.stringify(colors);
    setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, color } : entry)));

    const existing = paletteTimers.current.get(item.id);
    if (existing) clearTimeout(existing);
    paletteTimers.current.set(
      item.id,
      setTimeout(() => {
        paletteTimers.current.delete(item.id);
        const current = itemsRef.current.find((entry) => entry.id === item.id);
        if (!current) return;
        setSaveState("saving");
        void jsonApi(`/api/boards/${board.id}/items/${item.id}`, "PATCH", { color: current.color })
          .then(markSaved)
          .catch(markError);
      }, 350),
    );
  }

  function saveTitle() {
    const next = title.trim();
    if (!next) {
      setTitle(titleRef.current);
      return;
    }
    if (next === titleRef.current) {
      setTitle(next);
      return;
    }
    setSaveState("saving");
    void jsonApi(`/api/boards/${board.id}`, "PATCH", { title: next })
      .then(() => {
        titleRef.current = next;
        markSaved();
      })
      .catch((error: unknown) => {
        setTitle(titleRef.current);
        markError(error);
      });
  }

  function deleteBoard() {
    if (!window.confirm("Delete this board and everything on it? This cannot be undone.")) return;
    startDelete(() => {
      void deleteBoardAction(board.id);
    });
  }

  function onItemPointerDown(event: ReactPointerEvent<HTMLDivElement>, item: BoardItem) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-no-drag]")) return;

    const z = Math.max(0, ...items.map((entry) => entry.z)) + 1;
    setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, z } : entry)));
    dragRef.current = {
      id: item.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: item.x,
      origY: item.y,
      z,
      moved: false,
    };
    setDraggingId(item.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.stopPropagation();
  }

  function onItemPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === drag.id
          ? {
              ...entry,
              x: Math.round(clamp(drag.origX + dx, 0, SURFACE_W - entry.width)),
              y: Math.round(clamp(drag.origY + dy, 0, SURFACE_H - entry.height)),
            }
          : entry,
      ),
    );
  }

  function onItemPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDraggingId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!drag.moved) return;

    const item = itemsRef.current.find((entry) => entry.id === drag.id);
    if (!item) return;
    const x = Math.round(clamp(drag.origX + event.clientX - drag.startX, 0, SURFACE_W - item.width));
    const y = Math.round(clamp(drag.origY + event.clientY - drag.startY, 0, SURFACE_H - item.height));
    setItems((prev) => prev.map((entry) => (entry.id === drag.id ? { ...entry, x, y } : entry)));
    setSaveState("saving");
    void jsonApi(`/api/boards/${board.id}/items/${drag.id}`, "PATCH", { x, y, z: drag.z })
      .then(markSaved)
      .catch(markError);
  }

  function onSurfacePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (event.target !== event.currentTarget) return;
    const scroll = scrollRef.current;
    if (!scroll) return;
    panRef.current = {
      x: event.clientX,
      y: event.clientY,
      left: scroll.scrollLeft,
      top: scroll.scrollTop,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onSurfacePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const pan = panRef.current;
    const scroll = scrollRef.current;
    if (!pan || !scroll) return;
    scroll.scrollLeft = pan.left - (event.clientX - pan.x);
    scroll.scrollTop = pan.top - (event.clientY - pan.y);
  }

  function endPan(event: ReactPointerEvent<HTMLDivElement>) {
    panRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  }

  function onDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragOver(false);
  }

  function onDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return;
    void addFiles(Array.from(event.dataTransfer.files), {
      x: event.clientX - rect.left - 150,
      y: event.clientY - rect.top - 100,
    });
  }

  function onPickFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    const scroll = scrollRef.current;
    const point = scroll
      ? {
          x: scroll.scrollLeft + scroll.clientWidth / 2 - 150,
          y: scroll.scrollTop + scroll.clientHeight / 2 - 100,
        }
      : { x: 200, y: 200 };
    void addFiles(files, point);
  }

  const busy = saveState === "saving" || uploading > 0;

  function renderItem(item: BoardItem) {
    const style = {
      left: item.x,
      top: item.y,
      width: item.width,
      height: item.height,
      zIndex: item.z,
    } as const;

    const handlers = {
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => onItemPointerDown(event, item),
      onPointerMove: onItemPointerMove,
      onPointerUp: onItemPointerUp,
      onPointerCancel: onItemPointerUp,
    };

    if (item.kind === "note") {
      const colorKey: NoteColor =
        item.color && item.color in NOTE_COLORS ? (item.color as NoteColor) : "amber";
      return (
        <div
          key={item.id}
          {...handlers}
          data-item-id={item.id}
          data-kind={item.kind}
          className={`group absolute touch-none select-none ${
            draggingId === item.id ? "cursor-grabbing" : ""
          }`}
          style={style}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden rounded-md shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65)]"
            style={{ backgroundColor: NOTE_COLORS[colorKey] }}
          >
            <div className="flex h-8 shrink-0 cursor-grab items-center justify-between px-3 active:cursor-grabbing">
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-black/40">
                Note
              </span>
              <button
                type="button"
                data-no-drag
                onClick={() => deleteItem(item)}
                aria-label="Delete note"
                className="text-black/40 opacity-0 transition hover:text-black group-hover:opacity-100"
              >
                <X size={13} />
              </button>
            </div>
            <textarea
              data-no-drag
              value={item.text ?? ""}
              onChange={(event) => updateText(item, event.target.value)}
              onBlur={() => saveText(item)}
              placeholder="Write a thought…"
              spellCheck={false}
              className="min-h-0 flex-1 resize-none bg-transparent px-3 pb-1 text-[13px] leading-relaxed text-[#241f18] outline-none placeholder:text-black/30"
            />
            <div data-no-drag className="flex h-7 shrink-0 items-center gap-1.5 px-3">
              {NOTE_COLOR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setNoteColor(item, key)}
                  aria-label={`${key} note`}
                  className={`h-3 w-3 rounded-full border transition ${
                    colorKey === key ? "border-black/60" : "border-black/15 hover:border-black/40"
                  }`}
                  style={{ backgroundColor: NOTE_COLORS[key] }}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (item.kind === "image" || item.kind === "image_url") {
      const src = item.upload_id ? `/api/uploads/${item.upload_id}` : (item.source_url ?? "");
      return (
        <div
          key={item.id}
          {...handlers}
          data-item-id={item.id}
          data-kind={item.kind}
          className={`group absolute touch-none ${draggingId === item.id ? "cursor-grabbing" : ""}`}
          style={style}
        >
          <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/10 bg-raised shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={item.text ?? "Moodboard reference"}
              draggable={false}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              data-no-drag
              onClick={() => deleteItem(item)}
              aria-label="Remove image"
              className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white/80 opacity-0 backdrop-blur transition hover:bg-black/80 hover:text-white group-hover:opacity-100"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      );
    }

    const colors = parsePalette(item.color);
    return (
      <div
        key={item.id}
        {...handlers}
        data-item-id={item.id}
        data-kind={item.kind}
        className={`group absolute touch-none select-none ${
          draggingId === item.id ? "cursor-grabbing" : ""
        }`}
        style={style}
      >
        <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)]">
          <div className="flex h-7 shrink-0 cursor-grab items-center justify-between px-3 active:cursor-grabbing">
            <span className="text-[9px] uppercase tracking-[0.2em] text-muted">Palette</span>
            <button
              type="button"
              data-no-drag
              onClick={() => deleteItem(item)}
              aria-label="Delete palette"
              className="text-muted opacity-0 transition hover:text-danger group-hover:opacity-100"
            >
              <X size={13} />
            </button>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-4">
            {colors.map((color, index) => (
              <label
                key={index}
                data-no-drag
                className="relative cursor-pointer border-r border-black/10 last:border-r-0"
                style={{ backgroundColor: color }}
                title={`Colour ${index + 1} — ${color}`}
              >
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#000000"}
                  onChange={(event) => updatePaletteColor(item, index, event.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label={`Palette colour ${index + 1}`}
                />
              </label>
            ))}
          </div>
          <div className="flex h-6 shrink-0 items-center justify-between border-t border-line/70 px-3 text-[9px] uppercase tracking-[0.16em] text-muted/70">
            <span>Tap a swatch</span>
            <span>{colors.length} colours</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={scrollRef} className="h-full w-full overflow-auto overscroll-contain">
        <div
          ref={surfaceRef}
          onPointerDown={onSurfacePointerDown}
          onPointerMove={onSurfacePointerMove}
          onPointerUp={endPan}
          onPointerCancel={endPan}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className="board-surface relative cursor-grab active:cursor-grabbing"
          style={{ width: SURFACE_W, height: SURFACE_H }}
        >
          {items.map(renderItem)}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-6">
          <div className="max-w-sm text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-raised text-brass">
              <ImagePlus size={20} />
            </span>
            <p className="mt-4 font-display text-2xl tracking-tight">An empty board</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Drag images anywhere on the canvas, or use the toolbar to add a note, an image link or
              a colour palette.
            </p>
          </div>
        </div>
      ) : null}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-xl border border-line/80 bg-surface/90 p-1.5 shadow-lg backdrop-blur">
            <Link
              href="/boards"
              aria-label="All boards"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-ivory"
            >
              <ArrowLeft size={15} />
            </Link>
            <div className="min-w-0">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onBlur={saveTitle}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
                maxLength={120}
                aria-label="Board title"
                className="w-[42vw] min-w-0 max-w-[280px] bg-transparent text-sm font-medium text-ivory outline-none sm:w-64"
              />
              {board.project_id && board.project_title ? (
                <Link
                  href={`/projects/${board.project_id}`}
                  className="block max-w-[280px] truncate text-[9px] uppercase tracking-[0.16em] text-muted/70 transition hover:text-brass-soft"
                >
                  {board.project_title}
                </Link>
              ) : (
                <span className="block text-[9px] uppercase tracking-[0.16em] text-muted/50">
                  Freeform board
                </span>
              )}
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <span className="hidden h-8 items-center gap-1.5 rounded-lg border border-line/80 bg-surface/85 px-2.5 text-[11px] text-muted backdrop-blur sm:inline-flex">
              {saveState === "error" ? (
                <X size={13} className="text-danger" />
              ) : busy ? (
                <Loader2 size={13} className="animate-spin text-brass" />
              ) : (
                <Check size={13} className="text-brass" />
              )}
              {saveState === "error" ? "Not saved" : busy ? "Saving…" : "Saved"}
            </span>
            <button
              type="button"
              onClick={deleteBoard}
              disabled={pendingDelete}
              aria-label="Delete board"
              title="Delete board"
              className="board-tool hover:border-danger/40 hover:text-danger"
            >
              {pendingDelete ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            </button>
          </div>
        </div>

        <div className="pointer-events-auto mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addItem("note")}
            className="board-tool"
            aria-label="Add note"
            title="Add note"
          >
            <StickyNote size={14} />
            <span className="hidden sm:inline">Note</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="board-tool"
            aria-label="Add image"
            title="Add image"
          >
            <ImagePlus size={14} />
            <span className="hidden sm:inline">Image</span>
          </button>
          <button
            type="button"
            onClick={addImageUrl}
            className="board-tool"
            aria-label="Add image from URL"
            title="Add image from URL"
          >
            <Link2 size={14} />
            <span className="hidden sm:inline">Image URL</span>
          </button>
          <button
            type="button"
            onClick={() => addItem("palette")}
            className="board-tool"
            aria-label="Add colour palette"
            title="Add colour palette"
          >
            <Palette size={14} />
            <span className="hidden sm:inline">Palette</span>
          </button>
          <span className="ml-auto text-[10px] uppercase tracking-[0.16em] text-muted/70 sm:hidden">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        </div>
      </header>

      {dragOver ? (
        <div className="pointer-events-none absolute inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-brass/60 bg-ink/70 backdrop-blur-sm">
          <div className="text-center">
            <ImagePlus className="mx-auto text-brass" size={28} />
            <p className="mt-3 font-display text-2xl tracking-tight">Drop images anywhere</p>
            <p className="mt-1 text-xs text-muted">JPEG, PNG, WebP, GIF or AVIF · up to 15 MB each</p>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="absolute inset-x-3 bottom-4 z-50 mx-auto max-w-md rounded-lg border border-line bg-raised px-4 py-3 text-center text-xs text-ivory shadow-xl">
          {toast}
        </div>
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
        hidden
        onChange={onPickFiles}
      />
    </div>
  );
}
