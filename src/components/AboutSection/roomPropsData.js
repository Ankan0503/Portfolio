/**
 * Interactive physical stations inside the wide-angle Director's Room
 * (darkroom_director_props_1797695799327.jpg, natural aspect 1408 x 768).
 */
export const ROOM_NATURAL_WIDTH = 1408;
export const ROOM_NATURAL_HEIGHT = 768;

export const RESUME_PDF_URL = '/assets/aistudio/AnkanGiri-Resume1_92650b40.pdf';
export const RESUME_DOWNLOAD_NAME = 'Ankan_Giri_Resume.pdf';
export const RESUME_PAGE_IMAGES = [
  {
    src: '/assets/resume/page-1.avif',
    alt: 'Ankan Giri resume page 1 — summary, expertise, education, scholarship, and project highlights',
    label: 'Page 1',
  },
  {
    src: '/assets/resume/page-2.avif',
    alt: 'Ankan Giri resume page 2 — achievements, co-curricular activities, interests, and links',
    label: 'Page 2',
  },
];

export const ROOM_PROPS = [
  {
    id: 'chair',
    index: '01',
    propName: "Director's Chair",
    chapterTitle: 'Resume & Links',
    u: 0.352,
    v: 0.642,
    sound: 'rustle',
  },
  {
    id: 'clapperboard',
    index: '02',
    propName: 'Clapperboard',
    chapterTitle: 'The Director',
    u: 0.438,
    v: 0.592,
    sound: 'clap',
  },
  {
    id: 'desk',
    index: '03',
    propName: 'Wooden Workbench',
    chapterTitle: 'Inspect the Desk',
    u: 0.545,
    v: 0.652,
    sound: 'rustle',
  },
  {
    id: 'enlarger',
    index: '04',
    propName: 'Optical Enlarger',
    chapterTitle: 'The Craft',
    u: 0.679,
    v: 0.425,
    sound: 'shutter',
  },
  {
    id: 'filmstrips',
    index: '05',
    propName: '35mm Negatives',
    chapterTitle: 'The Journey',
    u: 0.768,
    v: 0.515,
    sound: 'rustle',
  },
];

/**
 * Overhead top-down Director's Desk photograph (desk_topdown_view_1797706239963.jpg)
 * and exact normalized (u, v) coordinates of the two physical objects placed on it.
 */
export const DESK_IMAGE_SRC = '/src/assets/images/desk_topdown_view_1797706239963.avif';
export const DESK_NATURAL_WIDTH = 1408;
export const DESK_NATURAL_HEIGHT = 768;

export const DESK_ITEMS = [
  {
    id: 'album',
    index: '01',
    propName: 'Leather Photo Album',
    chapterTitle: "Director's Album",
    u: 0.355,
    v: 0.515,
    sound: 'page',
  },
  {
    id: 'unexposed-reel',
    index: '02',
    propName: '35mm Film Spool',
    chapterTitle: 'Unexposed Reel',
    u: 0.695,
    v: 0.505,
    sound: 'metal',
  },
];

export const UNEXPOSED_REEL_IMAGE_SRC = '/src/assets/images/unexposed_reel_macro_1797706239128.avif';

export const DIRECTOR_SLATE_DATA = {
  production: 'AG STUDIO',
  director: 'ANKAN GIRI',
  scene: '01',
  take: '04',
  role: 'CS UNDERGRAD',
  name: 'Ankan Giri',
  education: 'Heritage Inst. of Technology, Kolkata (2024 – 2028)',
  focus: 'Full-Stack · AI · Embedded Systems',
  status: 'Open to Opportunities',
};

export const JOURNEY_FRAMES = [
  {
    code: '01A',
    era: 'School',
    title: 'Turtle & First Tags',
    caption:
      'Started in school with MS Logo — watching simple commands turn into geometry — and writing my first HTML pages just to see code come alive in a browser.',
  },
  {
    code: '02A',
    era: 'Logic',
    title: 'Under the Hood',
    caption:
      'Moved from static markup to real programming logic — picking up core languages, breaking problems down step by step, and getting hooked on how systems actually work.',
  },
  {
    code: '03A',
    era: 'College',
    title: 'Building for Real',
    caption:
      "Entered Heritage Inst. of Technology (CSE '28) — turning curiosity into full-stack apps, AI systems, and embedded hardware through hackathons and team sprints.",
  },
];

