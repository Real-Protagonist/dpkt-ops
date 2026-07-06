import { router } from "expo-router";
import { useEffect, useRef } from "react";
import {
    Animated,
    Dimensions,
    Image,
    StyleSheet,
    View,
} from "react-native";
import { Colors } from "../constants/colors";
import { useAuth } from "../contexts/auth-context";

const { width, height } = Dimensions.get("window");

/**
 * Tela de Splash personalizada — fundo azul corporativo com ícone centrado.
 * Navega para Login ou Tabs após a animação.
 */
export default function SplashIndex() {
  const { isAuthenticated } = useAuth();
  const scaleAnim = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    // Animação de entrada do ícone
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 60,
      useNativeDriver: true,
    }).start();

    // Navegar após exibir o splash
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace("/(tabs)");
      } else {
        router.replace("/login");
      }
    }, 2000);

    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      {/* Círculos decorativos — espelho do fundo da tela de login */}
      <View style={styles.circle1} />
      <View style={styles.circle2} />
      <View style={styles.circle3} />

      {/* Ícone central com animação de escala */}
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Image
          source={require("../assets/images/dpkt-ops.png")}
          style={styles.icon}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  circle1: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255,255,255,0.06)",
    top: -80,
    right: -80,
  },
  circle2: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.05)",
    bottom: -40,
    left: -50,
  },
  circle3: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: "rgba(255,255,255,0.03)",
    top: height * 0.1,
    left: -width * 0.3,
  },

  icon: {
    width: 180,
    height: 180,
  },
});

