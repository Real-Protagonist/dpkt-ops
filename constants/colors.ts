/**
 * DPKT-TRANSITARIO — Paleta de Cores
 * Design system do app de controlo de logística
 */

export const Colors = {
  // Cores principais da marca DPKT
  primary: "#003087",       // Azul corporativo escuro
  primaryLight: "#0052CC",  // Azul médio
  primaryMuted: "#E6F0FF",  // Azul muito claro (fundo)

  secondary: "#0A2463",     // Azul marinho
  accent: "#FF6B00",        // Laranja (destaques / alertas)
  accentLight: "#FFF0E6",   // Laranja claro

  // Status de processos
  success: "#1B8A4A",       // Verde — Concluído / Entregue
  successLight: "#E6F7ED",
  warning: "#B86800",       // Âmbar — Aguardando
  warningLight: "#FFF8E6",
  danger: "#C0392B",        // Vermelho — Urgente / Problema
  dangerLight: "#FEECEC",
  info: "#1565C0",          // Azul info — Em Trânsito
  infoLight: "#E3F0FF",

  // Neutros
  background: "#F4F6FB",
  surface: "#FFFFFF",
  surfaceAlt: "#F0F3F9",
  border: "#DDE3F0",
  borderLight: "#EEF1F8",

  // Texto
  textPrimary: "#0D1B3E",
  textSecondary: "#4A5576",
  textMuted: "#8A92AD",
  textInverse: "#FFFFFF",

  // Ícones / Ornamentos
  iconDefault: "#6B7A9E",
  iconActive: "#003087",
  divider: "#E4E8F5",

  // Modos específicos (transporte)
  maritime: "#0066CC",   // Marítimo
  aerial: "#5856D6",     // Aéreo
  road: "#2E7D32",       // Rodoviário
} as const;

export type ColorKey = keyof typeof Colors;
