import './HeroNameTypography.css';

function EditorialWord({ text, variant }) {
  return (
    <div className={`hero-name__word hero-name__word--${variant}`}>
      {/* Subtle 4–6px extrusion (#29202E) & restrained violet depth shadow */}
      <span className="hero-name__extrusion" aria-hidden="true">
        {text}
      </span>

      {/* Clean, bright warm ivory front surface (#F5F1E8 -> #DCD2C5) */}
      <span className="hero-name__face" aria-hidden="true">
        {text}
      </span>
    </div>
  );
}

/**
 * Reusable HeroNameTypography component.
 * Renders "ANKAN" (upper-left, layered behind character) and "GIRI" (lower-right,
 * layered in the foreground across the character's T-shirt) as oversized, straight,
 * horizontal editorial typography.
 */
export function HeroNameTypography({
  firstName = 'ANKAN',
  lastName = 'GIRI',
  part = 'both',
  className = '',
}) {
  const showFirst = part === 'both' || part === 'first';
  const showLast = part === 'both' || part === 'last';
  const layerClass = part === 'last' ? 'hero-name--foreground' : '';

  return (
    <section
      className={`hero-name ${layerClass} ${className}`.trim()}
      aria-label={showFirst ? `${firstName} ${lastName}` : undefined}
      aria-hidden={!showFirst ? true : undefined}
    >
      {showFirst && (
        <h1 className="hero-name__sr-only">
          {firstName} {lastName}
        </h1>
      )}

      {showFirst && (
        <div className="hero-name__slot hero-name__slot--first">
          <EditorialWord text={firstName} variant="first" />
        </div>
      )}

      {showLast && (
        <div className="hero-name__slot hero-name__slot--last">
          <EditorialWord text={lastName} variant="last" />
        </div>
      )}
    </section>
  );
}

export default HeroNameTypography;
