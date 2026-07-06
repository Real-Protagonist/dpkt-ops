/**
 * DPKT-TRANSITARIO — Fila de Aprovações (Admin)
 * Aprovar ou rejeitar processos submetidos pelo supervisor
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Spacing, Shadow } from "../../constants/theme";
import { useProcessos } from "../../contexts/processos-context";
import { useAuth } from "../../contexts/auth-context";
import { useLanguage } from "../../contexts/language-context";
import { useClientes } from "../../contexts/clientes-context";
import type { Processo } from "../../types/logistics";

// ── Card de processo pendente ─────────────────────────────

interface PendingCardProps {
  processo: Processo;
  submittedByName: string;
  onApprove: () => void;
  onReject: () => void;
  approveLabel: string;
  rejectLabel: string;
  submittedByLabel: string;
}

function PendingCard({
  processo: p,
  submittedByName,
  onApprove,
  onReject,
  approveLabel,
  rejectLabel,
  submittedByLabel,
}: PendingCardProps) {
  const { clientes } = useClientes();
  const cliente = clientes.find((c) => c.id === p.clienteId);

  const modoIcon =
    p.modo === "maritimo"
      ? "🚢"
      : p.modo === "aereo"
      ? "✈️"
      : p.modo === "rodoviario"
      ? "🚛"
      : "🔀";

  return (
    <View style={styles.card}>
      {/* Cabeçalho */}
      <View style={styles.cardHeader}>
        <View style={styles.cardLeft}>
          <Text style={styles.cardIcon}>{modoIcon}</Text>
          <View>
            <Text style={styles.cardNumero}>{p.numero}</Text>
            <Text style={styles.cardCliente} numberOfLines={1}>
              {cliente?.nomeFantasia ?? cliente?.razaoSocial ?? "—"}
            </Text>
          </View>
        </View>
        {p.urgente && (
          <View style={styles.urgenteBadge}>
            <Text style={styles.urgenteBadgeText}>⚡ URGENTE</Text>
          </View>
        )}
      </View>

      {/* Rota */}
      <View style={styles.routeRow}>
        <Text style={styles.routeText}>
          {p.origem.cidade || p.origem.pais} → {p.destino.cidade || p.destino.pais}
        </Text>
      </View>

      {/* Carga */}
      <Text style={styles.cardCarga} numberOfLines={2}>
        📦 {p.carga.descricao}
        {p.carga.quantidade ? ` · ${p.carga.quantidade} ${p.carga.unidade}` : ""}
      </Text>

      {/* Submetido por */}
      <Text style={styles.submittedBy}>
        {submittedByLabel} <Text style={styles.submittedByName}>{submittedByName}</Text>
      </Text>

      {/* Data de criação */}
      <Text style={styles.cardDate}>{p.createdAt}</Text>

      {/* Observações */}
      {!!p.observacoes && (
        <View style={styles.obsWrap}>
          <Text style={styles.obsText} numberOfLines={3}>{p.observacoes}</Text>
        </View>
      )}

      {/* Botões */}
      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.rejectBtn,
            pressed && { opacity: 0.75 },
          ]}
          onPress={onReject}
        >
          <Text style={styles.rejectBtnText}>{rejectLabel}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.approveBtn,
            pressed && { opacity: 0.75 },
          ]}
          onPress={onApprove}
        >
          <Text style={styles.approveBtnText}>{approveLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ── Tela ─────────────────────────────────────────────────

export default function AprovacoesScreen() {
  const insets = useSafeAreaInsets();
  const { processosParaAprovar, approveProcesso, rejectProcesso } = useProcessos();
  const { users, loadUsers } = useAuth();
  const { t } = useLanguage();

  // Carregar lista de utilizadores ao montar (para resolver nomes)
  useEffect(() => { loadUsers(); }, []);

  // Modal de rejeição
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState<string>("");
  const [rejectNota, setRejectNota] = useState("");

  function getUserName(userId?: string): string {
    if (!userId) return "—";
    const u = users.find((u) => u.id === userId);
    return u ? u.nome : userId;
  }

  function handleApprove(processo: Processo) {
    Alert.alert(
      t.admin.approve,
      t.admin.confirmApprove(processo.numero),
      [
        { text: t.common.cancel, style: "cancel" },
        {
          text: t.admin.approve,
          onPress: () => approveProcesso(processo.id),
        },
      ]
    );
  }

  function openRejectModal(processoId: string) {
    setRejectTargetId(processoId);
    setRejectNota("");
    setRejectModalVisible(true);
  }

  function handleConfirmReject() {
    if (!rejectNota.trim()) {
      Alert.alert("Motivo obrigatório", "Indique o motivo da rejeição.");
      return;
    }
    const processo = processosParaAprovar.find((p) => p.id === rejectTargetId);
    if (!processo) return;

    Alert.alert(
      t.admin.reject,
      t.admin.confirmReject(processo.numero),
      [
        { text: t.common.cancel, style: "cancel" },
        {
          text: t.admin.reject,
          style: "destructive",
          onPress: () => {
            rejectProcesso(rejectTargetId, rejectNota.trim());
            setRejectModalVisible(false);
            setRejectNota("");
          },
        },
      ]
    );
  }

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
          <Text style={styles.headerTitle}>{t.admin.aprovacoesTitle}</Text>
          {processosParaAprovar.length > 0 && (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>
                {t.admin.pendingCount(processosParaAprovar.length)}
              </Text>
            </View>
          )}
        </View>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {processosParaAprovar.length === 0 ? (
          /* Estado vazio */
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyTitle}>{t.admin.noPendingTitle}</Text>
            <Text style={styles.emptyDesc}>{t.admin.noPendingDesc}</Text>
          </View>
        ) : (
          processosParaAprovar.map((p) => (
            <PendingCard
              key={p.id}
              processo={p}
              submittedByName={getUserName(p.submittedBy)}
              onApprove={() => handleApprove(p)}
              onReject={() => openRejectModal(p.id)}
              approveLabel={t.admin.approve}
              rejectLabel={t.admin.reject}
              submittedByLabel={t.admin.submittedBy}
            />
          ))
        )}
      </ScrollView>

      {/* ── Modal de Rejeição ───────────────────── */}
      <Modal
        visible={rejectModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOuter}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setRejectModalVisible(false)}
          >
            <Pressable style={styles.modalSheet} onPress={() => {}}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>{t.admin.reject}</Text>
              <Text style={styles.modalLabel}>{t.admin.rejectNota}</Text>
              <TextInput
                style={styles.rejectInput}
                value={rejectNota}
                onChangeText={setRejectNota}
                placeholder={t.admin.rejectPlaceholder}
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                autoFocus
              />
              <View style={styles.modalActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.modalCancelBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => setRejectModalVisible(false)}
                >
                  <Text style={styles.modalCancelText}>{t.common.cancel}</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.modalRejectBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={handleConfirmReject}
                >
                  <Text style={styles.modalRejectText}>{t.admin.reject}</Text>
                </Pressable>
              </View>
              <View style={{ height: insets.bottom || Spacing.md }} />
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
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
    padding: Spacing.md,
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
  backBtn: { width: 70 },
  backText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    gap: Spacing.xs,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  headerBadge: {
    backgroundColor: Colors.danger,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  headerBadgeText: {
    color: Colors.textInverse,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },

  // ── Process card ─────────────────────────────
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
    ...Shadow.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  cardIcon: { fontSize: 26 },
  cardNumero: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  cardCliente: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  urgenteBadge: {
    backgroundColor: Colors.dangerLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  urgenteBadgeText: {
    color: Colors.danger,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  routeRow: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  routeText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  cardCarga: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  submittedBy: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  submittedByName: {
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  cardDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  obsWrap: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  obsText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // ── Action buttons ─────────────────────────
  actionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    alignItems: "center",
    borderWidth: 1.5,
  },
  approveBtn: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  rejectBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: Colors.danger,
  },
  approveBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  rejectBtnText: {
    color: Colors.danger,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },

  // ── Empty state ──────────────────────────────
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyIcon: { fontSize: 56 },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  emptyDesc: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: Spacing.xl,
  },

  // ── Reject modal ─────────────────────────────
  modalOuter: { flex: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.danger,
  },
  modalLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  rejectInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    minHeight: 100,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  modalCancelBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  modalCancelText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  modalRejectBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    backgroundColor: Colors.danger,
  },
  modalRejectText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
});
