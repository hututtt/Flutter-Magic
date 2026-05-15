import { useState } from "react";
import { useApiConfig } from "@/hooks/useApiConfig";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Save, Key, Globe, Cpu } from "lucide-react";
import { getAvailableModels } from "@/lib/gemini";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PRESET_MODELS = [
  "gemini-3.1-flash-image-preview",
  "gemini-2.0-flash-preview-image-generation",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
];

export default function Settings() {
  const { config, saveConfig } = useApiConfig();
  const { toast } = useToast();
  
  const [apiKey, setApiKey] = useState(config.apiKey);
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [model, setModel] = useState(config.model);
  const [showPassword, setShowPassword] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [isModelsDialogOpen, setIsModelsDialogOpen] = useState(false);

  const handleSave = () => {
    saveConfig({ apiKey, baseUrl, model });
    toast({
      title: "设置已保存",
      description: "您的 API 配置已成功更新。",
    });
  };

  const fetchModels = async () => {
    if (!apiKey) {
      toast({
        title: "错误",
        description: "请先输入 API Key",
        variant: "destructive",
      });
      return;
    }
    setLoadingModels(true);
    try {
      const models = await getAvailableModels(apiKey, baseUrl || "https://generativelanguage.googleapis.com");
      setAvailableModels(models.map((m: any) => m.name.replace("models/", "")));
      setIsModelsDialogOpen(true);
    } catch (error: any) {
      toast({
        title: "获取模型失败",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoadingModels(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">设置</h1>
        <p className="text-muted-foreground">配置 Gemini API 以使用高清化服务。数据仅保存在您的本地浏览器中。</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
        <div className="space-y-2">
          <Label htmlFor="apiKey" className="flex items-center gap-2">
            <Key className="w-4 h-4 text-primary" /> API Key
          </Label>
          <div className="relative">
            <Input
              id="apiKey"
              type={showPassword ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="pr-10 bg-background"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="baseUrl" className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" /> Base URL
          </Label>
          <Input
            id="baseUrl"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://generativelanguage.googleapis.com"
            className="bg-background"
          />
          <p className="text-xs text-muted-foreground">如果使用代理，请修改此地址。</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-2">
              <Label htmlFor="model" className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" /> 模型 (Model)
              </Label>
              <Input
                id="model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="gemini-3.1-flash-image-preview"
                className="bg-background"
              />
            </div>
            
            <Dialog open={isModelsDialogOpen} onOpenChange={setIsModelsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" onClick={fetchModels} disabled={loadingModels}>
                  {loadingModels ? "获取中..." : "获取可用模型"}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                  <DialogTitle>可用模型</DialogTitle>
                </DialogHeader>
                <div className="max-h-[300px] overflow-y-auto space-y-2 py-4">
                  {availableModels.map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setModel(m);
                        setIsModelsDialogOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-primary/20 hover:text-primary rounded-md transition-colors"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">常用图像生成模型预设：</Label>
            <div className="flex flex-wrap gap-2">
              {PRESET_MODELS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setModel(preset)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    model === preset
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background hover:bg-white/5 text-muted-foreground"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-border">
          <Button onClick={handleSave} className="w-full sm:w-auto flex items-center gap-2">
            <Save className="w-4 h-4" /> 保存设置
          </Button>
        </div>
      </div>
    </div>
  );
}
