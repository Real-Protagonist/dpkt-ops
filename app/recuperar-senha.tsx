import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_BASE } from "../constants/api";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import { useLanguage } from "../contexts/language-context";

// ─────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────

type Step = "email" | "codigo" | "senha" | "sucesso";

const RESEND_COOLDOWN = 60; // segundos

// ─────────────────────────────────────────────
// Helper — POST para a API de recuperação
// ─────────────────────────────────────────────

async function apiPost(payload: Record<string, string>): Promise<{ sucesso: boolean; erro?: string; mensagem?: string; dados?: unknown }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/recuperar-senha.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("NETWORK");
  }

  let json: { sucesso: boolean; erro?: string; mensagem?: string; dados?: unknown };
  try {
    json = await res.json();
  } catch {
    // Servidor respondeu mas não com JSON (ex: 404 HTML do Apache)
    throw new Error(`HTTP_${res.status}`);
  }

  return json;
}

function networkErrorMsg(err: unknown): string {
  if (err instanceof Error) {
    if (err.message === "NETWORK") {
      return "Sem ligação ao servidor. Verifique a sua ligação à internet e tente novamente.";
    }
    if (err.message.startsWith("HTTP_")) {
      const code = err.message.replace("HTTP_", "");
      return `Erro no servidor (HTTP ${code}). O endpoint pode não estar disponível — verifique se o ficheiro recuperar-senha.php foi carregado para o servidor.`;
    }
  }
  return "Erro inesperado. Tente novamente.";
}

// ─────────────────────────────────────────────
// Ecrã de Recuperação de Senha
// ─────────────────────────────────────────────

