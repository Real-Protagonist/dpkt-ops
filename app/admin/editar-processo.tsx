/**
 * DPKT-TRANSITARIO — Editar Processo (Admin)
 * Permite ao administrador editar os dados de um processo existente.
 */

import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PaisSelector } from "../../components/pais-selector";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useClientes } from "../../contexts/clientes-context";
import { useLanguage } from "../../contexts/language-context";
import { useProcessos } from "../../contexts/processos-context";
import type { ModoTransporte, TipoCarga, TipoContentor, TipoProcesso } from "../../types/logistics";

// ── Option Selector ───────────────────────────────────────

interface OptionSelectorProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (v: T) => void;
  activeColor?: string;
}

function OptionSelector<T extends string>({
  options,
  selected,
  onSelect,
  activeColor = Colors.primary,
}: OptionSelectorProps<T>) {
  return (
    <View style={styles.optRow}>
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <Pressable
            key={opt.value}
            style={[
              styles.optBtn,
              active && { backgroundColor: activeColor, borderColor: activeColor },
            ]}
            onPress={() => onSelect(opt.value)}
          >
            <Text style={[styles.optBtnText, active && styles.optBtnTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Listas de opções ──────────────────────────────────────

const TIPOS: { value: TipoProcesso; label: string }[] = [
  { value: "importacao", label: "Importação" },
  { value: "exportacao", label: "Exportação" },
  { value: "transito",   label: "Trânsito" },
  { value: "cabotagem",  label: "Cabotagem" },
];

const MODOS: { value: ModoTransporte; label: string }[] = [
  { value: "maritimo",   label: "🚢 Marítimo" },
  { value: "aereo",      label: "✈️ Aéreo" },
  { value: "rodoviario", label: "🚛 Rodoviário" },
  { value: "multimodal", label: "🔀 Multimodal" },
];

// ── Ecrã ─────────────────────────────────────────────────

export default function EditarProcessoScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useLanguage();
  const { getProcessoById, editProcesso } = useProcessos();
  const { clientes } = useClientes();

  const processo = getProcessoById(id ?? "");

  // ── Estado do formulário ─────────────────────
  const [tipo, setTipo]             = useState<TipoProcesso>("importacao");
  const [modo, setModo]             = useState<ModoTransporte>("maritimo");
  const [clienteId, setClienteId]   = useState("");
  const [showClientePicker, setShowClientePicker] = useState(false);
  const [origemPais, setOrigemPais] = useState("");
  const [origemCidade, setOrigemCidade] = useState("");
  const [destinoPais, setDestinoPais]   = useState("");
  const [destinoCidade, setDestinoCidade] = useState("");
  const [bl, setBl]                 = useState("");
  const [agencia, setAgencia]       = useState("");
  const [cargaDescricao, setCargaDescricao] = useState("");
  const [tipoCarga, setTipoCarga]   = useState<TipoCarga>("carga_geral");
  const [tipoContentor, setTipoContentor] = useState<TipoContentor>("20");
  const [cargaQtd, setCargaQtd]     = useState("");
  const [cargaUnidade, setCargaUnidade] = useState("KG");
  const [urgente, setUrgente]       = useState(false);
  const [eta, setEta]               = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [isSaving, setIsSaving]     = useState(false);

  // ── Pré-preencher com dados existentes ───────
  useEffect(() => {
    if (!processo) return;
    setTipo(processo.tipo);
    setModo(processo.modo);
    setClienteId(processo.clienteId);
    setOrigemPais(processo.origem.pais ?? "");
    setOrigemCidade(processo.origem.cidade ?? "");
    setDestinoPais(processo.destino.pais ?? "");
    setDestinoCidade(processo.destino.cidade ?? "");
    setBl(processo.bl ?? "");
    setAgencia(processo.agencia ?? "");
    setCargaDescricao(processo.carga.descricao ?? "");
    setTipoCarga(processo.carga.tipoCarga ?? "carga_geral");
    setTipoContentor(processo.carga.tipoContentor ?? "20");
    setCargaQtd(String(processo.carga.quantidade ?? ""));
    setCargaUnidade(processo.carga.unidade ?? "KG");
    setUrgente(processo.urgente ?? false);
    setEta(processo.eta ?? "");
    setObservacoes(processo.observacoes ?? "");
  }, [processo]);

  const clienteSelecionado = clientes.find((c) => c.id === clienteId);

  // ── Validação ────────────────────────────────
  function validate(): boolean {
    if (!origemPais.trim() || !destinoPais.trim()) {
      Alert.alert("Campo obrigatório", "Indique o país de origem e destino.");
      return false;
    }
    if (!cargaDescricao.trim()) {
      Alert.alert("Campo obrigatório", "Descreva a carga.");
      return false;
    }
    if (!cargaQtd.trim() || isNaN(Number(cargaQtd)) || Number(cargaQtd) <= 0) {
      Alert.alert("Campo inválido", "A quantidade da carga deve ser um número positivo.");
      return false;
    }
    return true;
  }

  // ── Guardar ──────────────────────────────────
  async function handleSave() {
    if (!validate() || !processo) return;
    setIsSaving(true);
    try {
      await editProcesso(processo.id, {
        tipo,
        modo,
        clienteId,
        origemPais:      origemPais.trim(),
        origemCidade:    origemCidade.trim(),
        destinoPais:     destinoPais.trim(),
        destinoCidade:   destinoCidade.trim(),
        bl:              bl.trim() || undefined,
        agencia:         agencia.trim() || undefined,
        cargaDescricao:  cargaDescricao.trim(),
        cargaQuantidade: Number(cargaQtd),
        cargaUnidade:    cargaUnidade.trim() || "KG",
        tipoCarga,
        tipoContentor:   tipoCarga === "contentor" ? tipoContentor : undefined,
        urgente,
        eta:             eta.trim() || undefined,
        observacoes:     observacoes.trim() || undefined,
      });
      Alert.alert("✓ Processo actualizado", "Os dados foram guardados com sucesso.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Erro ao guardar processo.");
    } finally {
      setIsSaving(false);
    }
  }

  // ── Processo não encontrado ───────────────────
  if (!processo) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Processo não encontrado.</Text>
        <Pressable onPress={() => router.back()} style={styles.backFallback}>
          <Text style={styles.backFallbackText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.safe}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* ── Header ───────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
          hitSlop={12}
        >
          <Text style={styles.backText}>‹ Voltar</Text>
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Editar Processo</Text>
          <Text style={styles.headerSub}>{processo.numero}</Text>
        </View>
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.7 }]}
        >
          {isSaving
            ? <ActivityIndicator size="small" color={Colors.textInverse} />
            : <Text style={styles.saveBtnText}>Guardar</Text>
          }
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Spacing.xxl + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Número (read-only) ───────────────── */}
        <View style={styles.readonlyBox}>
          <Text style={styles.readonlyLabel}>Número</Text>
          <Text style={styles.readonlyValue}>{processo.numero}</Text>
        </View>

        {/* ── Tipo ─────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldTipo}</Text>
          <OptionSelector
            options={TIPOS.map((o) => ({
              value: o.value,
              label: t.common.tipoLabels[o.value] ?? o.label,
            }))}
            selected={tipo}
            onSelect={setTipo}
          />
        </View>

        {/* ── Modo ─────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldModo}</Text>
          <OptionSelector
            options={MODOS.map((o) => ({ value: o.value, label: o.label }))}
            selected={modo}
            onSelect={setModo}
            activeColor={
              modo === "maritimo"   ? Colors.maritime :
              modo === "aereo"      ? Colors.aerial :
              modo === "rodoviario" ? Colors.road :
              Colors.accent
            }
          />
        </View>

        {/* ── Cliente ──────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldCliente}</Text>
          <Pressable style={styles.pickerBtn} onPress={() => setShowClientePicker(true)}>
            <Text
              style={[styles.pickerBtnText, !clienteSelecionado && { color: Colors.textMuted }]}
              numberOfLines={1}
            >
              {clienteSelecionado
                ? `${clienteSelecionado.nomeFantasia ?? clienteSelecionado.razaoSocial} — ${clienteSelecionado.pais}`
                : t.admin.selectCliente}
            </Text>
            <Text style={styles.pickerArrow}>▾</Text>
          </Pressable>
        </View>

        {/* ── Origem ───────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldOrigem}</Text>
          <PaisSelector label={t.admin.fieldPais} value={origemPais} onChange={setOrigemPais} />
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>{t.admin.fieldCidade}</Text>
            <TextInput
              style={styles.input}
              value={origemCidade}
              onChangeText={setOrigemCidade}
              placeholder="ex: Luanda"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </View>

        {/* ── Destino ──────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldDestino}</Text>
          <PaisSelector label={t.admin.fieldPais} value={destinoPais} onChange={setDestinoPais} />
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>{t.admin.fieldCidade}</Text>
            <TextInput
              style={styles.input}
              value={destinoCidade}
              onChangeText={setDestinoCidade}
              placeholder="ex: Luvo"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </View>

        {/* ── BL / Agência ─────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldReferencias}</Text>
          <View style={styles.rowTwo}>
            <View style={[styles.fieldWrap, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t.admin.fieldBL}</Text>
              <TextInput
                style={styles.input}
                value={bl}
                onChangeText={setBl}
                placeholder="ex: MSKU1234567"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="characters"
              />
            </View>
            <View style={[styles.fieldWrap, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t.admin.fieldAgencia}</Text>
              <TextInput
                style={styles.input}
                value={agencia}
                onChangeText={setAgencia}
                placeholder="ex: Maersk Angola"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>
        </View>

        {/* ── Carga ────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldCarga}</Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={cargaDescricao}
            onChangeText={setCargaDescricao}
            placeholder="ex: Contentores com mercadoria diversa"
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
          />
          <Text style={styles.fieldLabel}>{t.admin.fieldTipoCarga}</Text>
          <OptionSelector<TipoCarga>
            options={[
              { value: "carga_geral", label: t.admin.tipoCargaGeral },
              { value: "contentor",   label: t.admin.tipoCargaContentor },
            ]}
            selected={tipoCarga}
            onSelect={setTipoCarga}
          />
          {tipoCarga === "contentor" && (
            <>
              <Text style={styles.fieldLabel}>{t.admin.fieldTipoContentor}</Text>
              <OptionSelector<TipoContentor>
                options={[
                  { value: "20",   label: t.admin.tipoContentor20 },
                  { value: "40hc", label: t.admin.tipoContentor40hc },
                ]}
                selected={tipoContentor}
                onSelect={setTipoContentor}
                activeColor={Colors.maritime}
              />
            </>
          )}
          <View style={styles.rowTwo}>
            <View style={[styles.fieldWrap, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t.admin.fieldQtd}</Text>
              <TextInput
                style={styles.input}
                value={cargaQtd}
                onChangeText={setCargaQtd}
                keyboardType="numeric"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={[styles.fieldWrap, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t.admin.fieldUnidade}</Text>
              <TextInput
                style={styles.input}
                value={cargaUnidade}
                onChangeText={setCargaUnidade}
                placeholder="KG, CBM, UNID"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="characters"
              />
            </View>
          </View>
        </View>

        {/* ── ETA ──────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldEta}</Text>
          <TextInput
            style={styles.input}
            value={eta}
            onChangeText={setEta}
            placeholder="ex: 2025-07-20"
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        {/* ── Urgente ──────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>⚡ {t.admin.fieldUrgente}</Text>
            <Switch
              value={urgente}
              onValueChange={setUrgente}
              trackColor={{ false: Colors.border, true: Colors.accent + "80" }}
              thumbColor={urgente ? Colors.accent : Colors.textMuted}
            />
          </View>
        </View>

        {/* ── Observações ──────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldObs}</Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={observacoes}
            onChangeText={setObservacoes}
            placeholder="Notas internas ou instruções especiais..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* ── Botão guardar (fundo) ─────────────── */}
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={({ pressed }) => [styles.saveFullBtn, pressed && { opacity: 0.8 }]}
        >
          {isSaving
            ? <ActivityIndicator color={Colors.textInverse} />
            : <Text style={styles.saveFullBtnText}>✓ Guardar Alterações</Text>
          }
        </Pressable>
      </ScrollView>

      {/* ── Modal de seleção de cliente ──────────── */}
      <Modal
        visible={showClientePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClientePicker(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowClientePicker(false)}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{t.admin.fieldCliente}</Text>
            <FlatList
              data={clientes.filter((c) => c.ativo)}
              keyExtractor={(c) => c.id}
              contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.md }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item: c }) => (
                <Pressable
                  style={({ pressed }) => [
                    styles.clienteItem,
                    c.id === clienteId && styles.clienteItemActive,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => { setClienteId(c.id); setShowClientePicker(false); }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.clienteItemName} numberOfLines={1}>
                      {c.nomeFantasia ?? c.razaoSocial}
                    </Text>
                    <Text style={styles.clienteItemSub} numberOfLines={1}>
                      {c.razaoSocial} · {c.pais}
                    </Text>
                  </View>
                  {c.id === clienteId && <Text style={{ color: Colors.primary, fontSize: 20 }}>✓</Text>}
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ── Estilos ──────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: Colors.background },
  scroll:  { flex: 1 },
  content: { gap: Spacing.md, padding: Spacing.md },

  notFound: { flex: 1, justifyContent: "center", alignItems: "center", gap: Spacing.md },
  notFoundText: { fontSize: FontSize.lg, color: Colors.textSecondary },
  backFallback: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, backgroundColor: Colors.primary, borderRadius: Radius.md },
  backFallbackText: { color: Colors.textInverse, fontWeight: FontWeight.bold },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  backBtn:    { width: 70 },
  backText:   { color: "rgba(255,255,255,0.85)", fontSize: FontSize.md, fontWeight: FontWeight.medium },
  headerCenter: { flex: 1, alignItems: "center", gap: 2 },
  headerTitle:  { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textInverse },
  headerSub:    { fontSize: FontSize.xs, color: "rgba(255,255,255,0.65)" },
  saveBtn: {
    width: 70,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  saveBtnText: { color: Colors.textInverse, fontWeight: FontWeight.bold, fontSize: FontSize.sm },

  // Read-only box
  readonlyBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  readonlyLabel: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: FontWeight.semibold, letterSpacing: 0.6 },
  readonlyValue: { fontSize: FontSize.md, color: Colors.primary, fontWeight: FontWeight.bold, marginTop: 2 },

  // Section
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },

  // Option selector
  optRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  optBtn: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  optBtnText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  optBtnTextActive: { color: Colors.textInverse },

  // Fields
  fieldWrap:  { gap: 4 },
  fieldLabel: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: FontWeight.semibold },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Platform.OS === "ios" ? 10 : 8,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    backgroundColor: Colors.surface,
  },
  inputMulti: { minHeight: 72, paddingTop: 10 },
  rowTwo: { flexDirection: "row", gap: Spacing.sm },

  // Picker
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Platform.OS === "ios" ? 12 : 10,
    backgroundColor: Colors.surface,
  },
  pickerBtnText: { flex: 1, fontSize: FontSize.md, color: Colors.textPrimary },
  pickerArrow:   { fontSize: FontSize.lg, color: Colors.textMuted },

  // Switch
  switchRow:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel:{ fontSize: FontSize.md, color: Colors.textPrimary, fontWeight: FontWeight.medium },

  // Save button
  saveFullBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    alignItems: "center",
    ...Shadow.sm,
  },
  saveFullBtnText: { color: Colors.textInverse, fontWeight: FontWeight.bold, fontSize: FontSize.md },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet:   { backgroundColor: Colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "70%", padding: Spacing.md },
  modalHandle:  { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: "center", marginBottom: Spacing.sm },
  modalTitle:   { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textPrimary, marginBottom: Spacing.sm },
  clienteItem:  { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: Spacing.sm },
  clienteItemActive: { backgroundColor: Colors.primaryMuted },
  clienteItemName:   { fontSize: FontSize.md, color: Colors.textPrimary, fontWeight: FontWeight.semibold },
  clienteItemSub:    { fontSize: FontSize.xs, color: Colors.textMuted },
});
