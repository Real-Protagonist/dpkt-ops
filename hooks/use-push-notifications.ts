/**
 * DPKT-TRANSITARIO — Push Notifications
 *
 * 1. Pede permissão ao utilizador (apenas uma vez)
 * 2. Obtém o Expo Push Token do dispositivo
 * 3. Guarda o token no servidor (PATCH /api/utilizadores/{id}/push-token)
 * 4. Configura o canal Android (importância MAX)
 *
 * Deve ser chamado depois de autenticação bem-sucedida.
 */

import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { Platform } from "react-native";
import { apiFetch } from "../constants/api";
import { useAuth } from "../contexts/auth-context";

// Configuração do comportamento das notificações enquanto o app está aberto
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
    shouldShowBanner: true,
    shouldShowList:   true,
  }),
});

const PROJECT_ID = "5ef0e7ce-c372-4117-836c-bf8710310379";

export function usePushNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;
    registerToken(user.id);
  }, [user?.id]);
}

async function registerToken(userId: string): Promise<void> {
  try {
    // Verificar/pedir permissão
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;

    if (existing !== "granted") {
      const { status: asked } = await Notifications.requestPermissionsAsync();
      status = asked;
    }

    if (status !== "granted") return; // utilizador recusou

    // Canal Android (obrigatório para Android 8+)
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("dpkt-ops", {
        name: "DPKT-OPS — Operações",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor:       "#003087",
        sound:            "default",
        showBadge:        true,
      });
    }

    // Obter token Expo Push
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? PROJECT_ID;

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;

    // Guardar no servidor (fire-and-forget, sem bloquear a UI)
    apiFetch(`utilizadores/${userId}/push-token`, {
      method: "PATCH",
      body: JSON.stringify({ push_token: token }),
    }).catch(() => {
      // Silencioso — a coluna pode ainda não ter sido migrada
    });
  } catch {
    // Emuladores e ambientes sem Google Play Services não suportam push tokens
  }
}
