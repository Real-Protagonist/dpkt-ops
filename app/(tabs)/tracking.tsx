import { useState } from "react";
import {
  ScrollView, View, Text, TextInput, Pressable, StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useProcessos } from "../../contexts/processos-context";
import { useClientes } from "../../contexts/clientes-context";
import { useLanguage } from "../../contexts/language-context";
import type { Processo, EventoTracking } from "../../types/logistics";
import { StatusBadge } from "../../components/status-badge";
import { ModoIcon } from "../../components/modo-icon";

function formatDate(iso: string): string {
  try {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  } catch { return iso; }
}

function TimelineEvent({ evento, isLast }: { evento: EventoTracking; isLast: boolean }) {
  return (
    <View style={styles.timelineItem}>
      {/* Linha vertical */}
      <View style={styles.timelineLine}>
        <View style={[
          styles.timelineDot,
          evento.concluido ? styles.dotDone : styles.dotPending,
        ]}>
          <Text style={styles.dotEmoji}>{evento.concluido ? "✓" : "○"}</Text>
        </View>
        {!isLast && <View style={[
          styles.timelineConnector,
          !evento.concluido && styles.connectorDashed,
        ]} />}
      </View>
      {/* Conteúdo */}
      <View style={styles.timelineContent}>
        <Text style={[
          styles.eventDesc,
          !evento.concluido && styles.eventDescPending,
        ]}>
          {evento.descricao}
        </Text>
        <Text style={styles.eventLocal}>📍 {evento.local}</Text>
        <Text style={styles.eventDate}>{formatDate(evento.data)}</Text>
      </View>
    </View>
  );
}

