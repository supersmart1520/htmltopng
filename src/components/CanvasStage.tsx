import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from "react";
import { Stage, Layer, Rect, Text, Image as KImage, Transformer, Group } from "react-konva";
import type Konva from "konva";
import useImage from "use-image";
import type { EditableObject, ImageObject, ShapeObject, TextObject } from "../lib/types";
import { useEditor } from "../store/editorStore";

// ============================================================================
// CanvasStage — renders the active slide with Konva and wires up interactions.
// Uses letterbox-style auto-fit: canvas scales to fit its container while
// preserving the 1080x1350 (or whatever) aspect ratio.
// ============================================================================

export interface CanvasHandle {
  exportPNG: (pixelRatio?: number) => Promise<string | null>;
  exportAllPNGs: (pixelRatio?: number) => Promise<{ name: string; dataURL: string }[]>;
}

export const CanvasStage = forwardRef<CanvasHandle>((_, ref) => {
  const slides = useEditor((s) => s.slides);
  const activeId = useEditor((s) => s.activeSlideId);
  const selectedIds = useEditor((s) => s.selectedIds);
  const setSelection = useEditor((s) => s.setSelection);
  const updateObject = useEditor((s) => s.updateObject);

  const slide = slides.find((s) => s.id === activeId) ?? null;

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // Observe container for resize
  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver(([entry]) => {
      setContainerSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  // Compute fit-scale
  const fit = (() => {
    if (!slide) return { scale: 1, offsetX: 0, offsetY: 0 };
    const pad = 48;
    const availW = Math.max(100, containerSize.width - pad * 2);
    const availH = Math.max(100, containerSize.height - pad * 2);
    const scale = Math.min(availW / slide.width, availH / slide.height, 1);
    const offsetX = (containerSize.width - slide.width * scale) / 2;
    const offsetY = (containerSize.height - slide.height * scale) / 2;
    return { scale, offsetX, offsetY };
  })();

  // Wire Transformer to selection
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    const nodes = selectedIds
      .map((id) => stage.findOne("#" + id))
      .filter(Boolean) as Konva.Node[];

    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, slide]);

  // Expose export handles
  useImperativeHandle(ref, () => ({
    exportPNG: async (pixelRatio = 2) => {
      const stage = stageRef.current;
      if (!stage || !slide) return null;
      return renderSlideToDataURL(slide, pixelRatio);
    },
    exportAllPNGs: async (pixelRatio = 2) => {
      const out: { name: string; dataURL: string }[] = [];
      for (const s of slides) {
        const url = await renderSlideToDataURL(s, pixelRatio);
        if (url) out.push({ name: s.name, dataURL: url });
      }
      return out;
    },
  }));

  if (!slide) return null;

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    // Clicked on background (stage itself or the slide bg rect)
    const target = e.target;
    if (target === e.target.getStage() || target.name() === "slide-bg") {
      setSelection([]);
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden bg-[#010409]"
    >
      {/* Viewport hint */}
      <div className="absolute top-3 left-3 text-[11px] text-muted z-10 pointer-events-none">
        {slide.width} × {slide.height}px · {(fit.scale * 100).toFixed(0)}%
      </div>

      {containerSize.width > 0 && (
        <Stage
          ref={stageRef}
          width={containerSize.width}
          height={containerSize.height}
          onMouseDown={handleStageClick}
          onTouchStart={handleStageClick}
        >
          <Layer
            scaleX={fit.scale}
            scaleY={fit.scale}
            x={fit.offsetX}
            y={fit.offsetY}
          >
            {/* Slide background */}
            <Rect
              name="slide-bg"
              x={0}
              y={0}
              width={slide.width}
              height={slide.height}
              fill={slide.background}
              shadowColor="#000"
              shadowBlur={32}
              shadowOpacity={0.5}
            />

            {slide.objects
              .filter((o) => o.visible)
              .map((obj) => (
                <ObjectNode
                  key={obj.id}
                  obj={obj}
                  selected={selectedIds.includes(obj.id)}
                  onSelect={(shift) => {
                    if (shift) {
                      setSelection(
                        selectedIds.includes(obj.id)
                          ? selectedIds.filter((x) => x !== obj.id)
                          : [...selectedIds, obj.id],
                      );
                    } else {
                      setSelection([obj.id]);
                    }
                  }}
                  onChange={(patch) =>
                    updateObject(slide.id, obj.id, patch)
                  }
                />
              ))}

            <Transformer
              ref={trRef}
              rotateEnabled
              anchorSize={8}
              borderStroke="#FF6B35"
              anchorStroke="#FF6B35"
              anchorFill="#0D1117"
              borderDash={[4, 4]}
              keepRatio={false}
            />
          </Layer>
        </Stage>
      )}
    </div>
  );
});

// ============================================================================
// ObjectNode — renders one EditableObject with full drag/resize wiring
// ============================================================================

function ObjectNode({
  obj,
  selected,
  onSelect,
  onChange,
}: {
  obj: EditableObject;
  selected: boolean;
  onSelect: (shift: boolean) => void;
  onChange: (patch: Partial<EditableObject>) => void;
}) {
  const commonProps = {
    id: obj.id,
    x: obj.x,
    y: obj.y,
    rotation: obj.rotation,
    opacity: obj.opacity,
    draggable: !obj.locked,
    onClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true;
      onSelect(e.evt.shiftKey);
    },
    onTap: (e: Konva.KonvaEventObject<TouchEvent>) => {
      e.cancelBubble = true;
      onSelect(false);
    },
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      onChange({ x: Math.round(e.target.x()), y: Math.round(e.target.y()) });
    },
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
      const node = e.target;
      const sX = node.scaleX();
      const sY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      onChange({
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        width: Math.max(10, Math.round(obj.width * sX)),
        height: Math.max(10, Math.round(obj.height * sY)),
        rotation: node.rotation(),
      });
    },
  };
  void selected;

  if (obj.type === "text") return <TextNode obj={obj} common={commonProps} />;
  if (obj.type === "shape") return <ShapeNode obj={obj} common={commonProps} />;
  return <ImageNode obj={obj} common={commonProps} />;
}

