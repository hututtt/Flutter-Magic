import { useState, useEffect } from "react";

export interface HistoryItem {
  id: string;
  timestamp: number;
  originalDataUrl: string;
  enhancedDataUrl: string;
  mode: string;
  model: string;
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const stored = localStorage.getItem("clearai_history");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const addHistory = (item: HistoryItem) => {
    setHistory((prev) => {
      const updated = [item, ...prev];
      try {
        localStorage.setItem("clearai_history", JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save history. Storage might be full.", e);
      }
      return updated;
    });
  };

  const removeHistory = (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem("clearai_history", JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("clearai_history");
  };

  return { history, addHistory, removeHistory, clearHistory };
}
