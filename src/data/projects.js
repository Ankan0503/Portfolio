/**
 * Work / Projects archive configuration.
 * Sourced directly from pinned repositories on https://github.com/Ankan0503
 * (excluding the contributed django fork per request).
 */
export const PROJECTS = [
  {
    id: 'labzero',
    number: '01',
    title: 'LabZero',
    frameLabel: 'VIRTUAL LAB / 3D SIM',
    exposureTag: '35MM · THREE.JS',
    dotColor: '#38BDF8',
    description:
      'Interactive 2D & 3D virtual lab platform simulating real-world Physics, Chemistry, Math, and Biology experiments in the browser.',
    technologies: ['React', 'TypeScript', 'Three.js', 'Django REST'],
    previewType: 'labzero',
    overview:
      'An interactive online platform helping students and teachers explore practical lab experiments without physical lab equipment. Combines 2D and 3D browser simulations, curriculum-aware filtering, and a Django REST backend backed by PostgreSQL, AWS Lambda, and Supabase Storage.',
    highlights: [
      'Interactive 2D and 3D simulations for Physics, Chemistry, Mathematics, and Biology',
      'Curriculum-aware class filtering and Google OAuth2 access for students and educators',
      'Django REST API powered by PostgreSQL, AWS Lambda, and Supabase Storage',
    ],
    liveUrl: 'https://labzero.onrender.com',
    screenshot: '/assets/projects/labzero.avif',
    embeddable: true,
    repoUrl: 'https://github.com/Ankan0503/LabZero-Online-Lab-Visualization',
  },
  {
    id: 'aether',
    number: '02',
    title: 'Aether',
    frameLabel: 'IOT MESH / HOME SAFETY',
    exposureTag: '35MM · ESP32',
    dotColor: '#F59E0B',
    description:
      'ESP32 mesh for home energy metering and gas/fire safety with offline peer-to-peer relay tripping and anomaly detection.',
    technologies: ['ESP32', 'ESP-NOW', 'Django', 'React', 'scikit-learn'],
    previewType: 'aether',
    overview:
      'An ESP32 mesh network that meters mains power, monitors rooms for gas and fire hazards, and cuts power when danger strikes. Even with the internet down, room sub-nodes broadcast a direct ESP-NOW TRIP_RELAY packet to the gateway to open the circuit while cloud analytics run over MQTT and Django.',
    highlights: [
      'Zero-cloud safety path: room nodes trip the mains relay peer-to-peer over ESP-NOW offline',
      'Single Wi-Fi gateway bridging room nodes to HiveMQ Cloud MQTT and Django 6 history',
      'React dashboard with IsolationForest phantom-current detection and pandas insights',
    ],
    liveUrl: 'https://aethersafety.onrender.com',
    screenshot: '/assets/projects/aether.avif',
    embeddable: true,
    repoUrl: 'https://github.com/Ankan0503/Smart-Energy-Saver-and-Home-Safety',
  },
  {
    id: 'orca',
    number: '03',
    title: 'ORCA',
    frameLabel: 'MARITIME / SIH 2026',
    exposureTag: '35MM · MULTI-AGENT',
    dotColor: '#0EA5E9',
    description:
      'Ocean Risk & Conditions Advisory console for small fishing boats in the Bay of Bengal powered by ten specialized agents.',
    technologies: ['FastAPI', 'React', 'Leaflet', 'Capacitor', 'ESP32'],
    previewType: 'orca',
    overview:
      'Built for Smart India Hackathon 2026 (PS176) by Team Samudra Dristhi. Ten agents synthesize INCOIS, IMD, RSMC, Open-Meteo, and Copernicus data to answer sea-state, cyclone, fishing-zone, boundary geofencing, and safe passage routing questions—paired with an ESP32 stand-in for ISRO’s Nabhmitra satellite terminal.',
    highlights: [
      'Time-stepped wind, wave, cyclone watch, and calibrated multi-model agreement scoring',
      'INCOIS/Copernicus potential fishing zones with Bay of Bengal EEZ boundary geofencing',
      'Passage routing around hazards on Leaflet maps, shipped for Android via Capacitor',
    ],
    liveUrl: 'https://marine-orca.vercel.app',
    screenshot: '/assets/projects/orca.avif',
    embeddable: true,
    repoUrl: 'https://github.com/Ankan0503/ORCA',
  },
  {
    id: 'ragingoa',
    number: '04',
    title: 'RAG in GOA',
    frameLabel: 'VOICE AI / HINDI RAG',
    exposureTag: '35MM · QDRANT',
    dotColor: '#A855F7',
    description:
      'Voice-enabled Hindi RAG over a 3.43M-vector Qdrant index with realtime STT and hybrid dense + sparse BM25 retrieval.',
    technologies: ['Python', 'FastAPI', 'Qdrant', 'E5', 'React'],
    previewType: 'ragingoa',
    overview:
      'Built for HH Goa 2026 (Task 2) by Team Byte Me over the ai4bharat/MSMARCO-XI Hindi corpus (953k passages, 3.43M vectors). Audio streams live into Sarvam AI realtime STT, hybrid dense E5 and sparse BM25 results merge with reciprocal rank fusion, and grounded answers stream back through four guardrail stages.',
    highlights: [
      'Realtime Hindi voice streaming via Sarvam STT with live transcript review',
      'Hybrid dense E5 + sparse BM25 retrieval merged via Reciprocal Rank Fusion in Qdrant',
      'Token-by-token streaming responses verified through four guardrail stages',
    ],
    liveUrl: null,
    screenshot: '/assets/aistudio/image_843e128b.avif',
    embeddable: false,
    repoUrl: 'https://github.com/Ankan0503/RagInGoa',
  },
  {
    id: 'mindbloom',
    number: '05',
    title: 'MindBloom',
    frameLabel: 'WELLNESS / SEHAT SAARTHI',
    exposureTag: '35MM · POSTGIS',
    dotColor: '#FB7185',
    description:
      'Personal health ecosystem harmonizing mental resilience and physical vitality through sentiment analysis and self-reflection.',
    technologies: ['JavaScript', 'PostgreSQL', 'PostGIS', 'Sentiment AI'],
    previewType: 'mindbloom',
    overview:
      'MindBloom – SehatSaarthi ("Health Charioteer") pairs emotional tracking and guided self-reflection with a physical vitality companion. Designed to destigmatize mental wellness with private journaling, mood trend visualization, and PostGIS-backed care discovery.',
    highlights: [
      'Unified MindBloom mental resilience tools with the SehatSaarthi physical companion',
      'Sentiment-aware reflections with visual mood trend tracking to spot triggers early',
      'PostgreSQL and PostGIS persistence powering personalized emotional wellness workflows',
    ],
    liveUrl: 'https://mindbloom-0nly.onrender.com',
    screenshot: '/assets/projects/mindbloom.avif',
    embeddable: false,
    repoUrl: 'https://github.com/Ankan0503/MindBloom-SehatSaarthi',
  },
];
