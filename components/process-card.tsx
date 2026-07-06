import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/colors";
import { FontSize, FontWeight, Radius, Shadow, Spacing } from "../constants/theme";
import { useLanguage } from "../contexts/language-context";
import type { Processo } from "../types/logistics";
import { ModoIcon } from "./modo-icon";
import { StatusBadge } from "./status-badge";

interface ProcessCardProps {
  processo: Processo;
  clienteNome?: string;
  submittedByNome?: string;
  onPress?: () => void;
}

export function ProcessCard({ processo, clienteNome, submittedByNome, onPress }: ProcessCardProps) {
  const { t } = useLanguage();
  const isPendingApproval =
    processo.aprovacaoStatus === "pendente_aprovacao" ||
    processo.aprovacaoStatus === "rascunho";
  const isRejected = processo.aprovacaoStatus === "rejeitado";
  const isConcluido = processo.status === "concluido";

  const borderColor =
    isRejected ? Colors.danger :
    isPendingApproval ? Colors.accent :
    isConcluido ? Colors.success :
    processo.status === "problema" ? Colors.danger :
    processo.urgente ? Colors.accent :
    undefined;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        borderColor ? { borderLeftWidth: 4, borderLeftColor: borderColor } : undefined,
        pressed && styles.pressed,
      ]}
    >
      {/* Banner de aprovação pendente */}
      {isPendingApproval && (
        <View style={styles.aprovacaoBanner}>
          <Text style={styles.aprovacaoBannerText}>⏳ Aguardando Aprovação</Text>
          <View style={styles.aprovacaoMeta}>
            {!!processo.bl && (
              <Text style={styles.aprovacaoMetaText}>
                BL: {processo.bl}{processo.agencia ? " | " + processo.agencia : ""}
              </Text>
            )}
            {!processo.bl && !!processo.agencia && (
              <Text style={styles.aprovacaoMetaText}>🚢 {processo.agencia}</Text>
            )}
            {!!submittedByNome && (
              <Text style={styles.aprovacaoMetaText}>👤 {submittedByNome}</Text>
            )}
          </View>
        </View>
      )}
      {isRejected && (
        <View style={[styles.aprovacaoBanner, styles.rejeitadoBanner]}>
          <Text style={styles.aprovacaoBannerText}>❌ Rejeitado</Text>
        </View>
      )}
      {isConcluido && (
        <View style={[styles.aprovacaoBanner, styles.concluidoBanner]}>
          <Text style={[styles.aprovacaoBannerText, styles.concluidoBannerText]}>✅ Concluído</Text>
        </View>
      )}
      {/* Header row */}
      <View style={styles.header}>
        <ModoIcon modo={processo.modo} size={40} />
        <View style={styles.headerInfo}>
          <View style={styles.numRow}>
            <Text style={styles.numero}>{processo.numero}</Text>
            {processo.urgente && !isConcluido && (
              <View style={styles.urgenteBadge}>
                <Text style={styles.urgenteText}>{t.common.urgente}</Text>
              </View>
            )}
          </View>
          <Text style={styles.tipoCarga}>
            {t.common.tipoLabels[processo.tipo]} · {processo.carga.descricao}
          </Text>
        </View>
      </View>

      {/* Status */}
      <View style={styles.statusRow}>
        <StatusBadge status={processo.status} />
        {clienteNome && (
          <Text style={styles.cliente} numberOfLines={1}>
            {clienteNome}
          </Text>
        )}
      </View>

      {/* Route */}
      <View style={styles.routeRow}>
        <View style={styles.routePoint}>
          <Text style={styles.routeLabel}>{t.common.origem}</Text>
          <Text style={styles.routeValue} numberOfLines={1}>
            {processo.origem.porto ?? processo.origem.cidade ?? processo.origem.pais}
          </Text>
          <Text style={styles.routeCountry}>{processo.origem.pais}</Text>
        </View>

        <View style={styles.routeArrow}>
          <Text style={styles.arrowLine}>— — —→</Text>
        </View>

        <View style={[styles.routePoint, styles.routeRight]}>
          <Text style={[styles.routeLabel, { textAlign: "right" }]}>{t.common.destino}</Text>
          <Text style={[styles.routeValue, { textAlign: "right" }]} numberOfLines={1}>
            {processo.destino.porto ?? processo.destino.cidade ?? processo.destino.pais}
          </Text>
          <Text style={[styles.routeCountry, { textAlign: "right" }]}>
            {processo.destino.pais}
          </Text>
          {!!processo.fronteira && (
            <Text style={[styles.routeFronteira, { textAlign: "right" }]} numberOfLines={1}>
              🚧 {processo.fronteira}
            </Text>
          )}
        </View>
      </View>

      {/* Footer - ETA/ETD */}
      <View style={styles.footer}>
        {processo.etd && (
          <Text style={styles.dateText}>
            ETD: <Text style={styles.dateValue}>{formatDate(processo.etd)}</Text>
          </Text>
        )}
        {processo.eta && (
          <Text style={styles.dateText}>
            ETA: <Text style={styles.dateValue}>{formatDate(processo.eta)}</Text>
          </Text>
        )}
        {processo.armador && (
          <Text style={styles.armador}>{processo.armador}</Text>
        )}
      </View>
    </Pressable>
  );
}

function formatDate(iso: string): string {
  try {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  } catch {
    return iso;
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "flex-start",
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  numRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  numero: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  urgenteBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  urgenteText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
  },
  tipoCarga: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    justifyContent: "space-between",
  },
  cliente: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
    textAlign: "right",
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  routePoint: {
    flex: 1,
    gap: 1,
  },
  routeRight: {
    alignItems: "flex-end",
  },
  routeLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  routeValue: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  routeCountry: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  routeFronteira: {
    fontSize: 9,
    color: Colors.maritime ?? "#1565C0",
    fontWeight: FontWeight.medium,
    marginTop: 1,
  },
  routeArrow: {
    alignItems: "center",
    paddingHorizontal: 2,
  },
  arrowLine: {
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: -2,
  },
  footer: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "center",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.xs,
  },
  dateText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  dateValue: {
    color: Colors.textSecondary,
    fontWeight: FontWeight.semibold,
  },
  armador: {
    marginLeft: "auto",
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontStyle: "italic",
  },
  aprovacaoBanner: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    gap: 2,
  },
  aprovacaoMeta: {
    flexDirection: "row",
    gap: Spacing.sm,
    flexWrap: "wrap",
  },
  aprovacaoMetaText: {
    fontSize: 10,
    color: Colors.accent,
    fontWeight: FontWeight.medium,
  },
  rejeitadoBanner: {
    backgroundColor: Colors.dangerLight,
  },
  concluidoBanner: {
    backgroundColor: Colors.successLight,
  },
  concluidoBannerText: {
    color: Colors.success,
  },
  aprovacaoBannerText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
  },
});
