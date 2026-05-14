import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useApi } from "@/context/ApiContext";
import { useColors } from "@/hooks/useColors";

interface ModelItem {
  id: string;
  name: string;
  displayName?: string;
  supportsImage: boolean;
}

const PRESET_MODELS = [
  "gemini-3.1-flash-image-preview",
  "gemini-2.0-flash-preview-image-generation",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
  "gemini-1.5-flash",
  "imagen-3.0-generate-002",
];

// Keywords suggesting a model supports image output
const IMAGE_KEYWORDS = [
  "image", "vision", "flash", "pro", "imagen", "gemini-2",
  "preview-image", "generate",
];

function modelLikelySupportsImage(id: string): boolean {
  const lower = id.toLowerCase();
  return IMAGE_KEYWORDS.some((k) => lower.includes(k));
}

async function fetchGeminiModels(baseUrl: string, apiKey: string): Promise<ModelItem[]> {
  const url = `${baseUrl.replace(/\/$/, "")}/v1beta/models?key=${apiKey}&pageSize=100`;
  const resp = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!resp.ok) throw new Error(`Gemini API: HTTP ${resp.status}`);
  const json = await resp.json();
  const models: any[] = json.models ?? [];
  return models.map((m) => ({
    id: (m.name as string).replace("models/", ""),
    name: (m.name as string).replace("models/", ""),
    displayName: m.displayName,
    supportsImage: modelLikelySupportsImage(
      (m.name as string).replace("models/", "")
    ),
  }));
}

