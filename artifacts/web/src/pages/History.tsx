import { useState } from "react";
import { useHistory } from "@/hooks/useHistory";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Button } from "@/components/ui/button";
import { Trash2, ImageOff, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@/components/ui/dialog";

export default function History() {
  const { history, removeHistory, clearHistory } = useHistory();
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  
  const detailItem = history.find((h) => h.id === selectedItem);

  if (history.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 mb-6 rounded-full bg-white/5 flex items-center justify-center">
          <ImageOff className="w-12 h-12 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold mb-2">暂无历史记录</h2>
        <p className="text-muted-foreground max-w-md">
          您处理过的高清图片将保存在这里。请返回工作台开始使用。
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">历史记录</h1>
          <p className="text-muted-foreground">已保存在本地浏览器中的处理记录。</p>
        </div>
        <Button variant="destructive" variant="outline" className="border-red-900 text-red-500 hover:bg-red-950/30" onClick={clearHistory}>
          <Trash2 className="w-4 h-4 mr-2" /> 清空全部
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {history.map((item) => {
          const date = new Date(item.timestamp).toLocaleString("zh-CN", {
            month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
          });
          
          return (
            <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden shadow-sm group">
              <div 
                className="relative aspect-[4/3] cursor-pointer"
                onClick={() => setSelectedItem(item.id)}
              >
                <img 
                  src={item.enhancedDataUrl} 
                  alt="高清图" 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="bg-primary text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg">查看对比</span>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded font-medium">
                      {item.mode}
                    </span>
                    <span className="text-xs text-muted-foreground">{date}</span>
                  </div>
                  <div className="text-xs text-muted-foreground opacity-70 truncate max-w-[200px]">
                    {item.model}
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-muted-foreground hover:text-red-400 hover:bg-red-950/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeHistory(item.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-w-6xl w-[95vw] h-[90vh] p-0 bg-black border-border flex flex-col overflow-hidden [&>button]:hidden">
          <DialogTitle className="sr-only">对比视图</DialogTitle>
          <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0 z-10 bg-black/50 backdrop-blur-md">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setSelectedItem(null)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <div className="font-medium">{detailItem?.mode}</div>
                <div className="text-xs text-muted-foreground">
                  {detailItem ? new Date(detailItem.timestamp).toLocaleString() : ''}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => {
                  if (!detailItem) return;
                  const a = document.createElement("a");
                  a.href = detailItem.enhancedDataUrl;
                  a.download = `ClearAI_${detailItem.mode}_${detailItem.id}.jpg`;
                  a.click();
                }}
              >
                下载高清原图
              </Button>
            </div>
          </div>
          <div className="flex-1 relative bg-black/80 overflow-hidden">
            {detailItem && (
              <BeforeAfterSlider 
                beforeImage={detailItem.originalDataUrl} 
                afterImage={detailItem.enhancedDataUrl} 
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
