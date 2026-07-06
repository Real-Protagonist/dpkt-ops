/**
 * DPKT-TRANSITARIO — AgenciaComboBox
 * Campo de texto com lista de sugestões de linhas/agências.
 * Permite digitação livre + selecção de sugestão.
 */

import { useRef, useState } from "react";
import {
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Spacing } from "../constants/theme";

// ─────────────────────────────────────────────
// Lista de linhas / agências que operam em
// Angola · Moçambique · Congo RDC · Portugal
// ─────────────────────────────────────────────

export const LINHAS_MARITIMAS = [
  "MSC — Mediterranean Shipping Company",
  "Maersk Line",
  "CMA CGM",
  "Hapag-Lloyd",
  "COSCO Shipping",
  "Evergreen Line",
  "ONE — Ocean Network Express",
  "Yang Ming",
  "HMM — Hyundai Merchant Marine",
  "PIL — Pacific International Lines",
  "Safmarine",
  "Grimaldi Lines",
  "Messina Line",
  "Stolt-Nielsen",
  "Wallenius Wilhelmsen",
];

export const LINHAS_AEREAS = [
  "TAAG Angola Airlines Cargo",
  "Ethiopian Airlines Cargo",
  "Kenya Airways Cargo",
  "South African Airways Cargo",
  "Lufthansa Cargo",
  "Air France Cargo",
  "Emirates SkyCargo",
  "Qatar Airways Cargo",
  "Turkish Cargo",
  "Brussels Airlines Cargo",
  "TAP Air Portugal Cargo",
];

export const TRANSITARIOS = [
  "Bolloré Logistics",
  "Geodis",
  "Kuehne+Nagel",
  "DB Schenker",
  "DHL Global Forwarding",
  "Panalpina (DSV)",
  "Agência Marítima de Angola (AMA)",
  "Transmec Group",
  "Naves Transitários",
  "ICTTS — International Container Transit",
];

export const TODAS_AGENCIAS = [
  ...LINHAS_MARITIMAS,
  ...LINHAS_AEREAS,
  ...TRANSITARIOS,
];

// ─────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────

interface AgenciaComboBoxProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function AgenciaComboBox({
  label,
  value,
  onChange,
  placeholder = "ex: MSC, Maersk, CMA CGM…",
}: AgenciaComboBoxProps) {
  const [open, setOpen] = useState(false);
  const [isOutro, setIsOutro] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const outroRef = useRef<TextInput>(null);

  const query = value.trim().toLowerCase();
  const suggestions =
    query.length === 0
      ? TODAS_AGENCIAS                         // mostra todas quando vazio
      : TODAS_AGENCIAS.filter((a) =>
          a.toLowerCase().includes(query)
        );

  const showDropdown = open && !isOutro;

  function handleSelect(item: string) {
    const shortName = item.includes(" — ") ? item.split(" — ")[0].trim() : item;
    onChange(shortName);
    setOpen(false);
    setIsOutro(false);
    inputRef.current?.blur();
  }

  function handleSelectOutro() {
    onChange("");
    setIsOutro(true);
    setOpen(false);
    inputRef.current?.blur();
    setTimeout(() => outroRef.current?.focus(), 120);
  }

  function handleResetOutro() {
    setIsOutro(false);
    onChange("");
    setOpen(false);
    setTimeout(() => inputRef.current?.focus(), 80);
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>

      {/* ── Input principal (oculto quando isOutro) ── */}
      {!isOutro && (
        <View style={[styles.inputRow, open && styles.inputRowFocused]}>
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={value}
            onChangeText={(v) => { onChange(v); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              setTimeout(() => setOpen(false), 180);
            }}
            placeholder={placeholder}
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="words"
            returnKeyType="done"
          />
          <Pressable
            onPress={() => {
              if (open) {
                setOpen(false);
                inputRef.current?.blur();
              } else {
                setOpen(true);
                inputRef.current?.focus();
              }
            }}
            hitSlop={8}
            style={styles.chevronBtn}
          >
            <Text style={[styles.chevron, open && styles.chevronUp]}>▾</Text>
          </Pressable>
        </View>
      )}

      {/* ── Indicador "Outro" + campo livre ── */}
      {isOutro && (
        <>
          <View style={[styles.inputRow, styles.inputRowOutro]}>
            <Text style={styles.outroTag}>✏️ Outro</Text>
            <Pressable onPress={handleResetOutro} hitSlop={10} style={styles.outroResetBtn}>
              <Text style={styles.outroResetText}>✕ Voltar à lista</Text>
            </Pressable>
          </View>
          <TextInput
            ref={outroRef}
            style={styles.outroInput}
            value={value}
            onChangeText={onChange}
            placeholder="Nome da linha / agência..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="words"
            returnKeyType="done"
          />
        </>
      )}

      {/* ── Dropdown inline ── */}
      {showDropdown && (
        <View style={styles.dropdown}>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="always"
            showsVerticalScrollIndicator={false}
            style={styles.dropdownScroll}
          >
            {suggestions.map((item) => {
              const [name, detail] = item.includes(" — ")
                ? item.split(" — ")
                : [item, undefined];
              return (
                <Pressable
                  key={item}
                  onPress={() => handleSelect(item)}
                  style={({ pressed }) => [
                    styles.suggestion,
                    pressed && styles.suggestionPressed,
                  ]}
                >
                  <Text style={styles.suggestionName}>{name}</Text>
                  {!!detail && (
                    <Text style={styles.suggestionDetail}>{detail}</Text>
                  )}
                </Pressable>
              );
            })}
            {/* Opção "Outro" sempre no fim */}
            <Pressable
              onPress={handleSelectOutro}
              style={({ pressed }) => [
                styles.suggestion,
                styles.suggestionOutro,
                pressed && styles.suggestionPressed,
              ]}
            >
              <Text style={styles.suggestionOutroText}>✏️ Outro — inserir manualmente</Text>
            </Pressable>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  wrap: { gap: 4 },

  label: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputRowFocused: {
    borderColor: Colors.primary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },

  input: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.OS === "ios" ? Spacing.sm + 2 : Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },

  chevronBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  chevron: {
    fontSize: 16,
    color: Colors.textMuted,
  },
  chevronUp: {
    transform: [{ rotate: "180deg" }],
    color: Colors.primary,
  },

  // Dropdown
  dropdown: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: Colors.primary,
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    backgroundColor: Colors.surface,
    overflow: "hidden",
  },
  dropdownScroll: {
    maxHeight: 220,
  },

  suggestion: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    gap: 2,
  },
  suggestionPressed: {
    backgroundColor: Colors.primaryMuted,
  },
  suggestionName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  suggestionDetail: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  suggestionOutro: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 2,
  },
  suggestionOutroText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
    fontStyle: "italic",
  },

  // ── Estado "Outro" ──────────────────────
  inputRowOutro: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryMuted,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  outroTag: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  outroResetBtn: {
    paddingLeft: Spacing.sm,
  },
  outroResetText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  outroInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.OS === "ios" ? Spacing.sm + 2 : Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginTop: 4,
  },
});
