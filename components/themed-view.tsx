import { View, type ViewProps } from "react-native";
import { Colors } from "../constants/colors";

interface ThemedViewProps extends ViewProps {
  variant?: "default" | "surface" | "alt";
}

export function ThemedView({ style, variant = "default", ...rest }: ThemedViewProps) {
  const bg =
    variant === "surface" ? Colors.surface :
    variant === "alt" ? Colors.surfaceAlt :
    Colors.background;

  return <View style={[{ backgroundColor: bg }, style]} {...rest} />;
}
