import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Type,
  Square,
  Image as ImageIcon,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useEditor } from "../store/editorStore";
import type { EditableObject } from "../lib/types";

const ObjectIcon = ({ type }: { type: EditableObject["type"] }) => {
  if (type === "text") return <Type size={13} className="text-sky-400" />;
  if (type === "shape") return <Square size={13} className="text-purple-400" />;
  return <ImageIcon size={13} className="text-emerald-400" />;
};

export function LayerPanel() {
  const slides = useEditor((s) => s.slides);
  const activeId = useEditor((s) => s.activeSlideId);
  const selectedIds = useEditor((s) => s.selectedIds);
  const setSelection = useEditor((s) => s.setSelection);
  const updateObject = useEditor((s) => s.updateObject);
  const removeObjects = useEditor((s) => s.removeObjects);
  const reorderObjects = useEditor((s) => s.reorderObjects);

  const slide = slides.find((s) => s.id === activeId);
  if (!slide) {
    return (
      <div className="p-4 text-xs text-muted">슬라이드를 선택하세요.</div>
    );
  }

  // Display top-to-bottom (reverse of render order — last rendered = on top)
  const layers = [...slide.objects].reverse();

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 text-[11px] font-semibold text-muted uppercase tracking-wide border-b border-edge">
        레이어 ({slide.objects.length})
      </div>

      <div className="flex-1 overflow-y-auto">
        {layers.map((o, idx) => {
          const realIndex = slide.objects.length - 1 - idx;
          const isSelected = selectedIds.includes(o.id);
          return (
            <div
              key={o.id}
              onClick={(e) => {
                if (e.shiftKey) {
                  setSelection(
                    isSelected
                      ? selectedIds.filter((x) => x !== o.id)
                      : [...selectedIds, o.id],
                  );
                } else {
                  setSelection([o.id]);
                }
              }}
              className={`group flex items-center gap-1.5 px-2 py-1.5 text-[12px] cursor-pointer border-l-2 ${
                isSelected
                  ? "bg-[#1D395E]/60 border-accent text-white"
                  : "border-transparent hover:bg-[#21262D] text-gray-300"
              }`}
            >
              <ObjectIcon type={o.type} />
              <span className="truncate flex-1" title={o.name}>
                {o.name}
              </span>

              <button
                className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  if (realIndex < slide.objects.length - 1)
                    reorderObjects(slide.id, realIndex, realIndex + 1);
                }}
                title="위로"
              >
                <ChevronUp size={12} />
              </button>
              <button
                className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  if (realIndex > 0)
                    reorderObjects(slide.id, realIndex, realIndex - 1);
                }}
                title="아래로"
              >
                <ChevronDown size={12} />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateObject(slide.id, o.id, { locked: !o.locked });
                }}
                className="p-0.5 hover:text-white"
                title={o.locked ? "잠금 해제" : "잠금"}
              >
                {o.locked ? <Lock size={12} /> : <Unlock size={12} className="opacity-40 group-hover:opacity-100" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateObject(slide.id, o.id, { visible: !o.visible });
                }}
                className="p-0.5 hover:text-white"
                title={o.visible ? "숨기기" : "표시"}
              >
                {o.visible ? (
                  <Eye size={12} className="opacity-60 group-hover:opacity-100" />
                ) : (
                  <EyeOff size={12} className="text-muted" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeObjects(slide.id, [o.id]);
                }}
                className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400"
                title="삭제"
              >
                <Trash2 size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
