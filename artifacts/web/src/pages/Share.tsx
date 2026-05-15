import { useState, useEffect } from "react";
import { Link, useParams } from "wouter";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Button } from "@/components/ui/button";
import { Download, ArrowLeft, Sparkles } from "lucide-react";

interface ShareData {
  id: string;
  originalDataUrl: string;
  enhancedDataUrl: string;
  mode: string;
  model: string;
  createdAt: string;
  expiresAt: string;
}

export default function Share() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/shares/${id}`)
      .then((r) => {
        if (!r.ok) return r.json().then((e) => { throw new Error(e.error ?? "加载失败"); });
        return r.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = () => {
    if (!data) return;
    const a = document.createElement("a");
    a.href = data.enhancedDataUrl;
    a.download = `ClearAI_${data.mode}_${id}.jpg`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">正在加载分享图片...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
            <span className="text-3xl">🔗</span>
          </div>
          <h2 className="text-xl font-bold">链接无效或已过期</h2>
          <p className="text-muted-foreground text-sm">{error ?? "此分享链接不存在"}</p>
          <Link href="/">
            <Button variant="outline" className="mt-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              去高清化我的图片
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const expiresDate = new Date(data.expiresAt).toLocaleDateString("zh-CN");

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>ClearAI 高清化分享</span>
            <span>·</span>
            <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full font-medium">
              {data.mode}
            </span>
          </div>
          <h1 className="text-2xl font-bold">对比查看前后效果</h1>
          <p className="text-muted-foreground text-sm mt-1">
            模型：{data.model} · 链接有效至 {expiresDate}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={handleDownload} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
            <Download className="w-4 h-4 mr-2" />
            下载高清图
          </Button>
          <Link href="/">
            <Button variant="outline">
              <Sparkles className="w-4 h-4 mr-2" />
              处理我的图片
            </Button>
          </Link>
        </div>
      </div>

      {/* Comparison Slider */}
      <div className="rounded-2xl overflow-hidden border border-border bg-card shadow-xl" style={{ minHeight: "60vh" }}>
        <BeforeAfterSlider
          beforeImage={data.originalDataUrl}
          afterImage={data.enhancedDataUrl}
        />
      </div>

      <p className="text-center text-muted-foreground text-sm mt-4">
        拖动中间滑块对比原图与高清效果
      </p>
    </div>
  );
}
