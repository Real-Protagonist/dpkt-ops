/**
 * DPKT-TRANSITARIO — Ecrã de Clientes
 * Lista, detalhes e edição (admin) de clientes
 */

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  ScrollView, View, Text, TextInput, Pressable, StyleSheet,
  Modal, KeyboardAvoidingView, Platform, Alert, Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useLanguage } from "../../contexts/language-context";
import { useAuth } from "../../contexts/auth-context";
import { useClientes } from "../../contexts/clientes-context";
import { useProcessos } from "../../contexts/processos-context";
import type { Cliente } from "../../types/logistics";
import { EmptyState } from "../../components/empty-state";
import { PaisSelector } from "../../components/pais-selector";

// ── Selector de tipo (botões inline) ───────────────────────

type TipoCliente = Cliente["tipoCliente"];

function TipoSelector({
  value,
  onChange,
  labels,
}: {
  value: TipoCliente;
  onChange: (v: TipoCliente) => void;
  labels: Record<string, string>;
}) {
  const opts: TipoCliente[] = ["importador", "exportador", "ambos", "agente"];
  return (
    <View style={ms.optRow}>
      {opts.map((o) => {
        const active = value === o;
        return (
          <Pressable
            key={o}
            style={[ms.optBtn, active && ms.optBtnActive]}
            onPress={() => onChange(o)}
          >
            <Text style={[ms.optBtnText, active && ms.optBtnTextActive]}>
              {labels[o] ?? o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Modal de detalhe / edição ───────────────────────────────

interface ModalProps {
  cliente: Cliente | null;
  visible: boolean;
  onClose: () => void;
  onSave: (updated: Cliente) => void;
  isAdmin: boolean;
}

function ClienteDetailModal({ cliente, visible, onClose, onSave, isAdmin }: ModalProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);

  // Form fields
  const [razaoSocial,  setRazaoSocial]  = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");
  const [nif,          setNif]          = useState("");
  const [tipoCliente,  setTipoCliente]  = useState<TipoCliente>("importador");
  const [pais,         setPais]         = useState("");
  const [cidade,       setCidade]       = useState("");
  const [ativo,        setAtivo]        = useState(true);
  const [ctNome,       setCtNome]       = useState("");
  const [ctCargo,      setCtCargo]      = useState("");
  const [ctEmail,      setCtEmail]      = useState("");
  const [ctTel,        setCtTel]        = useState("");

  // Popula o formulário sempre que o cliente seleccionado mudar
  useEffect(() => {
    if (!cliente) return;
    setEditing(false);
    setRazaoSocial(cliente.razaoSocial);
    setNomeFantasia(cliente.nomeFantasia ?? "");
    setNif(cliente.nif ?? "");
    setTipoCliente(cliente.tipoCliente);
    setPais(cliente.pais);
    setCidade(cliente.endereco?.cidade ?? "");
    setAtivo(cliente.ativo);
    const ct = cliente.contatos[0];
    setCtNome(ct?.nome ?? "");
    setCtCargo(ct?.cargo ?? "");
    setCtEmail(ct?.email ?? "");
    setCtTel(ct?.whatsapp ?? ct?.telefone ?? "");
  }, [cliente]);

  const TIPO_LABELS: Record<string, string> = {
    importador: t.clientes.tipoImportador,
    exportador: t.clientes.tipoExportador,
    ambos:      t.clientes.tipoAmbos,
    agente:     t.clientes.tipoAgente,
  };

  function handleSave() {
    if (!cliente) return;
    if (!razaoSocial.trim()) {
      Alert.alert("", `${t.clientes.fieldRazaoSocial} ${t.clientes.emptyTitle.toLowerCase()}.`);
      return;
    }
    if (!pais.trim()) {
      Alert.alert("", `${t.clientes.fieldPais} ${t.clientes.emptyTitle.toLowerCase()}.`);
      return;
    }
    const updated: Cliente = {
      ...cliente,
      razaoSocial: razaoSocial.trim(),
      nomeFantasia: nomeFantasia.trim() || undefined,
      nif: nif.trim() || undefined,
      tipoCliente,
      pais: pais.trim(),
      ativo,
      endereco: { cidade: cidade.trim(), pais: pais.trim() },
      contatos: ctNome.trim()
        ? [{
            nome:     ctNome.trim(),
            cargo:    ctCargo.trim()  || undefined,
            email:    ctEmail.trim()  || undefined,
            telefone: ctTel.trim()    || undefined,
          }]
        : cliente.contatos,
    };
    onSave(updated);
    setEditing(false);
    Alert.alert("✓", t.clientes.savedMsg);
  }

  function handleClose() {
    setEditing(false);
    onClose();
  }

  if (!cliente) return null;

  // ── Header ─────────────────────────────────
  const displayName = cliente.nomeFantasia ?? cliente.razaoSocial;
  const initial = displayName.charAt(0).toUpperCase();

  // ── Campo auxiliar ──────────────────────────
  function InfoRow({ label, value }: { label: string; value?: string }) {
    if (!value) return null;
    return (
      <View style={ms.infoRow}>
        <Text style={ms.infoLabel}>{label}</Text>
        <Text style={ms.infoValue}>{value}</Text>
      </View>
    );
  }

  function FieldInput({
    label, value, onChangeText, placeholder, keyboardType, autoCapitalize,
  }: {
    label: string; value: string;
    onChangeText: (v: string) => void;
    placeholder?: string;
    keyboardType?: "default" | "email-address" | "phone-pad";
    autoCapitalize?: "none" | "words" | "sentences" | "characters";
  }) {
    return (
      <View style={ms.fieldWrap}>
        <Text style={ms.fieldLabel}>{label}</Text>
        <TextInput
          style={ms.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          keyboardType={keyboardType ?? "default"}
          autoCapitalize={autoCapitalize ?? "sentences"}
        />
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.background }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* ── Cabeçalho ─────────────────────── */}
        <View style={[ms.header, { paddingTop: insets.top + Spacing.sm }]}>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [ms.closeBtn, pressed && { opacity: 0.6 }]}
            hitSlop={10}
          >
            <Text style={ms.closeBtnText}>✕</Text>
          </Pressable>

          <Text style={ms.headerTitle} numberOfLines={1}>
            {editing ? t.clientes.editTitle : t.clientes.detailTitle}
          </Text>

          {/* Botão Editar / Guardar */}
          {isAdmin ? (
            editing ? (
              <Pressable
                onPress={handleSave}
                style={({ pressed }) => [ms.actionBtn, ms.saveBtn, pressed && { opacity: 0.8 }]}
              >
                <Text style={ms.saveBtnText}>{t.clientes.save}</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setEditing(true)}
                style={({ pressed }) => [ms.actionBtn, ms.editBtn, pressed && { opacity: 0.8 }]}
              >
                <Text style={ms.editBtnText}>✏️ {t.clientes.edit}</Text>
              </Pressable>
            )
          ) : (
            <View style={{ width: 72 }} />
          )}
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[ms.scroll, { paddingBottom: insets.bottom + Spacing.xxl }]}
        >
          {/* ── Avatar + nome ─────────────────── */}
          <View style={ms.avatarSection}>
            <View style={[ms.avatarLg, !ativo && { backgroundColor: Colors.textMuted }]}>
              <Text style={ms.avatarLgText}>{initial}</Text>
            </View>
            <Text style={ms.displayName}>{cliente.nomeFantasia ?? cliente.razaoSocial}</Text>
            {cliente.nomeFantasia && (
              <Text style={ms.razaoSocial}>{cliente.razaoSocial}</Text>
            )}
            <View style={[ms.ativoChip, !cliente.ativo && { backgroundColor: Colors.dangerLight }]}>
              <Text style={[ms.ativoChipText, !cliente.ativo && { color: Colors.danger }]}>
                {cliente.ativo ? t.clientes.ativo : t.clientes.inativo}
              </Text>
            </View>
          </View>

          {/* ── Aviso só-leitura (não admin) ──── */}
          {!isAdmin && !editing && (
            <View style={ms.readonlyBanner}>
              <Text style={ms.readonlyText}>🔒 {t.clientes.adminOnly}</Text>
            </View>
          )}

          {/* ══ Dados Gerais ════════════════════ */}
          <View style={ms.section}>
            <Text style={ms.sectionTitle}>{t.clientes.sectionGeral}</Text>

            {editing ? (
              <>
                <FieldInput
                  label={t.clientes.fieldRazaoSocial}
                  value={razaoSocial}
                  onChangeText={setRazaoSocial}
                  placeholder="ex: ACME Lda."
                />
                <FieldInput
                  label={t.clientes.fieldNomeFantasia}
                  value={nomeFantasia}
                  onChangeText={setNomeFantasia}
                  placeholder="ex: ACME"
                />
                <FieldInput
                  label={t.clientes.nifCnpj}
                  value={nif}
                  onChangeText={setNif}
                  placeholder="ex: 400123456"
                  keyboardType="default"
                  autoCapitalize="none"
                />
                <View style={ms.fieldWrap}>
                  <Text style={ms.fieldLabel}>{t.clientes.fieldTipo}</Text>
                  <TipoSelector
                    value={tipoCliente}
                    onChange={setTipoCliente}
                    labels={TIPO_LABELS}
                  />
                </View>
                <PaisSelector
                  label={t.clientes.fieldPais}
                  value={pais}
                  onChange={setPais}
                  required
                />
                <FieldInput
                  label={t.clientes.fieldCidade}
                  value={cidade}
                  onChangeText={setCidade}
                  placeholder="ex: Luanda"
                  autoCapitalize="words"
                />
                <View style={ms.switchRow}>
                  <Text style={ms.switchLabel}>{t.clientes.fieldAtivo}</Text>
                  <Switch
                    value={ativo}
                    onValueChange={setAtivo}
                    trackColor={{ false: Colors.border, true: Colors.success + "80" }}
                    thumbColor={ativo ? Colors.success : Colors.textMuted}
                  />
                </View>
              </>
            ) : (
              <>
                <InfoRow label={t.clientes.fieldRazaoSocial} value={cliente.razaoSocial} />
                {cliente.nomeFantasia && (
                  <InfoRow label={t.clientes.fieldNomeFantasia} value={cliente.nomeFantasia} />
                )}
                {cliente.nif && (
                  <InfoRow label={t.clientes.nifCnpj} value={cliente.nif} />
                )}
                <InfoRow label={t.clientes.fieldTipo} value={TIPO_LABELS[cliente.tipoCliente]} />
                <InfoRow label={t.clientes.fieldPais} value={cliente.pais} />
                {cliente.endereco?.cidade && (
                  <InfoRow label={t.clientes.fieldCidade} value={cliente.endereco.cidade} />
                )}
              </>
            )}
          </View>

          {/* ══ Contacto Principal ══════════════ */}
          <View style={ms.section}>
            <Text style={ms.sectionTitle}>{t.clientes.sectionContacto}</Text>

            {editing ? (
              <>
                <FieldInput
                  label={t.clientes.fieldContatoNome}
                  value={ctNome}
                  onChangeText={setCtNome}
                  placeholder="ex: João Silva"
                  autoCapitalize="words"
                />
                <FieldInput
                  label={t.clientes.fieldContatoCargo}
                  value={ctCargo}
                  onChangeText={setCtCargo}
                  placeholder="ex: Director Comercial"
                  autoCapitalize="words"
                />
                <FieldInput
                  label={t.clientes.email}
                  value={ctEmail}
                  onChangeText={setCtEmail}
                  placeholder="ex: joao@empresa.ao"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <FieldInput
                  label={t.clientes.fieldContatoTel}
                  value={ctTel}
                  onChangeText={setCtTel}
                  placeholder="ex: +244 923 000 001"
                  keyboardType="phone-pad"
                />
              </>
            ) : (
              (() => {
                const ct = cliente.contatos[0];
                if (!ct) return (
                  <Text style={ms.noData}>—</Text>
                );
                return (
                  <>
                    <InfoRow label={t.clientes.fieldContatoNome} value={ct.nome} />
                    {ct.cargo  && <InfoRow label={t.clientes.fieldContatoCargo} value={ct.cargo} />}
                    {ct.email  && <InfoRow label={t.clientes.email}  value={ct.email} />}
                    {(ct.whatsapp ?? ct.telefone) && (
                      <InfoRow label={t.clientes.telefone} value={ct.whatsapp ?? ct.telefone} />
                    )}
                  </>
                );
              })()
            )}
          </View>

          {/* Botão guardar no fundo (alternativa para ergonomia) */}
          {editing && (
            <Pressable
              style={({ pressed }) => [ms.saveBtnBottom, pressed && { opacity: 0.8 }]}
              onPress={handleSave}
            >
              <Text style={ms.saveBtnBottomText}>✓ {t.clientes.save}</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Card de cliente ─────────────────────────────────────────

function ClienteCard({
  cliente,
  onPress,
}: {
  cliente: Cliente;
  onPress: () => void;
}) {
  const { t } = useLanguage();
  const { processos } = useProcessos();
  const numProcessos = processos.filter((p) => p.clienteId === cliente.id).length;
  const contato = cliente.contatos[0];

  const TIPO_LABELS: Record<string, string> = {
    importador: t.clientes.tipoImportador,
    exportador: t.clientes.tipoExportador,
    ambos:      t.clientes.tipoAmbos,
    agente:     t.clientes.tipoAgente,
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onPress}
    >
      {/* Avatar / Iniciais */}
      <View style={styles.cardHeader}>
        <View style={[styles.avatar, !cliente.ativo && { backgroundColor: Colors.textMuted }]}>
          <Text style={styles.avatarText}>
            {(cliente.nomeFantasia ?? cliente.razaoSocial).charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.clienteNome} numberOfLines={1}>
            {cliente.nomeFantasia ?? cliente.razaoSocial}
          </Text>
          {cliente.nomeFantasia && (
            <Text style={styles.clienteRazao} numberOfLines={1}>
              {cliente.razaoSocial}
            </Text>
          )}
          <View style={styles.tagsRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{TIPO_LABELS[cliente.tipoCliente]}</Text>
            </View>
            <View style={[styles.tag, { backgroundColor: Colors.primaryMuted }]}>
              <Text style={[styles.tagText, { color: Colors.primary }]}>
                🌍 {cliente.pais}
              </Text>
            </View>
          </View>
        </View>
        <Text style={styles.chevron}>›</Text>
      </View>

      {/* Informações de contacto */}
      <View style={styles.divider} />
      <View style={styles.infoGrid}>
        {cliente.nif && (
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t.clientes.nifCnpj}</Text>
            <Text style={styles.infoValue}>{cliente.nif}</Text>
          </View>
        )}
        {contato && (
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t.clientes.contato}</Text>
            <Text style={styles.infoValue}>{contato.nome}</Text>
            {contato.cargo && <Text style={styles.infoSub}>{contato.cargo}</Text>}
          </View>
        )}
        {contato?.email && (
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t.clientes.email}</Text>
            <Text style={[styles.infoValue, styles.link]} numberOfLines={1}>
              {contato.email}
            </Text>
          </View>
        )}
        {(contato?.telefone ?? contato?.whatsapp) && (
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t.clientes.telefone}</Text>
            <Text style={styles.infoValue}>
              {contato?.whatsapp ?? contato?.telefone}
            </Text>
          </View>
        )}
      </View>

      {/* Footer */}
      <View style={styles.cardFooter}>
        <Text style={styles.processosText}>
          {t.clientes.processosCount(numProcessos)}
        </Text>
        <View style={[styles.ativoChip, !cliente.ativo && { backgroundColor: Colors.dangerLight }]}>
          <Text style={[styles.ativoText, !cliente.ativo && { color: Colors.danger }]}>
            {cliente.ativo ? t.clientes.ativo : t.clientes.inativo}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

// ── Ecrã principal ──────────────────────────────────────────

export default function ClientesScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { clientes, refreshClientes, updateCliente } = useClientes();
  const [search,      setSearch]      = useState("");
  const [selectedId,  setSelectedId]  = useState<string | null>(null);

  // Recarrega a lista sempre que o ecrã entra em foco
  // (apanha clientes criados no ecrã /admin/novo-cliente)
  useFocusEffect(
    useCallback(() => {
      refreshClientes();
    }, [refreshClientes])
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return clientes;
    return clientes.filter(
      (c) =>
        c.razaoSocial.toLowerCase().includes(q) ||
        (c.nomeFantasia?.toLowerCase().includes(q) ?? false) ||
        c.pais.toLowerCase().includes(q) ||
        (c.nif?.includes(q) ?? false) ||
        c.contatos.some((ct) => ct.nome.toLowerCase().includes(q))
    );
  }, [search, clientes]);

  const selectedCliente = clientes.find((c) => c.id === selectedId) ?? null;

  async function handleSave(updated: Cliente) {
    try {
      await updateCliente(updated.id, {
        razaoSocial: updated.razaoSocial,
        nomeFantasia: updated.nomeFantasia,
        nif: updated.nif,
        tipoCliente: updated.tipoCliente,
        pais: updated.pais,
        cidade: updated.endereco?.cidade,
        contatos: updated.contatos,
      });
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Erro ao actualizar cliente.");
    }
  }

  return (
    <View style={styles.safe}>
      {/* Pesquisa */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={t.clientes.searchPlaceholder}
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

      {/* Contador */}
      <Text style={styles.counter}>
        {search
          ? t.clientes.counterEncontrados(filtered.length)
          : t.clientes.counterRegistados(filtered.length)}
      </Text>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: (isAdmin ? Spacing.xxl * 2 + 16 : Spacing.xxl) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon="🏢"
            title={t.clientes.emptyTitle}
            description={t.clientes.emptyDesc}
          />
        ) : (
          filtered.map((c) => (
            <ClienteCard
              key={c.id}
              cliente={c}
              onPress={() => setSelectedId(c.id)}
            />
          ))
        )}
      </ScrollView>

      {/* Modal de detalhe / edição */}
      <ClienteDetailModal
        cliente={selectedCliente}
        visible={selectedId !== null}
        onClose={() => setSelectedId(null)}
        onSave={handleSave}
        isAdmin={isAdmin}
      />

      {/* FAB — Novo Cliente (apenas admin) */}
      {isAdmin && (
        <Pressable
          style={({ pressed }) => [
            styles.fab,
            { bottom: Spacing.lg + insets.bottom },
            pressed && styles.fabPressed,
          ]}
          onPress={() => router.push("/admin/novo-cliente")}
          accessibilityLabel="Novo cliente"
          accessibilityRole="button"
        >
          <Text style={styles.fabIcon}>+</Text>
          <Text style={styles.fabText}>Novo Cliente</Text>
        </Pressable>
      )}
    </View>
  );
}

// ── Estilos — Lista ─────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    position: "relative",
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
  counter: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  scroll: { flex: 1 },
  list: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  // Card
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
    gap: Spacing.md,
    alignItems: "center",
  },
  chevron: {
    fontSize: 22,
    color: Colors.textMuted,
    fontWeight: FontWeight.bold,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  headerInfo: { flex: 1, gap: 3 },
  clienteNome: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  clienteRazao: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  tagsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  tag: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  tagText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.success,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    rowGap: Spacing.sm,
  },
  infoItem: { minWidth: "45%", flex: 1, gap: 2 },
  infoLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  infoSub: { fontSize: FontSize.xs, color: Colors.textMuted },
  link: { color: Colors.primaryLight },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.xs,
  },
  processosText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.textMuted,
  },
  ativoChip: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  ativoText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.success,
  },

  // ── FAB ──────────────────────────────────────
  fab: {
    position: "absolute",
    right: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    ...Shadow.md,
    zIndex: 99,
  },
  fabPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  fabIcon: {
    fontSize: 22,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    lineHeight: 24,
  },
  fabText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
});

