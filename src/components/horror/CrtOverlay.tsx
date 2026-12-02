/**
 * Persistent CRT treatment: vignette, scanlines, a slow roll band, grain, flicker.
 * CSS only (Low-quality safe). Purely decorative and never intercepts input.
 * Animated layers are disabled by the reduce-motion / reduce-flashing settings in styles/index.css.
 */
export function CrtOverlay() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
      <div className="crt-vignette absolute inset-0" />
      <div className="crt-scanlines absolute inset-0" />
      <div className="crt-roll absolute inset-x-0" />
      <div className="crt-grain absolute inset-0" />
      <div className="crt-flicker absolute inset-0" />
    </div>
  )
}
