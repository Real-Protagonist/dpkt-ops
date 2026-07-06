import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import type { Language } from "../constants/translations";
import { useAuth } from "../contexts/auth-context";
import { useLanguage } from "../contexts/language-context";

// ─────────────────────────────────────────────
// Opções de idioma
// ─────────────────────────────────────────────

const LANG_OPTIONS: { code: Language; flag: string; label: string }[] = [
  { code: "pt", flag: "🇦🇴", label: "PT" },
  { code: "fr", flag: "🇨🇩", label: "FR" },
];

// ─────────────────────────────────────────────
// Ecrã de Login
// ─────────────────────────────────────────────

export default function LoginScreen() {
  const { login, isLoading, error, clearError } = useAuth();
  const { language, setLanguage, t, isDetecting } = useLanguage();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ username: "", password: "" });

  const passwordRef = useRef<TextInput>(null);

  // ── Validação Local ──────────────────────────────

  function validate(): boolean {
    const errs = { username: "", password: "" };
    let valid = true;

    if (!username.trim()) {
      errs.username = t.login.errUserRequired;
      valid = false;
    }
    if (!password) {
      errs.password = t.login.errPassRequired;
      valid = false;
    } else if (password.length < 4) {
      errs.password = t.login.errPassMin;
      valid = false;
    }
    setFieldErrors(errs);
    return valid;
  }

  // ── Submissão ────────────────────────────────────

  async function handleLogin() {
    clearError();
    if (!validate()) return;
    const ok = await login(username.trim(), password);
    if (ok) router.replace("/(tabs)");
  }

  function handleUsernameChange(val: string) {
    setUsername(val);
    if (fieldErrors.username) setFieldErrors((e) => ({ ...e, username: "" }));
  }

  function handlePasswordChange(val: string) {
    setPassword(val);
    if (fieldErrors.password) setFieldErrors((e) => ({ ...e, password: "" }));
  }

  const canSubmit = !isLoading && username.trim().length > 0 && password.length > 0;

  // ── Render ───────────────────────────────────────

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
            {/* ── Topo / Branding ────────────────────── */}
            <View style={styles.brandSection}>
              {/* Decorações de fundo */}
              <View style={styles.circle1} />
              <View style={styles.circle2} />

              {/* ── Selector de Idioma ─────────────────
                  Posicionado no canto superior direito.
                  Detecção automática via IP — indicador
                  subtil enquanto isDetecting = true.      */}
              <View style={styles.langRow}>
                {LANG_OPTIONS.map((opt) => {
                  const active = language === opt.code;
                  return (
                    <Pressable
                      key={opt.code}
                      onPress={() => setLanguage(opt.code)}
                      style={[styles.langBtn, active && styles.langBtnActive]}
                      hitSlop={6}
                    >
                      <Text style={styles.langFlag}>{opt.flag}</Text>
                      <Text style={[styles.langLabel, active && styles.langLabelActive]}>
                        {opt.label}
                      </Text>
                      {/* Ponto de detecção activa */}
                      {isDetecting && active && (
                        <View style={styles.detectingDot} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Logo */}
              <View style={styles.logoBox}>
                <Text style={styles.logoEmoji}>🚢</Text>
              </View>

              {/* Textos */}
              <Text style={styles.appName}>DPKT</Text>
              <Text style={styles.appSub}>TRANSITÁRIO</Text>
              <Text style={styles.appDesc}>{t.login.appDesc}</Text>

              {/* Badges de modo */}
              <View style={styles.badgesRow}>
                {t.login.modes.map((b) => (
                  <View key={b} style={styles.modeBadge}>
                    <Text style={styles.modeBadgeText}>{b}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ── Card de Login ──────────────────────── */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.login.cardTitle}</Text>
              <Text style={styles.cardSubtitle}>{t.login.cardSubtitle}</Text>

              {/* Erro global (API) */}
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorIcon}>⚠️</Text>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Campo — Utilizador */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{t.login.fieldUser}</Text>
                <View style={[
                  styles.inputWrapper,
                  fieldErrors.username ? styles.inputError : undefined,
                ]}>
                  <Text style={styles.inputIcon}>👤</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={t.login.fieldUserPlaceholder}
                    placeholderTextColor={Colors.textMuted}
                    value={username}
                    onChangeText={handleUsernameChange}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    editable={!isLoading}
                  />
                </View>
                {fieldErrors.username ? (
                  <Text style={styles.fieldError}>{fieldErrors.username}</Text>
                ) : null}
              </View>

              {/* Campo — Senha */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{t.login.fieldPass}</Text>
                <View style={[
                  styles.inputWrapper,
                  fieldErrors.password ? styles.inputError : undefined,
                ]}>
                  <Text style={styles.inputIcon}>🔒</Text>
                  <TextInput
                    ref={passwordRef}
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.textMuted}
                    value={password}
                    onChangeText={handlePasswordChange}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    editable={!isLoading}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                    hitSlop={10}
                  >
                    <Text style={styles.eyeIcon}>
                      {showPassword ? "🙈" : "👁️"}
                    </Text>
                  </Pressable>
                </View>
                {fieldErrors.password ? (
                  <Text style={styles.fieldError}>{fieldErrors.password}</Text>
                ) : null}
              </View>

              {/* Link — Esqueci senha */}
              <Pressable
                style={styles.forgotBtn}
                hitSlop={8}
                onPress={() => router.push("/recuperar-senha")}
              >
                <Text style={styles.forgotText}>{t.login.forgotPass}</Text>
              </Pressable>

              {/* Botão de Login */}
              <Pressable
                onPress={handleLogin}
                disabled={!canSubmit}
                style={({ pressed }) => [
                  styles.loginBtn,
                  !canSubmit && styles.loginBtnDisabled,
                  pressed && canSubmit && styles.loginBtnPressed,
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator color={Colors.textInverse} size="small" />
                ) : (
                  <Text style={styles.loginBtnText}>{t.login.loginBtn}</Text>
                )}
              </Pressable>

              {/* Divisor */}
              {/* <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t.login.credSection}</Text>
                <View style={styles.dividerLine} />
              </View> */}

              {/* Dicas de credenciais (apenas dev) */}
              {/* <View style={styles.credHints}>
                {[
                  { label: "Admin", user: "admin", pass: "Admin2025!" },
                  { label: "Operador", user: "operador.a", pass: "Dpkt2025!" },
                  { label: "Supervisor", user: "supervisor", pass: "Supervisor25!" },
                ].map((cred) => (
                  <Pressable
                    key={cred.user}
                    style={({ pressed }) => [
                      styles.credChip,
                      pressed && { opacity: 0.7 },
                    ]}
                    onPress={() => {
                      setUsername(cred.user);
                      setPassword(cred.pass);
                      setFieldErrors({ username: "", password: "" });
                      clearError();
                    }}
                  >
                    <Text style={styles.credChipRole}>{cred.label}</Text>
                    <Text style={styles.credChipUser}>{cred.user}</Text>
                  </Pressable>
                ))}
              </View> */}
            </View>

            {/* ── Rodapé ─────────────────────────────── */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>DPKT-TRANSITARIO · v1.0.0</Text>
              <Text style={styles.footerText}>{t.login.footerRights}</Text>
              <Pressable
                onPress={() => Linking.openURL("https://www.termsfeed.com/live/08c2552b-010d-42e2-9e20-a9d547b64e6a")}
                hitSlop={8}
              >
                <Text style={styles.footerLink}>{t.login.privacyPolicy}</Text>
              </Pressable>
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

  // ── Branding ──────────────────────────────────
  brandSection: {
    backgroundColor: Colors.primary,
    alignItems: "center",
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.md,
    position: "relative",
    overflow: "hidden",
    minHeight: 280,
    justifyContent: "center",
  },
  circle1: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: -60,
    right: -60,
  },
  circle2: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.05)",
    bottom: 0,
    left: -40,
  },

  // ── Selector de Idioma ────────────────────────
  langRow: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    flexDirection: "row",
    gap: 6,
    zIndex: 10,
  },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  langBtnActive: {
    backgroundColor: Colors.textInverse,
    borderColor: Colors.textInverse,
  },
  langFlag: {
    fontSize: 14,
  },
  langLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: "rgba(255,255,255,0.75)",
    letterSpacing: 0.5,
  },
  langLabelActive: {
    color: Colors.primary,
  },
  detectingDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.accent,
    marginLeft: 1,
  },

  // ── Logo + Textos ─────────────────────────────
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
  },
  logoEmoji: {
    fontSize: 44,
  },
  appName: {
    fontSize: 38,
    fontWeight: FontWeight.extrabold,
    color: Colors.textInverse,
    letterSpacing: 6,
  },
  appSub: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: "rgba(255,255,255,0.75)",
    letterSpacing: 5,
    marginTop: -2,
  },
  appDesc: {
    fontSize: FontSize.sm,
    color: "rgba(255,255,255,0.55)",
    fontWeight: FontWeight.medium,
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  badgesRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  modeBadge: {
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  modeBadgeText: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.85)",
    fontWeight: FontWeight.semibold,
  },

  // ── Card de Login ──────────────────────────────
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
  cardTitle: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    marginTop: -Spacing.sm,
  },

  // ── Erro Global ────────────────────────────────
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

  // ── Campos ─────────────────────────────────────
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

  // ── Esqueci Senha ──────────────────────────────
  forgotBtn: {
    alignSelf: "flex-end",
    marginTop: -Spacing.xs,
  },
  forgotText: {
    fontSize: FontSize.sm,
    color: Colors.primaryLight,
    fontWeight: FontWeight.semibold,
  },

  // ── Botão de Login ─────────────────────────────
  loginBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.md,
    marginTop: Spacing.xs,
  },
  loginBtnDisabled: {
    backgroundColor: Colors.textMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
  loginBtnPressed: {
    backgroundColor: Colors.secondary,
    transform: [{ scale: 0.98 }],
  },
  loginBtnText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },

  // ── Divisor ────────────────────────────────────
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    letterSpacing: 0.3,
  },

  // ── Credenciais de Teste ───────────────────────
  credHints: {
    flexDirection: "row",
    gap: Spacing.sm,
    flexWrap: "wrap",
  },
  credChip: {
    flex: 1,
    minWidth: 90,
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 2,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  credChipRole: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  credChipUser: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },

  // ── Rodapé ─────────────────────────────────────
  footer: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.45)",
    fontWeight: FontWeight.medium,
  },
  footerLink: {
    fontSize: FontSize.xs,
    color: "rgba(255,255,255,0.70)",
    fontWeight: FontWeight.medium,
    textDecorationLine: "underline",
    marginTop: 2,
  },
});
