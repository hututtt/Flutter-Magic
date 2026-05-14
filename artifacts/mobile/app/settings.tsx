import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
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

const MODELS = [
  "gemini-2.0-flash-preview-image-generation",
  "imagen-3.0-generate-002",
  "gemini-2.0-flash-exp",
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { config, updateConfig } = useApi();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const [apiKey, setApiKey] = useState(config.apiKey);
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [model, setModel] = useState(config.model);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setApiKey(config.apiKey);
    setBaseUrl(config.baseUrl);
    setModel(config.model);
  }, [config]);

  const save = async () => {
    if (!apiKey.trim()) {
      Alert.alert("提示", "请填入 API Key");
      return;
    }
    setSaving(true);
    await updateConfig({ apiKey: apiKey.trim(), baseUrl: baseUrl.trim(), model: model.trim() });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const inputBg = isDark ? "#13131F" : "#F5F5F8";
  const inputBorder = isDark ? "#1E1E3F" : "#E5E5E5";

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
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.backBtn}
        >
          <Feather name="chevron-left" size={26} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          API 设置
        </Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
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
          <Text style={[styles.label, { color: colors.foreground }]}>
            API Key
          </Text>
          <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
            从 Google AI Studio 获取您的 API Key
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: inputBg, borderColor: inputBorder },
            ]}
          >
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="AIza..."
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showKey}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              onPress={() => setShowKey((v) => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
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
          <Text style={[styles.label, { color: colors.foreground }]}>
            Base URL
          </Text>
          <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
            支持第三方代理地址（默认使用官方地址）
          </Text>
          <TextInput
            style={[
              styles.inputSingle,
              {
                backgroundColor: inputBg,
                borderColor: inputBorder,
                color: colors.foreground,
              },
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
          <Text style={[styles.label, { color: colors.foreground }]}>
            模型名称
          </Text>
          <Text style={[styles.labelSub, { color: colors.mutedForeground }]}>
            支持图像输出的 Gemini 模型
          </Text>
          <TextInput
            style={[
              styles.inputSingle,
              {
                backgroundColor: inputBg,
                borderColor: inputBorder,
                color: colors.foreground,
              },
            ]}
            value={model}
            onChangeText={setModel}
            placeholder="gemini-2.0-flash-preview-image-generation"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* Quick select */}
          <Text style={[styles.quickLabel, { color: colors.mutedForeground }]}>
            快速选择
          </Text>
          <View style={styles.chips}>
            {MODELS.map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setModel(m)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      model === m
                        ? "#7C3AED"
                        : isDark
                        ? "#1E1E3F"
                        : "#EDE9FE",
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
                  {m.replace("gemini-", "").replace("-preview-image-generation", " (推荐)").replace("imagen-", "imagen-")}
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
            {
              backgroundColor: saved ? "#10B981" : "#7C3AED",
              opacity: saving ? 0.7 : 1,
            },
          ]}
        >
          <Feather
            name={saved ? "check" : "save"}
            size={18}
            color="#fff"
          />
          <Text style={styles.saveBtnText}>
            {saved ? "已保存！" : saving ? "保存中..." : "保存设置"}
          </Text>
        </TouchableOpacity>

        {/* Help */}
        <View style={styles.helpSection}>
          <Text style={[styles.helpTitle, { color: colors.foreground }]}>
            如何获取 API Key？
          </Text>
          <Text style={[styles.helpText, { color: colors.mutedForeground }]}>
            1. 访问 aistudio.google.com{"\n"}
            2. 点击「Get API key」{"\n"}
            3. 创建新 API Key 并复制{"\n"}
            4. 粘贴到上方输入框并保存
          </Text>
        </View>

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 24 }} />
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  scroll: {
    padding: 24,
    gap: 24,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    flex: 1,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  labelSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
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
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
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
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: "100%",
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  helpSection: {
    gap: 10,
  },
  helpTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  helpText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
});
