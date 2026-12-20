import { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, useWindowDimensions } from "react-native";

/**
 * Quanto empurrar o conteudo para cima do teclado.
 *
 * Licao do budget: com `softwareKeyboardLayoutMode: "resize"` a janela
 * das telas ja encolhe ate o topo do teclado, entao o empurrao vira 0.
 * Nos modais/bottom sheets a janela nao encolhe, e ai o empurrao e a
 * distancia do topo do teclado (screenY) ate a base da janela,
 * descontando o quanto ela ja encolheu sozinha.
 */
export function useKeyboardOffset(): number {
  const { height, width } = useWindowDimensions();
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  const baseline = useRef({ width, height });

  if (baseline.current.width !== width || height > baseline.current.height) {
    baseline.current = { width, height };
  }

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, (event) => {
      setKeyboardTop(event.endCoordinates.screenY);
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardTop(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardTop === null) return 0;
  const visibleKeyboard = Math.max(0, baseline.current.height - keyboardTop);
  const windowShrink = Math.max(0, baseline.current.height - height);
  return Math.max(0, visibleKeyboard - windowShrink);
}
