import { useEffect, useRef, useState } from "react";
import { Toolbar } from "./components/Toolbar";
import { LayerPanel } from "./components/LayerPanel";
import { PropertyPanel } from "./components/PropertyPanel";
import { CanvasStage, type CanvasHandle } from "./components/CanvasStage";
import { SlideThumbnails } from "./components/SlideThumbnails";
import { UploadZone } from "./components/UploadZone";
import { useEditor } from "./store/editorStore";
import { useKeyboard } from "./hooks/useKeyboard";
import { parseHtmlToSlide } from "./lib/htmlParser";

export default function App() {
  const canvasRef = useRef<CanvasHandle>(null);
  const slides = useEditor((s) => s.slides);
  const addSlides = useEditor((s) => s.addSlides);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  useKeyboard();

  // Demo mode — auto-load sample cards with ?demo=1
  const demoLoaded = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("demo") !== "1") return;
    if (demoLoaded.current) return;
    demoLoaded.current = true;
    (async () => {
      const files = ["/samples/sample-timeline.html", "/samples/sample-faq.html", "/samples/sample-bgimage.html"];
      const parsed = await Promise.all(
        files.map(async (f) => {
          const html = await fetch(f).then((r) => r.text());
          return parseHtmlToSlide(html, f.split("/").pop()!);
        }),
      );
      addSlides(parsed);
    })();
  }, [addSlides]);

  return (
    <div className="flex flex-col h-screen w-screen bg-bg text-white">
      <Toolbar
        canvasRef={canvasRef}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
      />

      <div className="flex flex-1 overflow-hidden">
        {leftOpen && (
          <aside className="w-60 bg-panel border-r border-edge flex-shrink-0 flex flex-col">
            <LayerPanel />
          </aside>
        )}

        <main className="flex-1 relative overflow-hidden">
          {slides.length === 0 ? (
            <UploadZone />
          ) : (
            <CanvasStage ref={canvasRef} />
          )}
        </main>

        {rightOpen && (
          <aside className="w-72 bg-panel border-l border-edge flex-shrink-0 overflow-hidden">
            <PropertyPanel />
          </aside>
        )}
      </div>

      <SlideThumbnails />
    </div>
  );
}
