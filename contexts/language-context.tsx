/**
 * DPKT-TRANSITARIO — Contexto de Idioma
 *
 * Detecção automática em 2 etapas:
 *  1. Locale do dispositivo (imediato, offline-friendly)
 *  2. Geolocalização por IP (assíncrona, 3 s de timeout)
 *     → ipapi.co (gratuito, sem API key)
 *
 * O utilizador pode sempre sobrepor manualmente via toggle na tela de login.
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { Language, Translations, TRANSLATIONS } from "../constants/translations";

// ─────────────────────────────────────────────────────────────────────────────
// Singleton de persistência em memória
// Sobrevive a navegações (o JS engine não reinicia entre ecrãs).
// Repõe no reinício completo da app — para persistência entre sessões
// seria necessário AsyncStorage (não incluído neste projecto).
// ─────────────────────────────────────────────────────────────────────────────
let _persistedLanguage: Language | null = null;

// ─────────────────────────────────────────────────────────────────────────────
// Helpers de detecção
// ─────────────────────────────────────────────────────────────────────────────

/** Lê o locale do sistema via Intl (disponível em Hermes/JSC). */
function getDeviceLanguage(): Language {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? "";
    if (locale.toLowerCase().startsWith("fr")) return "fr";
  } catch {
    // Intl não disponível — continua com predefinição
  }
  return "pt"; // predefinição: Português (Angola)
}

/**
 * Tenta determinar o país via ipapi.co e devolve o idioma correspondente.
 * Devolve `null` se offline ou se o país não for Angola nem Congo RDC.
 */
async function detectLanguageFromIP(
  abortSignal: AbortSignal
): Promise<Language | null> {
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: abortSignal });
    if (!res.ok) return null;
    const data: { country_code?: string } = await res.json();
    if (data.country_code === "CD") return "fr"; // Congo RDC → Francês
    if (data.country_code === "AO") return "pt"; // Angola → Português
    return null;
  } catch {
    return null; // timeout ou sem rede
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────────────────────────────────────

interface LanguageContextValue {
  /** Idioma activo: "pt" ou "fr" */
  language: Language;
  /** Altera manualmente o idioma (sobrepõe a detecção automática) */
  setLanguage: (lang: Language) => void;
  /** Objecto de traduções para o idioma activo */
  t: Translations;
  /** True enquanto a detecção por IP ainda não terminou */
  isDetecting: boolean;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

// ─────────────────────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────────────────────

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Inicializa com o idioma persistido (se já foi escolhido nesta sessão)
  // ou com o locale do dispositivo (primeira execução)
  const [language, setLanguageState] = useState<Language>(
    () => _persistedLanguage ?? getDeviceLanguage()
  );
  const [isDetecting, setIsDetecting] = useState(true);

  // Ref para saber se o utilizador escolheu manualmente (evita sobrepor após escolha)
  const userOverrideRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000); // 3 s

    detectLanguageFromIP(controller.signal).then((detected) => {
      clearTimeout(timeout);
      // Só aplica a detecção por IP se o utilizador não escolheu manualmente
      if (detected !== null && !userOverrideRef.current) {
        _persistedLanguage = detected;  // persiste o resultado da detecção
        setLanguageState(detected);
      }
      setIsDetecting(false);
    });

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    _persistedLanguage = lang;       // persiste para toda a sessão da app
    userOverrideRef.current = true;  // impede que a detecção por IP sobrescreva
    setLanguageState(lang);
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        isDetecting,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage() must be called inside <LanguageProvider>");
  }
  return ctx;
}
