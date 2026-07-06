import { View, type ViewProps, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { Radius, Shadow, Spacing } from "../constants/theme";

interface CardProps extends ViewProps {
  padding?: "none" | "sm" | "md" | "lg";
  elevation?: "none" | "sm" | "md" | "lg";
  borderColor?: string;
}

export function Card({
  style,
  padding = "md",
  elevation = "sm",
  borderColor,
  ...rest
}: CardProps) {
  const pad =
    padding === "none" ? 0 :
    padding === "sm" ? Spacing.sm :
    padding === "lg" ? Spacing.lg :
    Spacing.md;

  const shadow =
    elevation === "none" ? {} :
    elevation === "md" ? Shadow.md :
    elevation === "lg" ? Shadow.lg :
    Shadow.sm;

  return (
    <View
      style={[
        styles.card,
        { padding: pad },
        shadow,
        borderColor ? { borderWidth: 1.5, borderColor } : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
  },
});
