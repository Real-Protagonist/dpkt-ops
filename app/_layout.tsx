import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Colors } from "../constants/colors";
import { AuthProvider } from "../contexts/auth-context";
import { ClientesProvider } from "../contexts/clientes-context";
import { LanguageProvider } from "../contexts/language-context";
import { NotificacoesProvider } from "../contexts/notifications-context";
import { ProcessosProvider } from "../contexts/processos-context";
import { usePushNotifications } from "../hooks/use-push-notifications";

// Componente interno: já está dentro de todos os providers e pode usar hooks de contexto
function AppShell() {
  usePushNotifications(); // regista o token Expo Push após login

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.primary} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: "fade",
        }}
      >
        <Stack.Screen name="login"          options={{ headerShown: false, animation: "fade" }} />
        <Stack.Screen name="index"          options={{ headerShown: false, contentStyle: { backgroundColor: "#003087" } }} />
        <Stack.Screen name="(tabs)"         options={{ headerShown: false }} />
        <Stack.Screen name="processos-ativos" options={{ headerShown: false, animation: "slide_from_right" }} />
        <Stack.Screen name="admin"          options={{ headerShown: false, animation: "slide_from_right" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ClientesProvider>
          <ProcessosProvider>
            <NotificacoesProvider>
              <AppShell />
            </NotificacoesProvider>
          </ProcessosProvider>
        </ClientesProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
