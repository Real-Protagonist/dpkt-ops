/**
 * DPKT-TRANSITARIO — Ecrã de Cadastro de Novo Cliente
 * Acessível apenas por administradores
 */

import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import { useLanguage } from "../../contexts/language-context";
import { useAuth } from "../../contexts/auth-context";
import { useClientes } from "../../contexts/clientes-context";
import type { Cliente } from "../../types/logistics";
import { PaisSelector } from "../../components/pais-selector";

// ── Tipos locais ─────────────────────────────────────────────
type TipoCliente = Cliente["tipoCliente"];

// ── Componente: Selector de tipo (botões pill) ────────────────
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
    <View style={s.optRow}>
      {opts.map((o) => {
        const active = value === o;
        return (
          <Pressable
            key={o}
            style={[s.optBtn, active && s.optBtnActive]}
            onPress={() => onChange(o)}
          >
            <Text style={[s.optBtnText, active && s.optBtnTextActive]}>
              {labels[o] ?? o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Componente: Campo de formulário ───────────────────────────
function Field({
  label,
  required,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  autoComplete,
  error,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad";
  autoCapitalize?: "none" | "words" | "sentences" | "characters";
  autoComplete?: "off" | "email" | "tel";
  error?: string;
}) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.fieldLabel}>
        {label}
        {required && <Text style={s.requiredStar}> *</Text>}
      </Text>
      <TextInput
        style={[s.input, !!error && s.inputError]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType ?? "default"}
        autoCapitalize={autoCapitalize ?? "sentences"}
        autoComplete={autoComplete ?? "off"}
        autoCorrect={false}
      />
      {!!error && <Text style={s.errorText}>{error}</Text>}
    </View>
  );
}

// ── Componente: Cabeçalho de secção ───────────────────────────
function SectionHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionIcon}>{icon}</Text>
      <Text style={s.sectionTitle}>{title}</Text>
    </View>
  );
}

