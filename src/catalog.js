import { rng } from './random.js';

// Demo music generated on the device. Each collection is a recipe for synth.js.
// No licensed catalogue: titles describe the generated pieces.
const RECIPES = [
  { id: 'morning', title: 'Morning paper', mood: 'Calm', blurb: 'Soft keys over a slow major drone.',
    bpm: 68, root: 60, scale: 'majorPent', voice: 'keys', drums: false,
    tracks: ['First light', 'Kettle on', 'Window seat', 'Folded news', 'Long breath'] },
  { id: 'rain', title: 'Rain on tin', mood: 'Focus', blurb: 'Muted plucks and a steady hush.',
    bpm: 84, root: 57, scale: 'minorPent', voice: 'pluck', drums: 'brush',
    tracks: ['Gutter song', 'Grey hours', 'Puddle map', 'Wet pavement', 'Last drops'] },
  { id: 'tram', title: 'Late tram', mood: 'Night', blurb: 'Low bass, warm pads, empty streets.',
    bpm: 76, root: 50, scale: 'dorian', voice: 'pad', drums: 'soft',
    tracks: ['Line 9', 'Fogged glass', 'Night shift', 'Terminus', 'Walk home'] },
  { id: 'garden', title: 'Garden hours', mood: 'Warm', blurb: 'Bright bells, a bit of swing.',
    bpm: 92, root: 64, scale: 'lydian', voice: 'bell', drums: false,
    tracks: ['Seed tray', 'Bees at noon', 'Tomato vines', 'Hose water', 'Dusk weeding'] },
  { id: 'pulse', title: 'Slow pulse', mood: 'Move', blurb: 'A patient beat for walking.',
    bpm: 104, root: 52, scale: 'minorPent', voice: 'pluck', drums: 'beat',
    tracks: ['Left foot', 'Crosswalk', 'Uphill', 'Second wind', 'Cool down'] },
  { id: 'dust', title: 'Dust and light', mood: 'Calm', blurb: 'Pads that drift and settle.',
    bpm: 60, root: 55, scale: 'major', voice: 'pad', drums: false,
    tracks: ['Attic', 'Sunbeam', 'Old film', 'Still air', 'Settling'] },
];

export const ARTIST = 'Musikin generator';
export const MOODS = [...new Set(RECIPES.map((r) => r.mood))];

export const collections = RECIPES.map((r) => ({
  ...r,
  kind: 'collection',
  trackIds: r.tracks.map((_, i) => `g:${r.id}:${i}`),
}));

const byId = new Map();
for (const c of collections) {
  c.tracks.forEach((title, i) => {
    const id = `g:${c.id}:${i}`;
    const rand = rng(id);
    byId.set(id, {
      id, title, artist: ARTIST, source: 'gen', collectionId: c.id,
      duration: 40 + Math.floor(rand() * 5) * 6, // 40 to 64 s, short so rendering stays fast
      recipe: c, variant: i,
    });
  });
}

export const genTrack = (id) => byId.get(id) || null;
export const allGenTracks = () => [...byId.values()];
export const getCollection = (id) => collections.find((c) => c.id === id) || null;

// One featured collection per day, stable for the whole day.
export function featuredCollection(date = new Date()) {
  const day = Math.floor(date.getTime() / 86400000);
  return collections[day % collections.length];
}
