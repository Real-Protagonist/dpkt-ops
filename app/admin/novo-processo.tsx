/**
 * DPKT-TRANSITARIO — Cadastro de Novo Processo
 * Admin e Supervisor podem criar processos logísticos
 */

import { router } from "expo-router";
import React, { useState } from "react";
import {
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
import { useAuth } from "../../contexts/auth-context";
import { useClientes } from "../../contexts/clientes-context";
import { useLanguage } from "../../contexts/language-context";
import { useProcessos, type NovoProcessoData } from "../../contexts/processos-context";
import type { ModoTransporte, TipoCarga, TipoContentor, TipoProcesso } from "../../types/logistics";

// ── Selector de opções (botões) ───────────────────────────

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

// ── Agências marítimas / transitárias ─────────────────────
const AGENCIAS: string[] = [
  // Angola / RDC
  "Maersk Angola", "MSC Angola", "CMA CGM Angola", "Hapag-Lloyd Angola",
  "Bolloré Logistics Angola", "Transcoma Angola", "Tango Logistics",
  "Agência Marítima Lusitana (AML)", "SOGESTER",
  // Moçambique / África do Sul
  "PIL Angola", "Safmarine", "Delmas", "Grimaldi Lines", "NileDutch",
  "Messina Line", "Gold Star Line", "Arkas Line",
  // Global
  "Maersk", "MSC (Mediterranean Shipping)", "CMA CGM", "Hapag-Lloyd",
  "Evergreen Marine", "COSCO Shipping Lines", "ONE (Ocean Network Express)",
  "Yang Ming Marine", "HMM (Hyundai Merchant Marine)", "ZIM Integrated Shipping",
  "PIL (Pacific International Lines)",
  // Transitários / Agentes de carga
  "Kuehne+Nagel", "DB Schenker", "DHL Global Forwarding", "Bolloré Logistics",
  "DSV Panalpina", "Geodis", "Expeditors International", "Agility Logistics",
  "Ceva Logistics", "Rhenus Logistics", "Scan Global Logistics",
];

// ── Tela ─────────────────────────────────────────────────

const TIPOS: { value: TipoProcesso; label: string }[] = [
  { value: "importacao", label: "Importação" },
  { value: "exportacao", label: "Exportação" },
  { value: "transito", label: "Trânsito" },
  { value: "cabotagem", label: "Cabotagem" },
];

const MODOS: { value: ModoTransporte; label: string }[] = [
  { value: "maritimo", label: "🚢 Marítimo" },
  { value: "aereo", label: "✈️ Aéreo" },
  { value: "rodoviario", label: "🚛 Rodoviário" },
  { value: "multimodal", label: "🔀 Multimodal" },
];

export default function NovoProcessoScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { addProcesso } = useProcessos();
  const { clientes } = useClientes();

  const isAdmin = user?.role === "admin";

  // ── Estado do formulário ─────────────────────

  const [tipo, setTipo] = useState<TipoProcesso>("importacao");
  const [modo, setModo] = useState<ModoTransporte>("maritimo");
  const [clienteId, setClienteId] = useState<string>("");
  const [showClientePicker, setShowClientePicker] = useState(false);

  const [origemPais, setOrigemPais] = useState("");
  const [origemCidade, setOrigemCidade] = useState("");
  const [destinoPais, setDestinoPais] = useState("");
  const [destinoCidade, setDestinoCidade] = useState("");

  const [cargaDescricao, setCargaDescricao] = useState("");
  const [tipoCarga, setTipoCarga] = useState<TipoCarga>("carga_geral");
  const [tipoContentor, setTipoContentor] = useState<TipoContentor>("20");
  const [cargaQtd, setCargaQtd] = useState("");
  const [cargaUnidade, setCargaUnidade] = useState("KG");

  const [bl, setBl] = useState("");
  const [agencia, setAgencia] = useState("");
  const [agenciaSearch, setAgenciaSearch] = useState("");
  const [showAgenciaPicker, setShowAgenciaPicker] = useState(false);
  const [fronteira, setFronteira] = useState("");

  const [urgente, setUrgente] = useState(false);
  const [eta, setEta] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const clienteSelecionado = clientes.find((c) => c.id === clienteId);

  // ── Validação ────────────────────────────────

  function validate(): boolean {
    if (!clienteId) {
      Alert.alert("Campo obrigatório", "Seleccione um cliente.");
      return false;
    }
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

  // ── Submissão ────────────────────────────────

  async function handleSubmit(aprovacaoStatus: "pendente_aprovacao" | "aprovado") {
    if (!validate()) return;
    if (!user) return;

    const data: NovoProcessoData = {
      tipo,
      modo,
      clienteId,
      origemPais: origemPais.trim(),
      origemCidade: origemCidade.trim(),
      destinoPais: destinoPais.trim(),
      destinoCidade: destinoCidade.trim(),
      bl: bl.trim() || undefined,
      agencia: agencia.trim() || undefined,
      fronteira: fronteira.trim() || undefined,
      cargaDescricao: cargaDescricao.trim(),
      cargaQuantidade: Number(cargaQtd),
      cargaUnidade: cargaUnidade.trim() || "KG",
      tipoCarga,
      tipoContentor: tipoCarga === "contentor" ? tipoContentor : undefined,
      urgente,
      eta: eta.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
    };

    try {
      await addProcesso(data, aprovacaoStatus, user.id, user.id);
      Alert.alert(
        "✓",
        t.admin.processoCreated,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Erro ao criar processo.");
    }
  }

  // ── Render ───────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.safe}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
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
          <Text style={styles.headerTitle}>{t.admin.novoProcessoTitle}</Text>
          <Text style={styles.headerSub}>
            {isAdmin ? "Administrador" : "Supervisor"}
          </Text>
        </View>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Spacing.xxl + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Tipo ───────────────────────────────── */}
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

        {/* ── Modo ───────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldModo}</Text>
          <OptionSelector
            options={MODOS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            selected={modo}
            onSelect={setModo}
            activeColor={
              modo === "maritimo"
                ? Colors.maritime
                : modo === "aereo"
                ? Colors.aerial
                : modo === "rodoviario"
                ? Colors.road
                : Colors.accent
            }
          />
        </View>

        {/* ── Cliente ────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldCliente}</Text>
          <Pressable
            style={styles.pickerBtn}
            onPress={() => setShowClientePicker(true)}
          >
            <Text
              style={[
                styles.pickerBtnText,
                !clienteSelecionado && { color: Colors.textMuted },
              ]}
              numberOfLines={1}
            >
              {clienteSelecionado
                ? `${clienteSelecionado.nomeFantasia ?? clienteSelecionado.razaoSocial} — ${clienteSelecionado.pais}`
                : t.admin.selectCliente}
            </Text>
            <Text style={styles.pickerArrow}>▾</Text>
          </Pressable>
        </View>

        {/* ── Origem ─────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldOrigem}</Text>
          <PaisSelector
            label={t.admin.fieldPais}
            value={origemPais}
            onChange={setOrigemPais}
          />
          <View style={[styles.fieldWrap]}>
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

        {/* ── Destino ────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldDestino}</Text>
          <PaisSelector
            label={t.admin.fieldPais}
            value={destinoPais}
            onChange={setDestinoPais}
          />
          <View style={[styles.fieldWrap]}>
            <Text style={styles.fieldLabel}>{t.admin.fieldCidade}</Text>
            <TextInput
              style={styles.input}
              value={destinoCidade}
              onChangeText={setDestinoCidade}
              placeholder="ex: Luvo"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
          <View style={[styles.fieldWrap]}>
            <Text style={styles.fieldLabel}>🚧 Fronteira / Posto</Text>
            <TextInput
              style={styles.input}
              value={fronteira}
              onChangeText={setFronteira}
              placeholder="ex: Fronteira de Malange, Kasumbalesa"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </View>

        {/* ── BL / Agência ───────────────────────── */}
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
              {/* Combobox de agência */}
              <Pressable
                style={[styles.input, styles.comboBtn]}
                onPress={() => { setAgenciaSearch(""); setShowAgenciaPicker(true); }}
              >
                <Text style={agencia ? styles.comboBtnText : styles.comboBtnPlaceholder} numberOfLines={1}>
                  {agencia || "ex: Maersk Angola"}
                </Text>
                <Text style={styles.comboArrow}>▾</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* ── Modal picker agência ──────────────── */}
        <Modal
          visible={showAgenciaPicker}
          animationType="slide"
          transparent
          onRequestClose={() => setShowAgenciaPicker(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowAgenciaPicker(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.admin.fieldAgencia}</Text>
              <Pressable onPress={() => setShowAgenciaPicker(false)} hitSlop={12}>
                <Text style={styles.modalClose}>✕</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.modalSearch}
              value={agenciaSearch}
              onChangeText={setAgenciaSearch}
              placeholder="Pesquisar agência..."
              placeholderTextColor={Colors.textMuted}
              autoFocus
            />
            <FlatList
              data={AGENCIAS.filter((a) =>
                a.toLowerCase().includes(agenciaSearch.toLowerCase())
              )}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  style={({ pressed }) => [styles.modalItem, pressed && { backgroundColor: Colors.surfaceAlt }]}
                  onPress={() => { setAgencia(item); setShowAgenciaPicker(false); }}
                >
                  <Text style={[styles.modalItemText, agencia === item && { color: Colors.primary, fontWeight: FontWeight.bold }]}>
                    {item}
                  </Text>
                  {agencia === item && <Text style={{ color: Colors.primary }}>✓</Text>}
                </Pressable>
              )}
              ListFooterComponent={
                agenciaSearch.trim() ? (
                  <Pressable
                    style={[styles.modalItem, { borderTopWidth: 1, borderTopColor: Colors.borderLight }]}
                    onPress={() => { setAgencia(agenciaSearch.trim()); setShowAgenciaPicker(false); }}
                  >
                    <Text style={[styles.modalItemText, { color: Colors.primary }]}>
                      + Usar "{agenciaSearch.trim()}"
                    </Text>
                  </Pressable>
                ) : null
              }
            />
          </View>
        </Modal>

        {/* ── Carga ──────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.admin.fieldCarga}</Text>
          <View style={styles.fieldWrap}>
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
          </View>

          {/* Tipo de carga */}
          <Text style={styles.fieldLabel}>{t.admin.fieldTipoCarga}</Text>
          <OptionSelector<TipoCarga>
            options={[
              { value: "carga_geral", label: t.admin.tipoCargaGeral },
              { value: "contentor",   label: t.admin.tipoCargaContentor },
            ]}
            selected={tipoCarga}
            onSelect={(v) => { setTipoCarga(v); }}
            activeColor={Colors.primary}
          />

          {/* Tamanho do contentor — visível apenas quando "contentor" selecionado */}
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
                placeholder="ex: 20000"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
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

        {/* ── ETA ────────────────────────────────── */}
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

        {/* ── Urgente ────────────────────────────── */}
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

        {/* ── Observações ────────────────────────── */}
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

        {/* ── Botões de submissão ─────────────────── */}
        <View style={styles.submitSection}>
          {/* Supervisor: só pode submeter para aprovação */}
          {/* Admin: pode criar directamente aprovado OU submeter para registo */}
          {isAdmin && (
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                styles.submitBtnPrimary,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => handleSubmit("aprovado")}
            >
              <Text style={styles.submitBtnText}>✓ {t.admin.createDirect}</Text>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              styles.submitBtnSecondary,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => handleSubmit("pendente_aprovacao")}
          >
            <Text style={[styles.submitBtnText, { color: Colors.primary }]}>
              📋 {t.admin.submitForApproval}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* ── Modal de seleção de cliente ─────────── */}
      <Modal
        visible={showClientePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClientePicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowClientePicker(false)}
        >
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
                  onPress={() => {
                    setClienteId(c.id);
                    setShowClientePicker(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.clienteItemName} numberOfLines={1}>
                      {c.nomeFantasia ?? c.razaoSocial}
                    </Text>
                    <Text style={styles.clienteItemSub} numberOfLines={1}>
                      {c.razaoSocial} · {c.pais}
                    </Text>
                  </View>
                  {c.id === clienteId && (
                    <Text style={{ color: Colors.primary, fontSize: 20 }}>✓</Text>
                  )}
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
  },
  backBtn: { width: 70 },
  backText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  headerCenter: { flex: 1, alignItems: "center", gap: 2 },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  headerSub: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.65)",
  },

  // ── Section ────────────────────────────────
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

  // ── Option selector ────────────────────────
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
  optBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  optBtnTextActive: {
    color: Colors.textInverse,
  },

  // ── Fields ────────────────────────────────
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
  inputMulti: {
    minHeight: 72,
    paddingTop: Spacing.sm + 2,
  },

  // ── Combobox agência ───────────────────────
  comboBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  comboBtnText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  comboBtnPlaceholder: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
  comboArrow: {
    fontSize: 14,
    color: Colors.textMuted,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "65%",
    paddingBottom: Spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  modalTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  modalClose: {
    fontSize: 18,
    color: Colors.textMuted,
  },
  modalSearch: {
    margin: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  modalItemText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  pickerBtnText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
  },
  pickerArrow: {
    fontSize: 16,
    color: Colors.textMuted,
  },

  // ── Switch row ────────────────────────────
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },

  // ── Submit ────────────────────────────────
  submitSection: {
    gap: Spacing.sm,
  },
  submitBtn: {
    borderRadius: Radius.md,
    padding: Spacing.md + 2,
    alignItems: "center",
  },
  submitBtnPrimary: {
    backgroundColor: Colors.primary,
  },
  submitBtnSecondary: {
    backgroundColor: Colors.primaryMuted,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  submitBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },

  // ── Cliente picker modal ───────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "70%",
    padding: Spacing.md,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  clienteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderColor: Colors.borderLight,
    gap: Spacing.sm,
  },
  clienteItemActive: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
  },
  clienteItemName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  clienteItemSub: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
