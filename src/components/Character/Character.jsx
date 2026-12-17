import './Character.css';

/**
 * Reusable Phase 2 Character component.
 * Renders the isolated transparent character PNG positioned centrally in front
 * of the Phase 1 orange circular halo without altering proportions or aspect ratio.
 */
export function Character({ className = '', alt = 'Developer portrait in frosted visor and graphic tee' }) {
  return (
    <img
      src="/images/character.png"
      alt={alt}
      className={`hero-character ${className}`.trim()}
      draggable={false}
    />
  );
}

export default Character;
