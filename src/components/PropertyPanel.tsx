import { useState } from "react";
import { Crop, Image as ImageIcon, Type as TypeIcon, Square as SquareIcon } from "lucide-react";
import { useEditor } from "../store/editorStore";
import type {
  EditableObject,
  ImageObject,
  ShapeObject,
  TextObject,
} from "../lib/types";
import { CropModal } from "./CropModal";

// ============================================================================
// Small field components
// ============================================================================

const Label: React.FC<React.PropsWithChildren<{ hint?: string }>> = ({ children, hint }) => (
  <label className="block text-[10.5px] uppercase tracking-wider text-muted mb-1" title={hint}>
    {children}
  </label>
);

const Row: React.FC<React.PropsWithChildren> = ({ children }) => (
  <div className="flex gap-2 items-end">{children}</div>
);

const NumberField: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}> = ({ label, value, onChange, step = 1, min, max }) => (
  <div className="flex-1 min-w-0">
    <Label>{label}</Label>
    <input
      type="number"
      value={Math.round(value * 100) / 100}
      step={step}
      min={min}
      max={max}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v)) onChange(v);
      }}
    />
  </div>
);

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
}> = ({ label, value, onChange }) => {
  const clean = /^#/.test(value) ? value : "#000000";
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={clean.slice(0, 7)}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 font-mono text-xs"
        />
      </div>
    </div>
  );
};

const SectionTitle: React.FC<React.PropsWithChildren<{ icon?: React.ReactNode }>> = ({ children, icon }) => (
  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted uppercase tracking-wider px-3 pt-4 pb-2">
    {icon} {children}
  </div>
);

// ============================================================================
// Main PropertyPanel
// ============================================================================

export function PropertyPanel() {
  const slides = useEditor((s) => s.slides);
  const activeId = useEditor((s) => s.activeSlideId);
  const selectedIds = useEditor((s) => s.selectedIds);
  const updateObject = useEditor((s) => s.updateObject);
  const updateSlide = useEditor((s) => s.updateSlide);

  const slide = slides.find((s) => s.id === activeId);
  if (!slide) return null;

  if (selectedIds.length === 0) {
    // Slide-level properties
    return (
      <div className="p-3 text-xs">
        <SectionTitle icon={<SquareIcon size={13} />}>슬라이드</SectionTitle>
        <div className="px-3 space-y-3">
          <div>
            <Label>이름</Label>
            <input
              type="text"
              value={slide.name}
              onChange={(e) => updateSlide(slide.id, { name: e.target.value })}
            />
          </div>
          <Row>
            <NumberField
              label="가로"
              value={slide.width}
              onChange={(v) => updateSlide(slide.id, { width: Math.round(v) })}
              min={100}
            />
            <NumberField
              label="세로"
              value={slide.height}
              onChange={(v) => updateSlide(slide.id, { height: Math.round(v) })}
              min={100}
            />
          </Row>
          <ColorField
            label="배경"
            value={slide.background}
            onChange={(v) => updateSlide(slide.id, { background: v })}
          />
          <p className="text-[11px] text-muted pt-2">
            💡 오브젝트를 선택하면 속성 편집이 가능합니다.
          </p>
        </div>
      </div>
    );
  }

  if (selectedIds.length > 1) {
    return (
      <div className="p-6 text-xs text-muted text-center">
        {selectedIds.length}개의 오브젝트가 선택되었습니다.
        <br />
        단일 선택 시에만 속성을 편집할 수 있습니다.
      </div>
    );
  }

  const obj = slide.objects.find((o) => o.id === selectedIds[0]);
  if (!obj) return null;

  const update = (patch: Partial<EditableObject>) =>
    updateObject(slide.id, obj.id, patch);

  return (
    <div className="h-full overflow-y-auto pb-6">
      {/* Common — position/size/rotation */}
      <SectionTitle>트랜스폼</SectionTitle>
      <div className="px-3 space-y-3">
        <Row>
          <NumberField label="X" value={obj.x} onChange={(x) => update({ x })} />
          <NumberField label="Y" value={obj.y} onChange={(y) => update({ y })} />
        </Row>
        <Row>
          <NumberField label="W" value={obj.width} onChange={(width) => update({ width })} min={1} />
          <NumberField label="H" value={obj.height} onChange={(height) => update({ height })} min={1} />
        </Row>
        <Row>
          <NumberField label="회전" value={obj.rotation} onChange={(rotation) => update({ rotation })} step={1} />
          <NumberField
            label="투명도"
            value={obj.opacity}
            onChange={(opacity) => update({ opacity })}
            step={0.05}
            min={0}
            max={1}
          />
        </Row>
      </div>

      {obj.type === "text" && <TextProperties obj={obj} update={update} />}
      {obj.type === "shape" && <ShapeProperties obj={obj} update={update} />}
      {obj.type === "image" && <ImageProperties obj={obj} update={update} />}
    </div>
  );
}

