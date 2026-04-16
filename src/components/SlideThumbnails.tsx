import { X } from "lucide-react";
import { useEditor } from "../store/editorStore";
import type { Slide } from "../lib/types";

export function SlideThumbnails() {
  const slides = useEditor((s) => s.slides);
  const activeId = useEditor((s) => s.activeSlideId);
  const setActive = useEditor((s) => s.setActiveSlide);
  const remove = useEditor((s) => s.removeSlide);

  if (slides.length === 0) return null;

  return (
    <div className="h-24 bg-panel border-t border-edge flex items-center px-3 gap-3 overflow-x-auto">
      {slides.map((slide, idx) => (
        <SlideThumb
          key={slide.id}
          slide={slide}
          index={idx + 1}
          active={slide.id === activeId}
          onClick={() => setActive(slide.id)}
          onRemove={() => remove(slide.id)}
        />
      ))}
    </div>
  );
}

function SlideThumb({
  slide,
  index,
  active,
  onClick,
  onRemove,
}: {
  slide: Slide;
  index: number;
  active: boolean;
  onClick: () => void;
  onRemove: () => void;
}) {
  const h = 64;
  const w = Math.round((slide.width / slide.height) * h);

  return (
    <div className="relative flex-shrink-0 group">
      <button
        onClick={onClick}
        className={`block rounded overflow-hidden border-2 ${
          active ? "border-accent" : "border-edge hover:border-[#4B63AD]"
        }`}
        style={{ width: w, height: h, background: slide.background }}
        title={slide.name}
      >
        <MiniRender slide={slide} displayW={w} displayH={h} />
      </button>
      <div
        className={`text-[10px] mt-1 text-center truncate ${
          active ? "text-accent font-semibold" : "text-muted"
        }`}
        style={{ width: w }}
        title={slide.name}
      >
        {index}. {slide.name}
      </div>
      <button
        onClick={onRemove}
        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        title="슬라이드 삭제"
      >
        <X size={10} />
      </button>
    </div>
  );
}

// Minimal SVG-based mini render — draws colored rects and text silhouettes
function MiniRender({
  slide,
  displayW,
  displayH,
}: {
  slide: Slide;
  displayW: number;
  displayH: number;
}) {
  const sx = displayW / slide.width;
  const sy = displayH / slide.height;

  return (
    <svg
      width={displayW}
      height={displayH}
      viewBox={`0 0 ${displayW} ${displayH}`}
    >
      {slide.objects
        .filter((o) => o.visible)
        .map((o) => {
          if (o.type === "text") {
            return (
              <rect
                key={o.id}
                x={o.x * sx}
                y={o.y * sy}
                width={o.width * sx}
                height={Math.max(1, o.height * sy)}
                fill={o.color}
                opacity={o.opacity * 0.4}
                rx={1}
              />
            );
          }
          if (o.type === "shape") {
            return (
              <rect
                key={o.id}
                x={o.x * sx}
                y={o.y * sy}
                width={o.width * sx}
                height={o.height * sy}
                fill={o.fill}
                opacity={o.opacity}
                rx={Math.min(o.cornerRadius * sx, (o.width * sx) / 2)}
              />
            );
          }
          return (
            <rect
              key={o.id}
              x={o.x * sx}
              y={o.y * sy}
              width={o.width * sx}
              height={o.height * sy}
              fill="#666"
              opacity={o.opacity * 0.6}
            />
          );
        })}
    </svg>
  );
}
