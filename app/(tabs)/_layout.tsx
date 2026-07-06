/**
 * DPKT-TRANSITARIO — Layout das Tabs
 * Header com avatar (iniciais) → drawer animado da direita
 */

import { Tabs, router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Spacing } from "../../constants/theme";
import { ROLE_LABELS, useAuth } from "../../contexts/auth-context";
import { useLanguage } from "../../contexts/language-context";
import { useNotificacoes } from "../../contexts/notifications-context";
import { useProcessos } from "../../contexts/processos-context";

// ── Utilitário ──────────────────────────────────────────────

/** Gera as iniciais a partir do nome completo (máx. 2 letras) */
function getInitials(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ── Tab Icon ────────────────────────────────────────────────

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.55 }}>
      {emoji}
    </Text>
  );
}

// ── User Drawer (slide da direita) ──────────────────────────

const DRAWER_W = 300;

interface UserDrawerProps {
  visible: boolean;
  onClose: () => void;
}

function UserDrawer({ visible, onClose }: UserDrawerProps) {
  const { user, logout, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  // Controla a visibilidade real do Modal (mantém aberto durante a animação de saída)
  const [modalVisible, setModalVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(DRAWER_W)).current;

  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: DRAWER_W,
        duration: 210,
        useNativeDriver: true,
      }).start(() => setModalVisible(false));
    }
  }, [visible, slideAnim]);

  function handleLogout() {
    // Fecha o drawer antes de mostrar o Alert
    onClose();
    const firstName = user?.nome?.split(" ")[0] ?? "";
    setTimeout(() => {
      Alert.alert(
        t.common.logoutTitle,
        t.common.logoutMessage(firstName),
        [
          { text: t.common.cancel, style: "cancel" },
          {
            text: t.common.exit,
            style: "destructive",
            onPress: () => {
              logout();
              router.replace("/login");
            },
          },
        ]
      );
    }, 250);
  }

  function handleDeleteAccount() {
    onClose();
    setTimeout(() => {
      Alert.alert(
        t.common.deleteAccountTitle,
        t.common.deleteAccountMessage,
        [
          { text: t.common.cancel, style: "cancel" },
          {
            text: t.common.deleteAccountConfirm,
            style: "destructive",
            onPress: async () => {
              await deleteAccount();
              router.replace("/login");
            },
          },
        ]
      );
    }, 250);
  }

  if (!user) return null;

  const initials   = getInitials(user.nome);
  const roleLabel  = t.admin.roleLabels[user.role] ?? ROLE_LABELS[user.role];

  // Cor do chip por role
  const roleColors: Record<string, { bg: string; text: string }> = {
    admin:      { bg: Colors.primaryMuted,  text: Colors.primary },
    supervisor: { bg: "#EDF7F2",            text: Colors.success  },
    operador:   { bg: Colors.surfaceAlt,    text: Colors.textSecondary },
    terminal:   { bg: "#FFF3E0",            text: "#E65100" },
  };
  const chip = roleColors[user.role] ?? roleColors.operador;

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={drawerStyles.root}>
        {/* Overlay escuro — fechar ao tocar */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
          <Animated.View
            style={[
              drawerStyles.overlay,
              {
                opacity: slideAnim.interpolate({
                  inputRange: [0, DRAWER_W],
                  outputRange: [1, 0],
                }),
              },
            ]}
          />
        </Pressable>

        {/* Painel deslizante */}
        <Animated.View
          style={[
            drawerStyles.panel,
            {
              paddingTop:    insets.top    + Spacing.sm,
              paddingBottom: insets.bottom + Spacing.xl,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {/* Botão fechar */}
          <Pressable
            style={({ pressed }) => [drawerStyles.closeBtn, pressed && { opacity: 0.6 }]}
            onPress={onClose}
            hitSlop={12}
          >
            <Text style={drawerStyles.closeBtnText}>✕</Text>
          </Pressable>

          {/* Avatar grande */}
          <View style={drawerStyles.avatarWrap}>
            <View style={drawerStyles.avatarLg}>
              <Text style={drawerStyles.avatarLgText}>{initials}</Text>
            </View>
          </View>

          {/* Nome completo */}
          <Text style={drawerStyles.name} numberOfLines={2}>
            {user.nome}
          </Text>

          {/* Chip de role */}
          <View style={[drawerStyles.roleChip, { backgroundColor: chip.bg }]}>
            <Text style={[drawerStyles.roleChipText, { color: chip.text }]}>
              {roleLabel}
            </Text>
          </View>

          {/* Username */}
          <Text style={drawerStyles.username}>@{user.username}</Text>

          <View style={drawerStyles.divider} />

          {/* Botão logout */}
          <Pressable
            style={({ pressed }) => [drawerStyles.logoutBtn, pressed && { opacity: 0.8 }]}
            onPress={handleLogout}
          >
            <Text style={drawerStyles.logoutIcon}>🚪</Text>
            <Text style={drawerStyles.logoutText}>{t.common.logout}</Text>
          </Pressable>

          {/* Botão eliminar conta */}
          <Pressable
            style={({ pressed }) => [drawerStyles.deleteBtn, pressed && { opacity: 0.8 }]}
            onPress={handleDeleteAccount}
          >
            <Text style={drawerStyles.deleteIcon}>🗑️</Text>
            <Text style={drawerStyles.deleteText}>{t.common.deleteAccount}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ── Bell Button ─────────────────────────────────────────────

function NotificationBell() {
  const { naoLidas, notificacoes, marcarTodasLidas } = useNotificacoes();
  const [open, setOpen] = useState(false);

  function handleOpen() {
    setOpen(true);
  }

  async function handleClose() {
    setOpen(false);
    if (naoLidas > 0) await marcarTodasLidas();
  }

  return (
    <>
      <Pressable
        onPress={handleOpen}
        style={({ pressed }) => [styles.bellBtn, pressed && { opacity: 0.7 }]}
        hitSlop={10}
      >
        <Text style={styles.bellIcon}>🔔</Text>
        {naoLidas > 0 && (
          <View style={styles.bellBadge}>
            <Text style={styles.bellBadgeText}>
              {naoLidas > 99 ? "99+" : String(naoLidas)}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={handleClose}
      >
        <Pressable style={styles.notifOverlay} onPress={handleClose} />
        <View style={styles.notifSheet}>
          <View style={styles.notifHeader}>
            <Text style={styles.notifTitle}>🔔 Notificações</Text>
            <Pressable onPress={handleClose} hitSlop={12}>
              <Text style={styles.notifClose}>✕</Text>
            </Pressable>
          </View>

          {notificacoes.length === 0 ? (
            <View style={styles.notifEmpty}>
              <Text style={styles.notifEmptyText}>Sem notificações.</Text>
            </View>
          ) : (
            notificacoes.slice(0, 50).map((n) => (
              <View
                key={n.id}
                style={[styles.notifItem, n.lida === 0 && styles.notifItemUnread]}
              >
                {n.lida === 0 && <View style={styles.notifDot} />}
                <View style={styles.notifBody}>
                  <Text style={styles.notifMsg}>{n.mensagem}</Text>
                  <Text style={styles.notifTime}>
                    {n.created_at ? n.created_at.slice(0, 16).replace("T", " ") : ""}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </Modal>
    </>
  );
}

// ── Header Button (só iniciais) ─────────────────────────────

interface UserHeaderButtonProps {
  onOpenDrawer: () => void;
}

function UserHeaderButton({ onOpenDrawer }: UserHeaderButtonProps) {
  const { user } = useAuth();
  if (!user) return null;
  const initials = getInitials(user.nome);

  return (
    <View style={styles.headerRight}>
      <NotificationBell />
      <Pressable
        onPress={onOpenDrawer}
        style={({ pressed }) => [styles.avatarBtn, pressed && { opacity: 0.7 }]}
        hitSlop={10}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
      </Pressable>
    </View>
  );
}

// ── Tab Layout ──────────────────────────────────────────────

export default function TabLayout() {
  const { t } = useLanguage();
  const { processosAguardandoAprovacaoCount } = useProcessos();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const insets = useSafeAreaInsets();

  // No Android, insets.bottom é o inset da barra de navegação do sistema.
  // Na altura base (56) + paddingTop (8) + paddingBottom (8) somamos o inset.
  const tabBarPaddingBottom = Platform.OS === "ios" ? 24 : 8 + insets.bottom;
  const tabBarHeight        = Platform.OS === "ios" ? 84 : 56 + insets.bottom;

  return (
    <>
      {/* Drawer renderizado acima de tudo via Modal */}
      <UserDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <Tabs
        screenOptions={{
          tabBarActiveTintColor:   Colors.primary,
          tabBarInactiveTintColor: Colors.iconDefault,
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor:  Colors.border,
            borderTopWidth:  1,
            height:        tabBarHeight,
            paddingBottom: tabBarPaddingBottom,
            paddingTop:    8,
          },
          tabBarLabelStyle: {
            fontSize:   10,
            fontWeight: FontWeight.semibold,
            marginTop:  2,
          },
          headerStyle:      { backgroundColor: Colors.primary },
          headerTitleStyle: {
            color:      Colors.textInverse,
            fontWeight: FontWeight.bold,
            fontSize:   17,
          },
          headerTintColor: Colors.textInverse,
          headerRight: () => (
            <UserHeaderButton onOpenDrawer={() => setDrawerOpen(true)} />
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title:       t.tabs.dashboard,
            headerTitle: t.tabs.dashboardHeader,
            tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="processos"
          options={{
            title:       t.tabs.processos,
            headerTitle: t.tabs.processosHeader,
            tabBarIcon: ({ focused }) => <TabIcon emoji="📦" focused={focused} />,
            tabBarBadge: processosAguardandoAprovacaoCount > 0 ? processosAguardandoAprovacaoCount : undefined,
            tabBarBadgeStyle: { backgroundColor: Colors.accent, fontSize: 10, minWidth: 18, height: 18, lineHeight: 18 },
          }}
        />
        <Tabs.Screen
          name="tracking"
          options={{
            title:       t.tabs.tracking,
            headerTitle: t.tabs.trackingHeader,
            tabBarIcon: ({ focused }) => <TabIcon emoji="📍" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="documentos"
          options={{
            title:       t.tabs.documentos,
            headerTitle: t.tabs.documentosHeader,
            tabBarIcon: ({ focused }) => <TabIcon emoji="📄" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="clientes"
          options={{
            title:       t.tabs.clientes,
            headerTitle: t.tabs.clientesHeader,
            tabBarIcon: ({ focused }) => <TabIcon emoji="🏢" focused={focused} />,
          }}
        />
      </Tabs>
    </>
  );
}

// ── Estilos ─────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Header right area
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginRight: Spacing.sm,
  },

  // Bell button
  bellBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  bellIcon: {
    fontSize: 20,
  },
  bellBadge: {
    position: "absolute",
    top: 1,
    right: 1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    lineHeight: 14,
  },

  // Notification panel
  notifOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  notifSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "70%",
    paddingBottom: Spacing.xl,
    overflow: "scroll",
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  notifTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  notifClose: {
    fontSize: 18,
    color: Colors.textMuted,
    paddingHorizontal: 4,
  },
  notifEmpty: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  notifEmptyText: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
  notifItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    gap: Spacing.xs,
  },
  notifItemUnread: {
    backgroundColor: Colors.accentLight,
  },
  notifDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
    marginTop: 5,
    flexShrink: 0,
  },
  notifBody: {
    flex: 1,
    gap: 2,
  },
  notifMsg: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
  },
  notifTime: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },

  // Header button
  avatarBtn: {
    marginRight: 0,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },
});

const drawerStyles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  panel: {
    width: DRAWER_W,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
    gap: Spacing.sm,
    // sombra no lado esquerdo do painel
    shadowColor: "#000",
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 20,
  },

  // Botão fechar (X)
  closeBtn: {
    alignSelf: "flex-end",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: FontWeight.bold,
  },

  // Avatar grande
  avatarWrap: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  avatarLg: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: Colors.primaryMuted,
  },
  avatarLgText: {
    fontSize: 28,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 1,
  },

  // Nome e role
  name: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: "center",
    lineHeight: 26,
  },
  roleChip: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    marginTop: 2,
  },
  roleChipText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  username: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },

  // Divisor
  divider: {
    width: "100%",
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },

  // Logout
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    width: "100%",
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: "#f5c6c6",
  },
  logoutIcon: {
    fontSize: 18,
  },
  logoutText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.danger,
  },

  // Eliminar conta
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    width: "100%",
    backgroundColor: "#FFF0F0",
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: "#FFCCCC",
    marginTop: Spacing.sm,
  },
  deleteIcon: {
    fontSize: 18,
  },
  deleteText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: "#B00020",
  },
});
