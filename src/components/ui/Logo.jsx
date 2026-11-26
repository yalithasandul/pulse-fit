/* One-line signature mark: a single stroke that draws a heartbeat pulse. */
export default function Logo() {
  return (
    <span className="logo__wrap">
      <svg className="logo__mark" viewBox="0 0 48 24" aria-hidden="true">
        <path d="M2 14h9l3-8 5 15 4-11 3 4h20" pathLength="1" />
      </svg>
      <span className="logo__text">Pulse<b>Fit</b></span>
    </span>
  );
}
