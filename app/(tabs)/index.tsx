import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProcessCard } from "../../components/process-card";
import { SectionHeader } from "../../components/section-header";
import { StatCard } from "../../components/stat-card";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useAuth } from "../../contexts/auth-context";
import { useClientes } from "../../contexts/clientes-context";
import { useLanguage } from "../../contexts/language-context";
import { useProcessos } from "../../contexts/processos-context";

function getToday(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

// ── Tela ─────────────────────────────────────────────────

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { processosAtivos, processos, getDashboardStats, processosParaAprovar, refreshProcessos } = useProcessos();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { clientes } = useClientes();

  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    await refreshProcessos();
    setRefreshing(false);
  }

  const stats = getDashboardStats();
  const pendingApprovals = processosParaAprovar.length;
  const firstName = user?.nome?.split(" ")[0] ?? "Operador";
  const role = user?.role;
  const isAdminOrSupervisor = role === "admin" || role === "supervisor";

  // ── Dados filtrados por role ──────────────────────────
  // Terminal: processos em desembaraço
  const processosDesembaraco = processosAtivos.filter((p) => p.status === "em_desembaraco");
  // Fronteira: processos de trânsito em em_transito
  const processosTransitoAtivo = processosAtivos.filter(
    (p) => p.tipo === "transito" && p.status === "em_transito"
  );
  // Operador: processos onde é responsável (ou todos os ativos se responsavel não está preenchido)
  const processosOperador = user?.nome
    ? processosAtivos.filter((p) =>
        !p.responsavel || p.responsavel.toLowerCase().includes((user.nome ?? "").toLowerCase())
      )
    : processosAtivos;

  // ── Pesquisa ──────────────────────────────────────────
  const searchTerm = search.trim().toLowerCase();
  const searchResults = searchTerm
    ? processos.filter((p) => {
        const cliente = clientes.find((c) => c.id === p.clienteId);
        const clienteNome = (cliente?.nomeFantasia ?? cliente?.razaoSocial ?? "").toLowerCase();
        return (
          p.numero.toLowerCase().includes(searchTerm) ||
          clienteNome.includes(searchTerm) ||
          p.carga.descricao.toLowerCase().includes(searchTerm) ||
          p.origem.pais.toLowerCase().includes(searchTerm) ||
          (p.origem.cidade ?? "").toLowerCase().includes(searchTerm) ||
          p.destino.pais.toLowerCase().includes(searchTerm) ||
          (p.destino.cidade ?? "").toLowerCase().includes(searchTerm) ||
          (p.bl ?? "").toLowerCase().includes(searchTerm) ||
          (p.agencia ?? "").toLowerCase().includes(searchTerm)
        );
      })
    : [];

  function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return t.dashboard.greetingMorning;
    if (hour < 18) return t.dashboard.greetingAfternoon;
    return t.dashboard.greetingEvening;
  }

  // Processos urgentes/problema para alertas
  const urgentes = processosAtivos.filter((p) => p.urgente || p.status === "problema");

  // Processos com actividade mais recente (ordenados por updatedAt)
  const recentes = [...processos]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  return (
    <View style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* ── Banner de Boas Vindas ─────────────────── */}
        <View style={styles.banner}>
          <View>
            <Text style={styles.bannerGreeting}>{getGreeting()}, {firstName} 👋</Text>
            <Text style={styles.bannerDate}>{getToday()} · {t.dashboard.operations}</Text>
          </View>
          {stats.urgentes > 0 && (
            <Pressable
              onPress={() => router.push("/processos-ativos")}
              style={({ pressed }) => [styles.bannerBadge, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.bannerBadgeText}>
                {t.dashboard.urgentBadge(stats.urgentes)}
              </Text>
            </Pressable>
          )}
        </View>

        {/* ── Barra de Pesquisa ─────────────────────── */}
        <View style={styles.searchRow}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder={t.dashboard.searchPlaceholder}
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} style={styles.searchClear} hitSlop={8}>
              <Text style={styles.searchClearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* ── Resultados da Pesquisa ────────────────── */}
        {searchTerm.length > 0 && (
          <>
            <SectionHeader
              title="🔎 Resultados"
              subtitle={t.dashboard.searchResultsSub(searchResults.length)}
            />
            {searchResults.length === 0 ? (
              <View style={styles.searchEmptyBox}>
                <Text style={styles.searchEmptyText}>{t.dashboard.searchEmpty}</Text>
              </View>
            ) : (
              <View style={styles.list}>
                {searchResults.map((p) => {
                  const cliente = clientes.find((c) => c.id === p.clienteId);
                  return (
                    <ProcessCard
                      key={p.id}
                      processo={p}
                      clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                      onPress={() => router.push("/processos-ativos")}
                    />
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* ── Dashboard principal (oculto durante pesquisa) ─── */}
        {!searchTerm && (
          <>
            {/* ── Estatísticas Principais ─────────────── */}
            <SectionHeader
              title={t.dashboard.sectionOverview}
              subtitle={t.dashboard.sectionOverviewSub}
            />
            <View style={styles.statsGrid}>
              {/* ★ CARD CLICÁVEL — navega para Processos Activos */}
              <StatCard
                label={t.dashboard.statAtivos}
                value={stats.totalAtivos}
                icon="📦"
                color={Colors.primary}
                onPress={() => router.push("/processos-ativos")}
              />
              <StatCard
                label={t.dashboard.statTransito}
                value={stats.emTransito}
                icon="🚢"
                color={Colors.info}
              />
              <StatCard
                label={t.dashboard.statDesembaraco}
                value={stats.emDesembaraco}
                icon="🏛️"
                color={Colors.accent}
              />
              <StatCard
                label={t.dashboard.statEntreguesHoje}
                value={stats.entreguesHoje}
                icon="✅"
                color={Colors.success}
              />
            </View>

            {/* ── Segunda linha ───────────────────────── */}
            <View style={styles.statsRow2}>
              <Pressable
                style={[styles.miniStat, { backgroundColor: Colors.dangerLight }]}
                onPress={() => router.push("/processos-ativos")}
              >
                <Text style={[styles.miniStatValue, { color: Colors.danger }]}>
                  {stats.problemasAtivos}
                </Text>
                <Text style={[styles.miniStatLabel, { color: Colors.danger }]}>
                  {t.dashboard.miniProblemas}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.miniStat, { backgroundColor: Colors.accentLight }]}
                onPress={() => router.push("/processos-ativos")}
              >
                <Text style={[styles.miniStatValue, { color: Colors.accent }]}>
                  {stats.urgentes}
                </Text>
                <Text style={[styles.miniStatLabel, { color: Colors.accent }]}>
                  {t.dashboard.miniUrgentes}
                </Text>
              </Pressable>
              <View style={[styles.miniStat, { backgroundColor: Colors.primaryMuted }]}>
                <Text style={[styles.miniStatValue, { color: Colors.primary }]}>
                  {stats.processosSemanais}
                </Text>
                <Text style={[styles.miniStatLabel, { color: Colors.primary }]}>
                  {t.dashboard.miniTotal}
                </Text>
              </View>
            </View>

            {/* ── Dica de navegação / Atalho Role-específico ── */}
            {/* Terminal: foco em desembaraço */}
            {role === "terminal" && (
              <Pressable
                style={({ pressed }) => [styles.navHint, styles.navHintTerminal, pressed && { opacity: 0.8 }]}
                onPress={() => router.push("/processos-ativos")}
              >
                <Text style={styles.navHintIcon}>🏛️</Text>
                <View style={styles.navHintTexts}>
                  <Text style={styles.navHintTitle}>{t.dashboard.sectionTerminal}</Text>
                  <Text style={styles.navHintSub}>{t.dashboard.sectionTerminalSub}</Text>
                </View>
                {processosDesembaraco.length > 0 && (
                  <View style={[styles.adminBadge, { backgroundColor: Colors.primary }]}>
                    <Text style={styles.adminBadgeText}>{processosDesembaraco.length}</Text>
                  </View>
                )}
                <Text style={styles.navHintArrow}>›</Text>
              </Pressable>
            )}

            {/* Fronteira: foco em trânsito ativo */}
            {role === "fronteira" && (
              <Pressable
                style={({ pressed }) => [styles.navHint, styles.navHintFronteira, pressed && { opacity: 0.8 }]}
                onPress={() => router.push("/processos-ativos")}
              >
                <Text style={styles.navHintIcon}>🛂</Text>
                <View style={styles.navHintTexts}>
                  <Text style={styles.navHintTitle}>{t.dashboard.sectionFronteira}</Text>
                  <Text style={styles.navHintSub}>{t.dashboard.sectionFronteiraSub}</Text>
                </View>
                {processosTransitoAtivo.length > 0 && (
                  <View style={[styles.adminBadge, { backgroundColor: Colors.accent }]}>
                    <Text style={styles.adminBadgeText}>{processosTransitoAtivo.length}</Text>
                  </View>
                )}
                <Text style={styles.navHintArrow}>›</Text>
              </Pressable>
            )}

            {/* Operador / padrão */}
            {role !== "terminal" && role !== "fronteira" && (
              <Pressable
                style={({ pressed }) => [styles.navHint, pressed && { opacity: 0.8 }]}
                onPress={() => router.push("/processos-ativos")}
              >
                <Text style={styles.navHintIcon}>📋</Text>
                <View style={styles.navHintTexts}>
                  <Text style={styles.navHintTitle}>{t.dashboard.navHintTitle}</Text>
                  <Text style={styles.navHintSub}>{t.dashboard.navHintSub}</Text>
                </View>
                <Text style={styles.navHintArrow}>›</Text>
              </Pressable>
            )}

            {/* ── Painel Admin / Supervisor ───────────── */}
            {isAdminOrSupervisor && (
              <Pressable
                style={({ pressed }) => [
                  styles.adminHint,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => router.push("/admin")}
              >
                <Text style={styles.adminHintIcon}>⚙️</Text>
                <View style={styles.navHintTexts}>
                  <Text style={styles.adminHintTitle}>
                    {user?.role === "admin"
                      ? t.admin.navHintTitle
                      : t.admin.supervisorHintTitle}
                  </Text>
                  <Text style={styles.adminHintSub}>
                    {user?.role === "admin"
                      ? t.admin.navHintSub
                      : t.admin.supervisorHintSub}
                  </Text>
                </View>
                {user?.role === "admin" && pendingApprovals > 0 && (
                  <View style={styles.adminBadge}>
                    <Text style={styles.adminBadgeText}>{pendingApprovals}</Text>
                  </View>
                )}
                <Text style={styles.adminHintArrow}>›</Text>
              </Pressable>
            )}

            {/* ── Alertas e Urgências ─────────────────── */}
            {urgentes.length > 0 && (
              <>
                <SectionHeader
                  title={t.dashboard.sectionAlerts}
                  subtitle={t.dashboard.sectionAlertsSub(urgentes.length)}
                  actionLabel={t.dashboard.viewAll}
                  onAction={() => router.push("/processos-ativos")}
                />
                <View style={styles.list}>
                  {urgentes.slice(0, 2).map((p) => {
                    const cliente = clientes.find((c) => c.id === p.clienteId);
                    return (
                      <ProcessCard
                        key={p.id}
                        processo={p}
                        clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                        onPress={() => router.push("/processos-ativos")}
                      />
                    );
                  })}
                </View>
              </>
            )}

            {/* ── Terminal: Processos em Desembaraço ─── */}
            {role === "terminal" && processosDesembaraco.length > 0 && (
              <>
                <SectionHeader
                  title={t.dashboard.sectionTerminal}
                  subtitle={t.dashboard.sectionTerminalSub}
                  actionLabel={t.dashboard.viewAll}
                  onAction={() => router.push("/processos-ativos")}
                />
                <View style={styles.list}>
                  {processosDesembaraco.slice(0, 5).map((p) => {
                    const cliente = clientes.find((c) => c.id === p.clienteId);
                    return (
                      <ProcessCard
                        key={p.id}
                        processo={p}
                        clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                        onPress={() => router.push("/processos-ativos")}
                      />
                    );
                  })}
                </View>
              </>
            )}

            {/* ── Fronteira: Trânsito Ativo ─────────── */}
            {role === "fronteira" && processosTransitoAtivo.length > 0 && (
              <>
                <SectionHeader
                  title={t.dashboard.sectionFronteira}
                  subtitle={t.dashboard.sectionFronteiraSub}
                  actionLabel={t.dashboard.viewAll}
                  onAction={() => router.push("/processos-ativos")}
                />
                <View style={styles.list}>
                  {processosTransitoAtivo.slice(0, 5).map((p) => {
                    const cliente = clientes.find((c) => c.id === p.clienteId);
                    return (
                      <ProcessCard
                        key={p.id}
                        processo={p}
                        clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                        onPress={() => router.push("/processos-ativos")}
                      />
                    );
                  })}
                </View>
              </>
            )}

            {/* ── Processos Recentes ────────────────── */}
            <SectionHeader
              title={t.dashboard.sectionRecent}
              subtitle={t.dashboard.sectionRecentSub}
              actionLabel={t.dashboard.viewAll}
              onAction={() => router.push("/processos-ativos")}
            />
            <View style={styles.list}>
              {recentes.map((p) => {
                const cliente = clientes.find((c) => c.id === p.clienteId);
                return (
                  <ProcessCard
                    key={p.id}
                    processo={p}
                    clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                    onPress={() => router.push("/processos-ativos")}
                  />
                );
              })}
            </View>
          </>
        )}

        {/* ── Rodapé ───────────────────────────────── */}
        <Text style={styles.footer}>
          DPKT-TRANSITARIO · v1.0.0 · {getToday()}
        </Text>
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
    paddingBottom: Spacing.xxl,
  },

  // ── Banner ─────────────────────────────────────
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.primary,
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  bannerGreeting: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  bannerDate: {
    fontSize: FontSize.sm,
    color: "rgba(255,255,255,0.7)",
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },
  bannerBadge: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  bannerBadgeText: {
    color: Colors.textInverse,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },

  // ── Stats ──────────────────────────────────────
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  statsRow2: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  miniStat: {
    flex: 1,
    borderRadius: 10,
    padding: Spacing.sm,
    alignItems: "center",
    gap: 4,
  },
  miniStatValue: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
  },
  miniStatLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    textAlign: "center",
  },

  // ── NavHint ────────────────────────────────────
  navHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.primary,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  navHintTerminal: {
    backgroundColor: "#1a6b4a",
  },
  navHintFronteira: {
    backgroundColor: "#2c4a8a",
  },
  navHintIcon: { fontSize: 28 },
  navHintTexts: { flex: 1, gap: 2 },
  navHintTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  navHintSub: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.7)",
    lineHeight: 16,
  },
  navHintArrow: {
    fontSize: 24,
    color: "rgba(255,255,255,0.6)",
    fontWeight: FontWeight.bold,
  },

  // ── Listas ─────────────────────────────────────
  list: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  footer: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: "center",
    paddingTop: Spacing.md,
  },

  // ── Admin Hint ─────────────────────────────────
  adminHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.secondary,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadow.sm,
  },
  adminHintIcon: { fontSize: 26 },
  adminHintTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  adminHintSub: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.65)",
    lineHeight: 16,
  },
  adminHintArrow: {
    fontSize: 24,
    color: "rgba(255,255,255,0.6)",
    fontWeight: FontWeight.bold,
  },
  adminBadge: {
    backgroundColor: Colors.danger,
    borderRadius: 12,
    minWidth: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  adminBadgeText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },

  // ── Search Bar ─────────────────────────────────
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  searchIcon: {
    fontSize: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  searchClear: {
    padding: 2,
  },
  searchClearText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: FontWeight.bold,
  },
  searchEmptyBox: {
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchEmptyText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
