/**
 * DPKT-TRANSITARIO — Modal de Actualização de Estado
 * Permite ao operador alterar o estado de um processo logístico
 */

import { useState } from "react";
import {
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import { useLanguage } from "../contexts/language-context";
import { getStatusTransitionsForRole, type TransitoData } from "../contexts/processos-context";
import type { Processo, StatusProcesso } from "../types/logistics";
import { ModoIcon } from "./modo-icon";
import { StatusBadge } from "./status-badge";

// ─────────────────────────────────────────────
// Configuração visual de cada estado
// ─────────────────────────────────────────────

const STATUS_CONFIG: Record<StatusProcesso, { icon: string; color: string; bg: string }> = {
  aguardando_embarque: { icon: "⏳", color: Colors.primaryLight,  bg: Colors.primaryMuted },
  em_transito:         { icon: "🚛", color: Colors.info,          bg: Colors.infoLight },
  aguardando_chegada:  { icon: "🔭", color: Colors.warning,       bg: Colors.warningLight },
  em_desembaraco:      { icon: "🏛️", color: Colors.accent,        bg: Colors.accentLight },
  aguardando_entrega:  { icon: "📦", color: Colors.warning,       bg: Colors.warningLight },
  entregue:            { icon: "✅", color: Colors.success,       bg: Colors.successLight },
  cancelado:           { icon: "🚫", color: "#777",               bg: "#F5F5F5" },
  problema:            { icon: "⚠️", color: Colors.danger,        bg: Colors.dangerLight },
  // Fases do novo fluxo Trânsito
  aguardando_legalizacao: { icon: "📝", color: "#4F46E5",             bg: "#EEF2FF" },
  aguardando_navio:       { icon: "⛳", color: Colors.maritime,          bg: "#E3F0FF" },
  submissao_agt:          { icon: "📋", color: "#E65100",             bg: "#FFF3E0" },
  concluido:              { icon: "🏁", color: Colors.success,          bg: Colors.successLight },
  // Fases legadas do fluxo Trânsito (Angola → RDC)
  legalizacao:         { icon: "📜", color: Colors.secondary,     bg: "#E8EBF7" },
  atracacao_navio:     { icon: "⚓", color: Colors.maritime,      bg: "#E3F0FF" },
  descarga_navio:      { icon: "🏗️", color: Colors.primaryLight,  bg: Colors.primaryMuted },
};


// ─────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────

interface StatusUpdateModalProps {
  visible: boolean;
  processo: Processo | null;
  onClose: () => void;
  onUpdate: (processoId: string, newStatus: StatusProcesso, observacao: string, transitoData?: TransitoData) => void;
  userRole?: string;
}

// ─────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────

export function StatusUpdateModal({
  visible,
  processo,
  onClose,
  onUpdate,
  userRole,
}: StatusUpdateModalProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [selectedStatus, setSelectedStatus] = useState<StatusProcesso | null>(null);
  const [observacao, setObservacao] = useState("");
  const [step, setStep] = useState<"select" | "confirm">("select");

  // ── Campos extra para o fluxo Trânsito ────
  const [atracacaoData, setAtracacaoData] = useState("");
  const [descargaData, setDescargaData] = useState("");
  const [terminalDescarga, setTerminalDescarga] = useState("");

  if (!processo) return null;

  const availableTransitions = getStatusTransitionsForRole(processo, userRole);

  /** Indica se o status alvo exige campos de data/terminal */
  const needsAtracaoData  = selectedStatus === "atracacao_navio";
  const needsDescargaData = selectedStatus === "descarga_navio";

  function handleSelectStatus(status: StatusProcesso) {
    setSelectedStatus(status);
    setStep("confirm");
  }

  function handleConfirm() {
    if (!selectedStatus) return;
    const transitoData: TransitoData = {
      atracacaoData: atracacaoData.trim() || undefined,
      descargaData:  descargaData.trim()  || undefined,
      terminalDescarga: terminalDescarga.trim() || undefined,
    };
    onUpdate(processo!.id, selectedStatus, observacao.trim(), transitoData);
    handleClose();
  }

  function handleBack() {
    setStep("select");
    setSelectedStatus(null);
    setAtracacaoData("");
    setDescargaData("");
    setTerminalDescarga("");
  }

  function handleClose() {
    Keyboard.dismiss();
    setSelectedStatus(null);
    setObservacao("");
    setAtracacaoData("");
    setDescargaData("");
    setTerminalDescarga("");
    setStep("select");
    onClose();
  }

  const cfg = processo ? STATUS_CONFIG[processo.status] : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      {/* KAV envolve o overlay completo para reagir ao teclado */}
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Backdrop — toque fora fecha o modal */}
        <Pressable style={styles.backdrop} onPress={handleClose} />

        {/* Sheet — toque no fundo dispensa o teclado sem fechar o modal */}
        <Pressable style={styles.sheet} onPress={Keyboard.dismiss}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Conteúdo 100% scrollável: nunca corta botões */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[
              styles.sheetContent,
              { paddingBottom: Math.max(insets.bottom, Spacing.lg) + Spacing.md },
            ]}
          >
            {/* Cabeçalho do processo */}
            <View style={styles.processHeader}>
              <ModoIcon modo={processo.modo} size={44} />
              <View style={styles.processInfo}>
                <Text style={styles.processNumero}>{processo.numero}</Text>
                <Text style={styles.processCarga} numberOfLines={1}>
                  {processo.carga.descricao}
                </Text>
                <StatusBadge status={processo.status} size="sm" />
              </View>
            </View>

            {/* ── PASSO 1: Seleccionar novo estado ─────── */}
            {step === "select" && (
              <>
                <Text style={styles.sectionTitle}>
                  {availableTransitions.length > 0
                    ? t.modal.selectTitle
                    : t.modal.noTransitionsTitle}
                </Text>

                {availableTransitions.length === 0 ? (
                  <View style={styles.noTransitions}>
                    <Text style={styles.noTransitionsIcon}>🔒</Text>
                    <Text style={styles.noTransitionsText}>
                      {t.modal.noTransitionsMsg}
                    </Text>
                  </View>
                ) : (
                  /* View em vez de ScrollView: scroll unificado no ScrollView exterior */
                  <View style={styles.optionsList}>
                    {availableTransitions.map((status) => {
                      const c = STATUS_CONFIG[status];
                      return (
                        <Pressable
                          key={status}
                          onPress={() => handleSelectStatus(status)}
                          style={({ pressed }) => [
                            styles.optionItem,
                            { backgroundColor: c.bg },
                            pressed && styles.optionPressed,
                          ]}
                        >
                          <Text style={styles.optionIcon}>{c.icon}</Text>
                          <View style={styles.optionTexts}>
                            <Text style={[styles.optionLabel, { color: c.color }]}>
                              {t.modal.statusLabels[status]}
                            </Text>
                            <Text style={styles.optionDesc}>
                              {t.modal.statusDescriptions[status]}
                            </Text>
                          </View>
                          <Text style={[styles.optionArrow, { color: c.color }]}>›</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                <Pressable
                  onPress={handleClose}
                  style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.closeBtnText}>{t.modal.close}</Text>
                </Pressable>
              </>
            )}

            {/* ── PASSO 2: Confirmar e adicionar nota ──── */}
            {step === "confirm" && selectedStatus && (
              <>
                <View style={styles.confirmHeader}>
                  <Pressable onPress={handleBack} hitSlop={8}>
                    <Text style={styles.backBtn}>{t.modal.back}</Text>
                  </Pressable>
                  <Text style={styles.sectionTitle}>{t.modal.confirmTitle}</Text>
                </View>

                {/* Seta de transição */}
                <View style={styles.transitionRow}>
                  <View style={[styles.transitionChip, { backgroundColor: cfg?.bg }]}>
                    <Text style={styles.transitionChipIcon}>{cfg?.icon}</Text>
                    <Text style={[styles.transitionChipLabel, { color: cfg?.color }]}>
                      {t.modal.statusLabels[processo.status]}
                    </Text>
                  </View>
                  <Text style={styles.transitionArrow}>→</Text>
                  <View style={[
                    styles.transitionChip,
                    { backgroundColor: STATUS_CONFIG[selectedStatus].bg },
                  ]}>
                    <Text style={styles.transitionChipIcon}>
                      {STATUS_CONFIG[selectedStatus].icon}
                    </Text>
                    <Text style={[
                      styles.transitionChipLabel,
                      { color: STATUS_CONFIG[selectedStatus].color },
                    ]}>
                      {t.modal.statusLabels[selectedStatus]}
                    </Text>
                  </View>
                </View>

                {/* ── Campos de Atracação (fluxo Trânsito) ── */}
                {(needsAtracaoData || needsDescargaData) && (
                  <View style={styles.transitoBox}>
                    <Text style={styles.transitoHint}>⚓ {t.modal.transitoDataHint}</Text>

                    {needsAtracaoData && (
                      <View style={styles.transitoField}>
                        <Text style={styles.transitoLabel}>{t.modal.fieldAtracaoData}</Text>
                        <TextInput
                          style={styles.transitoInput}
                          value={atracacaoData}
                          onChangeText={setAtracacaoData}
                          placeholder="AAAA-MM-DD"
                          placeholderTextColor={Colors.textMuted}
                          keyboardType="default"
                          autoCapitalize="none"
                        />
                      </View>
                    )}

                    {needsDescargaData && (
                      <>
                        <View style={styles.transitoField}>
                          <Text style={styles.transitoLabel}>{t.modal.fieldDescargaData}</Text>
                          <TextInput
                            style={styles.transitoInput}
                            value={descargaData}
                            onChangeText={setDescargaData}
                            placeholder="AAAA-MM-DD"
                            placeholderTextColor={Colors.textMuted}
                            keyboardType="default"
                            autoCapitalize="none"
                          />
                        </View>
                        <View style={styles.transitoField}>
                          <Text style={styles.transitoLabel}>{t.modal.fieldTerminalDescarga}</Text>
                          <TextInput
                            style={styles.transitoInput}
                            value={terminalDescarga}
                            onChangeText={setTerminalDescarga}
                            placeholder="ex: Terminal de Lobito"
                            placeholderTextColor={Colors.textMuted}
                          />
                        </View>
                      </>
                    )}
                  </View>
                )}

                {/* Campo de observação */}
                <View style={styles.notaGroup}>
                  <Text style={styles.notaLabel}>
                    {t.modal.notaLabel}{" "}
                    <Text style={styles.notaOptional}>{t.modal.notaOptional}</Text>
                  </Text>
                  <TextInput
                    style={styles.notaInput}
                    placeholder={t.modal.notaPlaceholder}
                    placeholderTextColor={Colors.textMuted}
                    value={observacao}
                    onChangeText={setObservacao}
                    multiline
                    numberOfLines={3}
                    maxLength={300}
                    textAlignVertical="top"
                  />
                  <Text style={styles.notaCount}>{observacao.length}/300</Text>
                </View>

                {/* Alerta para PROBLEMA */}
                {selectedStatus === "problema" && (
                  <View style={styles.alertBox}>
                    <Text style={styles.alertText}>{t.modal.problemaAlert}</Text>
                  </View>
                )}

                {/* Botões de acção — sempre visíveis graças ao ScrollView externo */}
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={handleClose}
                    style={({ pressed }) => [
                      styles.cancelBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text style={styles.cancelBtnText}>{t.modal.cancel}</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleConfirm}
                    style={({ pressed }) => [
                      styles.confirmBtn,
                      { backgroundColor: STATUS_CONFIG[selectedStatus].color },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text style={styles.confirmBtnText}>{t.modal.confirm}</Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  /* Overlay: KAV ocupa o ecrã todo e alinha o sheet em baixo */
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

  /* Backdrop semi-transparente: toque fecha o modal */
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  /* Sheet: Pressable para dispensar o teclado ao tocar no fundo */
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: Spacing.sm,
    maxHeight: "88%",
    ...Shadow.lg,
  },

  /* Handle visual */
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginBottom: Spacing.xs,
  },

  /* Conteúdo do ScrollView interior */
  sheetContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },

  // ── Cabeçalho do processo ─────────────────
  processHeader: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "flex-start",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  processInfo: {
    flex: 1,
    gap: 4,
  },
  processNumero: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  processCarga: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },

  // ── Título de secção ──────────────────────
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },

  // ── Lista de opções (View, sem ScrollView aninhado) ──
  optionsList: {
    gap: Spacing.sm,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  optionPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  optionIcon: {
    fontSize: 24,
    width: 32,
    textAlign: "center",
  },
  optionTexts: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  optionDesc: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  optionArrow: {
    fontSize: 22,
    fontWeight: FontWeight.bold,
  },

  // ── Sem transições ────────────────────────
  noTransitions: {
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  noTransitionsIcon: { fontSize: 36 },
  noTransitionsText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },

  // ── Passo 2: Confirmar ────────────────────
  confirmHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  backBtn: {
    fontSize: FontSize.md,
    color: Colors.primaryLight,
    fontWeight: FontWeight.semibold,
  },
  transitionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    justifyContent: "center",
  },
  transitionChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    justifyContent: "center",
  },
  transitionChipIcon: { fontSize: 18 },
  transitionChipLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  transitionArrow: {
    fontSize: 22,
    color: Colors.textMuted,
    fontWeight: FontWeight.bold,
  },
  notaGroup: {
    gap: 6,
  },
  notaLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  notaOptional: {
    fontWeight: FontWeight.regular,
    color: Colors.textMuted,
  },
  notaInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    minHeight: 90,
    lineHeight: 22,
  },
  notaCount: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    alignSelf: "flex-end",
  },
  alertBox: {
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
    padding: Spacing.md,
  },
  alertText: {
    fontSize: FontSize.sm,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  cancelBtn: {
    flex: 1,
    height: 50,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  confirmBtn: {
    flex: 2,
    height: 50,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.sm,
  },
  confirmBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },

  // ── Botão Fechar (passo 1) ────────────────
  closeBtn: {
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },

  // ── Campos extras: fluxo Trânsito ─────────
  transitoBox: {
    backgroundColor: "#E3F0FF",
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.maritime + "60",
  },
  transitoHint: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.maritime,
    letterSpacing: 0.3,
  },
  transitoField: { gap: Spacing.xs },
  transitoLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  transitoInput: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.maritime + "80",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
});
