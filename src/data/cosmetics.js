/* Everything the trainer can wear. Prices are in diamonds (earned by finishing workouts).
   price 0 = owned from the start. */

/* Hairstyles work for everyone. Each one gets a random variation (seed) so it never looks identical. */
export const hairStyles = [
  { id: 'hs-bald', hair: 'bald', name: 'Bald', price: 0 },
  { id: 'hs-buzz', hair: 'buzz', name: 'Buzz cut', price: 0 },
  { id: 'hs-crew', hair: 'crew', name: 'Crew cut', price: 0 },
  { id: 'hs-french', hair: 'frenchCrop', name: 'French crop', price: 0 },
  { id: 'hs-fade', hair: 'fade', name: 'Fade', price: 0 },
  { id: 'hs-slick', hair: 'slickBack', name: 'Slick back', price: 0 },
  { id: 'hs-twoblock', hair: 'twoBlock', name: 'Korean two-block', price: 0 },
  { id: 'hs-middle', hair: 'middlePart', name: 'Middle part', price: 0 },
  { id: 'hs-side', hair: 'sidePart', name: 'Side part', price: 0 },
  { id: 'hs-long', hair: 'longStraight', name: 'Long straight', price: 0 },
  { id: 'hs-pony', hair: 'ponytail', name: 'Ponytail', price: 0 },
  { id: 'hs-manbun', hair: 'manBun', name: 'Man bun', price: 0 },
  { id: 'hs-comma', hair: 'comma', name: 'Comma hair', price: 100 },
  { id: 'hs-wolf', hair: 'wolfCut', name: 'Wolf cut', price: 150 },
  { id: 'hs-shoulder', hair: 'shoulder', name: 'Shoulder length', price: 120 },
  { id: 'hs-curly', hair: 'curlyTop', name: 'Curly top', price: 150 },
  { id: 'hs-afro', hair: 'afro', name: 'Afro', price: 200 },
  { id: 'hs-messy', hair: 'messy', name: 'Messy', price: 120 },
  { id: 'hs-spiky', hair: 'spiky', name: 'Spiky', price: 150 },
  { id: 'hs-mohawk', hair: 'mohawk', name: 'Mohawk', price: 180 },
  { id: 'hs-cornrows', hair: 'cornrows', name: 'Cornrows', price: 220 },
];

export const hairColors = [
  { id: 'hc-black', color: '#141110', name: 'Black', price: 0 },
  { id: 'hc-brown', color: '#3b2518', name: 'Dark brown', price: 0 },
  { id: 'hc-chestnut', color: '#6a3b22', name: 'Chestnut', price: 0 },
  { id: 'hc-blonde', color: '#c9a35f', name: 'Blonde', price: 0 },
  { id: 'hc-auburn', color: '#8e3b1f', name: 'Auburn', price: 0 },
  { id: 'hc-grey', color: '#9aa0a8', name: 'Silver grey', price: 0 },
  { id: 'hc-platinum', color: '#e8e2d2', name: 'Platinum', price: 120 },
  { id: 'hc-blue', color: '#2f6bff', name: 'Electric blue', price: 150 },
  { id: 'hc-pink', color: '#ff5fa8', name: 'Neon pink', price: 150 },
  { id: 'hc-green', color: '#45d483', name: 'Mint green', price: 150 },
];

export const helmets = [
  { id: 'helm-classic', helmet: 'classic', name: 'Classic visor', price: 0 },
  { id: 'helm-racer', helmet: 'racer', name: 'Racer stripe', price: 150 },
  { id: 'helm-glow', helmet: 'glow', name: 'Glow visor', price: 250 },
  { id: 'helm-chrome', helmet: 'chrome', name: 'Chrome', price: 300 },
];

