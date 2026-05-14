import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as MediaLibrary from "expo-media-library";
import { router, useLocalSearchParams } from "expo-router";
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
import { Feather } from "@expo/vector-icons";
import { useHistory } from "@/context/HistoryContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const IMG_SIZE = SCREEN_W - 48;

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, deleteRecord } = useHistory();
  const colors = useColors();
  const isDark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [showOriginal, setShowOriginal] = useState(false);
  const [saving, setSaving] = useState(false);

  const record = records.find((r) => r.id === id);

  if (!record) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="chevron-left" size={26} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>详情</Text>
          <View style={{ width: 34 }} />
        </View>
        <View style={styles.center}>
          <Text style={{ color: colors.mutedForeground }}>记录不存在</Text>
        </View>
      </View>
    );
  }

  const displayUri = showOriginal ? record.originalUri : record.enhancedUri;

  const saveImage = async () => {
    setSaving(true);
    try {
      // Web: read file and trigger browser download
      if (Platform.OS === "web") {
        const b64 = await FileSystem.readAsStringAsync(record.enhancedUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const link = document.createElement("a");
        link.href = `data:image/jpeg;base64,${b64}`;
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
      await MediaLibrary.saveToLibraryAsync(record.enhancedUri);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("✓ 已保存", "高清图片已保存到相册");
    } catch (e: any) {
      Alert.alert("保存失败", e?.message ?? "请重试");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("删除记录", "确定要删除这条高清化记录吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          await deleteRecord(record.id);
          router.back();
        },
      },
    ]);
  };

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
          高清详情
        </Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Feather name="trash-2" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Image */}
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
          <Image
            source={{ uri: displayUri }}
            style={styles.image}
            resizeMode="contain"
          />

          {/* Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setShowOriginal(false)}
              style={[styles.toggleBtn, !showOriginal && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, !showOriginal && styles.toggleTextActive]}>
                高清
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowOriginal(true)}
              style={[styles.toggleBtn, showOriginal && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, showOriginal && styles.toggleTextActive]}>
                原图
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Meta */}
        <View
          style={[
            styles.metaCard,
            { backgroundColor: isDark ? "#16162A" : "#F9F9FB", borderColor: colors.border },
          ]}
        >
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>时间</Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>
              {formatDate(record.timestamp)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>模型</Text>
            <Text
              style={[styles.metaValue, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {record.model}
            </Text>
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity
          onPress={saveImage}
          activeOpacity={0.85}
          disabled={saving}
          style={[
            styles.saveBtn,
            {
              backgroundColor: "#7C3AED",
              opacity: saving ? 0.7 : 1,
            },
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Feather name="download" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>保存高清图到相册</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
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
  deleteBtn: { padding: 4 },
  scroll: {
    alignItems: "center",
    paddingTop: 24,
    paddingHorizontal: 24,
    gap: 16,
  },
  imageContainer: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    position: "relative",
  },
  image: { width: "100%", height: "100%" },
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
  metaCard: {
    width: "100%",
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  metaLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  metaValue: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
    textAlign: "right",
    marginLeft: 16,
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 16 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    width: "100%",
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
