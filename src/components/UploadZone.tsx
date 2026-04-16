import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileCode2, Loader2 } from "lucide-react";
import { parseHtmlToSlide, readFileAsText } from "../lib/htmlParser";
import { useEditor } from "../store/editorStore";

const MAX_FILES = 10;

interface UploadZoneProps {
  compact?: boolean; // rendered inside toolbar vs standalone empty state
}

export function UploadZone({ compact = false }: UploadZoneProps) {
  const [hover, setHover] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const addSlides = useEditor((s) => s.addSlides);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files)
        .filter((f) => /\.html?$/i.test(f.name))
        .slice(0, MAX_FILES);

      if (!arr.length) {
        setError("HTML 파일을 선택하세요.");
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const slides = await Promise.all(
          arr.map(async (f) => parseHtmlToSlide(await readFileAsText(f), f.name)),
        );
        addSlides(slides);
      } catch (err) {
        console.error(err);
        setError("파싱 실패: " + (err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [addSlides],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setHover(false);
      if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  if (compact) {
    return (
      <>
        <input
          ref={inputRef}
          type="file"
          accept=".html,.htm"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#21262D] hover:bg-[#30363D] text-sm text-white border border-edge"
          disabled={loading}
        >
          {loading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <UploadCloud size={14} />
          )}
          HTML 추가
        </button>
      </>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={onDrop}
      className={`h-full w-full flex items-center justify-center transition-colors ${
        hover ? "bg-[#1D395E]/50" : "bg-bg"
      }`}
    >
      <div className="text-center max-w-md px-8 py-16 border-2 border-dashed border-edge rounded-2xl bg-panel/50">
        <div className="flex justify-center mb-6">
          <div className="p-4 rounded-full bg-[#1D395E]/30 border border-[#4B63AD]/30">
            {loading ? (
              <Loader2 size={36} className="text-accent animate-spin" />
            ) : (
              <FileCode2 size={36} className="text-accent" />
            )}
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          HTML 파일을 올려주세요
        </h2>
        <p className="text-sm text-muted mb-6">
          한 번에 최대 {MAX_FILES}개의 HTML 파일을 드래그하거나 선택하세요.
          <br />
          각 파일이 개별 슬라이드로 변환됩니다.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".html,.htm"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="px-6 py-3 rounded-lg bg-accent hover:bg-accent/90 text-black font-semibold inline-flex items-center gap-2 transition-colors"
          disabled={loading}
        >
          <UploadCloud size={18} />
          파일 선택
        </button>

        {error && (
          <p className="mt-4 text-sm text-red-400">{error}</p>
        )}

        <p className="mt-6 text-xs text-muted">
          💡 드래그앤드롭도 가능합니다
        </p>
      </div>
    </div>
  );
}
