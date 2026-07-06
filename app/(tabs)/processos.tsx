import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text, TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "../../components/empty-state";
import { ProcessCard } from "../../components/process-card";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Spacing } from "../../constants/theme";
import { useAuth } from "../../contexts/auth-context";
import { useClientes } from "../../contexts/clientes-context";
import { useLanguage } from "../../contexts/language-context";
import { useProcessos } from "../../contexts/processos-context";
import type { ModoTransporte, StatusProcesso, TipoProcesso } from "../../types/logistics";

type FilterStatus = StatusProcesso | "todos" | "aguardando_aprovacao";
type FilterModo = ModoTransporte | "todos";
type FilterTipo = TipoProcesso | "todos";

export default function ProcessosScreen() {
  const insets = useSafeAreaInsets();
  const { processos } = useProcessos();
  const { t } = useLanguage();
  const { clientes } = useClientes();
  const { user, users, loadUsers } = useAuth();
  const isAdmin = user?.role === "admin";
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("todos");
  const [filterModo, setFilterModo] = useState<FilterModo>("todos");
  const [filterTipo, setFilterTipo] = useState<FilterTipo>("todos");

  // Carrega utilizadores para resolver o nome de quem submeteu (só admin)
  useEffect(() => {
    if (isAdmin && users.length === 0) loadUsers();
  }, [isAdmin]);

  const STATUS_FILTER_OPTIONS: { label: string; value: FilterStatus }[] = [
    { label: t.processos.filterAll, value: "todos" },
    { label: t.processos.filterAguardandoAprovacao, value: "aguardando_aprovacao" },
    { label: t.processos.filterEmTransito, value: "em_transito" },
    { label: t.processos.filterDesembaraco, value: "em_desembaraco" },
    { label: t.processos.filterAgEntrega, value: "aguardando_entrega" },
    { label: t.processos.filterProblema, value: "problema" },
    { label: t.processos.filterEntregue, value: "entregue" },
    { label: t.processos.filterConcluido, value: "concluido" },
    { label: t.processos.filterCancelado, value: "cancelado" },
  ];

  const MODO_FILTER_OPTIONS: { label: string; value: FilterModo }[] = [
    { label: t.processos.filterAll, value: "todos" },
    { label: t.processos.filterMaritimo, value: "maritimo" },
    { label: t.processos.filterAereo, value: "aereo" },
    { label: t.processos.filterRodoviario, value: "rodoviario" },
  ];

  const TIPO_FILTER_OPTIONS: { label: string; value: FilterTipo }[] = [
    { label: t.processos.filterAll, value: "todos" },
    { label: t.processos.filterImportacao, value: "importacao" },
    { label: t.processos.filterExportacao, value: "exportacao" },
    { label: t.processos.filterTransito, value: "transito" },
  ];

  const filtered = useMemo(() => {
    return processos.filter((p) => {
      const isPendingApproval =
        p.aprovacaoStatus === "pendente_aprovacao" ||
        p.aprovacaoStatus === "rascunho" ||
        p.aprovacaoStatus === "rejeitado";

      // Filtro explícito por "Aguardando Aprovação"
      if (filterStatus === "aguardando_aprovacao") {
        if (!isPendingApproval) return false;
        const q = search.toLowerCase();
        return (
          search.trim() === "" ||
          (p.numero ?? "").toLowerCase().includes(q) ||
          (p.carga?.descricao ?? "").toLowerCase().includes(q)
        );
      }

      // Para outros filtros, processos pendentes/rascunho/rejeitados sempre aparecem
      if (isPendingApproval) {
        const q = search.toLowerCase();
        return (
          search.trim() === "" ||
          (p.numero ?? "").toLowerCase().includes(q) ||
          (p.carga?.descricao ?? "").toLowerCase().includes(q)
        );
      }

      const q = search.toLowerCase();
      const matchSearch =
        search.trim() === "" ||
        (p.numero ?? "").toLowerCase().includes(q) ||
        (p.carga?.descricao ?? "").toLowerCase().includes(q) ||
        (p.origem?.pais ?? "").toLowerCase().includes(q) ||
        (p.destino?.pais ?? "").toLowerCase().includes(q);

      const matchStatus = filterStatus === "todos" || p.status === filterStatus;
      const matchModo = filterModo === "todos" || p.modo === filterModo;
      const matchTipo = filterTipo === "todos" || p.tipo === filterTipo;

      return matchSearch && matchStatus && matchModo && matchTipo;
    });
  }, [processos, search, filterStatus, filterModo, filterTipo]);

  const pendentes = filtered.filter(
    (p) =>
      p.aprovacaoStatus === "pendente_aprovacao" ||
      p.aprovacaoStatus === "rascunho" ||
      p.aprovacaoStatus === "rejeitado"
  );
  const aprovados = filtered.filter(
    (p) =>
      !p.aprovacaoStatus || p.aprovacaoStatus === "aprovado"
  );

  return (
    <View style={styles.safe}>
      {/* Barra de Pesquisa */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={t.processos.searchPlaceholder}
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>✕</Text>
          </Pressable>
        )}
      </View>

      {/* Filtro de Tipo */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={styles.chipScroll}
      >
        {TIPO_FILTER_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => setFilterTipo(opt.value)}
            style={[styles.chip, filterTipo === opt.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, filterTipo === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
        <View style={styles.chipDivider} />
        {MODO_FILTER_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => setFilterModo(opt.value)}
            style={[styles.chip, filterModo === opt.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, filterModo === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Filtro de Status */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={styles.chipScroll}
      >
        {STATUS_FILTER_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => setFilterStatus(opt.value)}
            style={[styles.chip, filterStatus === opt.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, filterStatus === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Contador de resultados */}
      <Text style={styles.counter}>
        {t.processos.counter(filtered.length)}
      </Text>

      {/* Lista */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.list, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Secção: Aguardando Aprovação ──────── */}
        {pendentes.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionDot} />
              <Text style={styles.sectionTitle}>
                ⏳ Aguardando Aprovação ({pendentes.length})
              </Text>
            </View>
            {pendentes.map((p) => {
              const cliente = clientes.find((c) => c.id === p.clienteId);
              const submittedByNome = users.find((u) => u.id === p.submittedBy)?.nome;
              return (
                <ProcessCard
                  key={p.id}
                  processo={p}
                  clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                  submittedByNome={submittedByNome}
                  onPress={isAdmin ? () => router.push(`/admin/editar-processo?id=${p.id}`) : undefined}
                />
              );
            })}
          </>
        )}

        {/* ── Secção: Processos Aprovados ────────── */}
        {aprovados.length === 0 && pendentes.length === 0 ? (
          <EmptyState
            icon="🔍"
            title={t.processos.emptyTitle}
            description={t.processos.emptyDesc}
          />
        ) : (
          aprovados.map((p) => {
            const cliente = clientes.find((c) => c.id === p.clienteId);
            return (
              <ProcessCard
                key={p.id}
                processo={p}
                clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                onPress={isAdmin ? () => router.push(`/admin/editar-processo?id=${p.id}`) : undefined}
              />
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 46,
    gap: Spacing.sm,
  },
  searchIcon: {
    fontSize: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    height: "100%",
  },
  clearBtn: {
    padding: 4,
  },
  clearBtnText: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
  chipScroll: {
    maxHeight: 44,
  },
  chipRow: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    alignItems: "center",
    paddingVertical: 6,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  chipDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.border,
    marginHorizontal: 4,
  },
  counter: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  list: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    marginBottom: 2,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
  },
});
