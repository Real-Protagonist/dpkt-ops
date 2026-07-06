import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Spacing } from "../constants/theme";
import { useLanguage } from "../contexts/language-context";
import type { StatusDocumento, StatusProcesso } from "../types/logistics";

type StatusVariant = StatusProcesso | StatusDocumento | "urgente";

interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
  size?: "sm" | "md";
}

const STATUS_STYLES: Record<StatusVariant, { bg: string; text: string; dot: string }> = {
  // Processo
  aguardando_embarque: { bg: Colors.primaryMuted, text: Colors.primaryLight, dot: Colors.primaryLight },
  em_transito:         { bg: Colors.infoLight, text: Colors.info, dot: Colors.info },
  aguardando_chegada:  { bg: Colors.warningLight, text: Colors.warning, dot: Colors.warning },
  em_desembaraco:      { bg: Colors.accentLight, text: Colors.accent, dot: Colors.accent },
  aguardando_entrega:  { bg: Colors.warningLight, text: Colors.warning, dot: Colors.warning },
  entregue:            { bg: Colors.successLight, text: Colors.success, dot: Colors.success },
  cancelado:           { bg: "#F5F5F5", text: "#777", dot: "#AAA" },
  problema:            { bg: Colors.dangerLight, text: Colors.danger, dot: Colors.danger },
  // Fases do novo fluxo Trânsito
  aguardando_legalizacao: { bg: "#EEF2FF", text: "#4F46E5", dot: "#4F46E5" },
  aguardando_navio:       { bg: "#E3F0FF", text: Colors.maritime, dot: Colors.maritime },
  submissao_agt:          { bg: "#FFF3E0", text: "#E65100", dot: "#E65100" },
  concluido:              { bg: Colors.successLight, text: Colors.success, dot: Colors.success },
  // Fases legadas do fluxo Trânsito (Angola → RDC)
  legalizacao:         { bg: "#E8EBF7", text: Colors.secondary, dot: Colors.secondary },
  atracacao_navio:     { bg: "#E3F0FF", text: Colors.maritime, dot: Colors.maritime },
  descarga_navio:      { bg: Colors.primaryMuted, text: Colors.primaryLight, dot: Colors.primaryLight },
  // Documento
  pendente:    { bg: Colors.warningLight, text: Colors.warning, dot: Colors.warning },
  recebido:    { bg: Colors.infoLight, text: Colors.info, dot: Colors.info },
  em_analise:  { bg: Colors.accentLight, text: Colors.accent, dot: Colors.accent },
  aprovado:    { bg: Colors.successLight, text: Colors.success, dot: Colors.success },
  rejeitado:   { bg: Colors.dangerLight, text: Colors.danger, dot: Colors.danger },
  // Urgente
  urgente:     { bg: Colors.dangerLight, text: Colors.danger, dot: Colors.danger },
};

export function StatusBadge({ status, label, size = "md" }: StatusBadgeProps) {
  const { t } = useLanguage();
  const style = STATUS_STYLES[status] ?? STATUS_STYLES["cancelado"];
  const displayLabel =
    label ??
    (t.modal.statusLabels[status] ||
      t.docStatus[status as StatusDocumento] ||
      status);

  const isSmall = size === "sm";

  return (
    <View style={[
      styles.badge,
      { backgroundColor: style.bg },
      isSmall && styles.badgeSm,
    ]}>
      <View style={[styles.dot, { backgroundColor: style.dot }, isSmall && styles.dotSm]} />
      <Text style={[
        styles.text,
        { color: style.text },
        isSmall && styles.textSm,
      ]}>
        {displayLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    gap: 5,
    alignSelf: "flex-start",
  },
  badgeSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotSm: {
    width: 5,
    height: 5,
  },
  text: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  textSm: {
    fontSize: FontSize.xs,
  },
});
