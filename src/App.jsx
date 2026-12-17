/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import {
  AudioPlayer,
  AvailabilityStatus,
  Character,
  EnergyRing,
  HeroBackground,
  HeroIntro,
  HeroNameTypography,
  Navbar,
  ScrollIndicator,
  SocialLinks,
} from './components';

export default function App() {
  const [activeSection, setActiveSection] = useState('HOME');
  const [navSyncKey, setNavSyncKey] = useState(0);

  const navigateToSection = useCallback((section, syncNavbar) => {
    setActiveSection(section);
    if (syncNavbar) {
      setNavSyncKey((prev) => prev + 1);
    }

    const hashId = section.toLowerCase();
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${hashId}`);
      const targetEl = document.getElementById(hashId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  return (
    <HeroBackground>
      <Navbar
        key={navSyncKey}
        initialActive={activeSection}
        onNavigate={(item) => navigateToSection(item, false)}
      />
      <AvailabilityStatus />
      <AudioPlayer />
      <EnergyRing layer="back" />
      <HeroNameTypography part="first" />
      <Character />
      <HeroNameTypography part="last" />
      <EnergyRing layer="front" />
      <HeroIntro onNavigate={(item) => navigateToSection(item, true)}>
        <SocialLinks />
      </HeroIntro>
      <ScrollIndicator />
    </HeroBackground>
  );
}
