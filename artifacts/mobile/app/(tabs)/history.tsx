import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useHistory, type HistoryRecord } from "@/context/HistoryContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const PADDING = 16;
const GAP = 10;
const COLS = 2;
const THUMB = (SCREEN_W - PADDING * 2 - GAP) / COLS;

function formatDate(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - ts;
  if (diff < 60_000) return "刚刚";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

function HistoryCard({
  item,
  onPress,
  onDelete,
}: {
  item: HistoryRecord;
  onPress: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  const isDark = useColorScheme() === "dark";

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Alert.alert("删除记录", "确定要删除这条高清化记录吗？", [
          { text: "取消", style: "cancel" },
          {
            text: "删除",
            style: "destructive",
            onPress: onDelete,
          },
        ]);
      }}
      activeOpacity={0.85}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? "#16162A" : "#F9F9FB",
          borderColor: colors.border,
          width: THUMB,
        },
      ]}
    >
      <View style={[styles.thumb, { width: THUMB, height: THUMB }]}>
        <Image
          source={{ uri: item.enhancedUri }}
          style={styles.thumbImg}
          resizeMode="cover"
        />
        <View style={styles.badgeAI}>
          <Ionicons name="sparkles" size={10} color="#fff" />
          <Text style={styles.badgeText}>AI</Text>
        </View>
      </View>
      <View style={styles.cardMeta}>
        <Text
          style={[styles.cardTime, { color: colors.mutedForeground }]}
          numberOfLines={1}
        >
          {formatDate(item.timestamp)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { records, deleteRecord, clearAll } = useHistory();
  const isDark = useColorScheme() === "dark";
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 50 : insets.bottom + 50;

  const handleClearAll = () => {
    Alert.alert("清空历史", "确定要删除全部历史记录吗？此操作不可撤销。", [
      { text: "取消", style: "cancel" },
      {
        text: "全部删除",
        style: "destructive",
        onPress: async () => {
          await clearAll();
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          历史记录
        </Text>
        {records.length > 0 && (
          <TouchableOpacity
            onPress={handleClearAll}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.clearText}>全部清除</Text>
          </TouchableOpacity>
        )}
      </View>

      {records.length === 0 ? (
        <View style={styles.empty}>
          <View
            style={[
              styles.emptyIcon,
              { backgroundColor: isDark ? "#1E1E3F" : "#EDE9FE" },
            ]}
          >
            <Feather name="clock" size={32} color="#7C3AED" />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            暂无历史记录
          </Text>
          <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
            高清化完成后会自动保存到这里
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/")}
            style={styles.goBtn}
            activeOpacity={0.85}
          >
            <Text style={styles.goBtnText}>去高清化</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          numColumns={COLS}
          scrollEnabled={!!records.length}
          contentContainerStyle={[
            styles.grid,
            { paddingBottom: bottomPad },
          ]}
          columnWrapperStyle={{ gap: GAP }}
          ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <HistoryCard
              item={item}
              onPress={() =>
                router.push({
                  pathname: "/history-detail",
                  params: { id: item.id },
                })
              }
              onDelete={() => deleteRecord(item.id)}
            />
          )}
        />
      )}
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
  clearText: {
    color: "#EF4444",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  grid: {
    padding: PADDING,
  },
  card: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  thumb: {
    position: "relative",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
  badgeAI: {
    position: "absolute",
    top: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#7C3AED",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
  },
  cardMeta: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  cardTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  goBtn: {
    marginTop: 8,
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  goBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
