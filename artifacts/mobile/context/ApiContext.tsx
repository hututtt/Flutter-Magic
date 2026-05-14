import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface ApiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

interface ApiContextType {
  config: ApiConfig;
  updateConfig: (updates: Partial<ApiConfig>) => Promise<void>;
  isConfigured: boolean;
}

const STORAGE_KEY = "@clearai_api_config";

const DEFAULT_CONFIG: ApiConfig = {
  apiKey: "",
  baseUrl: "https://generativelanguage.googleapis.com",
  model: "gemini-3.1-flash-image-preview",
};

const ApiContext = createContext<ApiContextType>({
  config: DEFAULT_CONFIG,
  updateConfig: async () => {},
  isConfigured: false,
});

export function ApiProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<ApiConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Partial<ApiConfig>;
          setConfig({ ...DEFAULT_CONFIG, ...saved });
        } catch {}
      }
    });
  }, []);

  const updateConfig = useCallback(
    async (updates: Partial<ApiConfig>) => {
      const next = { ...config, ...updates };
      setConfig(next);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    },
    [config]
  );

  return (
    <ApiContext.Provider
      value={{ config, updateConfig, isConfigured: config.apiKey.trim().length > 0 }}
    >
      {children}
    </ApiContext.Provider>
  );
}

export function useApi() {
  return useContext(ApiContext);
}
