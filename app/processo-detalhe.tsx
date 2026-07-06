/**
 * DPKT-TRANSITARIO — Ecrã de Detalhe do Processo
 * Acessível a todos os roles — leitura completa.
 * Admin/Supervisor: botão Editar.
 * Roles operacionais: botão Actualizar Estado (se houver transições permitidas).
 */

import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ModoIcon } from "../components/modo-icon";
import { StatusBadge } from "../components/status-badge";
import { StatusUpdateModal } from "../components/status-update-modal";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import { useAuth } from "../contexts/auth-context";
import { useClientes } from "../contexts/clientes-context";
import { useLanguage } from "../contexts/language-context";
import {
    getStatusTransitionsForRole,
    useProcessos,
    type TransitoData,
} from "../contexts/processos-context";
import type { StatusProcesso } from "../types/logistics";
import { DOC_LABELS, MODO_LABELS, TIPO_LABELS } from "../types/logistics";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  } catch { return iso; }
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  try {
    const [datePart, timePart] = iso.split("T");
    const [y, m, d] = datePart.split("-");
    const time = timePart ? timePart.slice(0, 5) : "";
    return time ? `${d}/${m}/${y} ${time}` : `${d}/${m}/${y}`;
  } catch { return iso; }
}

// ─────────────────────────────────────────────
// Sub-componentes
// ─────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionCardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function InfoRow({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, mono && styles.infoValueMono]}>{value}</Text>
    </View>
  );
}

