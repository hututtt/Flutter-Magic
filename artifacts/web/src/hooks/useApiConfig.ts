import { useState, useEffect } from "react";

export interface ApiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

const DEFAULT_CONFIG: ApiConfig = {
  apiKey: "",
  baseUrl: "https://generativelanguage.googleapis.com",
  model: "gemini-3.1-flash-image-preview",
};

export function useApiConfig() {
  const [config, setConfig] = useState<ApiConfig>(() => {
    try {
      const stored = localStorage.getItem("clearai_api_config");
      return stored ? JSON.parse(stored) : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const saveConfig = (newConfig: ApiConfig) => {
    setConfig(newConfig);
    localStorage.setItem("clearai_api_config", JSON.stringify(newConfig));
  };

  return { config, saveConfig };
}