// ── Estilos — Modal ─────────────────────────────────────────

const ms = StyleSheet.create({
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: FontWeight.bold,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    textAlign: "center",
  },
  actionBtn: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    minWidth: 72,
    alignItems: "center",
  },
  editBtn: { backgroundColor: "rgba(255,255,255,0.2)" },
  editBtnText: { color: Colors.textInverse, fontSize: FontSize.sm, fontWeight: FontWeight.bold },
  saveBtn: { backgroundColor: Colors.success },
  saveBtnText: { color: Colors.textInverse, fontSize: FontSize.sm, fontWeight: FontWeight.bold },

  // Scroll content
  scroll: {
    padding: Spacing.md,
    gap: Spacing.md,
  },

  // Avatar section
  avatarSection: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  avatarLg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: Colors.primaryMuted,
  },
  avatarLgText: {
    fontSize: 30,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  displayName: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  razaoSocial: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: "center",
  },
  ativoChip: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  ativoChipText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.success,
  },

  // Readonly banner
  readonlyBanner: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  readonlyText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: "center",
  },

  // Section
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 2,
  },

  // Info rows (view mode)
  infoRow: {
    gap: 2,
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  infoLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
  },
  noData: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    fontStyle: "italic",
    paddingVertical: Spacing.xs,
  },

  // Form fields (edit mode)
  rowTwo: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  fieldWrap: { gap: Spacing.xs },
  fieldLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },

  // Tipo selector
  optRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  optBtn: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  optBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  optBtnTextActive: {
    color: Colors.textInverse,
  },

  // Switch row
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.xs,
  },
  switchLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },

  // Save button at bottom
  saveBtnBottom: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: Spacing.md + 2,
    alignItems: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  saveBtnBottomText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
