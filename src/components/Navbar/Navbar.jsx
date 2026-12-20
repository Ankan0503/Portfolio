import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './Navbar.css';

const NAV_ITEMS = ['HOME', 'WORK', 'ABOUT', 'CONTACT'];

/**
 * Reusable Portfolio Navbar & Branding Component.
 * Floats cleanly above the hero canvas with the AG/ wordmark, extending
 * horizontal accent line, top-right uppercase navigation, orange neon-outline
 * active indicator, and smooth responsive mobile menu.
 */
export function Navbar({ initialActive = 'HOME', onNavigate }) {
  const [activeItem, setActiveItem] = useState(initialActive);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoSrc, setLogoSrc] = useState('/images/ag-logo.avif');

  useEffect(() => {
    setActiveItem(initialActive);
  }, [initialActive]);

  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const y = useTransform(progress, [0, 0.28], [0, -48]);
  const opacity = useTransform(progress, [0.02, 0.26], [1, 0]);

  const handleSelect = (item) => {
    setActiveItem(item);
    setMobileOpen(false);
    onNavigate?.(item);
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen]);

  return (
    <motion.header className="portfolio-header" style={{ y, opacity }}>
      {/* Left Branding Zone: AG/ + Horizontal Line */}
      <div className="portfolio-brand">
        <a
          href="#home"
          className="portfolio-brand__logo"
          aria-label="AG/ Portfolio Home"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('HOME');
          }}
        >
          <img
            src={logoSrc}
            alt="AG"
            className="portfolio-brand__logo-img"
            draggable={false}
            onError={() =>
              setLogoSrc((prev) => (prev === '/images/ag-logo.avif' ? '/images/ag-logo.webp' : prev))
            }
          />
        </a>
        <span className="portfolio-brand__line" aria-hidden="true" />
      </div>

      {/* Right Navigation Menu (Desktop & Tablet) */}
      <nav className="portfolio-nav" aria-label="Primary navigation">
        <ul className="portfolio-nav__list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeItem === item;
            return (
              <li key={item} className="portfolio-nav__item">
                <a
                  href={`#${item.toLowerCase()}`}
                  className={`portfolio-nav__link ${isActive ? 'portfolio-nav__link--active' : ''}`.trim()}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                >
                  {item}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mobile Hamburger Toggle */}
      <button
        type="button"
        className="portfolio-menu-toggle"
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileOpen}
        aria-controls="portfolio-mobile-nav"
        onClick={() => setMobileOpen((prev) => !prev)}
      >
        {mobileOpen ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
      </button>

      {/* Mobile Navigation Drawer */}
      <nav
        id="portfolio-mobile-nav"
        className={`portfolio-mobile-menu ${mobileOpen ? 'portfolio-mobile-menu--open' : ''}`.trim()}
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
      >
        <ul className="portfolio-mobile-menu__list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeItem === item;
            return (
              <li key={item} className="portfolio-mobile-menu__item">
                <a
                  href={`#${item.toLowerCase()}`}
                  tabIndex={mobileOpen ? 0 : -1}
                  className={`portfolio-mobile-menu__link ${isActive ? 'portfolio-mobile-menu__link--active' : ''}`.trim()}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                >
                  {item}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </motion.header>
  );
}

export default Navbar;
