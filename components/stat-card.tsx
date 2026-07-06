import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: string;
  color?: string;
  bgColor?: string;
  onPress?: () => void;
}

export function StatCard({
  label,
  value,
  icon,
  color = Colors.primary,
  bgColor,
  onPress,
}: StatCardProps) {
  const bg = bgColor ?? Colors.surface;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: bg },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: `${color}18` }]}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 100,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 6,
    ...Shadow.sm,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  icon: {
    fontSize: 18,
  },
  value: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    lineHeight: 28,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
});