/* slot: only one item per slot can be worn at once */
export const accessories = [
  { id: 'acc-antenna', slot: 'head', name: "Antenna", price: 60, rarity: 'common', emoji: '📡', color: '#ff2e88' },
  { id: 'acc-catears', slot: 'head', name: "Cat ears", price: 120, rarity: 'rare', emoji: '🐱', color: '#2a2f3a' },
  { id: 'acc-bunny', slot: 'head', name: "Bunny ears", price: 120, rarity: 'rare', emoji: '🐰', color: '#f4f1ec' },
  { id: 'acc-horns', slot: 'head', name: "Horns", price: 200, rarity: 'epic', emoji: '😈', color: '#d63a3a' },
  { id: 'acc-halo', slot: 'head', name: "Halo", price: 260, rarity: 'epic', emoji: '😇', color: '#ffd23f', glow: true },
  { id: 'acc-crown', slot: 'head', name: "Crown", price: 400, rarity: 'legendary', emoji: '👑', color: '#d4a640', metal: true },
  { id: 'acc-fin', slot: 'head', name: "Racing fin", price: 90, rarity: 'common', emoji: '🦈', color: '#22c7ff' },
  { id: 'acc-propeller', slot: 'head', name: "Propeller", price: 150, rarity: 'rare', emoji: '🚁', color: '#ff5a36' },
  { id: 'acc-goggles', slot: 'face', name: "Goggles", price: 110, rarity: 'rare', emoji: '🥽', color: '#ff9f1c' },
  { id: 'acc-shades', slot: 'face', name: "Shades", price: 80, rarity: 'common', emoji: '🕶️', color: '#15181e' },
  { id: 'acc-mask', slot: 'face', name: "Face mask", price: 60, rarity: 'common', emoji: '😷', color: '#22c7ff' },
  { id: 'acc-bandana', slot: 'face', name: "Headband", price: 50, rarity: 'common', emoji: '🎽', color: '#ff2e88' },
  { id: 'acc-chain', slot: 'neck', name: "Chain", price: 160, rarity: 'rare', emoji: '📿', color: '#d4a640', metal: true },
  { id: 'acc-phones', slot: 'neck', name: "Headphones", price: 240, rarity: 'epic', emoji: '🎧', color: '#9be22d' },
  { id: 'acc-scarf', slot: 'neck', name: "Scarf", price: 90, rarity: 'common', emoji: '🧣', color: '#d63a3a' },
  { id: 'acc-medal', slot: 'neck', name: "Gold medal", price: 300, rarity: 'epic', emoji: '🏅', color: '#d4a640', metal: true },
  { id: 'acc-bowtie', slot: 'neck', name: "Bow tie", price: 70, rarity: 'common', emoji: '🎀', color: '#b18cff' },
  { id: 'acc-backpack', slot: 'back', name: "Backpack", price: 120, rarity: 'rare', emoji: '🎒', color: '#ff5a36' },
  { id: 'acc-wings', slot: 'back', name: "Wings", price: 450, rarity: 'legendary', emoji: '🪽', color: '#f4f1ec' },
  { id: 'acc-cape', slot: 'back', name: "Hero cape", price: 280, rarity: 'epic', emoji: '🦸', color: '#d63a3a' },
  { id: 'acc-jetpack', slot: 'back', name: "Jetpack", price: 380, rarity: 'legendary', emoji: '🚀', color: '#c9d1db', metal: true },
  { id: 'acc-sword', slot: 'back', name: "Katana", price: 320, rarity: 'epic', emoji: '⚔️', color: '#15181e' },
  { id: 'acc-belt', slot: 'waist', name: "Black belt", price: 100, rarity: 'rare', emoji: '🥋', color: '#15181e' },
  { id: 'acc-fanny', slot: 'waist', name: "Bum bag", price: 70, rarity: 'common', emoji: '👝', color: '#9be22d' },
  { id: 'acc-tail', slot: 'waist', name: "Fox tail", price: 180, rarity: 'rare', emoji: '🦊', color: '#ff7a1a' },
  { id: 'acc-wristbands', slot: 'wrist', name: "Wristbands", price: 50, rarity: 'common', emoji: '🎗️', color: '#9be22d' },
  { id: 'acc-watch', slot: 'wrist', name: "Smartwatch", price: 180, rarity: 'rare', emoji: '⌚', color: '#22c7ff' },
  { id: 'acc-bracelet', slot: 'wrist', name: "Gold bangles", price: 220, rarity: 'epic', emoji: '💫', color: '#d4a640', metal: true },
  { id: 'acc-spikes', slot: 'wrist', name: "Spike cuffs", price: 140, rarity: 'rare', emoji: '🦔', color: '#c9d1db', metal: true },
  { id: 'acc-glowband', slot: 'wrist', name: "Glow band", price: 160, rarity: 'rare', emoji: '💡', color: '#22c7ff', glow: true },
];
/* Colours any accessory can be painted (Roblox style). */
export const ACC_COLORS = ['#f4f1ec', '#15181e', '#c9d1db', '#d4a640', '#d63a3a', '#ff5a36', '#ff9f1c', '#ffd23f', '#9be22d', '#1fae6a', '#22c7ff', '#2f6bff', '#b18cff', '#ff2e88', '#7a4a2a', '#5b6573'];
export const accColor = (look, item) => look.accColors?.[item.id] || item.color;

/* Neon stripe colours, chosen per helmet (free). */
export const helmetNeon = {
  colors: ['#22c7ff', '#9be22d', '#ff2e88', '#ff5a36', '#b18cff', '#ffd23f', '#ffffff'],
  defaults: { classic: '#22c7ff', racer: '#ff2e88', glow: '#9be22d', chrome: '#b18cff' },
};

export const slots = { head: 'Head', face: 'Face', neck: 'Neck', back: 'Back', waist: 'Waist', wrist: 'Wrists' };
export const allItems = [...hairStyles, ...hairColors, ...helmets, ...accessories];
export const itemById = Object.fromEntries(allItems.map((i) => [i.id, i]));
/* TESTING: set to false to bring back prices. While true, every item is unlocked. */
export const TEST_ALL_FREE = false;
export const freeItems = allItems.filter((i) => TEST_ALL_FREE || i.price === 0).map((i) => i.id);

/* ---------- rewards ---------- */
export const REWARD = {
  perWorkout: 10, // diamonds for finishing any workout
  perMinute: 1, // plus one per active minute (capped)
  minuteCap: 30,
  streakBonus: 5, // extra per day of streak (capped)
  streakCap: 7,
};

/* What a chest can contain. Weighted roll. */
export function rollChest(owned, rand = Math.random) {
  const r = rand();
  const unowned = accessories.filter((a) => !owned.includes(a.id));
  if (r < 0.08 && unowned.length) return { type: 'item', item: unowned[Math.floor(rand() * unowned.length)] };
  if (r < 0.3) return { type: 'diamonds', amount: 80 + Math.floor(rand() * 71), rare: true };
  return { type: 'diamonds', amount: 15 + Math.floor(rand() * 46) };
}
