import './AvailabilityStatus.css';

/**
 * Reusable Phase 6 AvailabilityStatus component.
 * Renders a minimal 6px glowing orange dot and uppercase Space Grotesk status
 * integrated near the top-left AG/ branding area without altering Navbar.
 */
export function AvailabilityStatus({
  label = 'OPEN TO OPPORTUNITIES',
  className = '',
}) {
  return (
    <div
      className={`hero-availability ${className}`.trim()}
      role="status"
      aria-label={label}
    >
      <span className="hero-availability__dot" aria-hidden="true" />
      <span className="hero-availability__text">{label}</span>
    </div>
  );
}

export default AvailabilityStatus;
