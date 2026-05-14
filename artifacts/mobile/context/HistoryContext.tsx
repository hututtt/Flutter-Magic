import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface HistoryRecord {
  id: string;
  timestamp: number;
  originalUri: string;
  enhancedUri: string;
  model: string;
}

interface HistoryContextType {
  records: HistoryRecord[];
  addRecord: (data: {
    originalBase64: string;
    enhancedBase64: string;
    model: string;
    originalUri: string;
  }) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

const STORAGE_KEY = "@clearai_history_v2";
const HISTORY_DIR = `${FileSystem.documentDirectory}clearai_history/`;
const MAX_RECORDS = 50;

const HistoryContext = createContext<HistoryContextType>({
  records: [],
  addRecord: async () => {},
  deleteRecord: async () => {},
  clearAll: async () => {},
});

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(HISTORY_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(HISTORY_DIR, { intermediates: true });
  }
}

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setRecords(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const persist = useCallback(async (next: HistoryRecord[]) => {
    setRecords(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const addRecord = useCallback(
    async ({ originalBase64, enhancedBase64, model, originalUri }: {
      originalBase64: string;
      enhancedBase64: string;
      model: string;
      originalUri: string;
    }) => {
      try {
        await ensureDir();
        const id = `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

        const enhancedPath = `${HISTORY_DIR}${id}_enhanced.jpg`;
        const originalPath = `${HISTORY_DIR}${id}_original.jpg`;

        await FileSystem.writeAsStringAsync(enhancedPath, enhancedBase64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        await FileSystem.copyAsync({ from: originalUri, to: originalPath });

        const record: HistoryRecord = {
          id,
          timestamp: Date.now(),
          originalUri: originalPath,
          enhancedUri: enhancedPath,
          model,
        };

        const next = [record, ...records].slice(0, MAX_RECORDS);
        await persist(next);
      } catch (e) {
        console.warn("Failed to save history record", e);
      }
    },
    [records, persist]
  );

  const deleteRecord = useCallback(
    async (id: string) => {
      try {
        const enhancedPath = `${HISTORY_DIR}${id}_enhanced.jpg`;
        const originalPath = `${HISTORY_DIR}${id}_original.jpg`;
        const [eInfo, oInfo] = await Promise.all([
          FileSystem.getInfoAsync(enhancedPath),
          FileSystem.getInfoAsync(originalPath),
        ]);
        if (eInfo.exists) await FileSystem.deleteAsync(enhancedPath);
        if (oInfo.exists) await FileSystem.deleteAsync(originalPath);
      } catch {}
      const next = records.filter((r) => r.id !== id);
      await persist(next);
    },
    [records, persist]
  );

  const clearAll = useCallback(async () => {
    try {
      const info = await FileSystem.getInfoAsync(HISTORY_DIR);
      if (info.exists) {
        await FileSystem.deleteAsync(HISTORY_DIR, { idempotent: true });
      }
    } catch {}
    await persist([]);
  }, [persist]);

  return (
    <HistoryContext.Provider value={{ records, addRecord, deleteRecord, clearAll }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  return useContext(HistoryContext);
}
