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
  {
    id: 'unexposed-reel',
    index: '03',
    propName: 'Unexposed Reel',
    chapterTitle: 'Reel Still Rolling',
    u: 0.598,
    v: 0.635,
    sound: 'rustle',
  },
];

export const DIRECTOR_SLATE_DATA = {
  production: 'AG STUDIO',
  director: 'ANKAN GIRI',
  scene: '01',
  take: '04',
  roll: 'CS UNDERGRAD',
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
  title: 'Reel Still Rolling',
  caption:
    'Still shooting—internships, deeper systems work, and the next chapters waiting to be exposed onto the roll.',
};
