import { Text, type TextProps, StyleSheet } from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight } from "../constants/theme";

interface ThemedTextProps extends TextProps {
  variant?: "display" | "title" | "subtitle" | "body" | "caption" | "muted" | "inverse" | "label";
  color?: string;
}

export function ThemedText({ style, variant = "body", color, ...rest }: ThemedTextProps) {
  return (
    <Text
      style={[styles[variant], color ? { color } : undefined, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  display: {
    fontSize: FontSize.display,
    fontWeight: FontWeight.extrabold,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  label: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.regular,
    color: Colors.textPrimary,
  },
  caption: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.regular,
    color: Colors.textSecondary,
  },
  muted: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.regular,
    color: Colors.textMuted,
  },
  inverse: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.regular,
    color: Colors.textInverse,
  },
});
