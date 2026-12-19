/**
 * Photorealistic Physically-Pivoting Overhead Darkroom Pendant Lamp.
 * Anchored at the ceiling center (50%, 0%) and rotated in lockstep with
 * DarkroomLightingCanvas via CSS custom properties (--lamp-css-deg, --lamp-i,
 * --lamp-cord-len, --lamp-shade-w, --chain-rel-deg).
 *
 * Every physical element moves together as one real ceiling-hung fixture:
 * braided cord, turned antique brass socket, spun matte-black enamel shade,
 * illuminated hammered-copper reflector, glowing glass Edison filament bulb,
 * and the interactive brass pull-chain hanging from the socket collar.
 */
export function OverheadPendantLamp({ lampMode = 'tungsten', chainPulled = false, onPullChain }) {
  const isSafelight = lampMode === 'safelight';

  return (
    <div className="darkroom-pendant-rig" aria-hidden="false">
      {/* Subtle cast shadow of the cord & metal hood moving behind it on the plaster wall */}
      <div className="darkroom-pendant-shadow" aria-hidden="true" />

      {/* Braided cloth power cord extending straight down from the ceiling pivot */}
      <div className="darkroom-pendant-cord" aria-hidden="true" />

      {/* Spun-metal industrial cone shade, turned brass socket & live glowing Edison bulb */}
      <div className="darkroom-pendant-head" aria-hidden="true">
        <svg
          className="darkroom-pendant-svg"
          viewBox="0 0 220 124"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            {/* Fine brushed-enamel & oxidized metal micro-grain for photographic realism */}
            <filter id="pendantEnamelGrain" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.85"
                numOctaves="3"
                seed="7"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.85  0 0 0 0 0.82  0 0 0 0 0.78  0 0 0 0.09 0"
                in="noise"
                result="tintedNoise"
              />
              <feComposite in="tintedNoise" in2="SourceAlpha" operator="in" result="clippedNoise" />
              <feBlend in="SourceGraphic" in2="clippedNoise" mode="overlay" />
            </filter>

            {/* Soft bloom filter for the hot incandescent filament coil */}
            <filter id="filamentGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Turned antique brass/bronze socket metallic gradient */}
            <linearGradient id="brassSocketGrad" x1="94" y1="18" x2="126" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1b140d" />
              <stop offset="22%" stopColor="#5e4326" />
              <stop offset="44%" stopColor="#b58952" />
              <stop offset="56%" stopColor="#7b5832" />
              <stop offset="82%" stopColor="#312214" />
              <stop offset="100%" stopColor="#120d08" />
            </linearGradient>

            {/* Spun matte dark-steel industrial cone shade exterior */}
            <linearGradient id="shadeOuterGrad" x1="16" y1="64" x2="204" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#101010" />
              <stop offset="18%" stopColor="#262523" />
              <stop offset="36%" stopColor="#46433e" />
              <stop offset="46%" stopColor="#59544c" />
              <stop offset="60%" stopColor="#2a2826" />
              <stop offset="82%" stopColor="#141312" />
              <stop offset="100%" stopColor="#090808" />
            </linearGradient>

            {/* Subtle top-to-bottom ambient bounce light on the curved metal hood */}
            <linearGradient id="shadeRimBounce" x1="110" y1="34" x2="110" y2="94" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(255, 224, 184, 0.08)" />
              <stop offset="72%" stopColor="rgba(0, 0, 0, 0.16)" />
              <stop offset="93%" stopColor="rgba(255, 178, 92, 0.24)" />
              <stop offset="100%" stopColor="rgba(255, 156, 68, 0.45)" />
            </linearGradient>

            {/* Dark base metal inside the shade (visible when filament dips low) */}
            <radialGradient id="shadeInnerDark" cx="110" cy="91" r="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3d1e0b" />
              <stop offset="55%" stopColor="#1d0f08" />
              <stop offset="100%" stopColor="#0b0705" />
            </radialGradient>

            {/* Illuminated warm copper-gold underside reflector (scales with --lamp-i) */}
            <radialGradient id="shadeInnerTungsten" cx="110" cy="92" r="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff3cb" />
              <stop offset="22%" stopColor="#ffb654" />
              <stop offset="52%" stopColor="#d46b1e" />
              <stop offset="82%" stopColor="#7a320b" />
              <stop offset="100%" stopColor="#2c1106" />
            </radialGradient>

            {/* Illuminated ruby safelight underside reflector */}
            <radialGradient id="shadeInnerSafelight" cx="110" cy="92" r="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffb48a" />
              <stop offset="24%" stopColor="#ff4a20" />
              <stop offset="56%" stopColor="#ad190c" />
              <stop offset="85%" stopColor="#4f0805" />
              <stop offset="100%" stopColor="#1f0302" />
            </radialGradient>

            {/* Edison glass bulb radial luminosity */}
            <radialGradient id="bulbGlassTungsten" cx="110" cy="96" r="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="32%" stopColor="#ffebb8" />
              <stop offset="68%" stopColor="#ff9d3b" />
              <stop offset="100%" stopColor="#c45112" stopOpacity="0.92" />
            </radialGradient>

            <radialGradient id="bulbGlassSafelight" cx="110" cy="96" r="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffe1cc" />
              <stop offset="34%" stopColor="#ff6838" />
              <stop offset="72%" stopColor="#d12210" />
              <stop offset="100%" stopColor="#7a0d06" stopOpacity="0.94" />
            </radialGradient>

            {/* Unlit dark smoked glass bulb silhouette underneath */}
            <radialGradient id="bulbGlassOff" cx="107" cy="95" r="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4f3524" />
              <stop offset="65%" stopColor="#261912" />
              <stop offset="100%" stopColor="#120c09" />
            </radialGradient>

            {/* Clip path for the elliptical open underside of the cone */}
            <clipPath id="shadeMouthClip">
              <ellipse cx="110" cy="92" rx="96.5" ry="12.5" />
            </clipPath>
          </defs>

          {/* 1. Strain-relief brass cord grip at top of fixture */}
          <rect x="106.5" y="0" width="7" height="7" rx="1.5" fill="url(#brassSocketGrad)" />
          <path d="M103 6.5h14l1.5 5.5h-17l1.5-5.5Z" fill="url(#brassSocketGrad)" />

          {/* 2. Stepped antique brass lamp holder socket + knurled collar */}
          <path
            d="M99.5 12h21l2.5 11.5c0.4 1.6-0.5 3-2 3.2H99c-1.5-0.2-2.4-1.6-2-3.2L99.5 12Z"
            fill="url(#brassSocketGrad)"
          />
          <rect x="96" y="25.5" width="28" height="4.2" rx="1.6" fill="url(#brassSocketGrad)" />
          {/* Tiny brass chain-exit eyelet on the right side of the socket */}
          <circle cx="125" cy="27.5" r="2.2" fill="#9a7240" stroke="#24180d" strokeWidth="0.7" />

          {/* 3. Matte-black collar neck joining socket to cone hood */}
          <path d="M93.5 29.5h33l4.5 6.5h-42l4.5-6.5Z" fill="#181716" />
          <path d="M95 30.5h30" stroke="rgba(255, 224, 186, 0.22)" strokeWidth="0.9" />

          {/* 4. Spun dark-steel industrial cone shade exterior */}
          <g filter="url(#pendantEnamelGrain)">
            <path
              d="M89 36 C78 52, 42 74, 12.5 91.5 L207.5 91.5 C178 74, 142 52, 131 36 Z"
              fill="url(#shadeOuterGrad)"
            />
            <path
              d="M89 36 C78 52, 42 74, 12.5 91.5 L207.5 91.5 C178 74, 142 52, 131 36 Z"
              fill="url(#shadeRimBounce)"
            />
          </g>

          {/* Subtle curved specular highlight running down the left steel slope */}
          <path
            d="M94 38 C84 53, 56 72, 34 86.5"
            stroke="rgba(255, 240, 222, 0.14)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* 5. Open underside of the cone shade — darkened base + live illuminated copper reflector */}
          <ellipse cx="110" cy="92" rx="97.5" ry="13.2" fill="#110e0c" />
          <ellipse cx="110" cy="92" rx="96" ry="12.2" fill="url(#shadeInnerDark)" />
          <ellipse
            cx="110"
            cy="92"
            rx="96"
            ry="12.2"
            fill={isSafelight ? 'url(#shadeInnerSafelight)' : 'url(#shadeInnerTungsten)'}
            className="darkroom-pendant__inner-glow"
          />

          {/* Subtle concentric spun-metal grooves inside the copper reflector */}
          <g clipPath="url(#shadeMouthClip)" opacity="0.24">
            <ellipse cx="110" cy="89" rx="74" ry="8.5" stroke="#220c04" strokeWidth="0.9" />
            <ellipse cx="110" cy="87" rx="48" ry="5.5" stroke="#220c04" strokeWidth="0.9" />
          </g>

          {/* Thin metallic rolled bottom lip catching warm rim light */}
          <path
            d="M13.5 92.2 A 96.5 12.5 0 0 0 206.5 92.2"
            stroke={isSafelight ? 'rgba(255, 118, 72, 0.55)' : 'rgba(255, 198, 126, 0.52)'}
            strokeWidth="1.2"
            fill="none"
            className="darkroom-pendant__rim-lip"
          />

          {/* 6. Physical Glass Edison Bulb hanging right inside the cone mouth */}
          <g className="darkroom-pendant__bulb-group">
            {/* Dark glass silhouette (visible during deep voltage dips) */}
            <path
              d="M101 86 C97.5 91, 96.5 99.5, 100.5 106 C103.5 110.8, 116.5 110.8, 119.5 106 C123.5 99.5, 122.5 91, 119 86 Z"
              fill="url(#bulbGlassOff)"
            />
            {/* Live luminous glass body reacting directly to --lamp-i */}
            <path
              d="M101 86 C97.5 91, 96.5 99.5, 100.5 106 C103.5 110.8, 116.5 110.8, 119.5 106 C123.5 99.5, 122.5 91, 119 86 Z"
              fill={isSafelight ? 'url(#bulbGlassSafelight)' : 'url(#bulbGlassTungsten)'}
              className="darkroom-pendant__bulb-glow"
            />
            {/* Glowing tungsten hairpin filament inside the bulb */}
            <path
              d="M106.5 89 L106.5 97.5 C106.5 101.5, 108.5 103, 110 103 C111.5 103, 113.5 101.5, 113.5 97.5 L113.5 89"
              stroke={isSafelight ? '#ffd2b3' : '#ffffff'}
              strokeWidth="1.5"
              strokeLinecap="round"
              filter="url(#filamentGlow)"
              className="darkroom-pendant__filament"
            />
            {/* Crisp specular glass highlight along the left bulb curve */}
            <path
              d="M101.8 93 C100.4 96.8, 100.8 101.2, 103.2 104.2"
              stroke="rgba(255, 255, 255, 0.62)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Live additive halo centered on the swinging glass bulb itself */}
        <div className="darkroom-pendant__bulb-flare" aria-hidden="true" />
      </div>

      {/* 7. Interactive Brass Pull-Chain physically attached to the swinging lamp socket */}
      <button
        type="button"
        className={`darkroom-pullchain ${chainPulled ? 'is-pulled' : ''}`.trim()}
        onClick={onPullChain}
        aria-label={
          isSafelight
            ? 'Pull overhead lamp chain to switch back to warm tungsten lamp'
            : 'Pull overhead lamp chain to switch to ruby darkroom safelight'
        }
        title="Pull chain to toggle darkroom safelight"
      >
        <span className="darkroom-pullchain__cord" aria-hidden="true" />
        <span className="darkroom-pullchain__bell" aria-hidden="true" />
        <span className="darkroom-pullchain__hint" aria-hidden="true">
          Pull chain
        </span>
      </button>
    </div>
  );
}

export default OverheadPendantLamp;
