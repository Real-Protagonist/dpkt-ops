import { useState, useMemo } from "react";
import {
  ScrollView, View, Text, TextInput, Pressable, StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useProcessos } from "../../contexts/processos-context";
import { useLanguage } from "../../contexts/language-context";
import type { StatusDocumento, Documento } from "../../types/logistics";
import { DOC_LABELS } from "../../types/logistics";
import { StatusBadge } from "../../components/status-badge";
import { EmptyState } from "../../components/empty-state";

// ALL_DOCS é computado dentro do componente usando useProcessos()

const DOC_ICONS: Record<string, string> = {
  bl: "📋",
  awb: "✈️",
  invoice: "🧾",
  packing_list: "📦",
  certificado_origem: "🌍",
  di: "🏛️",
  due: "📤",
  licenca: "📜",
  certificado_sanidade: "🏥",
  outros: "📄",
};

type DocEntry = Documento & { processoNumero: string };
function DocCard({ doc }: { doc: DocEntry }) {
  const { t } = useLanguage();
  const icon = DOC_ICONS[doc.tipo] ?? "📄";
  const label = DOC_LABELS[doc.tipo] ?? doc.tipo;

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.docLabel}>{label}</Text>
          <Text style={styles.docNumero} numberOfLines={1}>{doc.numero}</Text>
          <Text style={styles.docProcesso}>{t.documentos.processoLabel} {doc.processoNumero}</Text>
        </View>
        <StatusBadge status={doc.status} size="sm" />
      </View>

      {(doc.descricao || doc.emitidoPor || doc.dataEmissao || doc.dataRecebimento) && (
        <>
          <View style={styles.divider} />
          <View style={styles.metaGrid}>
            {doc.emitidoPor && (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>{t.documentos.emitidoPor}</Text>
                <Text style={styles.metaValue}>{doc.emitidoPor}</Text>
              </View>
            )}
            {doc.dataEmissao && (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>{t.documentos.dataEmissao}</Text>
                <Text style={styles.metaValue}>{formatDate(doc.dataEmissao)}</Text>
              </View>
            )}
            {doc.dataRecebimento && (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>{t.documentos.dataRecebimento}</Text>
                <Text style={styles.metaValue}>{formatDate(doc.dataRecebimento)}</Text>
              </View>
            )}
          </View>
          {doc.descricao && (
            <Text style={styles.descricao}>💬 {doc.descricao}</Text>
          )}
        </>
      )}
    </Pressable>
  );
}

function formatDate(iso: string): string {
  try {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  } catch { return iso; }
}

export default function DocumentosScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { processos } = useProcessos();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusDocumento | "todos">("todos");

  // Extrai todos os documentos de todos os processos
  const allDocs = useMemo(
    () => processos.flatMap((p) => p.documentos.map((d) => ({ ...d, processoNumero: p.numero }))),
    [processos]
  );

  const STATUS_FILTER: { label: string; value: StatusDocumento | "todos" }[] = [
    { label: t.documentos.filterAll, value: "todos" },
    { label: t.documentos.filterPendente, value: "pendente" },
    { label: t.documentos.filterRecebido, value: "recebido" },
    { label: t.documentos.filterEmAnalise, value: "em_analise" },
    { label: t.documentos.filterAprovado, value: "aprovado" },
    { label: t.documentos.filterRejeitado, value: "rejeitado" },
  ];

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return allDocs.filter((d) => {
      const matchSearch =
        !q ||
        d.numero.toLowerCase().includes(q) ||
        d.processoNumero.toLowerCase().includes(q) ||
        DOC_LABELS[d.tipo]?.toLowerCase().includes(q) ||
        (d.emitidoPor?.toLowerCase().includes(q) ?? false) ||
        (d.descricao?.toLowerCase().includes(q) ?? false);

      const matchStatus = filterStatus === "todos" || d.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [search, filterStatus, allDocs]);

  // Agrupamos por processo para melhor leitura
  const pendentes = filtered.filter((d) => d.status === "pendente" || d.status === "em_analise");
  const restantes = filtered.filter((d) => d.status !== "pendente" && d.status !== "em_analise");

  return (
    <View style={styles.safe}>
      {/* Pesquisa */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={t.documentos.searchPlaceholder}
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>✕</Text>
          </Pressable>
        )}
      </View>

      {/* Filtros de Status */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={styles.chipScroll}
      >
        {STATUS_FILTER.map((opt) => (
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.list, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon="📄"
            title={t.documentos.emptyTitle}
            description={t.documentos.emptyDesc}
          />
        ) : (
          <>
            {pendentes.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>
                  {t.documentos.sectionAtencao(pendentes.length)}
                </Text>
                {pendentes.map((d) => (
                  <DocCard key={d.id} doc={d} />
                ))}
              </>
            )}
            {restantes.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>
                  {t.documentos.sectionDemais(restantes.length)}
                </Text>
                {restantes.map((d) => (
                  <DocCard key={d.id} doc={d} />
                ))}
              </>
            )}
          </>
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
  searchIcon: { fontSize: 16 },
  searchInput: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    height: "100%",
  },
  clearBtn: { padding: 4 },
  clearBtnText: { color: Colors.textMuted, fontSize: FontSize.sm },
  chipScroll: { maxHeight: 44 },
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
  chipTextActive: { color: Colors.textInverse },
  scroll: { flex: 1 },
  list: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.xs,
  },
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    paddingTop: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  cardHeader: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "flex-start",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: { fontSize: 22 },
  cardInfo: { flex: 1, gap: 2 },
  docLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  docNumero: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  docProcesso: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  metaItem: { gap: 2 },
  metaLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  metaValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  descricao: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontStyle: "italic",
    lineHeight: 20,
  },
});
