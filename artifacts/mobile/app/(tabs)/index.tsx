import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useApi } from "@/context/ApiContext";
import { useHistory } from "@/context/HistoryContext";
import { useColors } from "@/hooks/useColors";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";

const { width: SCREEN_W } = Dimensions.get("window");
const IMG_SIZE = SCREEN_W - 48;

type Stage = "idle" | "picked" | "loading" | "done" | "error";

interface EnhanceMode {
  id: string;
  label: string;
  icon: string;
  iconLib: "Ionicons" | "Feather" | "MaterialCommunityIcons";
  prompt: string;
}

const MODES: EnhanceMode[] = [
  {
    id: "general",
    label: "通用高清",
    icon: "sparkles",
    iconLib: "Ionicons",
    prompt:
      "Enhance this image to maximum quality: sharpen every detail, reduce noise, improve clarity and brightness, make colors vivid and natural. Output ONLY the enhanced version of this exact image.",
  },
  {
    id: "portrait",
    label: "人像修复",
    icon: "person-circle-outline",
    iconLib: "Ionicons",
    prompt:
      "Enhance this portrait photo: smooth skin naturally while preserving texture, sharpen facial features and eyes, improve complexion brightness, reduce blemishes, enhance hair detail. Keep a completely natural look. Output ONLY the enhanced portrait.",
  },
  {
    id: "oldphoto",
    label: "老照片修复",
    icon: "image-outline",
    iconLib: "Ionicons",
    prompt:
      "Restore this old or damaged photo: repair scratches, tears, and stains, remove grain and noise, restore faded and discolored areas, improve contrast and sharpness, reconstruct missing details. Make it look like a modern high-quality photograph. Output ONLY the restored photo.",
  },
  {
    id: "night",
    label: "夜拍增强",
    icon: "moon-outline",
    iconLib: "Ionicons",
    prompt:
      "Enhance this low-light or night photo: significantly brighten dark areas while preserving natural atmosphere, aggressively reduce noise and grain, sharpen blurry edges, enhance color saturation, improve visibility of all details without overexposing bright areas. Output ONLY the enhanced night photo.",
  },
  {
    id: "scenery",
    label: "风景高清",
    icon: "leaf-outline",
    iconLib: "Ionicons",
    prompt:
      "Enhance this landscape or scenery photo: maximize sharpness and detail across the entire scene, enhance sky colors and clouds, deepen colors and contrast, improve depth of field clarity, make foliage and textures crisp. Output ONLY the enhanced landscape photo.",
  },
];

