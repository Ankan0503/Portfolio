/**
 * Reusable Phase 1 HeroBackground component.
 * Renders the multi-layer dark-to-orange atmospheric backdrop,
 * the central circular orange halo disc, and four minimal corner brackets.
 * Foreground layers (character, energy ring, typography, navbar) are
 * mounted inside `children`.
 */
export function HeroBackground({ children, className = '' }) {
  return (
    <main className={`hero-bg ${className}`.trim()} aria-label="Hero atmospheric canvas">
      {/* Layer 1: Near-black upper-dominant base */}
      <div className="hero-bg__base" aria-hidden="true" />

      {/* Layer 2: Central and lower-middle warm brown transition */}
      <div className="hero-bg__warm-transition" aria-hidden="true" />

      {/* Layer 3: Bottom radial orange floor illumination */}
      <div className="hero-bg__bottom-glow" aria-hidden="true" />

      {/* Upper-corner darkness preservation */}
      <div className="hero-bg__upper-vignette" aria-hidden="true" />

      {/* Central circular orange halo disc */}
      <div className="hero-bg__halo" aria-hidden="true" />

      {/* Four minimal corner brackets */}
      <div className="hero-bg__corner hero-bg__corner--tl" aria-hidden="true" />
      <div className="hero-bg__corner hero-bg__corner--tr" aria-hidden="true" />
      <div className="hero-bg__corner hero-bg__corner--bl" aria-hidden="true" />
      <div className="hero-bg__corner hero-bg__corner--br" aria-hidden="true" />

      {children}
    </main>
  );
}

export default HeroBackground;
