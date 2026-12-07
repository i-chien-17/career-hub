/** Temporary content for pages not yet implemented (P1 only). */
export default function PlaceholderPanel({ phase, children }) {
  return (
    <div className="placeholder-panel">
      <p>{children}</p>
      <p>Planned for {phase}.</p>
    </div>
  )
}