export const UNEXPOSED_REEL_DATA = {
  code: '04A',
  tag: 'UNEXPOSED',
  stock: '35MM · UNDEVELOPED',
  title: 'Reel Still Rolling',
  caption:
    'Still shooting — internships, deeper systems work, and the next chapters waiting to be exposed onto the roll.',
  note: 'Stored sealed inside the bench canister until the next frame is ready to develop.',
};

/**
 * Tactile scrapbook spreads mounted onto the blank cotton pages of the open
 * leather Photo Album (album_open_spread_1797706239869.jpg). Swap any `src`
 * below with your own real photos whenever you want to update the album.
 */
export const ALBUM_TITLE_PAGE = {
  stamp: 'ARCHIVE VOL. I · 2024 – 2028',
  title: 'Campus & Code:\nVol. I',
  subtitle: 'Late-night sprints, soldered prototypes, and the quiet roads between semesters.',
};

export const PHOTO_ALBUM_SPREADS = [
  {
    id: 'spread-01',
    label: 'Frames 01–02',
    left: {
      pageNum: '01',
      stamp: "AUG 2025 · SIH '25 INTERNALS",
      heading: 'HackHeritage',
      description: 'First hackathon in August 2025 — internal college rounds at Heritage for Smart India Hackathon.',
      photos: [
        {
          src: '/src/assets/images/album_hackathon_bench_1797705403282.avif',
          alt: 'Late-night hackathon desk with glowing laptop, brass trophy cup, breadboard wires, and coffee mug',
          tilt: -2.2,
          objectPosition: '46% 78%',
          zoom: 1.25,
          tapeVariant: 'diagonal-a',
        },
        {
          src: '/src/assets/images/album_midnight_desk_1797705404067.avif',
          alt: 'Late-night wooden desk with analog camera, steaming chai, headphones, and open sketchbook',
          tilt: 2.0,
          objectPosition: '50% 56%',
          zoom: 1.04,
          tapeVariant: 'top-center',
        },
        {
          isEmptySlot: true,
          tilt: -1.4,
          slotLabel: "HACKHERITAGE '25",
        },
      ],
    },
    right: {
      pageNum: '02',
      stamp: 'KOLKATA · 2026',
      heading: 'City After Dusk',
      description: 'Wet tram rails and amber lamps rolling past after evening rain.',
      photos: [
        {
          src: '/src/assets/images/album_kolkata_dusk_1797705401943.avif',
          alt: 'Vintage yellow taxi crossing wet tram tracks in Kolkata at golden dusk',
          tilt: 1.6,
          objectPosition: '50% 50%',
          zoom: 1.02,
          tapeVariant: 'top-center',
        },
        {
          isEmptySlot: true,
          tilt: -1.9,
          slotLabel: 'TRAM LINE 35MM',
        },
      ],
    },
  },
  {
    id: 'spread-02',
    label: 'Frames 03–04',
    left: {
      pageNum: '03',
      stamp: 'GOA COAST · 2025',
      heading: 'Blue Hour Cove',
      description: 'Volcanic rocks, a distant lighthouse, and a quiet reset between semesters.',
      photos: [
        {
          src: '/src/assets/images/album_coastal_horizon_1797705403851.avif',
          alt: 'Moody blue-hour coastline in Goa with dark volcanic rocks and a distant lit lighthouse',
          tilt: -1.8,
          objectPosition: '50% 54%',
          zoom: 1.04,
          tapeVariant: 'diagonal-b',
        },
        {
          isEmptySlot: true,
          tilt: 2.1,
          slotLabel: 'COASTLINE 02',
        },
        {
          isEmptySlot: true,
          tilt: -1.3,
          slotLabel: 'LIGHTHOUSE',
        },
      ],
    },
    right: {
      pageNum: '04',
      stamp: 'DARJEELING · 2025',
      heading: 'Above the Ridge',
      description: 'First light breaking over the misty foothills before the mountain road woke up.',
      photos: [
        {
          src: '/src/assets/images/album_himalayan_dawn_1797705404070.avif',
          alt: 'Misty winding mountain road in the Darjeeling foothills at sunrise',
          tilt: 1.7,
          objectPosition: '50% 50%',
          zoom: 1.02,
          tapeVariant: 'diagonal-a',
        },
        {
          isEmptySlot: true,
          tilt: -2.0,
          slotLabel: 'FOOTHILLS 02',
        },
      ],
    },
  },
  {
    id: 'spread-03',
    label: 'Frames 05–06',
    left: {
      pageNum: '05',
      stamp: 'OFF-SCREEN · 2026',
      heading: 'Quiet Hours',
      description: 'No deadlines — just warm chai, film grain, and loose hardware sketches.',
      photos: [
        {
          src: '/src/assets/images/album_midnight_desk_1797705404067.avif',
          alt: 'Late-night wooden desk with analog camera, steaming chai, headphones, and open sketchbook',
          tilt: -1.6,
          objectPosition: '50% 56%',
          zoom: 1.04,
          tapeVariant: 'top-center',
        },
        {
          src: '/src/assets/images/album_hackathon_bench_1797705403282.avif',
          alt: 'Hardware bench with microcontroller wiring and glowing monitor',
          tilt: 2.2,
          objectPosition: '50% 60%',
          zoom: 1.12,
          tapeVariant: 'diagonal-b',
        },
        {
          isEmptySlot: true,
          tilt: -1.2,
          slotLabel: 'WORKBENCH 03',
        },
      ],
    },
    right: {
      pageNum: '06',
      stamp: 'NEXT PRINT · OPEN',
      heading: 'Next Exposures',
      description: 'Archival corner mounts reserved for upcoming wins, travels, and shipped builds.',
      photos: [
        {
          isEmptySlot: true,
          tilt: -1.8,
          slotLabel: 'FRAME 06A',
        },
        {
          isEmptySlot: true,
          tilt: 1.9,
          slotLabel: 'FRAME 06B',
        },
      ],
    },
  },
];