function ModeIcon({
  mode,
  size,
  color,
}: {
  mode: EnhanceMode;
  size: number;
  color: string;
}) {
  if (mode.iconLib === "Ionicons") {
    return <Ionicons name={mode.icon as any} size={size} color={color} />;
  }
  if (mode.iconLib === "Feather") {
    return <Feather name={mode.icon as any} size={size} color={color} />;
  }
  return (
    <MaterialCommunityIcons name={mode.icon as any} size={size} color={color} />
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { config, isConfigured } = useApi();
  const { addRecord } = useHistory();
  const isDark = useColorScheme() === "dark";

  const [stage, setStage] = useState<Stage>("idle");
  const [selectedMode, setSelectedMode] = useState<EnhanceMode>(MODES[0]);
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  const [originalBase64, setOriginalBase64] = useState<string | null>(null);
  const [enhancedBase64, setEnhancedBase64] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("需要相册权限", "请在设置中允许访问相册");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
      base64: true,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setOriginalUri(asset.uri);
      setOriginalBase64(asset.base64 ?? null);
      setEnhancedBase64(null);
      setStage("picked");
      setShowOriginal(false);
      setErrorMsg("");
    }
  };

  const enhance = async () => {
    if (!isConfigured) {
      Alert.alert("请先配置 API", "点击右上角设置填入您的 Gemini API Key", [
        { text: "去设置", onPress: () => router.push("/settings") },
        { text: "取消", style: "cancel" },
      ]);
      return;
    }
    if (!originalBase64 || !originalUri) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStage("loading");
    setErrorMsg("");

    try {
      const { apiKey, baseUrl, model } = config;
      const url = `${baseUrl.replace(/\/$/, "")}/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const body = {
        contents: [
          {
            parts: [
              { text: selectedMode.prompt },
              { inline_data: { mime_type: "image/jpeg", data: originalBase64 } },
            ],
          },
        ],
        generationConfig: { responseModalities: ["IMAGE"] },
      };

      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error?.message ?? `HTTP ${resp.status}: 请求失败`);
      }

      const parts = json?.candidates?.[0]?.content?.parts ?? [];
      const imagePart = parts.find((p: any) => p.inlineData?.data);
      if (!imagePart) {
        throw new Error("API 未返回图片，请检查模型名称是否支持图像输出");
      }

      const enhanced = imagePart.inlineData.data as string;
      setEnhancedBase64(enhanced);
      setStage("done");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      addRecord({
        originalBase64,
        enhancedBase64: enhanced,
        model,
        originalUri,
      });
    } catch (e: any) {
      setErrorMsg(e?.message ?? "未知错误");
      setStage("error");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const saveImage = async () => {
    if (!enhancedBase64) return;
    setSaving(true);
    try {
      // Web: trigger browser download
      if (Platform.OS === "web") {
        const link = document.createElement("a");
        link.href = `data:image/jpeg;base64,${enhancedBase64}`;
        link.download = `clearai_${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setSaving(false);
        return;
      }

      // Native: request permission then save
      const { status, canAskAgain } =
        await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        if (!canAskAgain) {
          Alert.alert(
            "需要相册权限",
            "请前往系统设置 → 应用 → ClearAI → 权限，开启「存储」权限",
            [
              { text: "取消", style: "cancel" },
              {
                text: "去设置",
                onPress: () => {
                  const { Linking } = require("react-native");
                  Linking.openSettings();
                },
              },
            ]
          );
        } else {
          Alert.alert("需要相册权限", "请允许 ClearAI 访问相册以保存图片");
        }
        setSaving(false);
        return;
      }

      const filename = `clearai_${Date.now()}.jpg`;
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(fileUri, enhancedBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await MediaLibrary.saveToLibraryAsync(fileUri);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("✓ 已保存", "高清图片已保存到相册");
    } catch (e: any) {
      Alert.alert("保存失败", e?.message ?? "请重试");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setOriginalUri(null);
    setOriginalBase64(null);
    setEnhancedBase64(null);
    setStage("idle");
    setErrorMsg("");
    setShowOriginal(false);
  };

  const selectMode = (mode: EnhanceMode) => {
    setSelectedMode(mode);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (stage === "done") {
      setEnhancedBase64(null);
      setShowOriginal(false);
      setStage("picked");
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 50 : insets.bottom + 58;

  const displayUri = originalUri;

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          ClearAI
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/settings")}
          style={styles.settingsBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="settings" size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
        bounces
      >
        {/* Mode Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeRow}
        >
          {MODES.map((mode) => {
            const active = selectedMode.id === mode.id;
            return (
              <TouchableOpacity
                key={mode.id}
                onPress={() => selectMode(mode)}
                activeOpacity={0.75}
                style={[
                  styles.modeChip,
                  active
                    ? { backgroundColor: "#7C3AED" }
                    : {
                        backgroundColor: isDark ? "#16162A" : "#F5F0FF",
                        borderColor: isDark ? "#1E1E3F" : "#E0D5FF",
                        borderWidth: 1,
                      },
                ]}
              >
                <ModeIcon
                  mode={mode}
                  size={15}
                  color={active ? "#fff" : "#7C3AED"}
                />
                <Text
                  style={[
                    styles.modeLabel,
                    { color: active ? "#fff" : "#7C3AED" },
                  ]}
                >
                  {mode.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Image Area */}
        <View style={styles.imageSection}>
          {stage === "idle" ? (
            <TouchableOpacity
              onPress={pickImage}
              activeOpacity={0.8}
              style={[
                styles.picker,
                {
                  borderColor: colors.border,
                  backgroundColor: isDark ? "#13131F" : "#F9F9FB",
                  width: IMG_SIZE,
                  height: IMG_SIZE,
                },
              ]}
            >
              <View
                style={[
                  styles.pickerIcon,
                  { backgroundColor: isDark ? "#1E1E3F" : "#EDE9FE" },
                ]}
              >
                <Ionicons name="image-outline" size={36} color="#7C3AED" />
              </View>
              <Text style={[styles.pickerTitle, { color: colors.foreground }]}>
                选择图片
              </Text>
              <Text style={[styles.pickerSub, { color: colors.mutedForeground }]}>
                从相册选一张需要{selectedMode.label}的照片
              </Text>
            </TouchableOpacity>

          ) : stage === "done" && enhancedBase64 && originalUri ? (
            /* ── Before / After slider ── */
            <View style={{ width: IMG_SIZE, height: IMG_SIZE }}>
              <BeforeAfterSlider
                originalUri={originalUri}
                enhancedBase64={enhancedBase64}
                size={IMG_SIZE}
              />
              {/* Mode badge */}
              <View style={[styles.modeBadge, styles.modeBadgeAbove]}>
                <ModeIcon mode={selectedMode} size={10} color="#fff" />
                <Text style={styles.modeBadgeText}>{selectedMode.label}</Text>
              </View>
              {/* Reset */}
              <TouchableOpacity
                style={[styles.resetBtn, styles.resetBtnAbove]}
                onPress={reset}
              >
                <Feather name="x" size={16} color="#fff" />
              </TouchableOpacity>
            </View>

          ) : (
            /* ── Picked / Loading / Error ── */
            <View
              style={[
                styles.imageContainer,
                {
                  width: IMG_SIZE,
                  height: IMG_SIZE,
                  backgroundColor: isDark ? "#13131F" : "#F9F9FB",
                  borderColor: colors.border,
                },
              ]}
            >
              {displayUri && (
                <Image
                  source={{ uri: displayUri }}
                  style={styles.image}
                  resizeMode="contain"
                />
              )}

              {stage === "loading" && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#A855F7" />
                  <Text style={styles.loadingText}>
                    {selectedMode.label}中...
                  </Text>
                  <Text style={styles.loadingSubText}>通常需要 10-30 秒</Text>
                </View>
              )}

              {/* Mode badge */}
              {stage !== "loading" && (
                <View style={styles.modeBadge}>
                  <ModeIcon mode={selectedMode} size={10} color="#fff" />
                  <Text style={styles.modeBadgeText}>{selectedMode.label}</Text>
                </View>
              )}

              {stage !== "loading" && (
                <TouchableOpacity style={styles.resetBtn} onPress={reset}>
                  <Feather name="x" size={16} color="#fff" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Error */}
        {stage === "error" && (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: isDark ? "#2A1515" : "#FEF2F2", borderColor: "#EF4444" },
            ]}
          >
            <Ionicons name="warning-outline" size={18} color="#EF4444" />
            <Text style={styles.errorText} numberOfLines={5}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          {(stage === "picked" || stage === "error") && (
            <TouchableOpacity onPress={enhance} activeOpacity={0.85}>
              <LinearGradient
                colors={["#7C3AED", "#A855F7"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.enhanceBtn}
              >
                <ModeIcon mode={selectedMode} size={20} color="#fff" />
                <Text style={styles.enhanceBtnText}>
                  {stage === "error" ? "重新处理" : `一键${selectedMode.label}`}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {stage === "done" && (
            <>
              <TouchableOpacity onPress={enhance} activeOpacity={0.85}>
                <LinearGradient
                  colors={["#7C3AED", "#A855F7"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.enhanceBtn}
                >
                  <ModeIcon mode={selectedMode} size={20} color="#fff" />
                  <Text style={styles.enhanceBtnText}>再次处理</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={saveImage}
                activeOpacity={0.85}
                disabled={saving}
                style={[
                  styles.saveBtn,
                  {
                    borderColor: colors.primary,
                    backgroundColor: isDark ? "#16162A" : "#EDE9FE",
                  },
                ]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#7C3AED" />
                ) : (
                  <>
                    <Feather name="download" size={18} color="#7C3AED" />
                    <Text style={styles.saveBtnText}>保存到相册</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          {stage === "idle" && (
            <TouchableOpacity onPress={pickImage} activeOpacity={0.85}>
              <LinearGradient
                colors={["#7C3AED", "#A855F7"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.enhanceBtn}
              >
                <Ionicons name="image-outline" size={20} color="#fff" />
                <Text style={styles.enhanceBtnText}>选择图片开始</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {!isConfigured && (
          <TouchableOpacity
            onPress={() => router.push("/settings")}
            style={[
              styles.tipBox,
              { backgroundColor: isDark ? "#1A1030" : "#F5F0FF", borderColor: "#7C3AED33" },
            ]}
          >
            <Feather name="key" size={14} color="#A855F7" />
            <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
              请先配置 API Key 以使用高清化功能 →
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  settingsBtn: { padding: 4 },
  scroll: {
    alignItems: "center",
    paddingTop: 16,
    paddingHorizontal: 24,
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 16,
    paddingHorizontal: 0,
  },
  modeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modeLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  imageSection: { alignItems: "center", marginBottom: 16 },
  picker: {
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  pickerIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  pickerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 32,
  },
  imageContainer: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    position: "relative",
  },
  image: { width: "100%", height: "100%" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10,10,15,0.75)",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loadingSubText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  toggleRow: {
    position: "absolute",
    bottom: 12,
    left: "50%",
    transform: [{ translateX: -60 }],
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
    padding: 3,
    width: 120,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 5,
    alignItems: "center",
    borderRadius: 16,
  },
  toggleBtnActive: { backgroundColor: "#7C3AED" },
  toggleText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  toggleTextActive: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  modeBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(124,58,237,0.85)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modeBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  resetBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  modeBadgeAbove: {
    zIndex: 20,
  },
  resetBtnAbove: {
    zIndex: 20,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    width: "100%",
  },
  errorText: {
    color: "#EF4444",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 18,
  },
  actions: { width: "100%", gap: 12, marginBottom: 16 },
  enhanceBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    width: "100%",
  },
  enhanceBtnText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    width: "100%",
  },
  saveBtnText: { color: "#7C3AED", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    width: "100%",
  },
  tipText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
});
