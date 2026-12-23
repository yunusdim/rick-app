/**
 * Cuánto tapa el teclado, en píxeles CSS.
 *
 * El navegador achica la página solo (interactive-widget=resizes-content) y entonces esto da 0.
 * Si solo achica lo visible, como Safari, la diferencia es lo tapado.
 * No se usa navigator.virtualKeyboard: con overlaysContent el navegador deja de achicar, y dentro
 * de otras apps el aviso con la altura no llega.
 */
export function keyboardOverlap(v: { inner: number; height: number; top: number; scale: number }): number {
  if (v.scale > 1.05) return 0;
  const covered = Math.round(v.inner - v.height - v.top);
  return covered > 40 ? covered : 0;
}

/** Deja lo tapado en --kb. La página entera se acorta por esa variable. */
export function watchKeyboard(): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => undefined;
  let last = -1;
  const read = () => {
    const kb = keyboardOverlap({
      inner: window.innerHeight,
      height: vv.height,
      top: vv.offsetTop,
      scale: vv.scale,
    });
    if (kb || last > 0) window.scrollTo(0, 0);
    if (kb === last) return;
    last = kb;
    document.documentElement.style.setProperty("--kb", `${kb}px`);
  };
  read();
  vv.addEventListener("resize", read);
  vv.addEventListener("scroll", read);
  window.addEventListener("resize", read);
  return () => {
    vv.removeEventListener("resize", read);
    vv.removeEventListener("scroll", read);
    window.removeEventListener("resize", read);
  };
}

/** Alto máximo de la caja y renglones de base, según lo que queda a la vista. */
export function composerSize(visible: number): { rows: number; max: number } {
  const rows = visible < 420 ? 1 : 3;
  return { rows, max: Math.max(rows === 1 ? 44 : 88, Math.round(visible * 0.35)) };
}
