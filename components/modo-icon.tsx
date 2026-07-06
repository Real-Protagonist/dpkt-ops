import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, Radius } from "../constants/theme";
import type { ModoTransporte } from "../types/logistics";

const MODO_CONFIG: Record<ModoTransporte, { emoji: string; color: string; bg: string }> = {
  maritimo:    { emoji: "🚢", color: Colors.maritime, bg: "#E3F0FF" },
  aereo:       { emoji: "✈️", color: Colors.aerial, bg: "#EEEEFF" },
  rodoviario:  { emoji: "🚛", color: Colors.road, bg: "#E6F7ED" },
  multimodal:  { emoji: "🔄", color: Colors.accent, bg: Colors.accentLight },
};

interface ModoIconProps {
  modo: ModoTransporte;
  size?: number;
}

export function ModoIcon({ modo, size = 36 }: ModoIconProps) {
  const cfg = MODO_CONFIG[modo];
  return (
    <View style={[
      styles.container,
      {
        width: size,
        height: size,
        borderRadius: size / 4,
        backgroundColor: cfg.bg,
      },
    ]}>
      <Text style={{ fontSize: size * 0.5 }}>{cfg.emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
