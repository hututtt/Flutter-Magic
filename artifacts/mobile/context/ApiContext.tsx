import React, { createContext, useContext } from "react";

export interface ApiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

interface ApiContextType {
  config: ApiConfig;
  isConfigured: boolean;
}

const FIXED_CONFIG: ApiConfig = {
  apiKey: "sk-VfnJQAA6nC2J0oufERHfSFIhFjsS4w7fPYo0LPUeykhFQJQj",
  baseUrl: "https://api.vectorengine.ai/",
  model: "gemini-3.1-flash-image-preview",
};

const ApiContext = createContext<ApiContextType>({
  config: FIXED_CONFIG,
  isConfigured: true,
});

export function ApiProvider({ children }: { children: React.ReactNode }) {
  return (
    <ApiContext.Provider value={{ config: FIXED_CONFIG, isConfigured: true }}>
      {children}
    </ApiContext.Provider>
  );
}

export function useApi() {
  return useContext(ApiContext);
}