function TrackingCard({ processo }: { processo: Processo }) {
  const { t } = useLanguage();
  const { clientes } = useClientes();
  const cliente = clientes.find((c) => c.id === processo.clienteId);
  const totalEventos = processo.eventos.length;
  const concluidos = processo.eventos.filter((e) => e.concluido).length;
  const progresso = totalEventos > 0 ? (concluidos / totalEventos) * 100 : 0;

  return (
    <View style={styles.trackCard}>
      {/* Cabeçalho */}
      <View style={styles.trackHeader}>
        <ModoIcon modo={processo.modo} size={44} />
        <View style={styles.trackHeaderInfo}>
          <Text style={styles.trackNumero}>{processo.numero}</Text>
          <Text style={styles.trackCliente}>
            {cliente?.nomeFantasia ?? cliente?.razaoSocial}
          </Text>
          <View style={styles.trackTagsRow}>
            <StatusBadge status={processo.status} size="sm" />
            <View style={styles.modoTag}>
              <Text style={styles.modoTagText}>{t.common.modoLabels[processo.modo]}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Rota */}
      <View style={styles.routeRow}>
        <View style={styles.routeItem}>
          <Text style={styles.routeLabel}>{t.tracking.origem}</Text>
          <Text style={styles.routePort} numberOfLines={1}>
            {processo.origem.porto ?? processo.origem.cidade ?? processo.origem.pais}
          </Text>
          <Text style={styles.routeCountry}>{processo.origem.pais}</Text>
        </View>
        <View style={styles.routeCenter}>
          <Text style={styles.routeArrow}>→</Text>
          {processo.armador && (
            <Text style={styles.routeArmador}>{processo.armador}</Text>
          )}
        </View>
        <View style={[styles.routeItem, { alignItems: "flex-end" }]}>
          <Text style={[styles.routeLabel, { textAlign: "right" }]}>{t.tracking.destino}</Text>
          <Text style={[styles.routePort, { textAlign: "right" }]} numberOfLines={1}>
            {processo.destino.porto ?? processo.destino.cidade ?? processo.destino.pais}
          </Text>
          <Text style={[styles.routeCountry, { textAlign: "right" }]}>
            {processo.destino.pais}
          </Text>
        </View>
      </View>

      {/* Datas */}
      <View style={styles.datesRow}>
        {processo.etd && (
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>ETD</Text>
            <Text style={styles.dateValue}>{formatDate(processo.etd)}</Text>
          </View>
        )}
        {processo.atd && (
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>ATD</Text>
            <Text style={[styles.dateValue, { color: Colors.success }]}>
              {formatDate(processo.atd)}
            </Text>
          </View>
        )}
        {processo.eta && (
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>ETA</Text>
            <Text style={styles.dateValue}>{formatDate(processo.eta)}</Text>
          </View>
        )}
        {processo.ata && (
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>ATA</Text>
            <Text style={[styles.dateValue, { color: Colors.success }]}>
              {formatDate(processo.ata)}
            </Text>
          </View>
        )}
      </View>

      {/* Barra de Progresso */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progresso}%` as any }]} />
      </View>
      <Text style={styles.progressLabel}>
        {t.tracking.progressLabel(concluidos, totalEventos, Math.round(progresso))}
      </Text>

      {/* Timeline de Eventos */}
      <View style={styles.timelineSection}>
        <Text style={styles.timelineTitle}>{t.tracking.historyTitle}</Text>
        <View style={styles.timeline}>
          {processo.eventos.map((evt, idx) => (
            <TimelineEvent
              key={evt.id}
              evento={evt}
              isLast={idx === processo.eventos.length - 1}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

export default function TrackingScreen() {
  const insets = useSafeAreaInsets();
  const { processos } = useProcessos();
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<Processo | null>(null);
  const [searched, setSearched] = useState(false);

  function handleSearch() {
    const q = search.trim().toUpperCase();
    if (!q) return;
    const result = processos.find(
      (p) =>
        p.numero.toUpperCase().includes(q) ||
        p.carga.containers?.some((c) => c.toUpperCase().includes(q))
    );
    setFound(result ?? null);
    setSearched(true);
  }

  return (
    <View style={styles.safe}>
      {/* Campo de pesquisa */}
      <View style={styles.searchSection}>
        <Text style={styles.searchTitle}>{t.tracking.searchTitle}</Text>
        <Text style={styles.searchSubtitle}>{t.tracking.searchSubtitle}</Text>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder={t.tracking.searchPlaceholder}
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="characters"
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
          <Pressable
            onPress={handleSearch}
            style={({ pressed }) => [
              styles.searchBtn,
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={styles.searchBtnText}>{t.tracking.searchBtn}</Text>
          </Pressable>
        </View>

        {/* Sugestões rápidas */}
        <View style={styles.quickLinks}>
          <Text style={styles.quickLabel}>{t.tracking.quickLabel}</Text>
          {processos.slice(0, 4).map((p) => (
            <Pressable
              key={p.id}
              style={styles.quickChip}
              onPress={() => {
                setSearch(p.numero);
                setFound(p);
                setSearched(true);
              }}
            >
              <Text style={styles.quickChipText} numberOfLines={1}>
                {p.numero}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Resultado */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {!searched ? (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>🔭</Text>
            <Text style={styles.placeholderText}>{t.tracking.placeholderMsg}</Text>
          </View>
        ) : found ? (
          <TrackingCard processo={found} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>❌</Text>
            <Text style={styles.placeholderText}>{t.tracking.notFoundMsg}</Text>
          </View>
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
  searchSection: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  searchTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  searchSubtitle: {
    fontSize: FontSize.sm,
    color: "rgba(255,255,255,0.7)",
  },
  searchRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    height: 46,
    fontWeight: FontWeight.semibold,
  },
  searchBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 46,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  quickLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    alignItems: "center",
    marginTop: 4,
  },
  quickLabel: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.6)",
    fontWeight: FontWeight.medium,
  },
  quickChip: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 180,
  },
  quickChipText: {
    fontSize: FontSize.xs,
    color: Colors.textInverse,
    fontWeight: FontWeight.semibold,
  },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
    gap: Spacing.md,
  },
  placeholderIcon: { fontSize: 48 },
  placeholderText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 24,
    maxWidth: 280,
  },

  // Tracking Card
  trackCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadow.md,
  },
  trackHeader: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "flex-start",
  },
  trackHeaderInfo: { flex: 1, gap: 4 },
  trackNumero: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  trackCliente: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  trackTagsRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  modoTag: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modoTagText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },

  // Rota
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  routeItem: { flex: 1, gap: 2 },
  routeCenter: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.xs,
  },
  routeLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  routePort: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  routeCountry: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  routeArrow: {
    fontSize: 20,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  routeArmador: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: "center",
    fontStyle: "italic",
  },

  // Datas
  datesRow: {
    flexDirection: "row",
    gap: Spacing.md,
    flexWrap: "wrap",
    paddingHorizontal: Spacing.xs,
  },
  dateItem: { gap: 2, minWidth: 60 },
  dateLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  dateValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },

  // Progresso
  progressBar: {
    height: 8,
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.success,
    borderRadius: Radius.full,
  },
  progressLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    textAlign: "center",
  },

  // Timeline
  timelineSection: { gap: Spacing.sm },
  timelineTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  timeline: { gap: 0 },
  timelineItem: {
    flexDirection: "row",
    gap: Spacing.sm,
    minHeight: 70,
  },
  timelineLine: {
    width: 32,
    alignItems: "center",
  },
  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  dotDone: {
    backgroundColor: Colors.success,
  },
  dotPending: {
    backgroundColor: Colors.borderLight,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  dotEmoji: {
    fontSize: 12,
    color: Colors.textInverse,
    fontWeight: FontWeight.bold,
  },
  timelineConnector: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.success,
    marginVertical: 2,
  },
  connectorDashed: {
    backgroundColor: Colors.border,
  },
  timelineContent: {
    flex: 1,
    gap: 3,
    paddingBottom: Spacing.md,
    paddingTop: 4,
  },
  eventDesc: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  eventDescPending: {
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  eventLocal: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  eventDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
});
