/**
 * DPKT-TRANSITARIO — Painel de Administração (Hub)
 * Acesso às funcionalidades de gestão para admin e supervisor
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Spacing, Shadow } from "../../constants/theme";
import { useAuth, ROLE_LABELS } from "../../contexts/auth-context";
import { useLanguage } from "../../contexts/language-context";
import { useProcessos } from "../../contexts/processos-context";

// ── Card de navegação ─────────────────────────────────────

interface AdminCardProps {
  icon: string;
  title: string;
  description: string;
  badge?: number;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}

function AdminCard({
  icon,
  title,
  description,
  badge,
  color,
  onPress,
  disabled = false,
}: AdminCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && !disabled && { opacity: 0.82 },
        disabled && styles.cardDisabled,
      ]}
      onPress={disabled ? undefined : onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={[styles.cardIconWrap, { backgroundColor: color + "18" }]}>
        <Text style={styles.cardIcon}>{icon}</Text>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardTitleRow}>
          <Text style={[styles.cardTitle, disabled && { color: Colors.textMuted }]}>
            {title}
          </Text>
          {badge !== undefined && badge > 0 && (
            <View style={styles.badgeWrap}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {description}
        </Text>
      </View>

      {!disabled && (
        <Text style={[styles.cardArrow, { color }]}>›</Text>
      )}
    </Pressable>
  );
}

// ── Tela ─────────────────────────────────────────────────

export default function AdminHubScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { processosParaAprovar } = useProcessos();

  const isAdmin = user?.role === "admin";
  const pendingCount = processosParaAprovar.length;

  return (
    <View style={styles.safe}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
          hitSlop={12}
        >
          <Text style={styles.backText}>‹ Voltar</Text>
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t.admin.title}</Text>
          <Text style={styles.headerSub}>{ROLE_LABELS[user?.role ?? "admin"]}</Text>
        </View>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerIcon}>⚙️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{t.admin.title}</Text>
            <Text style={styles.bannerSub}>{t.admin.subtitle}</Text>
          </View>
        </View>

        {/* Cards de navegação */}
        <View style={styles.cardList}>
          {/* Gestão de Utilizadores — admin only */}
          <AdminCard
            icon="👥"
            title={t.admin.cardUsuarios}
            description={t.admin.cardUsuariosDesc}
            color={Colors.primary}
            onPress={() => router.push("/admin/usuarios")}
            disabled={!isAdmin}
          />

          {/* Novo Processo — admin + supervisor */}
          <AdminCard
            icon="📋"
            title={t.admin.cardNovoProcesso}
            description={t.admin.cardNovoProcessoDesc}
            color={Colors.success}
            onPress={() => router.push("/admin/novo-processo")}
          />

          {/* Novo Cliente — admin only */}
          <AdminCard
            icon="🏢"
            title={t.novoCliente.cardTitle}
            description={t.novoCliente.cardDesc}
            color={Colors.maritime}
            onPress={() => router.push("/admin/novo-cliente")}
            disabled={!isAdmin}
          />

          {/* Aprovações — admin only */}
          <AdminCard
            icon="✅"
            title={t.admin.cardAprovacoes}
            description={t.admin.cardAprovacoesDesc}
            badge={pendingCount}
            color={Colors.accent}
            onPress={() => router.push("/admin/aprovacoes")}
            disabled={!isAdmin}
          />
        </View>

        {/* Info de utilizador */}
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>{user?.avatar ?? "?"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.nome}</Text>
            <Text style={styles.userRole}>{ROLE_LABELS[user?.role ?? "admin"]}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ── Estilos ──────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: { flex: 1 },
  content: {
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },

  // ── Header ──────────────────────────────────
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 70,
  },
  backText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  headerSub: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.65)",
    fontWeight: FontWeight.medium,
  },

  // ── Banner ───────────────────────────────────
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.primary,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  bannerIcon: { fontSize: 32 },
  bannerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  bannerSub: {
    fontSize: FontSize.sm,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },

  // ── Cards ────────────────────────────────────
  cardList: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  cardDisabled: {
    opacity: 0.42,
  },
  cardIconWrap: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cardIcon: { fontSize: 26 },
  cardBody: { flex: 1, gap: 4 },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  cardTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  cardDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  cardArrow: {
    fontSize: 24,
    fontWeight: FontWeight.bold,
  },
  badgeWrap: {
    backgroundColor: Colors.danger,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  badgeText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },

  // ── User card ────────────────────────────────
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.primaryMuted,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primary + "30",
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  userName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  userRole: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  userEmail: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