// ── Ecrã principal ────────────────────────────────────────────
export default function NovoClienteScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { createCliente } = useClientes();
  const nc = t.novoCliente;
  const isAdmin = user?.role === "admin";

  // ── Estado do formulário (sempre declarado — Rules of Hooks) ─
  // — Dados Gerais —
  const [razaoSocial,  setRazaoSocial]  = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");
  const [nif,          setNif]          = useState("");
  const [tipoCliente,  setTipoCliente]  = useState<TipoCliente>("importador");

  // — Endereço —
  const [pais,         setPais]         = useState("");
  const [cidade,       setCidade]       = useState("");
  const [rua,          setRua]          = useState("");
  const [estado,       setEstado]       = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");

  // — Contacto —
  const [ctNome,    setCtNome]    = useState("");
  const [ctCargo,   setCtCargo]   = useState("");
  const [ctEmail,   setCtEmail]   = useState("");
  const [ctTel,     setCtTel]     = useState("");
  const [ctWpp,     setCtWpp]     = useState("");

  // — Conta activa —
  const [ativo, setAtivo] = useState(true);

  // — Erros de validação —
  const [errRazao, setErrRazao] = useState("");
  const [errPais,  setErrPais]  = useState("");
  const [saving,   setSaving]   = useState(false);

  const TIPO_LABELS: Record<string, string> = {
    importador: nc.tipoImportador,
    exportador: nc.tipoExportador,
    ambos:      nc.tipoAmbos,
    agente:     nc.tipoAgente,
  };

  // ── Validação ────────────────────────────────────────────
  function validate(): boolean {
    let ok = true;
    if (!razaoSocial.trim()) {
      setErrRazao(nc.errRazaoSocial);
      ok = false;
    } else {
      setErrRazao("");
    }
    if (!pais.trim()) {
      setErrPais(nc.errPais);
      ok = false;
    } else {
      setErrPais("");
    }
    return ok;
  }

  // ── Guardar ──────────────────────────────────────────────
  async function handleSave() {
    if (!validate()) return;
    setSaving(true);

    try {
      await createCliente({
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim() || undefined,
        nif: nif.trim() || undefined,
        tipoCliente,
        pais: pais.trim(),
        cidade: cidade.trim() || undefined,
        contatos: ctNome.trim()
          ? [
              {
                nome:     ctNome.trim(),
                cargo:    ctCargo.trim()  || undefined,
                email:    ctEmail.trim()  || undefined,
                telefone: ctTel.trim()    || undefined,
                whatsapp: ctWpp.trim()    || undefined,
              },
            ]
          : [],
      });

      setSaving(false);
      Alert.alert("✓", nc.savedMsg, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      setSaving(false);
      Alert.alert("Erro", err instanceof Error ? err.message : "Erro ao guardar cliente.");
    }
  }

  // ── Guard: utilizador sem permissão ──────────────────────
  if (!isAdmin) {
    return (
      <View style={[s.safe, s.center]}>
        <Text style={s.guardIcon}>🔒</Text>
        <Text style={s.guardText}>{nc.adminGuard}</Text>
        <Pressable
          style={({ pressed }) => [s.backBtnGuard, pressed && { opacity: 0.7 }]}
          onPress={() => router.back()}
        >
          <Text style={s.backBtnGuardText}>‹ Voltar</Text>
        </Pressable>
      </View>
    );
  }

  // ── Render ───────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={s.safe}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* ── Cabeçalho ──────────────────────────────────── */}
      <View style={[s.header, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [s.backBtn, pressed && { opacity: 0.6 }]}
          hitSlop={12}
        >
          <Text style={s.backText}>‹ Voltar</Text>
        </Pressable>

        <View style={s.headerCenter}>
          <Text style={s.headerTitle}>{nc.title}</Text>
        </View>

        {/* Botão guardar no header (duplicado para ergonomia) */}
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [s.saveHeaderBtn, pressed && { opacity: 0.75 }]}
        >
          <Text style={s.saveHeaderBtnText}>Guardar</Text>
        </Pressable>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          { paddingBottom: Spacing.xxl * 2 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Subtítulo ──────────────────────────────────── */}
        <View style={s.subtitleBox}>
          <Text style={s.subtitleText}>{nc.subtitle}</Text>
          <Text style={s.requiredHint}>{nc.required}</Text>
        </View>

        {/* ══ Dados Gerais ════════════════════════════════ */}
        <View style={s.section}>
          <SectionHeader icon="🏢" title={nc.sectionGeral} />

          <Field
            label={nc.fieldRazaoSocial}
            required
            value={razaoSocial}
            onChangeText={setRazaoSocial}
            placeholder="ex: ACME Logística, Lda."
            autoCapitalize="words"
            error={errRazao}
          />
          <Field
            label={nc.fieldNomeFantasia}
            value={nomeFantasia}
            onChangeText={setNomeFantasia}
            placeholder="ex: ACME"
            autoCapitalize="words"
          />
          <Field
            label={nc.fieldNif}
            value={nif}
            onChangeText={setNif}
            placeholder="ex: 400123456"
            autoCapitalize="none"
          />

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>
              {nc.fieldTipo}
              <Text style={s.requiredStar}> *</Text>
            </Text>
            <TipoSelector
              value={tipoCliente}
              onChange={setTipoCliente}
              labels={TIPO_LABELS}
            />
          </View>

          {/* Conta activa */}
          <View style={s.switchRow}>
            <Text style={s.switchLabel}>Conta Activa</Text>
            <Switch
              value={ativo}
              onValueChange={setAtivo}
              trackColor={{ false: Colors.border, true: Colors.success + "80" }}
              thumbColor={ativo ? Colors.success : Colors.textMuted}
            />
          </View>
        </View>

        {/* ══ Endereço ════════════════════════════════════ */}
        <View style={s.section}>
          <SectionHeader icon="📍" title={nc.sectionEndereco} />

          <PaisSelector
            label={nc.fieldPais}
            required
            value={pais}
            onChange={(v) => { setPais(v); setErrPais(""); }}
            error={errPais}
          />

          <View style={s.rowTwo}>
            <View style={{ flex: 1 }}>
              <Field
                label={nc.fieldCidade}
                value={cidade}
                onChangeText={setCidade}
                placeholder="ex: Luanda"
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label={nc.fieldEstado}
                value={estado}
                onChangeText={setEstado}
                placeholder="ex: Luanda"
                autoCapitalize="words"
              />
            </View>
          </View>

          <Field
            label={nc.fieldRua}
            value={rua}
            onChangeText={setRua}
            placeholder="ex: Av. 4 de Fevereiro, 123"
            autoCapitalize="words"
          />
          <Field
            label={nc.fieldCodigoPostal}
            value={codigoPostal}
            onChangeText={setCodigoPostal}
            placeholder="ex: 1100"
            autoCapitalize="none"
          />
        </View>

        {/* ══ Contacto Principal ══════════════════════════ */}
        <View style={s.section}>
          <SectionHeader icon="👤" title={nc.sectionContacto} />

          <Field
            label={nc.fieldContatoNome}
            value={ctNome}
            onChangeText={setCtNome}
            placeholder="ex: João Silva"
            autoCapitalize="words"
          />
          <Field
            label={nc.fieldContatoCargo}
            value={ctCargo}
            onChangeText={setCtCargo}
            placeholder="ex: Director Comercial"
            autoCapitalize="words"
          />
          <Field
            label={nc.fieldContatoEmail}
            value={ctEmail}
            onChangeText={setCtEmail}
            placeholder="ex: joao@empresa.ao"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <View style={s.rowTwo}>
            <View style={{ flex: 1 }}>
              <Field
                label={nc.fieldContatoTel}
                value={ctTel}
                onChangeText={setCtTel}
                placeholder="+244 923 000 000"
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label={nc.fieldContatoWhatsApp}
                value={ctWpp}
                onChangeText={setCtWpp}
                placeholder="+244 923 000 000"
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>
          </View>
        </View>

        {/* ── Botão principal no rodapé ───────────────────── */}
        <Pressable
          style={({ pressed }) => [
            s.saveBtn,
            pressed && { opacity: 0.82 },
            saving && s.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={s.saveBtnIcon}>🏢</Text>
          <Text style={s.saveBtnText}>{saving ? "A guardar…" : nc.save}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Estilos ───────────────────────────────────────────────────

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
  },

  // ── Cabeçalho ──────────────────────────────────────────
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
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
  saveHeaderBtn: {
    backgroundColor: Colors.success,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    minWidth: 70,
    alignItems: "center",
  },
  saveHeaderBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },

  // ── Conteúdo ────────────────────────────────────────────
  scroll: { flex: 1 },
  content: {
    gap: Spacing.md,
    padding: Spacing.md,
  },

  subtitleBox: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.primary + "30",
  },
  subtitleText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },
  requiredHint: {
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
  },

  // ── Secções ─────────────────────────────────────────────
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sectionIcon: { fontSize: 18 },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  // ── Campos ─────────────────────────────────────────────
  fieldWrap: { gap: 5 },
  fieldLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  requiredStar: {
    color: Colors.danger,
    fontWeight: FontWeight.bold,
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
  inputError: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerLight,
  },
  errorText: {
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
  },

  rowTwo: {
    flexDirection: "row",
    gap: Spacing.sm,
  },

  // ── Tipo selector ───────────────────────────────────────
  optRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
    marginTop: 2,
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

  // ── Switch ──────────────────────────────────────────────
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

  // ── Botão principal ─────────────────────────────────────
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    ...Shadow.md,
  },
  saveBtnDisabled: {
    opacity: 0.55,
  },
  saveBtnIcon: { fontSize: 20 },
  saveBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },

  // ── Guard ───────────────────────────────────────────────
  guardIcon: { fontSize: 48 },
  guardText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  backBtnGuard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  backBtnGuardText: {
    color: Colors.textInverse,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.md,
  },
});
