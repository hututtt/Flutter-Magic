import React from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export interface Mode {
  id: string;
  label: string;
  prompt: string;
}

export const ENHANCEMENT_MODES: Mode[] = [
  {
    id: "general",
    label: "通用高清",
    prompt: "Enhance this image to maximum quality: sharpen every detail, reduce noise, improve clarity and brightness, make colors vivid and natural. Output ONLY the enhanced version of this exact image."
  },
  {
    id: "portrait",
    label: "人像修复",
    prompt: "Enhance this portrait photo: smooth skin naturally while preserving texture, sharpen facial features and eyes, improve complexion brightness, reduce blemishes, enhance hair detail. Keep a completely natural look. Output ONLY the enhanced portrait."
  },
  {
    id: "oldphoto",
    label: "老照片修复",
    prompt: "Restore this old or damaged photo: repair scratches, tears, and stains, remove grain and noise, restore faded and discolored areas, improve contrast and sharpness, reconstruct missing details. Make it look like a modern high-quality photograph. Output ONLY the restored photo."
  },
  {
    id: "night",
    label: "夜拍增强",
    prompt: "Enhance this low-light or night photo: significantly brighten dark areas while preserving natural atmosphere, aggressively reduce noise and grain, sharpen blurry edges, enhance color saturation, improve visibility of all details without overexposing bright areas. Output ONLY the enhanced night photo."
  },
  {
    id: "scenery",
    label: "风景高清",
    prompt: "Enhance this landscape or scenery photo: maximize sharpness and detail across the entire scene, enhance sky colors and clouds, deepen colors and contrast, improve depth of field clarity, make foliage and textures crisp. Output ONLY the enhanced landscape photo."
  }
];

interface ModeChipsProps {
  selectedId: string;
  onChange: (id: string) => void;
}

export function ModeChips({ selectedId, onChange }: ModeChipsProps) {
  return (
    <ScrollArea className="w-full whitespace-nowrap rounded-md border border-white/5 bg-black/20 p-2">
      <div className="flex w-max space-x-2">
        {ENHANCEMENT_MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => onChange(mode.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              selectedId === mode.id
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <ScrollBar orientation="horizontal" className="bg-transparent" />
    </ScrollArea>
  );
}
