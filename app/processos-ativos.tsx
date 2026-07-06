/**
 * DPKT-TRANSITARIO — Tela de Processos Activos
 * Lista todos os processos activos com opção de actualizar estado
 */

import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "../components/empty-state";
import { ModoIcon } from "../components/modo-icon";
import { StatusBadge } from "../components/status-badge";
import { StatusUpdateModal } from "../components/status-update-modal";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import { useAuth } from "../contexts/auth-context";
import { useClientes } from "../contexts/clientes-context";
import { useLanguage } from "../contexts/language-context";
import { getStatusTransitionsForRole, useProcessos, type TransitoData } from "../contexts/processos-context";
import type { DocumentoDesembaraco, Processo, StatusProcesso } from "../types/logistics";

function formatDate(iso: string): string {
  try {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  } catch { return iso; }
}

// ─────────────────────────────────────────────
// Checklist de Documentos de Desembaraço
// ─────────────────────────────────────────────

interface DesembaracoChecklistProps {
  processoId: string;
  docs: DocumentoDesembaraco[];
  canUpdate: boolean;
  onToggle: (processoId: string, documentoId: string) => void;
}

function DesembaracoChecklist({
  processoId, docs, canUpdate, onToggle,
}: DesembaracoChecklistProps) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(true);
  const recebidos = docs.filter((d) => d.recebido).length;
  const total = docs.length;
  const allDone = recebidos === total;
  // Modo só-leitura: mostra apenas os documentos ainda em falta
  const readOnly = !canUpdate;
  const visibleDocs = readOnly ? docs.filter((d) => !d.recebido) : docs;
  const emFalta = total - recebidos;

  // Se modo só-leitura e não há nenhum em falta, não renderizar
  if (readOnly && emFalta === 0) return null;

  return (
    <View style={styles.checklistBox}>
      {/* Cabeçalho colapsável */}
      <Pressable style={styles.checklistHeader} onPress={() => setExpanded((v) => !v)}>
        <View style={styles.checklistHeaderLeft}>
          <Text style={styles.checklistIcon}>🏛️</Text>
          <View style={styles.checklistTitleGroup}>
            <Text style={styles.checklistTitle}>{t.ativos.desembaracoTitle}</Text>
            <Text style={[
              styles.checklistProgress,
              allDone && styles.checklistProgressDone,
            ]}>
              {readOnly
                ? `${emFalta} documento${emFalta !== 1 ? "s" : ""} em falta`
                : t.ativos.desembaracoProgress(recebidos, total)}
            </Text>
          </View>
        </View>
        <Text style={styles.checklistChevron}>{expanded ? "▲" : "▼"}</Text>
      </Pressable>

      {/* Barra de progresso (apenas modo interactivo) */}
      {!readOnly && (
        <View style={styles.checklistProgressBar}>
          <View style={[
            styles.checklistProgressFill,
            { width: `${(recebidos / total) * 100}%` as any },
            allDone && { backgroundColor: Colors.success },
          ]} />
        </View>
      )}

      {/* Lista de documentos */}
      {expanded && (
        <View style={styles.checklistItems}>
          {visibleDocs.map((doc) => (
            <Pressable
              key={doc.id}
              onPress={() => canUpdate && onToggle(processoId, doc.id)}
              disabled={!canUpdate}
              style={({ pressed }) => [
                styles.checklistItem,
                doc.recebido && styles.checklistItemDone,
                pressed && canUpdate && { opacity: 0.75 },
              ]}
            >
              <View style={[
                styles.checkboxOuter,
                doc.recebido && styles.checkboxOuterDone,
              ]}>
                {doc.recebido && <Text style={styles.checkboxMark}>✓</Text>}
              </View>
              <View style={styles.checklistItemTexts}>
                <Text style={[
                  styles.checklistItemName,
                  doc.recebido && styles.checklistItemNameDone,
                ]}>
                  {doc.nome}
                </Text>
                {doc.recebido && doc.dataRecebimento && (
                  <Text style={styles.checklistItemDate}>
                    {t.ativos.recebidoEm} {formatDate(doc.dataRecebimento)}
                  </Text>
                )}
              </View>
              {!doc.recebido && canUpdate && (
                <Text style={styles.checklistItemPending}>{t.ativos.pendente}</Text>
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────
// Card de Processo Activo
// ─────────────────────────────────────────────

interface AtivoCardProps {
  processo: Processo;
  clienteNome?: string;
  canUpdate: boolean;
  canUpdateStatus: boolean;
  /** true quando todos os documentos de desembaraço estão marcados como recebidos */
  desembaracoComplete: boolean;
  onUpdate: (processo: Processo) => void;
  onToggleDoc: (processoId: string, documentoId: string) => void;
  userRole?: string;
}

function AtivoCard({ processo, clienteNome, canUpdate, canUpdateStatus, desembaracoComplete, onUpdate, onToggleDoc, userRole }: AtivoCardProps) {
  const { t } = useLanguage();
  const hasTransitions = getStatusTransitionsForRole(processo, userRole).length > 0;
  const isDesembaraco = processo.status === "em_desembaraco";
  // O botão só fica activo quando há transições disponíveis E, se em desembaraço, todos os docs estão concluídos
  const btnEnabled = hasTransitions && (!isDesembaraco || desembaracoComplete);

  const borderLeft =
    processo.status === "problema" ? Colors.danger :
    processo.urgente ? Colors.accent :
    Colors.border;

  return (
    <View style={[styles.card, { borderLeftColor: borderLeft, borderLeftWidth: 4 }]}>
      {/* Topo: modo + info */}
      <View style={styles.cardTop}>
        <ModoIcon modo={processo.modo} size={42} />
        <View style={styles.cardInfo}>
          <View style={styles.numRow}>
            <Text style={styles.numero}>{processo.numero}</Text>
            {processo.urgente && (
              <View style={styles.urgBadge}>
                <Text style={styles.urgText}>⚡</Text>
              </View>
            )}
          </View>
          <Text style={styles.cargaText} numberOfLines={1}>
            {t.common.tipoLabels[processo.tipo]} · {processo.carga.descricao}
          </Text>
          {clienteNome && (
            <Text style={styles.clienteText} numberOfLines={1}>
              🏢 {clienteNome}
            </Text>
          )}
        </View>
      </View>

      {/* Status + datas */}
      <View style={styles.statusRow}>
        <StatusBadge status={processo.status} />
        <View style={styles.datesRow}>
          {processo.eta && (
            <Text style={styles.dateText}>
              ETA <Text style={styles.dateValue}>{formatDate(processo.eta)}</Text>
            </Text>
          )}
          {processo.ata && (
            <Text style={styles.dateText}>
              ATA <Text style={[styles.dateValue, { color: Colors.success }]}>
                {formatDate(processo.ata)}
              </Text>
            </Text>
          )}
        </View>
      </View>

      {/* Rota resumida */}
      <View style={styles.routeBar}>
        <Text style={styles.routeOrigin} numberOfLines={1}>
          📍 {processo.origem.porto ?? processo.origem.cidade ?? processo.origem.pais}
        </Text>
        <Text style={styles.routeSep}>→</Text>
        <Text style={styles.routeDest} numberOfLines={1}>
          {processo.destino.porto ?? processo.destino.cidade ?? processo.destino.pais} 📌
        </Text>
      </View>

      {/* BL + Agência (quando preenchidos) */}
      {(processo.bl || processo.agencia) && (
        <View style={styles.refRow}>
          {processo.bl && (
            <View style={styles.refChip}>
              <Text style={styles.refLabel}>BL</Text>
              <Text style={styles.refValue}>{processo.bl}</Text>
            </View>
          )}
          {processo.agencia && (
            <View style={styles.refChip}>
              <Text style={styles.refLabel}>Agência</Text>
              <Text style={styles.refValue} numberOfLines={1}>{processo.agencia}</Text>
            </View>
          )}
        </View>
      )}

      {/* Dados portuários do fluxo Trânsito */}
      {processo.tipo === "transito" && (processo.atracacaoData || processo.descargaData) && (
        <View style={styles.transitoInfo}>
          {processo.atracacaoData && (
            <View style={styles.transitoInfoRow}>
              <Text style={styles.transitoInfoIcon}>⚓</Text>
              <Text style={styles.transitoInfoLabel}>Atracação:</Text>
              <Text style={styles.transitoInfoValue}>{formatDate(processo.atracacaoData)}</Text>
            </View>
          )}
          {processo.descargaData && (
            <View style={styles.transitoInfoRow}>
              <Text style={styles.transitoInfoIcon}>🏗️</Text>
              <Text style={styles.transitoInfoLabel}>Descarga:</Text>
              <Text style={styles.transitoInfoValue}>{formatDate(processo.descargaData)}</Text>
              {processo.terminalDescarga && (
                <Text style={styles.transitoInfoTerminal}>· {processo.terminalDescarga}</Text>
              )}
            </View>
          )}
        </View>
      )}

      {/* Último evento */}
      {processo.eventos.length > 0 && (
        <View style={styles.lastEvent}>
          <Text style={styles.lastEventLabel}>{t.ativos.ultimoEvento}</Text>
          <Text style={styles.lastEventText} numberOfLines={2}>
            {processo.eventos[processo.eventos.length - 1].descricao}
          </Text>
        </View>
      )}

      {/* Observações de problema */}
      {processo.status === "problema" && processo.observacoes && (
        <View style={styles.problemaBox}>
          <Text style={styles.problemaText}>{processo.observacoes}</Text>
        </View>
      )}

      {/* ── Checklist de Documentos de Desembaraço ── */}
      {processo.status === "em_desembaraco" && processo.documentosDesembaraco && (
        <DesembaracoChecklist
          processoId={processo.id}
          docs={processo.documentosDesembaraco}
          canUpdate={canUpdate}
          onToggle={onToggleDoc}
        />
      )}

      {/* Botão de actualização — visível para terminal/admin em desembaraço, e para os restantes noutros estados */}
      {canUpdateStatus && (
        <Pressable
          onPress={() => btnEnabled ? onUpdate(processo) : undefined}
          disabled={!btnEnabled}
          style={({ pressed }) => [
            styles.updateBtn,
            !btnEnabled && styles.updateBtnDisabled,
            isDesembaraco && !desembaracoComplete && styles.updateBtnLocked,
            pressed && btnEnabled && styles.updateBtnPressed,
          ]}
        >
          <Text style={[
            styles.updateBtnText,
            !btnEnabled && !(isDesembaraco && !desembaracoComplete) && styles.updateBtnTextDisabled,
            isDesembaraco && !desembaracoComplete && styles.updateBtnTextLocked,
          ]}>
            {!hasTransitions
              ? t.ativos.finalState
              : isDesembaraco && !desembaracoComplete
              ? t.ativos.desembaracoLocked
              : t.ativos.updateBtn}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────
// Tela Principal
// ─────────────────────────────────────────────

export default function ProcessosAtivosScreen() {
  const { processosAtivos, updateStatus, toggleDocumentoDesembaraco, getProcessoById } = useProcessos();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { clientes } = useClientes();
  const insets = useSafeAreaInsets();

  const [selectedProcesso, setSelectedProcesso] = useState<Processo | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch] = useState("");

  // ── Notificação de documento recebido ─────────────
  const [notifMsg, setNotifMsg] = useState<string | null>(null);
  const notifOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!notifMsg) return;
    // Fade-in
    Animated.timing(notifOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    // Auto-dismiss após 3s
    const timer = setTimeout(() => {
      Animated.timing(notifOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(
        () => setNotifMsg(null)
      );
    }, 3000);
    return () => clearTimeout(timer);
  }, [notifMsg]);

  // Roles com acesso à checklist de documentos (toggle)
  const canUpdate =
    user?.role === "operador" ||
    user?.role === "supervisor" ||
    user?.role === "admin" ||
    user?.role === "fronteira";

  // Terminal pode avançar estado (só em_desembaraco com todos os docs completos)
  const canAccessStatusUpdate = canUpdate || user?.role === "terminal";

  // Delega inteiramente para getStatusTransitionsForRole.
  // Se existem transições disponíveis para o papel, o botão é mostrado.
  function canUpdateProcessoStatus(p: Processo): boolean {
    if (!canAccessStatusUpdate) return false;
    return getStatusTransitionsForRole(p, user?.role).length > 0;
  }

  // Verifica se TODOS os documentos de desembaraço estão marcados.
  // Quando false, o botão fica visível mas desactivado.
  function allDesembaracoDocsComplete(p: Processo): boolean {
    if (!p.documentosDesembaraco || p.documentosDesembaraco.length === 0) return false;
    return p.documentosDesembaraco.every((d) => d.recebido);
  }

  // Ordena: problemas/urgentes primeiro, depois por updatedAt desc
  const sorted = [...processosAtivos].sort((a, b) => {
    const aPriority = a.status === "problema" || a.urgente ? 1 : 0;
    const bPriority = b.status === "problema" || b.urgente ? 1 : 0;
    if (bPriority !== aPriority) return bPriority - aPriority;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  // Filtragem por pesquisa
  const searchTerm = search.trim().toLowerCase();
  const filtered = searchTerm
    ? sorted.filter((p) => {
        const cliente = clientes.find((c) => c.id === p.clienteId);
        const clienteNome = (cliente?.nomeFantasia ?? cliente?.razaoSocial ?? "").toLowerCase();
        return (
          (p.numero ?? "").toLowerCase().includes(searchTerm) ||
          clienteNome.includes(searchTerm) ||
          (p.carga?.descricao ?? "").toLowerCase().includes(searchTerm) ||
          (p.origem?.pais ?? "").toLowerCase().includes(searchTerm) ||
          (p.origem?.cidade ?? "").toLowerCase().includes(searchTerm) ||
          (p.destino?.pais ?? "").toLowerCase().includes(searchTerm) ||
          (p.destino?.cidade ?? "").toLowerCase().includes(searchTerm) ||
          (p.bl ?? "").toLowerCase().includes(searchTerm) ||
          (p.agencia ?? "").toLowerCase().includes(searchTerm)
        );
      })
    : sorted;

  function handleOpenModal(processo: Processo) {
    setSelectedProcesso(processo);
    setModalVisible(true);
  }

  async function handleUpdate(
    processoId: string,
    newStatus: StatusProcesso,
    observacao: string,
    transitoData?: TransitoData
  ) {
    try {
      await updateStatus(processoId, newStatus, observacao, transitoData);
    } catch (err) {
      console.error("Erro ao actualizar status:", err);
      Alert.alert("Erro", "N\u00e3o foi poss\u00edvel actualizar o estado. Verifique a liga\u00e7\u00e3o e tente novamente.");
    }
    setModalVisible(false);
    setSelectedProcesso(null);
  }

  function handleToggleDoc(processoId: string, documentoId: string) {
    // Verifica estado actual antes de toggler
    const processo = getProcessoById(processoId);
    const doc = processo?.documentosDesembaraco?.find((d) => d.id === documentoId);

    if (doc && !doc.recebido) {
      // Documento está prestes a ser marcado como recebido → alerta
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Vibration.vibrate([0, 80, 120, 80]);
      notifOpacity.setValue(0);
      setNotifMsg(`✅ ${doc.nome}`);
    }

    toggleDocumentoDesembaraco(processoId, documentoId);
  }

  // Contadores por categoria
  const numProblemas = processosAtivos.filter((p) => p.status === "problema").length;
  const numUrgentes = processosAtivos.filter((p) => p.urgente && p.status !== "problema").length;

  return (
    <View style={[styles.safe, { paddingBottom: insets.bottom }]}>
      {/* Header personalizado — paddingTop absorve a status bar */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Text style={styles.backBtnText}>‹</Text>
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t.ativos.title}</Text>
          <Text style={styles.headerSubtitle}>
            {searchTerm ? t.ativos.searchResultsSub(filtered.length) : t.ativos.subtitle(sorted.length)}
          </Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {/* Barra de resumo */}
      {(numProblemas > 0 || numUrgentes > 0) && (
        <View style={styles.alertBar}>
          {numProblemas > 0 && (
            <View style={styles.alertChip}>
              <Text style={styles.alertChipText}>{t.ativos.problemas(numProblemas)}</Text>
            </View>
          )}
          {numUrgentes > 0 && (
            <View style={[styles.alertChip, { backgroundColor: Colors.accentLight }]}>
              <Text style={[styles.alertChipText, { color: Colors.accent }]}>
                {t.ativos.urgentes(numUrgentes)}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Legenda de permissão */}
      {canUpdate && (
        <View style={styles.permissionBar}>
          <Text style={styles.permissionText}>{t.ativos.permissao}</Text>
        </View>
      )}

      {/* Barra de Pesquisa */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={t.ativos.searchPlaceholder}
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

      {/* Contador de resultados quando pesquisando */}
      {searchTerm.length > 0 && (
        <View style={styles.searchResultsBar}>
          <Text style={styles.searchResultsText}>
            🔎 {t.ativos.searchResultsSub(filtered.length)}
          </Text>
        </View>
      )}

      {/* Lista */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {searchTerm.length > 0 && filtered.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="Sem resultados"
            description={t.ativos.searchEmpty}
          />
        ) : sorted.length === 0 ? (
          <EmptyState
            icon="🎉"
            title={t.ativos.emptyTitle}
            description={t.ativos.emptyDesc}
          />
        ) : (
          filtered.map((p) => {
            const cliente = clientes.find((c) => c.id === p.clienteId);
            return (
              <AtivoCard
                key={p.id}
                processo={p}
                clienteNome={cliente?.nomeFantasia ?? cliente?.razaoSocial}
                canUpdate={canUpdate}
                canUpdateStatus={canUpdateProcessoStatus(p)}
                desembaracoComplete={allDesembaracoDocsComplete(p)}
                onUpdate={handleOpenModal}
                onToggleDoc={handleToggleDoc}
                userRole={user?.role}
              />
            );
          })
        )}
      </ScrollView>

      {/* ── Banner de notificação de documento ─────── */}
      {notifMsg && (
        <Animated.View style={[styles.notifBanner, { opacity: notifOpacity }]}>
          <Text style={styles.notifIcon}>🔔</Text>
          <View style={styles.notifTexts}>
            <Text style={styles.notifTitle}>Documento Recebido</Text>
            <Text style={styles.notifMsg} numberOfLines={2}>{notifMsg}</Text>
          </View>
        </Animated.View>
      )}

      {/* Modal de actualização */}
      <StatusUpdateModal
        visible={modalVisible}
        processo={selectedProcesso}
        onClose={() => {
          setModalVisible(false);
          setSelectedProcesso(null);
        }}
        onUpdate={handleUpdate}
        userRole={user?.role}
      />
    </View>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // ── Header ───────────────────────────────────
  header: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    // paddingTop é aplicado inline com insets.top + Spacing.sm
    gap: Spacing.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnText: {
    fontSize: 24,
    color: Colors.textInverse,
    fontWeight: FontWeight.bold,
    lineHeight: 28,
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
  headerSubtitle: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.7)",
    fontWeight: FontWeight.medium,
  },
  headerRight: { width: 36 },

  // ── Barras de info ────────────────────────────
  alertBar: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  alertChip: {
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  alertChipText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.danger,
  },
  permissionBar: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  permissionText: {
    fontSize: FontSize.xs,
    color: Colors.success,
    fontWeight: FontWeight.semibold,
  },

  // ── Pesquisa ──────────────────────────────────
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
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
  searchResultsBar: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: 2,
  },
  searchResultsText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.semibold,
  },

  // ── Lista ─────────────────────────────────────
  scroll: { flex: 1 },
  list: {
    gap: Spacing.sm,
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },

  // ── Card ──────────────────────────────────────
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  cardTop: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "flex-start",
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  numRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  numero: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  urgBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  urgText: {
    fontSize: 10,
  },
  cargaText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  clienteText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },

  // ── Status + datas ────────────────────────────
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  datesRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  dateText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  dateValue: {
    color: Colors.textSecondary,
    fontWeight: FontWeight.bold,
  },

  // ── Rota ─────────────────────────────────────
  routeBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: 4,
  },
  routeOrigin: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  routeSep: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.bold,
  },
  routeDest: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    textAlign: "right",
  },

  // ── Último evento ─────────────────────────────
  lastEvent: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.xs,
    gap: 2,
  },
  lastEventLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  lastEventText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    lineHeight: 18,
  },

  // ── Problema ──────────────────────────────────
  problemaBox: {
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.danger,
  },
  problemaText: {
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
    lineHeight: 18,
  },

  // ── Referências BL / Agência ──────────────────
  refRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  refChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    maxWidth: "55%",
  },
  refLabel: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    textTransform: "uppercase" as const,
  },
  refValue: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    flexShrink: 1,
  },

  // ── Dados portuários Trânsito ─────────────────
  transitoInfo: {
    backgroundColor: "#E3F0FF",
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
    borderLeftWidth: 3,
    borderLeftColor: Colors.maritime,
  },
  transitoInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  transitoInfoIcon: { fontSize: 13 },
  transitoInfoLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.maritime,
  },
  transitoInfoValue: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  transitoInfoTerminal: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontStyle: "italic",
    flexShrink: 1,
  },

  // ── Botão de actualização ─────────────────────
  updateBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.xs,
    ...Shadow.sm,
  },
  updateBtnDisabled: {
    backgroundColor: Colors.surfaceAlt,
    shadowOpacity: 0,
    elevation: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // Bloqueado especificamente por desembaraço incompleto — destaque amarelado
  updateBtnLocked: {
    backgroundColor: Colors.accentLight,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    shadowOpacity: 0,
    elevation: 0,
  },
  updateBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  updateBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.3,
  },
  updateBtnTextDisabled: {
    color: Colors.textMuted,
  },
  updateBtnTextLocked: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },

  // ── Checklist de Desembaraço ──────────────────
  checklistBox: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.accentLight,
    overflow: "hidden",
  },
  checklistHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.accentLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  checklistHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flex: 1,
  },
  checklistIcon: { fontSize: 16 },
  checklistTitleGroup: { gap: 1 },
  checklistTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
    letterSpacing: 0.3,
  },
  checklistProgress: {
    fontSize: 10,
    fontWeight: FontWeight.semibold,
    color: Colors.accent,
    opacity: 0.75,
  },
  checklistProgressDone: {
    color: Colors.success,
    opacity: 1,
  },
  checklistChevron: {
    fontSize: 10,
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  checklistProgressBar: {
    height: 3,
    backgroundColor: Colors.borderLight,
  },
  checklistProgressFill: {
    height: "100%",
    backgroundColor: Colors.accent,
  },
  checklistItems: {
    gap: 0,
    backgroundColor: Colors.surface,
  },
  checklistItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  checklistItemDone: {
    backgroundColor: Colors.successLight,
  },
  checkboxOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceAlt,
  },
  checkboxOuterDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  checkboxMark: {
    fontSize: 11,
    color: Colors.textInverse,
    fontWeight: FontWeight.bold,
  },
  checklistItemTexts: { flex: 1, gap: 1 },
  checklistItemName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  checklistItemNameDone: {
    color: Colors.success,
    textDecorationLine: "line-through" as const,
  },
  checklistItemDate: {
    fontSize: 10,
    color: Colors.success,
    fontWeight: FontWeight.medium,
  },
  checklistItemPending: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentLight,
    overflow: "hidden",
  },

  // ── Banner de notificação ─────────────────────
  notifBanner: {
    position: "absolute",
    bottom: 24,
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: Colors.success,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    ...Shadow.sm,
    shadowColor: Colors.success,
    shadowOpacity: 0.35,
    elevation: 10,
    zIndex: 999,
  },
  notifIcon: { fontSize: 22 },
  notifTexts: { flex: 1, gap: 2 },
  notifTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.3,
    textTransform: "uppercase" as const,
  },
  notifMsg: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textInverse,
    lineHeight: 18,
  },
});
