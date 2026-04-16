import { create } from "zustand";
import type {
  EditableObject,
  Slide,
  AlignDirection,
  DistributeDirection,
} from "../lib/types";

// ============================================================================
// Editor state — holds all slides, selection, and actions
// ============================================================================

interface EditorState {
  slides: Slide[];
  activeSlideId: string | null;
  selectedIds: string[];

  // Slide actions
  addSlides: (slides: Slide[]) => void;
  removeSlide: (slideId: string) => void;
  setActiveSlide: (slideId: string) => void;
  updateSlide: (slideId: string, patch: Partial<Slide>) => void;
  clearAll: () => void;

  // Object actions
  addObject: (slideId: string, obj: EditableObject) => void;
  updateObject: (slideId: string, id: string, patch: Partial<EditableObject>) => void;
  removeObjects: (slideId: string, ids: string[]) => void;
  duplicateObjects: (slideId: string, ids: string[]) => void;
  reorderObjects: (slideId: string, fromIndex: number, toIndex: number) => void;

  // Selection
  setSelection: (ids: string[]) => void;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;

  // Alignment
  alignObjects: (slideId: string, ids: string[], dir: AlignDirection, toCanvas: boolean) => void;
  distributeObjects: (slideId: string, ids: string[], dir: DistributeDirection) => void;
}

const mutate =
  <T>(arr: T[], fn: (item: T) => T): T[] =>
    arr.map((x) => fn(x));

export const useEditor = create<EditorState>((set) => ({
  slides: [],
  activeSlideId: null,
  selectedIds: [],

  addSlides: (newSlides) =>
    set((s) => {
      const slides = [...s.slides, ...newSlides];
      return {
        slides,
        activeSlideId: s.activeSlideId ?? slides[0]?.id ?? null,
      };
    }),

  removeSlide: (slideId) =>
    set((s) => {
      const slides = s.slides.filter((x) => x.id !== slideId);
      const active =
        s.activeSlideId === slideId ? slides[0]?.id ?? null : s.activeSlideId;
      return { slides, activeSlideId: active, selectedIds: [] };
    }),

  setActiveSlide: (slideId) => set({ activeSlideId: slideId, selectedIds: [] }),

  updateSlide: (slideId, patch) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) =>
        sl.id === slideId ? { ...sl, ...patch } : sl,
      ),
    })),

  clearAll: () =>
    set({ slides: [], activeSlideId: null, selectedIds: [] }),

  addObject: (slideId, obj) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) =>
        sl.id === slideId ? { ...sl, objects: [...sl.objects, obj] } : sl,
      ),
    })),

  updateObject: (slideId, id, patch) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) =>
        sl.id === slideId
          ? {
              ...sl,
              objects: sl.objects.map((o) =>
                o.id === id ? ({ ...o, ...patch } as EditableObject) : o,
              ),
            }
          : sl,
      ),
    })),

  removeObjects: (slideId, ids) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) =>
        sl.id === slideId
          ? { ...sl, objects: sl.objects.filter((o) => !ids.includes(o.id)) }
          : sl,
      ),
      selectedIds: s.selectedIds.filter((id) => !ids.includes(id)),
    })),

  duplicateObjects: (slideId, ids) =>
    set((s) => {
      const slide = s.slides.find((sl) => sl.id === slideId);
      if (!slide) return s;
      const newObjs = slide.objects
        .filter((o) => ids.includes(o.id))
        .map((o) => ({
          ...o,
          id: `${o.id}-copy-${Math.random().toString(36).slice(2, 8)}`,
          name: `${o.name} copy`,
          x: o.x + 16,
          y: o.y + 16,
        }));
      return {
        slides: mutate(s.slides, (sl) =>
          sl.id === slideId ? { ...sl, objects: [...sl.objects, ...newObjs] } : sl,
        ),
        selectedIds: newObjs.map((o) => o.id),
      };
    }),

  reorderObjects: (slideId, fromIndex, toIndex) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) => {
        if (sl.id !== slideId) return sl;
        const arr = [...sl.objects];
        const [moved] = arr.splice(fromIndex, 1);
        arr.splice(toIndex, 0, moved);
        return { ...sl, objects: arr };
      }),
    })),

  setSelection: (ids) => set({ selectedIds: ids }),
  toggleSelection: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((x) => x !== id)
        : [...s.selectedIds, id],
    })),
  clearSelection: () => set({ selectedIds: [] }),

  alignObjects: (slideId, ids, dir, toCanvas) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) => {
        if (sl.id !== slideId) return sl;
        const targets = sl.objects.filter((o) => ids.includes(o.id));
        if (!targets.length) return sl;

        let bounds = { left: 0, right: sl.width, top: 0, bottom: sl.height };
        if (!toCanvas) {
          const left = Math.min(...targets.map((o) => o.x));
          const top = Math.min(...targets.map((o) => o.y));
          const right = Math.max(...targets.map((o) => o.x + o.width));
          const bottom = Math.max(...targets.map((o) => o.y + o.height));
          bounds = { left, right, top, bottom };
        }

        return {
          ...sl,
          objects: sl.objects.map((o) => {
            if (!ids.includes(o.id)) return o;
            let { x, y } = o;
            if (dir === "left") x = bounds.left;
            if (dir === "right") x = bounds.right - o.width;
            if (dir === "hcenter") x = (bounds.left + bounds.right) / 2 - o.width / 2;
            if (dir === "top") y = bounds.top;
            if (dir === "bottom") y = bounds.bottom - o.height;
            if (dir === "vcenter") y = (bounds.top + bounds.bottom) / 2 - o.height / 2;
            return { ...o, x, y };
          }),
        };
      }),
    })),

  distributeObjects: (slideId, ids, dir) =>
    set((s) => ({
      slides: mutate(s.slides, (sl) => {
        if (sl.id !== slideId) return sl;
        const targets = sl.objects.filter((o) => ids.includes(o.id));
        if (targets.length < 3) return sl;
        const sorted = [...targets].sort((a, b) =>
          dir === "horizontal" ? a.x - b.x : a.y - b.y,
        );
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const totalSpan =
          dir === "horizontal"
            ? last.x + last.width - first.x
            : last.y + last.height - first.y;
        const totalItems = sorted.reduce(
          (sum, o) => sum + (dir === "horizontal" ? o.width : o.height),
          0,
        );
        const gap = (totalSpan - totalItems) / (sorted.length - 1);

        let cursor =
          dir === "horizontal" ? first.x + first.width : first.y + first.height;
        const positions = new Map<string, number>();
        for (let i = 1; i < sorted.length - 1; i++) {
          cursor += gap;
          positions.set(sorted[i].id, cursor);
          cursor += dir === "horizontal" ? sorted[i].width : sorted[i].height;
        }

        return {
          ...sl,
          objects: sl.objects.map((o) => {
            if (!positions.has(o.id)) return o;
            const p = positions.get(o.id)!;
            return dir === "horizontal" ? { ...o, x: p } : { ...o, y: p };
          }),
        };
      }),
    })),
}));
