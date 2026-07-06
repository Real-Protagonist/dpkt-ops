/**
 * DPKT-TRANSITARIO — PaisSelector
 * Combobox reutilizável para selecção de país.
 * Abre um Modal com a lista de países disponíveis.
 */

import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  StyleSheet,
  TextInput,
  SafeAreaView,
} from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";

// ── Lista de países ───────────────────────────────────────────
export interface Pais {
  nome: string;
  flag: string;
}

export const PAISES: Pais[] = [
  { flag: "🇦🇴", nome: "Angola" },
  { flag: "🇧🇷", nome: "Brasil" },
  { flag: "🇵🇹", nome: "Portugal" },
  { flag: "🇧🇪", nome: "Bélgica" },
  { flag: "🇫🇷", nome: "França" },
  { flag: "🇮🇳", nome: "Índia" },
  { flag: "🇨🇩", nome: "Congo RDC" },
  { flag: "🇨🇬", nome: "Congo Brazaville" },
  { flag: "🇿🇦", nome: "África do Sul" },
  { flag: "🇳🇦", nome: "Namíbia" },
  { flag: "🇨🇳", nome: "China" },
];

// ── Props ─────────────────────────────────────────────────────
interface PaisSelectorProps {
  label?: string;
  value: string;
  onChange: (pais: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  /** Estilo compacto — sem label acima, para uso dentro de rowTwo */
  compact?: boolean;
}

// ── Componente ────────────────────────────────────────────────
export function PaisSelector({
  label,
  value,
  onChange,
  placeholder = "Seleccionar país...",
  required,
  error,
  compact = false,
}: PaisSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = PAISES.find(
    (p) => p.nome.toLowerCase() === value.toLowerCase()
  );

  const filtered = search.trim()
    ? PAISES.filter((p) =>
        p.nome.toLowerCase().includes(search.trim().toLowerCase())
      )
    : PAISES;

  function handleSelect(pais: Pais) {
    onChange(pais.nome);
    setOpen(false);
    setSearch("");
  }

  function handleClose() {
    setOpen(false);
    setSearch("");
  }

  return (
    <View style={compact ? undefined : ps.wrap}>
      {/* Label */}
      {!!label && !compact && (
        <Text style={ps.label}>
          {label}
          {required && <Text style={ps.star}> *</Text>}
        </Text>
      )}
      {!!label && compact && (
        <Text style={ps.label}>
          {label}
          {required && <Text style={ps.star}> *</Text>}
        </Text>
      )}

      {/* Trigger */}
      <Pressable
        style={({ pressed }) => [
          ps.trigger,
          !!error && ps.triggerError,
          pressed && ps.triggerPressed,
        ]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label ?? "Seleccionar país"}
      >
        {selected ? (
          <View style={ps.triggerRow}>
            <Text style={ps.flag}>{selected.flag}</Text>
            <Text style={ps.triggerValue}>{selected.nome}</Text>
          </View>
        ) : (
          <Text style={ps.triggerPlaceholder}>{placeholder}</Text>
        )}
        <Text style={ps.chevron}>▾</Text>
      </Pressable>

      {/* Error */}
      {!!error && <Text style={ps.error}>{error}</Text>}

      {/* Modal de selecção */}
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={ps.modal}>
          {/* Cabeçalho do modal */}
          <View style={ps.modalHeader}>
            <Text style={ps.modalTitle}>🌍 Seleccionar País</Text>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [ps.closeBtn, pressed && { opacity: 0.6 }]}
              hitSlop={12}
            >
              <Text style={ps.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Barra de pesquisa */}
          <View style={ps.searchBar}>
            <Text style={ps.searchIcon}>🔍</Text>
            <TextInput
              style={ps.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Pesquisar país..."
              placeholderTextColor={Colors.textMuted}
              autoFocus
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
          </View>

          {/* Lista de países */}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.nome}
            contentContainerStyle={ps.listContent}
            ItemSeparatorComponent={() => <View style={ps.separator} />}
            renderItem={({ item }) => {
              const isSelected =
                item.nome.toLowerCase() === value.toLowerCase();
              return (
                <Pressable
                  style={({ pressed }) => [
                    ps.item,
                    isSelected && ps.itemSelected,
                    pressed && ps.itemPressed,
                  ]}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={ps.itemFlag}>{item.flag}</Text>
                  <Text
                    style={[
                      ps.itemName,
                      isSelected && ps.itemNameSelected,
                    ]}
                  >
                    {item.nome}
                  </Text>
                  {isSelected && (
                    <Text style={ps.checkmark}>✓</Text>
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={ps.empty}>Nenhum país encontrado.</Text>
            }
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── Estilos ───────────────────────────────────────────────────
const ps = StyleSheet.create({
  wrap: {
    gap: 5,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  star: {
    color: Colors.danger,
    fontWeight: FontWeight.bold,
  },

  // ── Trigger ───────────────────────────────────
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    minHeight: 46,
  },
  triggerError: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerLight,
  },
  triggerPressed: {
    opacity: 0.75,
  },
  triggerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  flag: {
    fontSize: 20,
  },
  triggerValue: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
    flex: 1,
  },
  triggerPlaceholder: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    flex: 1,
  },
  chevron: {
    fontSize: 14,
    color: Colors.textMuted,
    marginLeft: Spacing.xs,
  },
  error: {
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },

  // ── Modal ────────────────────────────────────
  modal: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primary,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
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

  // ── Search bar ───────────────────────────────
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    margin: Spacing.md,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 46,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  searchIcon: { fontSize: 16 },
  searchInput: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    height: "100%",
  },

  // ── Lista ────────────────────────────────────
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: Spacing.xs,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
  },
  itemSelected: {
    backgroundColor: Colors.primaryMuted,
  },
  itemPressed: {
    backgroundColor: Colors.surfaceAlt,
  },
  itemFlag: {
    fontSize: 26,
    width: 36,
    textAlign: "center",
  },
  itemName: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  itemNameSelected: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  checkmark: {
    fontSize: FontSize.lg,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  empty: {
    textAlign: "center",
    color: Colors.textMuted,
    fontSize: FontSize.md,
    paddingVertical: Spacing.xl,
  },
});
