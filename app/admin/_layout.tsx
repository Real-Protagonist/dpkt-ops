/**
 * DPKT-TRANSITARIO — Layout da Secção de Administração
 */

import { Stack } from "expo-router";
import { Colors } from "../../constants/colors";
import { FontWeight } from "../../constants/theme";

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: "slide_from_right",
      }}
    />
  );
}