export const ENLARGER_EASEL_IMAGE_SRC = '/src/assets/images/enlarger_easel_topdown_1797750662367.avif';

/**
 * Pure craft & discipline plates exposed directly onto the photographic fiber
 * paper inside the darkroom enlarger easel. Intentionally separate from the
 * Work reel and Journey strip — zero repeated project entries.
 */
export const ENLARGER_FILTERS = [
  {
    id: 'optics',
    plate: '01',
    label: '3D & Shaders',
    gelRgb: '56, 134, 174',
    safelight: 'rgba(56, 152, 198, 0.24)',
    heading: 'Spatial Graphics',
    note: 'Real-time geometry, lighting, and spring physics that hold 60fps in the browser.',
    tools: ['Three.js', 'WebGL', 'GLSL', 'Canvas 2D', 'Framer Motion'],
    mode: 'prism',
  },
  {
    id: 'embedded',
    plate: '02',
    label: 'Embedded',
    gelRgb: '186, 74, 38',
    safelight: 'rgba(218, 92, 46, 0.26)',
    heading: 'Physical Computing',
    note: 'Microcontrollers, peer-to-peer radios, sensor calibration, and fail-safe switching.',
    tools: ['ESP32', 'C / C++', 'ESP-NOW', 'MQTT', 'Arduino', 'Sensors'],
    mode: 'circuit',
  },
  {
    id: 'systems',
    plate: '03',
    label: 'AI & Backend',
    gelRgb: '108, 72, 172',
    safelight: 'rgba(136, 94, 212, 0.24)',
    heading: 'Retrieval & APIs',
    note: 'Dense vector indexing, voice pipelines, spatial queries, and resilient backend services.',
    tools: ['Python', 'FastAPI', 'Django', 'PostgreSQL', 'PostGIS', 'Qdrant'],
    mode: 'vectors',
  },
  {
    id: 'interfaces',
    plate: '04',
    label: 'Interfaces',
    gelRgb: '164, 108, 36',
    safelight: 'rgba(216, 148, 56, 0.24)',
    heading: 'Product Craft',
    note: 'Editorial typography, tactile motion, accessible controls, and crisp responsive layouts.',
    tools: ['React', 'TypeScript', 'Tailwind', 'Vite', 'Next.js', 'CSS'],
    mode: 'grid',
  },
];

