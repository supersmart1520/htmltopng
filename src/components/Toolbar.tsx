import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Download,
  DownloadCloud,
  Copy,
  Trash2,
  Plus,
  PanelLeft,
  PanelRight,
  Type as TypeIcon,
  Square as SquareIcon,
} from "lucide-react";
import { useEditor } from "../store/editorStore";
import { UploadZone } from "./UploadZone";
import type { CanvasHandle } from "./CanvasStage";
import type { AlignDirection, EditableObject } from "../lib/types";

interface Props {
  canvasRef: React.RefObject<CanvasHandle | null>;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

const alignButtons: { dir: AlignDirection; icon: React.ReactNode; label: string }[] = [
  { dir: "left", icon: <AlignLeft size={15} />, label: "왼쪽" },
  { dir: "hcenter", icon: <AlignCenter size={15} />, label: "수평 가운데" },
  { dir: "right", icon: <AlignRight size={15} />, label: "오른쪽" },
  { dir: "top", icon: <AlignStartVertical size={15} />, label: "위" },
  { dir: "vcenter", icon: <AlignCenterVertical size={15} />, label: "수직 가운데" },
  { dir: "bottom", icon: <AlignEndVertical size={15} />, label: "아래" },
];

export function Toolbar({ canvasRef, onToggleLeft, onToggleRight }: Props) {
  const slides = useEditor((s) => s.slides);
  const activeId = useEditor((s) => s.activeSlideId);
  const selectedIds = useEditor((s) => s.selectedIds);
  const alignObjects = useEditor((s) => s.alignObjects);
  const distributeObjects = useEditor((s) => s.distributeObjects);
  const duplicateObjects = useEditor((s) => s.duplicateObjects);
  const removeObjects = useEditor((s) => s.removeObjects);
  const addObject = useEditor((s) => s.addObject);

  const slide = slides.find((s) => s.id === activeId);
  const canAlign = slide && selectedIds.length >= 1;
  const canDistribute = slide && selectedIds.length >= 3;
  const canDuplicate = slide && selectedIds.length >= 1;

  const doAlign = (dir: AlignDirection) => {
    if (!slide) return;
    // Single selection aligns against canvas; multi against group
    alignObjects(slide.id, selectedIds, dir, selectedIds.length === 1);
  };

  const addShape = () => {
    if (!slide) return;
    const s = slide;
    const obj: EditableObject = {
      id: `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: "shape",
      name: "새 사각형",
      visible: true,
      locked: false,
      x: Math.round(s.width / 2 - 150),
      y: Math.round(s.height / 2 - 100),
      width: 300,
      height: 200,
      rotation: 0,
      opacity: 1,
      fill: "#4B63AD",
      stroke: "",
      strokeWidth: 0,
      cornerRadius: 12,
    };
    addObject(s.id, obj);
  };

  const addText = () => {
    if (!slide) return;
    const s = slide;
    const obj: EditableObject = {
      id: `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: "text",
      name: "새 텍스트",
      visible: true,
      locked: false,
      x: Math.round(s.width / 2 - 200),
      y: Math.round(s.height / 2 - 40),
      width: 400,
      height: 80,
      rotation: 0,
      opacity: 1,
      text: "텍스트를 입력하세요",
      fontFamily: "Pretendard Variable",
      fontSize: 48,
      fontWeight: 700,
      fontStyle: "normal",
      color: "#ffffff",
      textAlign: "center",
      letterSpacing: 0,
      lineHeight: 1.3,
    };
    addObject(s.id, obj);
  };

  const exportOne = async () => {
    const url = await canvasRef.current?.exportPNG(2);
    if (!url || !slide) return;
    downloadDataURL(url, `${slide.name}.png`);
  };

  const exportAll = async () => {
    const items = await canvasRef.current?.exportAllPNGs(2);
    if (!items) return;
    items.forEach((it, i) => {
      setTimeout(() => downloadDataURL(it.dataURL, `${it.name}.png`), i * 150);
    });
  };

  return (
    <div className="h-12 bg-panel border-b border-edge flex items-center px-2 gap-1 text-xs">
      <button
        onClick={onToggleLeft}
        className="p-1.5 hover:bg-[#21262D] rounded text-muted hover:text-white"
        title="레이어 패널 토글"
      >
        <PanelLeft size={16} />
      </button>

      <span className="font-semibold text-white px-2">HTML-to-Edit</span>

      <Sep />

      <UploadZone compact />

      <Sep />

      <IconBtn onClick={addText} title="텍스트 추가" disabled={!slide}>
        <TypeIcon size={15} />
      </IconBtn>
      <IconBtn onClick={addShape} title="사각형 추가" disabled={!slide}>
        <SquareIcon size={15} />
      </IconBtn>

      <Sep />

      {/* Alignment */}
      {alignButtons.map((b) => (
        <IconBtn
          key={b.dir}
          onClick={() => doAlign(b.dir)}
          disabled={!canAlign}
          title={`${b.label} 정렬 (${selectedIds.length > 1 ? "그룹" : "캔버스"})`}
        >
          {b.icon}
        </IconBtn>
      ))}

      <Sep />

      <IconBtn
        onClick={() =>
          slide && distributeObjects(slide.id, selectedIds, "horizontal")
        }
        disabled={!canDistribute}
        title="수평 균등 배분"
      >
        <AlignHorizontalDistributeCenter size={15} />
      </IconBtn>
      <IconBtn
        onClick={() =>
          slide && distributeObjects(slide.id, selectedIds, "vertical")
        }
        disabled={!canDistribute}
        title="수직 균등 배분"
      >
        <AlignVerticalDistributeCenter size={15} />
      </IconBtn>

      <Sep />

      <IconBtn
        onClick={() => slide && duplicateObjects(slide.id, selectedIds)}
        disabled={!canDuplicate}
        title="복제 (Cmd+D)"
      >
        <Copy size={15} />
      </IconBtn>
      <IconBtn
        onClick={() => slide && removeObjects(slide.id, selectedIds)}
        disabled={!canDuplicate}
        title="삭제 (Delete)"
      >
        <Trash2 size={15} />
      </IconBtn>

      <div className="flex-1" />

      <button
        onClick={exportOne}
        disabled={!slide}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#21262D] hover:bg-[#30363D] border border-edge text-white disabled:opacity-40"
        title="현재 슬라이드 PNG 저장"
      >
        <Download size={14} /> PNG
      </button>
      <button
        onClick={exportAll}
        disabled={slides.length === 0}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent hover:bg-accent/90 text-black font-semibold disabled:opacity-40"
        title="모든 슬라이드 일괄 저장"
      >
        <DownloadCloud size={14} /> 전체 저장 ({slides.length})
      </button>

      <Sep />

      <button
        onClick={onToggleRight}
        className="p-1.5 hover:bg-[#21262D] rounded text-muted hover:text-white"
        title="속성 패널 토글"
      >
        <PanelRight size={16} />
      </button>
    </div>
  );
}

const IconBtn: React.FC<React.PropsWithChildren<{
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
}>> = ({ onClick, disabled, title, children }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={title}
    className="p-1.5 hover:bg-[#21262D] rounded text-muted hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
  >
    {children}
  </button>
);

const Sep = () => <div className="w-px h-5 bg-edge mx-0.5" />;

function downloadDataURL(dataURL: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataURL;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Silence unused import warning
void Plus;
