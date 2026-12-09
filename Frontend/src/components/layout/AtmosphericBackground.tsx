/**
 * Atmospheric diagonal mesh gradient, subtle film grain, and corner frame marks.
 */
export function AtmosphericBackground() {
  return (
    <div className="atmospheric-background" aria-hidden="true">
      <div className="aurora aurora-a" />
      <div className="aurora aurora-b" />
      <div className="film-grain" />

      <div className="frame-mark frame-mark-tl">+</div>
      <div className="frame-mark frame-mark-tr">+</div>
      <div className="frame-mark frame-mark-bl">+</div>
      <div className="frame-mark frame-mark-br">+</div>
    </div>
  );
}
