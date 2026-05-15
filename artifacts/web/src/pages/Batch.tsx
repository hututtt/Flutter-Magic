import { useState, useRef, useCallback } from "react";
import { useApiConfig } from "@/hooks/useApiConfig";
import { useToast } from "@/hooks/use-toast";
import { ModeChips, ENHANCEMENT_MODES } from "@/components/ModeChips";
import { Button } from "@/components/ui/button";
import { enhanceImage } from "@/lib/gemini";
import JSZip from "jszip";
import {
  Upload,
  X,
  Download,
  Wand2,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Images,
  PackageOpen,
} from "lucide-react";
import { Link } from "wouter";

type FileStatus = "pending" | "processing" | "done" | "error";

interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  originalDataUrl?: string;
  enhancedDataUrl?: string;
  status: FileStatus;
  error?: string;
}

export default function Batch() {
  const { config } = useApiConfig();
  const { toast } = useToast();

  const [items, setItems] = useState<BatchItem[]>([]);
  const [selectedMode, setSelectedMode] = useState(ENHANCEMENT_MODES[0].id);
  const [isRunning, setIsRunning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  const isConfigured = !!config.apiKey;

  const addFiles = useCallback((files: FileList | File[]) => {
    const valid = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!valid.length) return;
    const newItems: BatchItem[] = valid.map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      previewUrl: URL.createObjectURL(file),
      status: "pending",
    }));
    setItems((prev) => [...prev, ...newItems]);
  }, []);

  const removeItem = (id: string) => {
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const readFileAsDataUrl = (file: File): Promise<{ dataUrl: string; mimeType: string }> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({ dataUrl: e.target?.result as string, mimeType: file.type });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleStart = async () => {
    if (!isConfigured) {
      toast({ title: "尚未配置", description: "请先前往设置页面配置 API Key", variant: "destructive" });
      return;
    }
    const pending = items.filter((i) => i.status === "pending" || i.status === "error");
    if (!pending.length) {
      toast({ title: "没有待处理的图片", description: "请先添加图片或重置失败项" });
      return;
    }

    const mode = ENHANCEMENT_MODES.find((m) => m.id === selectedMode)!;
    setIsRunning(true);
    abortRef.current = false;

    for (const item of pending) {
      if (abortRef.current) break;

      setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, status: "processing" } : i));

      try {
        const { dataUrl, mimeType } = await readFileAsDataUrl(item.file);
        const base64 = dataUrl.split(",")[1];
        const enhanced = await enhanceImage({
          apiKey: config.apiKey,
          baseUrl: config.baseUrl,
          model: config.model,
          prompt: mode.prompt,
          base64Image: base64,
          mimeType,
        });
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, status: "done", originalDataUrl: dataUrl, enhancedDataUrl: enhanced }
              : i
          )
        );
      } catch (e: any) {
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id ? { ...i, status: "error", error: e.message ?? "处理失败" } : i
          )
        );
      }
    }

    setIsRunning(false);
    if (!abortRef.current) {
      const done = items.filter((i) => i.status === "done").length + pending.filter((_, idx) => idx < pending.length).length;
      toast({ title: "批量处理完成", description: "可以下载 ZIP 文件了" });
    }
  };

  const handleStop = () => {
    abortRef.current = true;
  };

  const handleDownloadZip = async () => {
    const done = items.filter((i) => i.status === "done" && i.enhancedDataUrl);
    if (!done.length) return;

    const zip = new JSZip();
    const folder = zip.folder("ClearAI_Enhanced")!;

    done.forEach((item, idx) => {
      const base64 = item.enhancedDataUrl!.split(",")[1];
      const ext = item.file.name.split(".").pop() ?? "jpg";
      const name = item.file.name.replace(/\.[^.]+$/, `_enhanced.${ext}`);
      folder.file(name, base64, { base64: true });
    });

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ClearAI_Batch_${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    setItems([]);
  };

  const doneCount = items.filter((i) => i.status === "done").length;
  const errorCount = items.filter((i) => i.status === "error").length;
  const pendingCount = items.filter((i) => i.status === "pending").length;
  const processingItem = items.find((i) => i.status === "processing");
  const totalCount = items.length;

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      {!isConfigured && (
        <div className="bg-destructive/10 text-destructive border-b border-destructive/20 p-3 text-center text-sm flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>您还未配置 API Key，无法使用高清化服务。</span>
          <Link href="/settings" className="font-medium underline underline-offset-2 hover:text-red-400">
            去设置
          </Link>
        </div>
      )}

      <main className="flex-1 container mx-auto px-4 py-6 max-w-5xl flex flex-col gap-6">
        {/* Mode */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-2">选择处理模式</h2>
          <ModeChips selectedId={selectedMode} onChange={setSelectedMode} disabled={isRunning} />
        </div>

        {/* Upload Zone */}
        {items.length === 0 ? (
          <div
            className={`flex-1 flex flex-col items-center justify-center p-16 rounded-2xl border-2 border-dashed transition-colors cursor-pointer ${
              isDragging ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50 hover:bg-primary/3"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Images className="w-14 h-14 text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold mb-2">批量上传图片</h3>
            <p className="text-muted-foreground text-sm text-center max-w-sm">
              支持同时选择多张 JPG / PNG / WEBP 图片，逐张自动高清化后打包下载
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />
          </div>
        ) : (
          <>
            {/* Stats Bar */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">共 {totalCount} 张</span>
                {doneCount > 0 && (
                  <span className="flex items-center gap-1 text-green-400">
                    <CheckCircle2 className="w-4 h-4" /> 已完成 {doneCount}
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="flex items-center gap-1 text-destructive">
                    <XCircle className="w-4 h-4" /> 失败 {errorCount}
                  </span>
                )}
                {processingItem && (
                  <span className="flex items-center gap-1 text-primary">
                    <Loader2 className="w-4 h-4 animate-spin" /> 处理中...
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!isRunning && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="w-4 h-4 mr-1.5" /> 继续添加
                    </Button>
                    <Button variant="ghost" size="sm" onClick={resetAll} className="text-muted-foreground">
                      清空全部
                    </Button>
                  </>
                )}
                {doneCount > 0 && !isRunning && (
                  <Button
                    size="sm"
                    onClick={handleDownloadZip}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    下载 ZIP ({doneCount} 张)
                  </Button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            {totalCount > 0 && (
              <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${(doneCount / totalCount) * 100}%` }}
                />
              </div>
            )}

            {/* Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square rounded-xl overflow-hidden bg-black/30 border border-border group"
                >
                  {/* Image */}
                  <img
                    src={item.status === "done" && item.enhancedDataUrl ? item.enhancedDataUrl : item.previewUrl}
                    alt={item.file.name}
                    className={`w-full h-full object-cover transition-all duration-500 ${
                      item.status === "processing" ? "opacity-50 blur-sm scale-105" : ""
                    }`}
                  />

                  {/* Status Overlay */}
                  {item.status === "processing" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    </div>
                  )}
                  {item.status === "done" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="w-5 h-5 text-green-400 drop-shadow" />
                    </div>
                  )}
                  {item.status === "error" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 p-2">
                      <XCircle className="w-6 h-6 text-destructive mb-1" />
                      <span className="text-xs text-center text-destructive/90 line-clamp-2">{item.error}</span>
                    </div>
                  )}

                  {/* Remove button (idle only) */}
                  {!isRunning && item.status !== "processing" && (
                    <button
                      onClick={() => removeItem(item.id)}
                      className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
                    >
                      <X className="w-3.5 h-3.5 text-white" />
                    </button>
                  )}

                  {/* Filename */}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-2 pt-4 pb-1.5">
                    <p className="text-xs text-white truncate">{item.file.name}</p>
                  </div>
                </div>
              ))}

              {/* Add more card */}
              {!isRunning && (
                <div
                  className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                  <span className="text-xs text-muted-foreground">添加更多</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />
          </>
        )}

        {/* Main Action Button */}
        {items.length > 0 && (
          <div className="flex justify-center pt-2">
            {isRunning ? (
              <Button
                size="lg"
                variant="outline"
                onClick={handleStop}
                className="min-w-[200px] border-destructive/50 text-destructive hover:bg-destructive/10"
              >
                <X className="w-5 h-5 mr-2" />
                停止处理
              </Button>
            ) : doneCount > 0 && pendingCount === 0 && errorCount === 0 ? (
              <Button
                size="lg"
                onClick={handleDownloadZip}
                className="min-w-[200px] bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-600/20"
              >
                <PackageOpen className="w-5 h-5 mr-2" />
                打包下载全部 ZIP
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={handleStart}
                disabled={!isConfigured || items.filter((i) => i.status === "pending" || i.status === "error").length === 0}
                className="min-w-[200px] font-bold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
              >
                <Wand2 className="w-5 h-5 mr-2" />
                开始批量高清化 ({items.filter((i) => i.status === "pending" || i.status === "error").length} 张)
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
