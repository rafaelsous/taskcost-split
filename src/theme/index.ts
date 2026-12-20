// Style guide do Figma (Divisao de despesas) com os valores exatos do layout.
export const theme = {
  colors: {
    greenBase: "#30A65D",
    greenLight: "#71D697",
    gray100: "#FAFAFA",
    gray200: "#E1E1E6",
    gray300: "#92929A",
    gray400: "#585860",
    gray500: "#2A2A2D",
    gray600: "#1C1C22",
    gray700: "#121216",
    gray800: "#0B0B0E",
    successLight: "#41D0D8",
    successLow: "#0A2324",
    dangerLight: "#E77482",
    dangerLow: "#360F14",
    alertLight: "#DEB55E",
    alertLow: "#281F0B",
    overlay: "rgba(0,0,0,0.6)",
    /**
     * Desvio de contraste (documentado no README): o layout usa gray-400
     * (#585860) em textos e icones pequenos sobre gray-700/800, o que da
     * 2,4-2,8:1 -- abaixo do minimo de leitura. Nesses casos usamos o
     * proximo tom da propria escala, gray-300 (#92929A, 5,5-6,4:1), sem
     * mudar a identidade. Onde gray-400 e so decoracao/borda, ele fica.
     */
    textMuted: "#92929A",
  },
  fonts: {
    heading: "Sora_700Bold",
    headingSemiBold: "Sora_600SemiBold",
    headingRegular: "Sora_400Regular",
    text: "Inter_400Regular",
    textMedium: "Inter_500Medium",
    textSemiBold: "Inter_600SemiBold",
    textBold: "Inter_700Bold",
  },
  // Raios do layout: input/badge 8, card 10, secao/sheet 20, botao pilula.
  radius: { sm: 8, card: 10, section: 20, pill: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
} as const;
