import { useState, useRef } from "react";
import { Link } from "wouter";
import { useApiConfig } from "@/hooks/useApiConfig";
import { useHistory } from "@/hooks/useHistory";
import { useToast } from "@/hooks/use-toast";
import { ModeChips, ENHANCEMENT_MODES } from "@/components/ModeChips";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Button } from "@/components/ui/button";
import { Upload, Download, RefreshCcw, Wand2, AlertCircle, Share2, Copy, Check } from "lucide-react";
import { enhanceImage } from "@/lib/gemini";

export default function Home() {
  const { config } = useApiConfig();
  const { addHistory } = useHistory();
  const { toast } = useToast();
  
  const [selectedMode, setSelectedMode] = useState(ENHANCEMENT_MODES[0].id);
  const [originalImage, setOriginalImage] = useState<{ dataUrl: string; mimeType: string } | null>(null);
  const [enhancedImage, setEnhancedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isConfigured = !!config.apiKey;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      processFile(file);
    } else {
      toast({ title: "格式不支持", description: "请上传图片文件", variant: "destructive" });
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setOriginalImage({ dataUrl: result, mimeType: file.type });
      setEnhancedImage(null); // reset
    };
    reader.readAsDataURL(file);
  };

  const handleEnhance = async () => {
    if (!isConfigured) {
      toast({ title: "尚未配置", description: "请先前往设置页面配置 API Key", variant: "destructive" });
      return;
    }
    if (!originalImage) return;

    setIsProcessing(true);
    try {
      const mode = ENHANCEMENT_MODES.find((m) => m.id === selectedMode)!;
      // Remove the prefix from data URL
      const base64Data = originalImage.dataUrl.split(",")[1];
      
      const resultDataUrl = await enhanceImage({
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        model: config.model,
        prompt: mode.prompt,
        base64Image: base64Data,
        mimeType: originalImage.mimeType,
      });

      setEnhancedImage(resultDataUrl);
      
      // Auto save
      addHistory({
        id: Date.now().toString(),
        timestamp: Date.now(),
        originalDataUrl: originalImage.dataUrl,
        enhancedDataUrl: resultDataUrl,
        mode: mode.label,
        model: config.model,
      });
      
      toast({ title: "处理完成", description: "图片高清化成功！" });
    } catch (error: any) {
      toast({ 
        title: "处理失败", 
        description: error.message || "请求 AI 时发生错误", 
        variant: "destructive" 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!enhancedImage) return;
    const a = document.createElement("a");
    a.href = enhancedImage;
    const timestamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0];
    a.download = `ClearAI_Enhanced_${timestamp}.jpg`;
    a.click();
  };

  const resetWorkspace = () => {
    setOriginalImage(null);
    setEnhancedImage(null);
    setShareUrl(null);
    setCopied(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleShare = async () => {
    if (!originalImage || !enhancedImage) return;
    const mode = ENHANCEMENT_MODES.find((m) => m.id === selectedMode)!;
    setIsSharing(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalDataUrl: originalImage.dataUrl,
          enhancedDataUrl: enhancedImage,
          mode: mode.label,
          model: config.model,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "生成分享链接失败");
      }
      const { id } = await res.json();
      const url = `${window.location.origin}/share/${id}`;
      setShareUrl(url);
      await navigator.clipboard.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      toast({ title: "分享链接已复制", description: "链接有效期 7 天" });
    } catch (e: any) {
      toast({ title: "分享失败", description: e.message, variant: "destructive" });
    } finally {
      setIsSharing(false);
    }
  };

  const copyShareUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    });
  };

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

      <main className="flex-1 container mx-auto px-4 py-6 flex flex-col">
        {/* Controls */}
        <div className="mb-6 space-y-4 max-w-4xl mx-auto w-full">
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-2">选择处理模式</h2>
            <ModeChips selectedId={selectedMode} onChange={setSelectedMode} />
          </div>
        </div>

        {/* Workspace */}
        <div className="flex-1 w-full max-w-5xl mx-auto bg-card border border-border rounded-2xl overflow-hidden relative flex flex-col">
          {!originalImage ? (
            // Upload State
            <div 
              className={`flex-1 flex flex-col items-center justify-center p-12 text-center transition-colors ${
                isDragging ? "bg-primary/5 border-2 border-dashed border-primary" : ""
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="w-20 h-20 rounded-2xl bg-white/5 flex items-center justify-center mb-6 shadow-inner">
                <Upload className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-bold mb-2">上传图片开始处理</h3>
              <p className="text-muted-foreground mb-8 max-w-md">
                支持 JPG, PNG, WEBP 格式。拖拽图片至此，或点击下方按钮选择文件。
              </p>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                accept="image/*" 
                className="hidden" 
              />
              <Button size="lg" onClick={() => fileInputRef.current?.click()} className="px-8">
                选择图片
              </Button>
            </div>
          ) : (
            // Image Preview State
            <div className="flex-1 relative bg-black flex flex-col">
              <div className="flex-1 relative overflow-hidden min-h-[50vh]">
                {enhancedImage ? (
                  <div className="absolute inset-0">
                    <BeforeAfterSlider beforeImage={originalImage.dataUrl} afterImage={enhancedImage} />
                  </div>
                ) : (
                  <img 
                    src={originalImage.dataUrl} 
                    alt="Original preview" 
                    className={`w-full h-full object-contain ${isProcessing ? "opacity-50 blur-sm scale-105" : ""} transition-all duration-1000`} 
                  />
                )}

                {/* Processing Overlay */}
                {isProcessing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-10">
                    <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-6"></div>
                    <div className="bg-black/60 px-6 py-3 rounded-full text-white font-medium shadow-2xl flex items-center gap-3">
                      <Wand2 className="w-5 h-5 animate-pulse text-primary" />
                      高清化处理中，通常需要 10-30 秒...
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Action Bar */}
              <div className="bg-card border-t border-border p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <Button variant="outline" onClick={resetWorkspace} disabled={isProcessing}>
                    <RefreshCcw className="w-4 h-4 mr-2" /> 重新选择
                  </Button>

                  {!enhancedImage ? (
                    <Button 
                      size="lg" 
                      onClick={handleEnhance} 
                      disabled={isProcessing || !isConfigured}
                      className="min-w-[160px] font-bold text-base bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
                    >
                      <Wand2 className="w-5 h-5 mr-2" />
                      一键高清化
                    </Button>
                  ) : (
                    <div className="flex items-center gap-3 flex-wrap">
                      <Button variant="outline" onClick={() => { setEnhancedImage(null); setShareUrl(null); }}>
                        <RefreshCcw className="w-4 h-4 mr-2" /> 再次处理
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleShare}
                        disabled={isSharing}
                        className="border-primary/40 text-primary hover:bg-primary/10"
                      >
                        <Share2 className="w-4 h-4 mr-2" />
                        {isSharing ? "生成中..." : "生成分享链接"}
                      </Button>
                      <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-600/20">
                        <Download className="w-4 h-4 mr-2" /> 保存到本地
                      </Button>
                    </div>
                  )}
                </div>

                {/* Share URL Bar */}
                {shareUrl && (
                  <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-4 py-2 text-sm">
                    <Share2 className="w-4 h-4 text-primary shrink-0" />
                    <span className="flex-1 truncate text-muted-foreground font-mono">{shareUrl}</span>
                    <button
                      onClick={copyShareUrl}
                      className="shrink-0 flex items-center gap-1 text-primary hover:text-primary/80 font-medium transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? "已复制" : "复制"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
