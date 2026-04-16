import { useEffect } from "react";
import { useEditor } from "../store/editorStore";

/**
 * Global keyboard shortcuts.
 * - Delete / Backspace → remove selected
 * - Cmd/Ctrl+D       → duplicate selected
 * - Arrow keys       → nudge by 1px (10px with Shift)
 * - Escape           → clear selection
 */
export function useKeyboard() {
  const selectedIds = useEditor((s) => s.selectedIds);
  const activeId = useEditor((s) => s.activeSlideId);
  const slides = useEditor((s) => s.slides);
  const removeObjects = useEditor((s) => s.removeObjects);
  const duplicateObjects = useEditor((s) => s.duplicateObjects);
  const updateObject = useEditor((s) => s.updateObject);
  const clearSelection = useEditor((s) => s.clearSelection);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const slide = slides.find((s) => s.id === activeId);
      if (!slide) return;

      if (e.key === "Escape") {
        clearSelection();
        return;
      }

      if (selectedIds.length === 0) return;

      if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length) {
        e.preventDefault();
        removeObjects(slide.id, selectedIds);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateObjects(slide.id, selectedIds);
        return;
      }

      const nudge = e.shiftKey ? 10 : 1;
      let dx = 0,
        dy = 0;
      if (e.key === "ArrowLeft") dx = -nudge;
      if (e.key === "ArrowRight") dx = nudge;
      if (e.key === "ArrowUp") dy = -nudge;
      if (e.key === "ArrowDown") dy = nudge;

      if (dx || dy) {
        e.preventDefault();
        for (const id of selectedIds) {
          const obj = slide.objects.find((o) => o.id === id);
          if (obj) updateObject(slide.id, id, { x: obj.x + dx, y: obj.y + dy });
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    selectedIds,
    activeId,
    slides,
    removeObjects,
    duplicateObjects,
    updateObject,
    clearSelection,
  ]);
}