function TextNode({ obj, common }: { obj: TextObject; common: Record<string, unknown> }) {
  return (
    <Text
      {...common}
      text={obj.text}
      width={obj.autoWidth ? undefined : obj.width}
      height={obj.autoWidth ? undefined : obj.height}
      fontSize={obj.fontSize}
      fontFamily={obj.fontFamily}
      fontStyle={
        obj.fontStyle === "italic" ? "italic" : obj.fontWeight >= 600 ? "bold" : "normal"
      }
      fill={obj.color}
      align={obj.textAlign}
      letterSpacing={obj.letterSpacing}
      lineHeight={obj.lineHeight}
      verticalAlign="top"
    />
  );
}

function ShapeNode({ obj, common }: { obj: ShapeObject; common: Record<string, unknown> }) {
  return (
    <Rect
      {...common}
      width={obj.width}
      height={obj.height}
      fill={obj.fill}
      stroke={obj.stroke || undefined}
      strokeWidth={obj.strokeWidth}
      cornerRadius={obj.cornerRadius}
    />
  );
}

function ImageNode({ obj, common }: { obj: ImageObject; common: Record<string, unknown> }) {
  const [img] = useImage(obj.src, "anonymous");
  return (
    <Group {...common}>
      <KImage
        image={img}
        width={obj.width}
        height={obj.height}
        listening={false}
      />
      {obj.overlayOpacity && obj.overlayOpacity > 0 && (
        <Rect
          width={obj.width}
          height={obj.height}
          fill={obj.overlayColor || "#000000"}
          opacity={obj.overlayOpacity}
          listening={false}
        />
      )}
      {/* Invisible hit layer so the whole group is draggable/clickable */}
      <Rect width={obj.width} height={obj.height} fill="transparent" />
    </Group>
  );
}

// ============================================================================
// Offscreen export — build a temporary stage at natural size and toDataURL it.
// ============================================================================

async function renderSlideToDataURL(
  slide: import("../lib/types").Slide,
  pixelRatio: number,
): Promise<string> {
  // Dynamic import so we don't pull Konva at module scope twice.
  const Konva = (await import("konva")).default;

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-999999px";
  document.body.appendChild(container);

  const stage = new Konva.Stage({
    container,
    width: slide.width,
    height: slide.height,
  });
  const layer = new Konva.Layer();
  stage.add(layer);

  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: slide.width,
      height: slide.height,
      fill: slide.background,
    }),
  );

  // Preload all images first
  const imgMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    slide.objects
      .filter((o): o is ImageObject => o.type === "image")
      .map(
        (o) =>
          new Promise<void>((resolve) => {
            const i = new Image();
            i.crossOrigin = "anonymous";
            i.onload = () => {
              imgMap.set(o.id, i);
              resolve();
            };
            i.onerror = () => resolve();
            i.src = o.src;
          }),
      ),
  );

  for (const obj of slide.objects) {
    if (!obj.visible) continue;
    if (obj.type === "shape") {
      layer.add(
        new Konva.Rect({
          x: obj.x,
          y: obj.y,
          width: obj.width,
          height: obj.height,
          rotation: obj.rotation,
          opacity: obj.opacity,
          fill: obj.fill,
          stroke: obj.stroke || undefined,
          strokeWidth: obj.strokeWidth,
          cornerRadius: obj.cornerRadius,
        }),
      );
    } else if (obj.type === "text") {
      layer.add(
        new Konva.Text({
          x: obj.x,
          y: obj.y,
          width: obj.autoWidth ? undefined : obj.width,
          height: obj.autoWidth ? undefined : obj.height,
          rotation: obj.rotation,
          opacity: obj.opacity,
          text: obj.text,
          fontSize: obj.fontSize,
          fontFamily: obj.fontFamily,
          fontStyle:
            obj.fontStyle === "italic"
              ? "italic"
              : obj.fontWeight >= 600
                ? "bold"
                : "normal",
          fill: obj.color,
          align: obj.textAlign,
          letterSpacing: obj.letterSpacing,
          lineHeight: obj.lineHeight,
        }),
      );
    } else if (obj.type === "image") {
      const img = imgMap.get(obj.id);
      if (img) {
        layer.add(
          new Konva.Image({
            x: obj.x,
            y: obj.y,
            width: obj.width,
            height: obj.height,
            rotation: obj.rotation,
            opacity: obj.opacity,
            image: img,
          }),
        );
        if (obj.overlayOpacity && obj.overlayOpacity > 0) {
          layer.add(
            new Konva.Rect({
              x: obj.x,
              y: obj.y,
              width: obj.width,
              height: obj.height,
              rotation: obj.rotation,
              fill: obj.overlayColor || "#000000",
              opacity: obj.overlayOpacity,
            }),
          );
        }
      }
    }
  }

  layer.draw();
  const dataURL = stage.toDataURL({ pixelRatio, mimeType: "image/png" });
  stage.destroy();
  container.remove();
  return dataURL;
}