// ============================================================================
// Text properties
// ============================================================================
function TextProperties({
  obj,
  update,
}: {
  obj: TextObject;
  update: (p: Partial<EditableObject>) => void;
}) {
  return (
    <>
      <SectionTitle icon={<TypeIcon size={13} />}>텍스트</SectionTitle>
      <div className="px-3 space-y-3">
        <div>
          <Label>내용</Label>
          <textarea
            rows={3}
            value={obj.text}
            onChange={(e) => update({ text: e.target.value })}
            style={{ minHeight: 60, resize: "vertical" }}
          />
        </div>

        <ColorField label="글자색" value={obj.color} onChange={(color) => update({ color })} />

        <Row>
          <NumberField
            label="폰트 크기"
            value={obj.fontSize}
            onChange={(fontSize) => update({ fontSize })}
            min={8}
          />
          <NumberField
            label="굵기"
            value={obj.fontWeight}
            onChange={(fontWeight) => update({ fontWeight })}
            step={100}
            min={100}
            max={900}
          />
        </Row>

        <Row>
          <NumberField
            label="자간"
            value={obj.letterSpacing}
            onChange={(letterSpacing) => update({ letterSpacing })}
            step={0.5}
          />
          <NumberField
            label="행간"
            value={obj.lineHeight}
            onChange={(lineHeight) => update({ lineHeight })}
            step={0.05}
          />
        </Row>

        <div>
          <Label>정렬</Label>
          <div className="flex gap-1">
            {(["left", "center", "right"] as const).map((a) => (
              <button
                key={a}
                onClick={() => update({ textAlign: a })}
                className={`flex-1 py-1.5 text-[11px] border border-edge rounded ${
                  obj.textAlign === a
                    ? "bg-accent text-black border-accent"
                    : "hover:bg-[#21262D]"
                }`}
              >
                {a === "left" ? "왼쪽" : a === "center" ? "가운데" : "오른쪽"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label>폰트</Label>
          <input
            type="text"
            value={obj.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
          />
        </div>
      </div>
    </>
  );
}

// ============================================================================
// Shape properties
// ============================================================================
function ShapeProperties({
  obj,
  update,
}: {
  obj: ShapeObject;
  update: (p: Partial<EditableObject>) => void;
}) {
  return (
    <>
      <SectionTitle icon={<SquareIcon size={13} />}>도형</SectionTitle>
      <div className="px-3 space-y-3">
        <ColorField label="배경색" value={obj.fill} onChange={(fill) => update({ fill })} />
        <Row>
          <NumberField
            label="모서리"
            value={obj.cornerRadius}
            onChange={(cornerRadius) => update({ cornerRadius })}
            min={0}
          />
          <NumberField
            label="테두리 두께"
            value={obj.strokeWidth}
            onChange={(strokeWidth) => update({ strokeWidth })}
            min={0}
          />
        </Row>
        <ColorField label="테두리 색" value={obj.stroke} onChange={(stroke) => update({ stroke })} />
      </div>
    </>
  );
}

// ============================================================================
// Image properties (crop + overlay)
// ============================================================================
function ImageProperties({
  obj,
  update,
}: {
  obj: ImageObject;
  update: (p: Partial<EditableObject>) => void;
}) {
  const [cropOpen, setCropOpen] = useState(false);

  return (
    <>
      <SectionTitle icon={<ImageIcon size={13} />}>이미지</SectionTitle>
      <div className="px-3 space-y-3">
        <button
          onClick={() => setCropOpen(true)}
          className="w-full py-2 rounded-md bg-[#21262D] hover:bg-[#30363D] text-xs text-white border border-edge inline-flex items-center justify-center gap-2"
        >
          <Crop size={13} /> 자르기 (Crop)
        </button>

        <div>
          <Label>오버레이 색상</Label>
          <div className="flex gap-1">
            {[
              { name: "없음", c: "", o: 0 },
              { name: "검정", c: "#000000", o: obj.overlayOpacity || 0.35 },
              { name: "흰색", c: "#ffffff", o: obj.overlayOpacity || 0.35 },
            ].map((opt) => (
              <button
                key={opt.name}
                onClick={() =>
                  update({
                    overlayColor: opt.c,
                    overlayOpacity: opt.o,
                  })
                }
                className={`flex-1 py-1.5 text-[11px] border border-edge rounded ${
                  (obj.overlayColor || "") === opt.c
                    ? "bg-accent text-black border-accent"
                    : "hover:bg-[#21262D]"
                }`}
              >
                {opt.name}
              </button>
            ))}
          </div>
        </div>

        {obj.overlayColor && (
          <div>
            <Label>오버레이 투명도</Label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={obj.overlayOpacity || 0}
                onChange={(e) =>
                  update({ overlayOpacity: parseFloat(e.target.value) })
                }
                className="flex-1"
              />
              <span className="text-[11px] text-muted w-10 text-right">
                {Math.round((obj.overlayOpacity || 0) * 100)}%
              </span>
            </div>
          </div>
        )}

        <div>
          <Label>이미지 주소 (src)</Label>
          <input
            type="text"
            value={obj.src.startsWith("data:") ? "[embedded dataURL]" : obj.src}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      </div>

      {cropOpen && (
        <CropModal
          src={obj.src}
          onClose={() => setCropOpen(false)}
          onConfirm={(dataURL) => {
            update({ src: dataURL });
            setCropOpen(false);
          }}
        />
      )}
    </>
  );
}
