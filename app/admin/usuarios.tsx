/**
 * DPKT-TRANSITARIO — Gestão de Utilizadores (Admin)
 * Cadastro, bloqueio e gestão de utilizadores do sistema
 */

import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../../constants/theme";
import type { UserRole } from "../../contexts/auth-context";
import { useAuth } from "../../contexts/auth-context";
import { useLanguage } from "../../contexts/language-context";

// ── Selector de Função ────────────────────────────────────

const ROLES: UserRole[] = ["operador", "supervisor", "admin", "terminal", "fronteira"];

interface RoleSelectorProps {
  selected: UserRole;
  onSelect: (role: UserRole) => void;
  labels: Record<string, string>;
}

function RoleSelector({ selected, onSelect, labels }: RoleSelectorProps) {
  return (
    <View style={styles.roleRow}>
      {ROLES.map((role) => (
        <Pressable
          key={role}
          style={[styles.roleBtn, selected === role && styles.roleBtnActive]}
          onPress={() => onSelect(role)}
        >
          <Text
            style={[
              styles.roleBtnText,
              selected === role && styles.roleBtnTextActive,
            ]}
          >
            {labels[role] ?? role}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ── Card de Utilizador ────────────────────────────────────

interface UserCardProps {
  id: string;
  nome: string;
  username: string;
  email: string;
  role: UserRole;
  bloqueado: boolean;
  createdAt: string;
  isCurrentUser: boolean;
  onToggleBlock: (id: string) => void;
  roleLabels: Record<string, string>;
  blockLabel: string;
  unblockLabel: string;
  blockedBadge: string;
  activeBadge: string;
}

function UserCard({
  id,
  nome,
  username,
  email,
  role,
  bloqueado,
  createdAt,
  isCurrentUser,
  onToggleBlock,
  roleLabels,
  blockLabel,
  unblockLabel,
  blockedBadge,
  activeBadge,
}: UserCardProps) {
  const avatarLetters = nome
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const roleColor =
    role === "admin"
      ? Colors.danger
      : role === "supervisor"
      ? Colors.accent
      : role === "terminal"
      ? "#E65100"
      : role === "fronteira"
      ? "#2E7D32"
      : Colors.primary;

  return (
    <View style={[styles.userCard, bloqueado && styles.userCardBlocked]}>
      <View style={[styles.userAvatar, { backgroundColor: roleColor }]}>
        <Text style={styles.userAvatarText}>{avatarLetters}</Text>
      </View>

      <View style={styles.userInfo}>
        <View style={styles.userNameRow}>
          <Text style={styles.userName} numberOfLines={1}>
            {nome}
          </Text>
          {isCurrentUser && (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>TU</Text>
            </View>
          )}
        </View>
        <Text style={styles.userUsername}>@{username}</Text>
        <Text style={styles.userEmail} numberOfLines={1}>{email}</Text>

        <View style={styles.userMeta}>
          <View style={[styles.rolePill, { backgroundColor: roleColor + "18" }]}>
            <Text style={[styles.rolePillText, { color: roleColor }]}>
              {roleLabels[role] ?? role}
            </Text>
          </View>
          <Text
            style={[
              styles.statusBadge,
              { color: bloqueado ? Colors.danger : Colors.success },
            ]}
          >
            {bloqueado ? blockedBadge : activeBadge}
          </Text>
        </View>
      </View>

      {/* Botão bloquear/desbloquear — não aplicável ao admin próprio */}
      {!isCurrentUser && (
        <Pressable
          style={({ pressed }) => [
            styles.blockBtn,
            bloqueado ? styles.unblockBtn : styles.blockBtnStyle,
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => onToggleBlock(id)}
        >
          <Text
            style={[
              styles.blockBtnText,
              bloqueado ? styles.unblockBtnText : styles.blockBtnTextStyle,
            ]}
          >
            {bloqueado ? unblockLabel : blockLabel}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ── Tela ─────────────────────────────────────────────────

export default function UsuariosScreen() {
  const insets = useSafeAreaInsets();
  const { user, users, loadUsers, addUser, toggleBlockUser } = useAuth();
  const { t } = useLanguage();

  // Carregar lista de utilizadores ao montar
  useEffect(() => { loadUsers(); }, []);

  // Formulário de novo utilizador
  const [showForm, setShowForm] = useState(false);
  const [formNome, setFormNome] = useState("");
  const [formUsername, setFormUsername] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formSenha, setFormSenha] = useState("");
  const [formRole, setFormRole] = useState<UserRole>("operador");

  function resetForm() {
    setFormNome("");
    setFormUsername("");
    setFormEmail("");
    setFormSenha("");
    setFormRole("operador");
    setShowForm(false);
  }

  function handleSaveUser() {
    const nome = formNome.trim();
    const username = formUsername.trim();
    const email = formEmail.trim();
    const senha = formSenha.trim();

    if (!nome || !username || !email || !senha) {
      Alert.alert("Campos obrigatórios", "Preencha todos os campos para continuar.");
      return;
    }
    if (senha.length < 6) {
      Alert.alert("Senha fraca", "A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      Alert.alert("Utilizador já existe", `O username "@${username}" já está em uso.`);
      return;
    }

    addUser({
      nome,
      username,
      email,
      role: formRole,
      avatar: nome
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase(),
      bloqueado: false,
      password: senha,
    })
      .then(() => {
        Alert.alert("✓", t.admin.userCreated);
        resetForm();
      })
      .catch((err: Error) => {
        Alert.alert("Erro", err.message ?? "Erro ao criar utilizador.");
      });
  }

  function handleToggleBlock(userId: string) {
    const target = users.find((u) => u.id === userId);
    if (!target) return;

    const action = target.bloqueado
      ? t.admin.unblockUser
      : t.admin.blockUser;

    Alert.alert(
      action,
      `${action} "${target.nome}"?`,
      [
        { text: t.common.cancel, style: "cancel" },
        {
          text: action,
          style: target.bloqueado ? "default" : "destructive",
          onPress: () => toggleBlockUser(userId),
        },
      ]
    );
  }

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
          <Text style={styles.headerTitle}>{t.admin.usuariosTitle}</Text>
          <Text style={styles.headerSub}>
            {t.admin.usuariosSubtitle(users.length)}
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
        {/* Botão adicionar */}
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={() => setShowForm((v) => !v)}
        >
          <Text style={styles.addBtnText}>
            {showForm ? "✕ Cancelar" : t.admin.addUser}
          </Text>
        </Pressable>

        {/* Formulário de novo utilizador */}
        {showForm && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>{t.admin.novoUsuarioTitle}</Text>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{t.admin.fieldNome}</Text>
              <TextInput
                style={styles.input}
                value={formNome}
                onChangeText={setFormNome}
                placeholder="ex: João Silva"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{t.admin.fieldUsername}</Text>
              <TextInput
                style={styles.input}
                value={formUsername}
                onChangeText={setFormUsername}
                placeholder="ex: joao.silva"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{t.admin.fieldEmail}</Text>
              <TextInput
                style={styles.input}
                value={formEmail}
                onChangeText={setFormEmail}
                placeholder="ex: joao@dpkt.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{t.admin.fieldSenha}</Text>
              <TextInput
                style={styles.input}
                value={formSenha}
                onChangeText={setFormSenha}
                placeholder="Mín. 6 caracteres"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
              />
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{t.admin.fieldRole}</Text>
              <RoleSelector
                selected={formRole}
                onSelect={setFormRole}
                labels={t.admin.roleLabels}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleSaveUser}
            >
              <Text style={styles.saveBtnText}>{t.admin.saveUser}</Text>
            </Pressable>
          </View>
        )}

        {/* Lista de utilizadores */}
        <View style={styles.userList}>
          {users.map((u) => (
            <UserCard
              key={u.id}
              {...u}
              isCurrentUser={u.id === user?.id}
              onToggleBlock={handleToggleBlock}
              roleLabels={t.admin.roleLabels}
              blockLabel={t.admin.blockUser}
              unblockLabel={t.admin.unblockUser}
              blockedBadge={t.admin.blockedBadge}
              activeBadge={t.admin.activeBadge}
            />
          ))}
        </View>
      </ScrollView>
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

  // ── Add Button ─────────────────────────────
  addBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: "center",
  },
  addBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },

  // ── Form card ──────────────────────────────
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  formTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  fieldWrap: { gap: Spacing.xs },
  fieldLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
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

  // ── Role selector ──────────────────────────
  roleRow: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
  },
  roleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  roleBtnTextActive: {
    color: Colors.textInverse,
  },

  // ── Save Button ───────────────────────────
  saveBtn: {
    backgroundColor: Colors.success,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  saveBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },

  // ── User List ─────────────────────────────
  userList: { gap: Spacing.sm },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  userCardBlocked: {
    opacity: 0.65,
    borderColor: Colors.danger + "40",
    backgroundColor: Colors.dangerLight,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  userAvatarText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },
  userInfo: { flex: 1, gap: 2 },
  userNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  userName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    flex: 1,
  },
  userUsername: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  userEmail: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  userMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  rolePill: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  rolePillText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  statusBadge: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  youBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  youBadgeText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },

  // ── Block button ──────────────────────────
  blockBtn: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    borderWidth: 1,
    minWidth: 76,
    alignItems: "center",
    flexShrink: 0,
  },
  blockBtnStyle: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerLight,
  },
  unblockBtn: {
    borderColor: Colors.success,
    backgroundColor: Colors.successLight,
  },
  blockBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  blockBtnTextStyle: {
    color: Colors.danger,
  },
  unblockBtnText: {
    color: Colors.success,
  },
});