function InfoRowForced({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────
// Ecrã principal
// ─────────────────────────────────────────────

export default function ProcessoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const tr = t.processoDetalhe;
  const { user } = useAuth();
  const { getProcessoById, updateStatus, toggleDocumentoDesembaraco } = useProcessos();
  const { clientes } = useClientes();

  const [modalVisible, setModalVisible] = useState(false);

  const processo = getProcessoById(id ?? "");
  if (!processo) {
    return (
      <View style={[styles.safe, styles.center]}>
        <Text style={styles.notFound}>Processo não encontrado.</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtnFallback}>
          <Text style={styles.backBtnFallbackText}>← Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const cliente = clientes.find((c) => c.id === processo.clienteId);
  const clienteNome = cliente?.nomeFantasia ?? cliente?.razaoSocial ?? tr.naoInformado;

  const role = user?.role;
  const canEdit = role === "admin" || role === "supervisor";
  const canToggleDesembaraco =
    role === "admin" || role === "supervisor" || role === "operador" ||
    role === "fronteira";
  const transitions = getStatusTransitionsForRole(processo, role);
  const canUpdateStatus = transitions.length > 0;

  // ── Status update handler ──────────────────
  function handleStatusUpdate(
    processoId: string,
    novoStatus: StatusProcesso,
    nota: string,
    transitoData?: TransitoData
  ) {
    updateStatus(processoId, novoStatus, nota, transitoData).then(() => {
      setModalVisible(false);
    });
  }

  // ── Documentos desembaraco progress ────────
  const docsDesembaraco = processo.documentosDesembaraco ?? [];
  const docsRecebidos = docsDesembaraco.filter((d) => d.recebido).length;

  return (
    <View style={[styles.safe, { paddingBottom: insets.bottom }]}>
      {/* ── Header ──────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <View style={styles.headerDecor1} />
        <View style={styles.headerDecor2} />

        {/* Back */}
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>

        {/* Action buttons */}
        <View style={[styles.headerActions, { top: insets.top + Spacing.sm }]}>
          {canEdit && (
            <Pressable
              style={styles.editBtn}
              onPress={() => router.push(`/admin/editar-processo?id=${processo.id}`)}
            >
              <Text style={styles.editBtnText}>✏️ {tr.editBtn}</Text>
            </Pressable>
          )}
          {!canEdit && canUpdateStatus && (
            <Pressable style={styles.updateBtn} onPress={() => setModalVisible(true)}>
              <Text style={styles.updateBtnText}>🔄 {tr.updateStatusBtn}</Text>
            </Pressable>
          )}
        </View>

        {/* Número + badges */}
        <View style={styles.headerCenter}>
          <ModoIcon modo={processo.modo} size={52} />
          <Text style={styles.headerNumero}>{processo.numero}</Text>
          <View style={styles.headerBadgesRow}>
            <StatusBadge status={processo.status} size="md" />
            {processo.urgente && processo.status !== "concluido" && (
              <View style={styles.urgenteBadge}>
                <Text style={styles.urgenteText}>{t.common.urgente}</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerTipoModo}>
            {TIPO_LABELS[processo.tipo]} · {MODO_LABELS[processo.modo]}
          </Text>
        </View>
      </View>

      {/* ── Conteúdo ────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Secção: Info Geral ─────────────── */}
        <SectionCard title="ℹ️ Informação Geral">
          <InfoRowForced label={tr.fieldCliente} value={clienteNome} />
          <InfoRowForced
            label={tr.fieldOrigem}
            value={[processo.origem.pais, processo.origem.porto, processo.origem.cidade]
              .filter(Boolean).join(" · ")}
          />
          <InfoRowForced
            label={tr.fieldDestino}
            value={[processo.destino.pais, processo.destino.porto, processo.destino.cidade]
              .filter(Boolean).join(" · ")}
          />
          <InfoRow label="Fronteira Destino" value={processo.fronteira} />
          <InfoRow label={tr.fieldResponsavel} value={processo.responsavel} />
          <InfoRow label={tr.fieldAgencia}     value={processo.agencia} />
        </SectionCard>

        {/* ── Secção: Referências & Datas ───── */}
        <SectionCard title={`📋 ${tr.sectionRefs}`}>
          <InfoRow label={tr.fieldBl}      value={processo.bl}      mono />
          <InfoRow label={tr.fieldArmador} value={processo.armador} />
          <InfoRow label={tr.fieldNavio}   value={processo.navio}   />
          <InfoRow label={tr.fieldEtd}     value={formatDate(processo.etd)} />
          <InfoRow label={tr.fieldAtd}     value={formatDate(processo.atd)} />
          <InfoRow label={tr.fieldEta}     value={formatDate(processo.eta)} />
          <InfoRow label={tr.fieldAta}     value={formatDate(processo.ata)} />
        </SectionCard>

        {/* ── Secção: Dados de Trânsito ──────── */}
        {processo.tipo === "transito" && (
          processo.fronteira || processo.atracacaoData || processo.descargaData || processo.terminalDescarga
        ) && (
          <SectionCard title={`🛂 ${tr.sectionTransito}`}>
            <InfoRow label={tr.fieldFronteira}  value={processo.fronteira} />
            <InfoRow label={tr.fieldAtracacao}   value={formatDate(processo.atracacaoData)} />
            <InfoRow label={tr.fieldDescarga}    value={formatDate(processo.descargaData)} />
            <InfoRow label={tr.fieldTerminal}    value={processo.terminalDescarga} />
          </SectionCard>
        )}

        {/* ── Secção: Carga ─────────────────── */}
        <SectionCard title={`📦 ${tr.sectionCarga}`}>
          <InfoRowForced label="Descrição" value={processo.carga.descricao} />
          {processo.tipo === "transito" && processo.fronteira && (
            <InfoRow label="Fronteira Destino" value={`🛂 ${processo.fronteira}`} />
          )}
          {processo.carga.tipoCarga === "contentor" && processo.carga.tipoContentor && (
            <InfoRowForced label="Contentor" value={processo.carga.tipoContentor === "20" ? "20' (TEU)" : "40' HC"} />
          )}
          {processo.carga.quantidade > 0 && (
            <InfoRowForced
              label={tr.fieldQtd}
              value={`${processo.carga.quantidade} ${processo.carga.unidade}`}
            />
          )}
          {processo.carga.pesobruto != null && processo.carga.pesobruto > 0 && (
            <InfoRowForced label={tr.fieldPeso} value={`${processo.carga.pesobruto} KG`} />
          )}
          {processo.carga.volumeCbm != null && processo.carga.volumeCbm > 0 && (
            <InfoRowForced label={tr.fieldVolume} value={`${processo.carga.volumeCbm} CBM`} />
          )}
          {processo.carga.valor != null && processo.carga.valor > 0 && (
            <InfoRowForced
              label={tr.fieldValor}
              value={`${processo.carga.valor.toLocaleString("pt-PT")} ${processo.carga.moeda ?? "USD"}`}
            />
          )}
          {processo.carga.containers && processo.carga.containers.length > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{tr.fieldContainers}</Text>
              <View style={styles.containersList}>
                {processo.carga.containers.map((c, i) => (
                  <View key={i} style={styles.containerChip}>
                    <Text style={styles.containerChipText}>{c}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </SectionCard>

        {/* ── Secção: Documentos ────────────── */}
        <SectionCard title={`📄 ${tr.sectionDocs}`}>
          {processo.documentos.length === 0 ? (
            <Text style={styles.emptyMsg}>{tr.semDocumentos}</Text>
          ) : (
            processo.documentos.map((doc) => (
              <View key={doc.id} style={styles.docItem}>
                <View style={styles.docItemLeft}>
                  <Text style={styles.docTipo}>{DOC_LABELS[doc.tipo] ?? doc.tipo}</Text>
                  {doc.numero ? (
                    <Text style={styles.docNumero}>{doc.numero}</Text>
                  ) : null}
                  {doc.emitidoPor ? (
                    <Text style={styles.docMeta}>{doc.emitidoPor}</Text>
                  ) : null}
                </View>
                <StatusBadge status={doc.status as StatusProcesso} size="sm" />
              </View>
            ))
          )}
        </SectionCard>

        {/* ── Secção: Desembaraço ───────────── */}
        {docsDesembaraco.length > 0 && (
          <SectionCard title={`🏛️ ${tr.sectionDesembaraco}`}>
            <View style={styles.desembaracoProgress}>
              <View style={styles.desembaracoBar}>
                <View
                  style={[
                    styles.desembaracoBarFill,
                    {
                      width: `${Math.round((docsRecebidos / docsDesembaraco.length) * 100)}%`,
                      backgroundColor: docsRecebidos === docsDesembaraco.length
                        ? Colors.success : Colors.primary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.desembaracoProgressLabel}>
                {docsRecebidos}/{docsDesembaraco.length} recebidos
              </Text>
            </View>
            {docsDesembaraco.map((doc) => (
              <Pressable
                key={doc.id}
                onPress={() => canToggleDesembaraco && toggleDocumentoDesembaraco(processo.id, doc.id)}
                disabled={!canToggleDesembaraco}
                style={({ pressed }) => [
                  styles.desembaracoItem,
                  canToggleDesembaraco && pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[
                  styles.desembaracoCheck,
                  { color: doc.recebido ? Colors.success : Colors.textMuted },
                ]}>
                  {doc.recebido ? "✅" : "⬜"}
                </Text>
                <View style={styles.desembaracoItemInfo}>
                  <Text style={styles.desembaracoNome}>{doc.nome}</Text>
                  {doc.dataRecebimento ? (
                    <Text style={styles.desembaracoData}>{formatDate(doc.dataRecebimento)}</Text>
                  ) : null}
                </View>
                {!doc.recebido && canToggleDesembaraco && (
                  <Text style={styles.desembaracoPendente}>Pendente</Text>
                )}
              </Pressable>
            ))}
          </SectionCard>
        )}

        {/* ── Secção: Histórico de Eventos ─── */}
        <SectionCard title={`📅 ${tr.sectionEventos}`}>
          {processo.eventos.length === 0 ? (
            <Text style={styles.emptyMsg}>{tr.semEventos}</Text>
          ) : (
            [...processo.eventos]
              .sort((a, b) => b.data.localeCompare(a.data))
              .map((evt, i, arr) => (
                <View key={evt.id} style={styles.timelineItem}>
                  <View style={styles.timelineLine}>
                    <View style={[
                      styles.timelineDot,
                      i === 0 && styles.timelineDotLatest,
                    ]} />
                    {i < arr.length - 1 && <View style={styles.timelineConnector} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineHeader}>
                      <StatusBadge status={evt.status} size="sm" />
                      <Text style={styles.timelineDate}>{formatDateTime(evt.data)}</Text>
                    </View>
                    <Text style={styles.timelineLocal}>📍 {evt.local}</Text>
                    <Text style={styles.timelineDesc}>{evt.descricao}</Text>
                  </View>
                </View>
              ))
          )}
        </SectionCard>

        {/* ── Secção: Observações ───────────── */}
        {!!processo.observacoes && (
          <SectionCard title={`📝 ${tr.sectionObs}`}>
            <Text style={styles.obsText}>{processo.observacoes}</Text>
          </SectionCard>
        )}

        {/* ── Botão Actualizar Estado (fundo) ── */}
        {canEdit && (
          <Pressable
            style={({ pressed }) => [
              styles.updateBtnBottom,
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.updateBtnBottomText}>🔄 {tr.updateStatusBtn}</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* ── Modal de Actualização de Estado ── */}
      {modalVisible && (
        <StatusUpdateModal
          visible={modalVisible}
          processo={processo}
          onClose={() => setModalVisible(false)}
          onUpdate={handleStatusUpdate}
          userRole={role}
        />
      )}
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
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  notFound: {
    fontSize: FontSize.lg,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  backBtnFallback: {
    marginTop: Spacing.md,
    padding: Spacing.sm,
  },
  backBtnFallbackText: {
    color: Colors.primary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },

  // ── Header ────────────────────────────────
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
    position: "relative",
    overflow: "hidden",
  },
  headerDecor1: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: -60,
    right: -40,
  },
  headerDecor2: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.05)",
    bottom: -20,
    left: -30,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    marginBottom: Spacing.md,
    zIndex: 2,
  },
  backIcon: {
    color: Colors.textInverse,
    fontSize: 18,
    fontWeight: FontWeight.bold,
  },
  headerActions: {
    position: "absolute",
    top: 0,
    right: Spacing.md,
    flexDirection: "row",
    gap: 8,
    zIndex: 2,
  },
  editBtn: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  editBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  updateBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  updateBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  headerCenter: {
    alignItems: "center",
    gap: 6,
  },
  headerNumero: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
    marginTop: 4,
  },
  headerBadgesRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  urgenteBadge: {
    backgroundColor: Colors.danger,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  urgenteText: {
    color: Colors.textInverse,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  headerTipoModo: {
    color: "rgba(255,255,255,0.7)",
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },

  // ── Scroll ────────────────────────────────
  scroll: { flex: 1 },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
  },

  // ── Section Card ──────────────────────────
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  sectionCardTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: 2,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },

  // ── Info Row ──────────────────────────────
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 4,
  },
  infoLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    flex: 1,
  },
  infoValue: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: FontWeight.semibold,
    flex: 2,
    textAlign: "right",
  },
  infoValueMono: {
    fontFamily: "monospace",
    letterSpacing: 0.5,
  },

  // ── Containers ────────────────────────────
  containersList: {
    flex: 2,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    justifyContent: "flex-end",
  },
  containerChip: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  containerChipText: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
    fontFamily: "monospace",
  },

  // ── Documentos ────────────────────────────
  docItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  docItemLeft: { flex: 1, gap: 2 },
  docTipo: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  docNumero: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontFamily: "monospace",
  },
  docMeta: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },

  // ── Desembaraço ───────────────────────────
  desembaracoProgress: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  desembaracoBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  desembaracoBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  desembaracoProgressLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.semibold,
    minWidth: 70,
    textAlign: "right",
  },
  desembaracoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  desembaracoCheck: {
    fontSize: 18,
    width: 24,
    textAlign: "center",
  },
  desembaracoItemInfo: { flex: 1 },
  desembaracoNome: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  desembaracoData: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  desembaracoPendente: {
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: FontWeight.semibold,
    marginLeft: "auto",
  },
  timelineItem: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  timelineLine: {
    width: 20,
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.border,
    marginTop: 4,
  },
  timelineDotLatest: {
    backgroundColor: Colors.primary,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 4,
  },
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 4,
  },
  timelineDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  timelineLocal: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  timelineDesc: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    lineHeight: 18,
  },

  // ── Observações ───────────────────────────
  obsText: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
  },

  // ── Empty ─────────────────────────────────
  emptyMsg: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: Spacing.sm,
  },

  // ── Botão Actualizar (fundo) ──────────────
  updateBtnBottom: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.md,
  },
  updateBtnBottomText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
});
