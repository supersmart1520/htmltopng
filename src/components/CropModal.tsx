import { useState, useCallback } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { X } from "lucide-react";

interface Props {
  src: string;
  onClose: () => void;
  onConfirm: (dataURL: string) => void;
}

const ASPECTS = [
  { label: "자유", value: undefined },
  { label: "1:1", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "3:4", value: 3 / 4 },
  { label: "16:9", value: 16 / 9 },
];

export function CropModal({ src, onClose, onConfirm }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState<number | undefined>(1);
  const [areaPixels, setAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_: Area, px: Area) => {
    setAreaPixels(px);
  }, []);

  const doCrop = async () => {
    if (!areaPixels) return;
    const dataURL = await getCroppedDataURL(src, areaPixels);
    onConfirm(dataURL);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-8">
      <div className="bg-panel rounded-xl border border-edge w-full max-w-3xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-edge">
          <h3 className="text-sm font-semibold text-white">이미지 자르기</h3>
          <button onClick={onClose} className="p-1 hover:text-white text-muted">
            <X size={18} />
          </button>
        </div>

        <div className="relative flex-1 bg-[#010409] min-h-[400px]">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            objectFit="contain"
          />
        </div>

        <div className="p-4 space-y-3 border-t border-edge">
          <div className="flex gap-1.5 flex-wrap">
            {ASPECTS.map((a) => (
              <button
                key={a.label}
                onClick={() => setAspect(a.value)}
                className={`px-3 py-1.5 text-xs rounded border border-edge ${
                  aspect === a.value
                    ? "bg-accent text-black border-accent"
                    : "hover:bg-[#21262D] text-white"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-muted w-12">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs text-muted w-10 text-right">
              {zoom.toFixed(2)}x
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs rounded border border-edge hover:bg-[#21262D] text-white"
            >
              취소
            </button>
            <button
              onClick={doCrop}
              className="px-4 py-2 text-xs rounded bg-accent text-black font-semibold hover:bg-accent/90"
            >
              적용
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

async function getCroppedDataURL(src: string, area: Area): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(
    img,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    area.width,
    area.height,
  );
  return canvas.toDataURL("image/png");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
}
