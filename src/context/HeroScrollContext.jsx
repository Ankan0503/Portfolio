import { createContext, useContext } from 'react';

const HeroScrollContext = createContext(null);

export function HeroScrollProvider({ value, children }) {
  return (
    <HeroScrollContext.Provider value={value}>
      {children}
    </HeroScrollContext.Provider>
  );
}

export function useHeroScroll() {
  return useContext(HeroScrollContext);
}
