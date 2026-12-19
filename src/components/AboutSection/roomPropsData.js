/**
 * Interactive physical props anchored to exact normalized (u, v) coordinates
 * inside darkroom_director_props_1797695799327.jpg (natural aspect 1408 x 768).
 */
export const ROOM_NATURAL_WIDTH = 1408;
export const ROOM_NATURAL_HEIGHT = 768;

export const ROOM_PROPS = [
  {
    id: 'clapperboard',
    index: '01',
    propName: 'Clapperboard',
    chapterTitle: 'The Director',
    u: 0.438,
    v: 0.592,
    sound: 'clap',
  },
  {
    id: 'filmstrips',
    index: '02',
    propName: '35mm Negatives',
    chapterTitle: 'The Journey',
    u: 0.768,
    v: 0.515,
    sound: 'rustle',
  },
];

export const DIRECTOR_SLATE_DATA = {
  production: 'AG STUDIO',
  director: 'ANKAN GIRI',
  scene: '01',
  take: '04',
  roll: 'CS UNDERGRAD',
};

export const JOURNEY_FRAMES = [
  {
    code: '01A',
    era: 'Spark',
    title: 'Raw Curiosity',
    caption:
      'Started by tearing ideas apart to see how every layer works — from low-level code and microcontrollers to interfaces that feel physical.',
  },
  {
    code: '02A',
    era: 'Hardware',
    title: 'Aether Mesh',
    caption:
      'Engineered an ESP32 & ESP-NOW home energy metering and gas/fire safety mesh that cuts mains relays peer-to-peer even without internet.',
  },
  {
    code: '03A',
    era: '3D & AI',
    title: 'LabZero & RagInGoa',
    caption:
      'Built browser-native 3D virtual lab simulations in Three.js alongside multilingual Hindi/English vector retrieval systems powered by Qdrant and FastAPI.',
  },
  {
    code: '04A',
    era: 'SIH 2026',
    title: 'Project ORCA',
    caption:
      'Architected a 10-agent maritime intelligence platform with Team Samudra Dristhi — synthesizing ocean, cyclone, and geofencing data with an ESP32 satellite stand-in.',
  },
];
