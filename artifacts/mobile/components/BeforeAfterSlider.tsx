import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import React, { useCallback } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  clamp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

interface BeforeAfterSliderProps {
  originalUri: string;
  enhancedBase64: string;
  size: number;
}

const HANDLE_SIZE = 48;
const SPRING_CONFIG = { damping: 20, stiffness: 200 };

export function BeforeAfterSlider({
  originalUri,
  enhancedBase64,
  size,
}: BeforeAfterSliderProps) {
  const isDark = useColorScheme() === "dark";
  const sliderX = useSharedValue(size / 2);
  const startX = useSharedValue(size / 2);
  const isActive = useSharedValue(false);

  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      "worklet";
      startX.value = sliderX.value;
      isActive.value = true;
    })
    .onUpdate((e) => {
      "worklet";
      sliderX.value = clamp(startX.value + e.translationX, 0, size);
    })
    .onEnd(() => {
      "worklet";
      isActive.value = false;
    });

  const originalClipStyle = useAnimatedStyle(() => ({
    width: sliderX.value,
  }));

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sliderX.value - 0.75 }],
  }));

  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sliderX.value - HANDLE_SIZE / 2 }],
    shadowOpacity: isActive.value ? 0.5 : 0.25,
  }));

  const handleScaleStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: withSpring(isActive.value ? 1.12 : 1, SPRING_CONFIG) },
    ],
  }));

  const enhancedUri = `data:image/jpeg;base64,${enhancedBase64}`;

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            backgroundColor: isDark ? "#13131F" : "#F0F0F5",
          },
        ]}
      >
        {/* Bottom layer: Enhanced image (full width) */}
        <Image
          source={{ uri: enhancedUri }}
          style={StyleSheet.absoluteFillObject}
          resizeMode="contain"
        />

        {/* Top layer: Original image, clipped by slider position */}
        <Animated.View
          style={[styles.originalClip, originalClipStyle]}
        >
          <Image
            source={{ uri: originalUri }}
            style={{ width: size, height: size }}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Side labels */}
        <View style={[styles.label, styles.labelLeft]}>
          <BlurView
            intensity={60}
            tint={isDark ? "dark" : "light"}
            style={styles.labelBlur}
          >
            <Text style={styles.labelText}>原图</Text>
          </BlurView>
        </View>
        <View style={[styles.label, styles.labelRight]}>
          <BlurView
            intensity={60}
            tint={isDark ? "dark" : "light"}
            style={styles.labelBlur}
          >
            <Text style={styles.labelText}>高清</Text>
          </BlurView>
        </View>

        {/* Divider line */}
        <Animated.View style={[styles.line, lineStyle]} />

        {/* Liquid glass handle */}
        <Animated.View
          style={[
            styles.handleOuter,
            handleStyle,
            Platform.OS !== "web" && {
              shadowColor: "#7C3AED",
              shadowOffset: { width: 0, height: 0 },
              shadowRadius: 16,
            },
          ]}
        >
          <Animated.View style={handleScaleStyle}>
            <BlurView
              intensity={Platform.OS === "ios" ? 80 : 60}
              tint={isDark ? "systemThinMaterialDark" : "systemThinMaterialLight"}
              style={[
                styles.handle,
                {
                  borderColor: isDark
                    ? "rgba(255,255,255,0.22)"
                    : "rgba(255,255,255,0.85)",
                  ...(Platform.OS === "web"
                    ? {
                        boxShadow:
                          "0 0 16px rgba(124,58,237,0.45), inset 0 1px 0 rgba(255,255,255,0.6)",
                      }
                    : {}),
                },
              ]}
            >
              {/* Glass shine layer */}
              <View style={styles.shine} />

              {/* Arrows */}
              <View style={styles.arrowRow}>
                <Text style={[styles.arrow, { color: isDark ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.75)" }]}>
                  ‹
                </Text>
                <View
                  style={[
                    styles.handleDot,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.4)"
                        : "rgba(0,0,0,0.25)",
                    },
                  ]}
                />
                <Text style={[styles.arrow, { color: isDark ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.75)" }]}>
                  ›
                </Text>
              </View>
            </BlurView>
          </Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },
  originalClip: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    overflow: "hidden",
  },
  line: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  handleOuter: {
    position: "absolute",
    top: "50%",
    marginTop: -(HANDLE_SIZE / 2),
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
  },
  handle: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    borderRadius: HANDLE_SIZE / 2,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  arrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  arrow: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 20,
  },
  handleDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  label: {
    position: "absolute",
    top: 12,
    zIndex: 10,
    borderRadius: 10,
    overflow: "hidden",
  },
  labelLeft: { left: 12 },
  labelRight: { right: 12 },
  labelBlur: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  labelText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.9)",
    letterSpacing: 0.3,
  },
});