export default function RecuperarSenhaScreen() {
  const { t } = useLanguage();
  const tr = t.recuperarSenha;

  const [step, setStep] = useState<Step>("email");
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  // Passo 1
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  // Passo 2
  const [codigo, setCodigo] = useState("");
  const [codigoError, setCodigoError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Passo 3
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [showNova, setShowNova] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [senhaError, setSenhaError] = useState("");
  const [confirmarError, setConfirmarError] = useState("");

  const confirmarRef = useRef<TextInput>(null);
  const codigoRef = useRef<TextInput>(null);

  // ── Cooldown de reenvio ──────────────────────
  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  function startCooldown() {
    setCooldown(RESEND_COOLDOWN);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  // ── Validações ───────────────────────────────

  function validateEmail(): boolean {
    if (!email.trim()) {
      setEmailError(tr.errEmailRequired);
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setEmailError(tr.errEmailInvalid);
      return false;
    }
    setEmailError("");
    return true;
  }

  function validateCodigo(): boolean {
    if (!codigo.trim()) {
      setCodigoError(tr.errCodeRequired);
      return false;
    }
    if (codigo.trim().length !== 6 || !/^\d{6}$/.test(codigo.trim())) {
      setCodigoError(tr.errCodeLength);
      return false;
    }
    setCodigoError("");
    return true;
  }

  function validateSenha(): boolean {
    let valid = true;
    if (!novaSenha) {
      setSenhaError(tr.errPassRequired);
      valid = false;
    } else if (novaSenha.length < 6) {
      setSenhaError(tr.errPassMin);
      valid = false;
    } else {
      setSenhaError("");
    }
    if (!confirmarSenha) {
      setConfirmarError(tr.errPassRequired);
      valid = false;
    } else if (novaSenha && novaSenha !== confirmarSenha) {
      setConfirmarError(tr.errPassMatch);
      valid = false;
    } else {
      setConfirmarError("");
    }
    return valid;
  }

  // ── API calls ────────────────────────────────

  async function handleSolicitarCodigo() {
    setApiError("");
    if (!validateEmail()) return;
    setIsLoading(true);
    try {
      const json = await apiPost({ acao: "solicitar", email: email.trim().toLowerCase() });
      if (json.sucesso) {
        setStep("codigo");
        startCooldown();
        setTimeout(() => codigoRef.current?.focus(), 400);
      } else {
        setApiError(json.erro ?? json.mensagem ?? "Erro ao enviar código.");
      }
    } catch (err) {
      setApiError(networkErrorMsg(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleReenviarCodigo() {
    if (cooldown > 0 || isLoading) return;
    setApiError("");
    setIsLoading(true);
    try {
      const json = await apiPost({ acao: "solicitar", email: email.trim().toLowerCase() });
      if (json.sucesso) {
        setCodigo("");
        setCodigoError("");
        startCooldown();
        setTimeout(() => codigoRef.current?.focus(), 100);
      } else {
        setApiError(json.erro ?? json.mensagem ?? "Erro ao reenviar código.");
      }
    } catch (err) {
      setApiError(networkErrorMsg(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerificarCodigo() {
    setApiError("");
    if (!validateCodigo()) return;
    setIsLoading(true);
    try {
      const json = await apiPost({
        acao: "verificar",
        email: email.trim().toLowerCase(),
        codigo: codigo.trim(),
      });
      if (json.sucesso) {
        setStep("senha");
      } else {
        setCodigoError(json.erro ?? json.mensagem ?? "Código inválido.");
      }
    } catch (err) {
      setApiError(networkErrorMsg(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRedefinirSenha() {
    setApiError("");
    if (!validateSenha()) return;
    setIsLoading(true);
    try {
      const json = await apiPost({
        acao: "redefinir",
        email: email.trim().toLowerCase(),
        codigo: codigo.trim(),
        nova_senha: novaSenha,
        confirmar_senha: confirmarSenha,
      });
      if (json.sucesso) {
        setStep("sucesso");
      } else {
        setApiError(json.erro ?? json.mensagem ?? "Erro ao actualizar senha.");
      }
    } catch (err) {
      setApiError(networkErrorMsg(err));
    } finally {
      setIsLoading(false);
    }
  }

  // ── Render ───────────────────────────────────

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.primary} />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ── Cabeçalho ──────────────────────────── */}
            <View style={styles.header}>
              <View style={styles.circle1} />
              <View style={styles.circle2} />

              {/* Botão Voltar */}
              {step !== "sucesso" && (
                <Pressable
                  style={styles.backBtn}
                  onPress={() => {
                    if (step === "email") {
                      router.back();
                    } else if (step === "codigo") {
                      setStep("email");
                      setApiError("");
                      setCodigoError("");
                    } else if (step === "senha") {
                      setStep("codigo");
                      setApiError("");
                      setSenhaError("");
                      setConfirmarError("");
                    }
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.backIcon}>←</Text>
                </Pressable>
              )}

              <View style={styles.logoBox}>
                <Text style={styles.logoEmoji}>🔑</Text>
              </View>
              <Text style={styles.headerTitle}>{tr.title}</Text>
              <Text style={styles.headerSub}>{tr.subtitle}</Text>

              {/* Indicador de passos */}
              {step !== "sucesso" && (
                <View style={styles.stepsRow}>
                  {(["email", "codigo", "senha"] as Step[]).map((s, i) => (
                    <View key={s} style={styles.stepItem}>
                      <View style={[
                        styles.stepDot,
                        step === s && styles.stepDotActive,
                        (step === "codigo" && i === 0) ||
                        (step === "senha" && i <= 1)
                          ? styles.stepDotDone : undefined,
                      ]}>
                        <Text style={[
                          styles.stepDotText,
                          (step === s ||
                           (step === "codigo" && i === 0) ||
                           (step === "senha" && i <= 1))
                            ? styles.stepDotTextActive
                            : undefined,
                        ]}>
                          {(step === "codigo" && i === 0) ||
                           (step === "senha" && i <= 1)
                            ? "✓"
                            : String(i + 1)}
                        </Text>
                      </View>
                      {i < 2 && (
                        <View style={[
                          styles.stepLine,
                          (step === "codigo" && i === 0) ||
                          (step === "senha" && i <= 1)
                            ? styles.stepLineDone
                            : undefined,
                        ]} />
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* ── Conteúdo ────────────────────────────── */}
            <View style={styles.card}>
              {/* Erro global */}
              {apiError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorIcon}>⚠️</Text>
                  <Text style={styles.errorText}>{apiError}</Text>
                </View>
              ) : null}

              {/* ── PASSO 1: E-mail ─────────────────── */}
              {step === "email" && (
                <>
                  <Text style={styles.stepTitle}>{tr.step1Title}</Text>
                  <Text style={styles.stepSubtitle}>{tr.step1Subtitle}</Text>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr.fieldEmail}</Text>
                    <View style={[
                      styles.inputWrapper,
                      emailError ? styles.inputError : undefined,
                    ]}>
                      <Text style={styles.inputIcon}>✉️</Text>
                      <TextInput
                        style={styles.input}
                        placeholder={tr.fieldEmailPlaceholder}
                        placeholderTextColor={Colors.textMuted}
                        value={email}
                        onChangeText={(v) => {
                          setEmail(v);
                          if (emailError) setEmailError("");
                          if (apiError) setApiError("");
                        }}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        returnKeyType="done"
                        onSubmitEditing={handleSolicitarCodigo}
                        editable={!isLoading}
                      />
                    </View>
                    {emailError ? (
                      <Text style={styles.fieldError}>{emailError}</Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleSolicitarCodigo}
                    disabled={isLoading || !email.trim()}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (isLoading || !email.trim()) && styles.primaryBtnDisabled,
                      pressed && email.trim() && !isLoading && styles.primaryBtnPressed,
                    ]}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={Colors.textInverse} size="small" />
                    ) : (
                      <Text style={styles.primaryBtnText}>{tr.sendCodeBtn}</Text>
                    )}
                  </Pressable>

                  <Pressable style={styles.linkBtn} onPress={() => router.back()} hitSlop={8}>
                    <Text style={styles.linkText}>{tr.backToLogin}</Text>
                  </Pressable>
                </>
              )}

              {/* ── PASSO 2: Código OTP ─────────────── */}
              {step === "codigo" && (
                <>
                  <Text style={styles.stepTitle}>{tr.step2Title}</Text>
                  <Text style={styles.stepSubtitle}>{tr.step2Subtitle(email.trim())}</Text>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr.fieldCode}</Text>
                    <View style={[
                      styles.inputWrapper,
                      styles.codeInputWrapper,
                      codigoError ? styles.inputError : undefined,
                    ]}>
                      <Text style={styles.inputIcon}>🔢</Text>
                      <TextInput
                        ref={codigoRef}
                        style={[styles.input, styles.codeInput]}
                        placeholder={tr.fieldCodePlaceholder}
                        placeholderTextColor={Colors.textMuted}
                        value={codigo}
                        onChangeText={(v) => {
                          // Aceitar apenas dígitos, máx 6
                          const digits = v.replace(/\D/g, "").slice(0, 6);
                          setCodigo(digits);
                          if (codigoError) setCodigoError("");
                          if (apiError) setApiError("");
                        }}
                        keyboardType="number-pad"
                        maxLength={6}
                        returnKeyType="done"
                        onSubmitEditing={handleVerificarCodigo}
                        editable={!isLoading}
                      />
                    </View>
                    {codigoError ? (
                      <Text style={styles.fieldError}>{codigoError}</Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleVerificarCodigo}
                    disabled={isLoading || codigo.length !== 6}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (isLoading || codigo.length !== 6) && styles.primaryBtnDisabled,
                      pressed && codigo.length === 6 && !isLoading && styles.primaryBtnPressed,
                    ]}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={Colors.textInverse} size="small" />
                    ) : (
                      <Text style={styles.primaryBtnText}>{tr.verifyBtn}</Text>
                    )}
                  </Pressable>

                  <Pressable
                    style={[styles.linkBtn, cooldown > 0 && styles.linkBtnDisabled]}
                    onPress={handleReenviarCodigo}
                    disabled={cooldown > 0 || isLoading}
                    hitSlop={8}
                  >
                    <Text style={[styles.linkText, cooldown > 0 && styles.linkTextMuted]}>
                      {cooldown > 0 ? tr.resendCooldown(cooldown) : tr.resendCode}
                    </Text>
                  </Pressable>
                </>
              )}

              {/* ── PASSO 3: Nova Senha ─────────────── */}
              {step === "senha" && (
                <>
                  <Text style={styles.stepTitle}>{tr.step3Title}</Text>
                  <Text style={styles.stepSubtitle}>{tr.step3Subtitle}</Text>

                  {/* Nova Senha */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr.fieldNewPass}</Text>
                    <View style={[
                      styles.inputWrapper,
                      senhaError ? styles.inputError : undefined,
                    ]}>
                      <Text style={styles.inputIcon}>🔒</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor={Colors.textMuted}
                        value={novaSenha}
                        onChangeText={(v) => {
                          setNovaSenha(v);
                          if (senhaError) setSenhaError("");
                          if (apiError) setApiError("");
                        }}
                        secureTextEntry={!showNova}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        onSubmitEditing={() => confirmarRef.current?.focus()}
                        editable={!isLoading}
                      />
                      <Pressable onPress={() => setShowNova((v) => !v)} style={styles.eyeBtn} hitSlop={10}>
                        <Text style={styles.eyeIcon}>{showNova ? "🙈" : "👁️"}</Text>
                      </Pressable>
                    </View>
                    {senhaError ? (
                      <Text style={styles.fieldError}>{senhaError}</Text>
                    ) : null}
                  </View>

                  {/* Confirmar Senha */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>{tr.fieldConfirmPass}</Text>
                    <View style={[
                      styles.inputWrapper,
                      confirmarError ? styles.inputError : undefined,
                    ]}>
                      <Text style={styles.inputIcon}>🔐</Text>
                      <TextInput
                        ref={confirmarRef}
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor={Colors.textMuted}
                        value={confirmarSenha}
                        onChangeText={(v) => {
                          setConfirmarSenha(v);
                          if (confirmarError) setConfirmarError("");
                          if (apiError) setApiError("");
                        }}
                        secureTextEntry={!showConfirm}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="done"
                        onSubmitEditing={handleRedefinirSenha}
                        editable={!isLoading}
                      />
                      <Pressable onPress={() => setShowConfirm((v) => !v)} style={styles.eyeBtn} hitSlop={10}>
                        <Text style={styles.eyeIcon}>{showConfirm ? "🙈" : "👁️"}</Text>
                      </Pressable>
                    </View>
                    {confirmarError ? (
                      <Text style={styles.fieldError}>{confirmarError}</Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleRedefinirSenha}
                    disabled={isLoading || !novaSenha || !confirmarSenha}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (isLoading || !novaSenha || !confirmarSenha) && styles.primaryBtnDisabled,
                      pressed && novaSenha && confirmarSenha && !isLoading && styles.primaryBtnPressed,
                    ]}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={Colors.textInverse} size="small" />
                    ) : (
                      <Text style={styles.primaryBtnText}>{tr.saveBtn}</Text>
                    )}
                  </Pressable>
                </>
              )}

              {/* ── PASSO 4: Sucesso ────────────────── */}
              {step === "sucesso" && (
                <View style={styles.successContainer}>
                  <View style={styles.successIconBox}>
                    <Text style={styles.successIcon}>✅</Text>
                  </View>
                  <Text style={styles.successTitle}>{tr.successTitle}</Text>
                  <Text style={styles.successMsg}>{tr.successMsg}</Text>
                  <Pressable
                    onPress={() => router.replace("/login")}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      pressed && styles.primaryBtnPressed,
                      { marginTop: Spacing.lg },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>{tr.loginBtn}</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  kav: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },

  // ── Cabeçalho ─────────────────────────────────
  header: {
    backgroundColor: Colors.primary,
    alignItems: "center",
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.md,
    position: "relative",
    overflow: "hidden",
    minHeight: 240,
    justifyContent: "center",
  },
  circle1: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: -50,
    right: -50,
  },
  circle2: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.05)",
    bottom: 0,
    left: -30,
  },
  backBtn: {
    position: "absolute",
    top: Spacing.md,
    left: Spacing.md,
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    zIndex: 10,
  },
  backIcon: {
    color: Colors.textInverse,
    fontSize: 20,
    fontWeight: FontWeight.bold,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
  },
  logoEmoji: {
    fontSize: 36,
  },
  headerTitle: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.textInverse,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: FontSize.sm,
    color: "rgba(255,255,255,0.6)",
    fontWeight: FontWeight.medium,
    marginTop: 4,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
  },

  // ── Indicador de passos ───────────────────────
  stepsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: Colors.textInverse,
    borderColor: Colors.textInverse,
  },
  stepDotDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  stepDotText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: "rgba(255,255,255,0.5)",
  },
  stepDotTextActive: {
    color: Colors.primary,
  },
  stepLine: {
    width: 32,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginHorizontal: 2,
  },
  stepLineDone: {
    backgroundColor: Colors.success,
  },

  // ── Card ──────────────────────────────────────
  card: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
    ...Shadow.lg,
  },

  // ── Erro Global ───────────────────────────────
  errorBox: {
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
    padding: Spacing.md,
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "flex-start",
  },
  errorIcon: { fontSize: 16 },
  errorText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
    lineHeight: 20,
  },

  // ── Títulos de passo ──────────────────────────
  stepTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.extrabold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  stepSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    marginTop: -Spacing.xs,
    lineHeight: 20,
  },

  // ── Campos ────────────────────────────────────
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 52,
    gap: Spacing.sm,
  },
  inputError: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerLight,
  },
  codeInputWrapper: {
    height: 60,
  },
  codeInput: {
    fontSize: 28,
    fontWeight: FontWeight.bold,
    letterSpacing: 10,
    textAlign: "center",
  },
  inputIcon: {
    fontSize: 18,
    width: 24,
    textAlign: "center",
  },
  input: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
    height: "100%",
  },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 18 },
  fieldError: {
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
    marginLeft: 4,
  },

  // ── Botão primário ────────────────────────────
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.md,
    marginTop: Spacing.xs,
  },
  primaryBtnDisabled: {
    backgroundColor: Colors.textMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryBtnPressed: {
    backgroundColor: Colors.secondary,
    transform: [{ scale: 0.98 }],
  },
  primaryBtnText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },

  // ── Link ──────────────────────────────────────
  linkBtn: {
    alignSelf: "center",
    paddingVertical: Spacing.xs,
    marginTop: -Spacing.xs,
  },
  linkBtnDisabled: {
    opacity: 0.5,
  },
  linkText: {
    fontSize: FontSize.sm,
    color: Colors.primaryLight,
    fontWeight: FontWeight.semibold,
  },
  linkTextMuted: {
    color: Colors.textMuted,
  },

  // ── Sucesso ───────────────────────────────────
  successContainer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  successIconBox: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#e8f8f0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  successIcon: {
    fontSize: 48,
  },
  successTitle: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  successMsg: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
  },
});