async function fetchOpenAIModels(baseUrl: string, apiKey: string): Promise<ModelItem[]> {
  const url = `${baseUrl.replace(/\/$/, "")}/v1/models`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  });
  if (!resp.ok) throw new Error(`OpenAI-compat API: HTTP ${resp.status}`);
  const json = await resp.json();
  const data: any[] = json.data ?? json.models ?? [];
  return data.map((m) => {
    const id = m.id ?? m.name ?? "";
    return {
      id,
      name: id,
      displayName: m.displayName ?? m.display_name,
      supportsImage: modelLikelySupportsImage(id),
    };
  });
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { config, updateConfig } = useApi();
  const isDark = useColorScheme() === "dark";

  const [apiKey, setApiKey] = useState(config.apiKey);
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [model, setModel] = useState(config.model);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Model picker modal
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<ModelItem[]>([]);
  const [modelFetchError, setModelFetchError] = useState("");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setApiKey(config.apiKey);
    setBaseUrl(config.baseUrl);
    setModel(config.model);
  }, [config]);

  const handleFetchModels = async () => {
    const key = apiKey.trim();
    const url = baseUrl.trim();
    if (!key) {
      Alert.alert("提示", "请先填入 API Key");
      return;
    }
    setFetchingModels(true);
    setFetchedModels([]);
    setModelFetchError("");
    setShowAll(false);

    let models: ModelItem[] = [];
    let lastError = "";

    // Try Gemini native format first
    try {
      models = await fetchGeminiModels(url, key);
    } catch (e1: any) {
      lastError = e1?.message ?? "Gemini格式失败";
      // Fallback to OpenAI-compatible format
      try {
        models = await fetchOpenAIModels(url, key);
      } catch (e2: any) {
        lastError = e2?.message ?? "两种格式均失败";
      }
    }

    setFetchingModels(false);

    if (models.length === 0) {
      setModelFetchError(lastError || "未获取到模型列表，请检查 API Key 和 Base URL");
      setShowModelPicker(true);
      return;
    }

    // Sort: image-capable first
    models.sort((a, b) => {
      if (a.supportsImage && !b.supportsImage) return -1;
      if (!a.supportsImage && b.supportsImage) return 1;
      return a.id.localeCompare(b.id);
    });

    setFetchedModels(models);
    setModelFetchError("");
    setShowModelPicker(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const selectModel = (m: ModelItem) => {
    setModel(m.id);
    setShowModelPicker(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const save = async () => {
    if (!apiKey.trim()) {
      Alert.alert("提示", "请填入 API Key");
      return;
    }
    setSaving(true);
    await updateConfig({
      apiKey: apiKey.trim(),
      baseUrl: baseUrl.trim(),
      model: model.trim(),
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom + 24;
  const inputBg = isDark ? "#13131F" : "#F5F5F8";
  const inputBorder = isDark ? "#1E1E3F" : "#E5E5E5";

  const displayedModels = showAll
    ? fetchedModels
    : fetchedModels.filter((m) => m.supportsImage);
  const hiddenCount = fetchedModels.length - displayedModels.length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 12,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={26} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          API 设置
        </Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Info card */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: isDark ? "#1A1030" : "#F5F0FF", borderColor: "#7C3AED33" },
          ]}
        >
          <Ionicons name="information-circle-outline" size={18} color="#A855F7" />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            使用您自己的 Gemini API Key 调用图像增强模型，数据不经过任何中间服务器。
          </Text>
        </View>

        {/* API Key */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>API Key</Text>
          <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
            从 Google AI Studio 或第三方代理获取
          </Text>
          <View style={[styles.inputRow, { backgroundColor: inputBg, borderColor: inputBorder }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="AIza... 或 sk-..."
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showKey}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setShowKey((v) => !v)}>
              <Feather
                name={showKey ? "eye-off" : "eye"}
                size={18}
                color={colors.mutedForeground}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Base URL */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>Base URL</Text>
          <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
            支持第三方代理地址（默认官方）
          </Text>
          <TextInput
            style={[
              styles.inputSingle,
              { backgroundColor: inputBg, borderColor: inputBorder, color: colors.foreground },
            ]}
            value={baseUrl}
            onChangeText={setBaseUrl}
            placeholder="https://generativelanguage.googleapis.com"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </View>

        {/* Model */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.foreground }]}>模型名称</Text>
              <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
                需支持图像输出的模型
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleFetchModels}
              disabled={fetchingModels}
              style={[
                styles.fetchBtn,
                {
                  backgroundColor: isDark ? "#1E1E3F" : "#EDE9FE",
                  opacity: fetchingModels ? 0.7 : 1,
                },
              ]}
            >
              {fetchingModels ? (
                <ActivityIndicator size="small" color="#7C3AED" />
              ) : (
                <Feather name="list" size={14} color="#7C3AED" />
              )}
              <Text style={styles.fetchBtnText}>
                {fetchingModels ? "获取中..." : "获取可用模型"}
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={[
              styles.inputSingle,
              { backgroundColor: inputBg, borderColor: inputBorder, color: colors.foreground },
            ]}
            value={model}
            onChangeText={setModel}
            placeholder="gemini-2.0-flash-preview-image-generation"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* Preset chips */}
          <Text style={[styles.quickLabel, { color: colors.mutedForeground }]}>
            常用预设
          </Text>
          <View style={styles.chips}>
            {PRESET_MODELS.map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setModel(m)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      model === m ? "#7C3AED" : isDark ? "#1E1E3F" : "#EDE9FE",
                    borderColor: model === m ? "#7C3AED" : inputBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: model === m ? "#fff" : colors.mutedForeground },
                  ]}
                  numberOfLines={1}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity
          onPress={save}
          activeOpacity={0.85}
          disabled={saving}
          style={[
            styles.saveBtn,
            { backgroundColor: saved ? "#10B981" : "#7C3AED", opacity: saving ? 0.7 : 1 },
          ]}
        >
          <Feather name={saved ? "check" : "save"} size={18} color="#fff" />
          <Text style={styles.saveBtnText}>
            {saved ? "已保存！" : saving ? "保存中..." : "保存设置"}
          </Text>
        </TouchableOpacity>

        {/* Help */}
        <View
          style={[
            styles.helpCard,
            { backgroundColor: isDark ? "#16162A" : "#F9F9FB", borderColor: colors.border },
          ]}
        >
          <Text style={[styles.helpTitle, { color: colors.foreground }]}>
            💡 API 报错"无可用渠道"怎么办？
          </Text>
          <Text style={[styles.helpText, { color: colors.mutedForeground }]}>
            使用第三方代理时，某些模型可能没有可用节点。
            点击「获取可用模型」查看当前 API Key 实际支持的模型，
            选择一个有渠道的模型即可正常使用。
          </Text>
        </View>
      </ScrollView>

      {/* Model Picker Modal */}
      <Modal
        visible={showModelPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModelPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: isDark ? "#16162A" : "#ffffff" },
            ]}
          >
            {/* Modal Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                可用模型列表
              </Text>
              <TouchableOpacity onPress={() => setShowModelPicker(false)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {/* Error */}
            {modelFetchError ? (
              <View style={styles.modalBody}>
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: isDark ? "#2A1515" : "#FEF2F2",
                      borderColor: "#EF4444",
                    },
                  ]}
                >
                  <Ionicons name="warning-outline" size={18} color="#EF4444" />
                  <Text style={styles.errorText}>{modelFetchError}</Text>
                </View>
                <Text style={[styles.errorHint, { color: colors.mutedForeground }]}>
                  请检查 API Key 是否正确，以及 Base URL 是否支持模型列表接口。
                </Text>
              </View>
            ) : (
              <>
                <View
                  style={[styles.modelCountBar, { borderBottomColor: colors.border }]}
                >
                  <Text style={[styles.modelCountText, { color: colors.mutedForeground }]}>
                    共 {fetchedModels.length} 个模型
                    {!showAll && fetchedModels.length > displayedModels.length
                      ? `，显示 ${displayedModels.length} 个推荐图像模型`
                      : ""}
                  </Text>
                  {!showAll && hiddenCount > 0 && (
                    <TouchableOpacity onPress={() => setShowAll(true)}>
                      <Text style={styles.showAllText}>显示全部</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <FlatList
                  data={displayedModels}
                  keyExtractor={(item) => item.id}
                  style={styles.modelList}
                  ItemSeparatorComponent={() => (
                    <View style={[styles.sep, { backgroundColor: colors.border }]} />
                  )}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      onPress={() => selectModel(item)}
                      style={[
                        styles.modelRow,
                        model === item.id && {
                          backgroundColor: isDark ? "#1E1030" : "#F5F0FF",
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <View style={styles.modelRowLeft}>
                        <Text
                          style={[styles.modelId, { color: colors.foreground }]}
                          numberOfLines={1}
                        >
                          {item.id}
                        </Text>
                        {item.displayName && item.displayName !== item.id && (
                          <Text
                            style={[
                              styles.modelDisplay,
                              { color: colors.mutedForeground },
                            ]}
                            numberOfLines={1}
                          >
                            {item.displayName}
                          </Text>
                        )}
                        {item.supportsImage && (
                          <View style={styles.imageBadge}>
                            <Ionicons name="sparkles" size={9} color="#fff" />
                            <Text style={styles.imageBadgeText}>推荐</Text>
                          </View>
                        )}
                      </View>
                      {model === item.id && (
                        <Feather name="check" size={18} color="#7C3AED" />
                      )}
                    </TouchableOpacity>
                  )}
                />
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  scroll: { padding: 24, gap: 24 },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, flex: 1 },
  field: { gap: 6 },
  labelRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  labelSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  fetchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
  },
  fetchBtnText: {
    color: "#7C3AED",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputSingle: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  quickLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 8,
    marginBottom: 4,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: "100%",
  },
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  helpCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  helpTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  helpText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  modalBody: { padding: 20, gap: 12 },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 18,
  },
  errorHint: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  modelCountBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modelCountText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  showAllText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#7C3AED" },
  modelList: { flexGrow: 0 },
  sep: { height: StyleSheet.hairlineWidth, marginHorizontal: 20 },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  modelRowLeft: { flex: 1, gap: 3 },
  modelId: { fontSize: 14, fontFamily: "Inter_500Medium" },
  modelDisplay: { fontSize: 12, fontFamily: "Inter_400Regular" },
  imageBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#7C3AED",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  imageBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold" },
});
