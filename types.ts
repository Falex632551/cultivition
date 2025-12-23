
export enum StatType {
  INT = 'INT', // Reading -> Wisdom
  STR = 'STR', // Exercise -> Body Tempering
  SPI = 'SPI', // Meditation -> Spirit
}

export interface BackgroundConfig {
  type: 'image' | 'video';
  url: string; // Can be a web URL or a Blob URL
  opacity: number; // 0.1 to 1.0
  isDefault: boolean;
}

export type ItemType = 'HERB' | 'PILL' | 'ARTIFACT' | 'MATERIAL';
export type Rarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'MYTHICAL' | 'HEAVENLY';
export type ArtifactSlot = 'WEAPON' | 'ROBE' | 'RELIC';

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  rarity: Rarity;
  description: string;
  tier: number; 
  slot?: ArtifactSlot; // Only for Artifacts
  stats?: { // Static stat boost for equipment
     str?: number;
     int?: number;
     spi?: number;
  };
  effect?: {
    type: 'RESTORE_QI' | 'BOOST_INT' | 'BOOST_STR' | 'BOOST_SPI' | 'CLEANSE_DEMON';
    value: number;
  };
  icon: string; 
  sellPrice: number;
  buyPrice: number; // New: Market Price
}

export interface InventoryItem extends Item {
  quantity: number;
  isEquipped?: boolean; // For artifacts
}

export interface UserStats {
  int: number;
  str: number;
  spi: number;
  wisdom: number; 
  bodyDensity: number; 
  manaPool: number;
  qi: number;
  realm: string; 
  gold: number; // This represents "Spirit Stones"
  streak: number;
  maxStage: number; 
  heartDemon: number; 
  inventory: InventoryItem[]; 
  alchemyExp: number; 
}

export interface ActivityLog {
  id: string;
  type: StatType | 'DEMON';
  description: string;
  durationMinutes: number;
  timestamp: number;
  valueEarned: number;
}

export interface Quest {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Tribulation';
  type: StatType;
  completed: boolean;
  reward: number;
}

export interface Boss {
  id: number;
  name: string;
  title: string;
  description: string;
  hp: number;
  maxHp: number;
  attack: number;
  image: string;
  recommendedPower: number;
  rewardQi: number;
  weakness?: StatType; 
  drops: Item[]; 
}

// --- Library / Flashcard Types ---

export interface Flashcard {
  id: string;
  front: string; 
  back: string;  
  nextReview: number; 
  interval: number; 
  easeFactor: number;
  mastery: number; 
}

export interface Deck {
  id: string;
  title: string;
  coverStyle: 'BLUE' | 'RED' | 'GOLD' | 'JADE';
  cards: Flashcard[];
  description?: string;
  masteryLevel: number;
}

// 30 Major Realms Definition
export const BASE_REALMS = [
  "Mortal Body",          // 1. กายามนุษย์
  "Qi Sensing",           // 2. สัมผัสปราณ
  "Qi Condensation",      // 3. กลั่นลมปราณ
  "Foundation Building",  // 4. สร้างรากฐาน
  "Core Formation",       // 5. ก่อเกิดแก่นแท้
  "Golden Core",          // 6. แก่นทองคำ
  "Nascent Soul",         // 7. วิญญาณก่อกำเนิด
  "Spirit Severing",      // 8. ตัดวิญญาณ
  "Void Refining",        // 9. หลอมรวมความว่างเปล่า
  "Form Synthesis",       // 10. ผสานกายจิต
  "Tribulation Passing",  // 11. ผ่านด่านเคราะห์
  "Mahayana",             // 12. มหายาน (ข้ามพ้นโลกีย์)
  "Earthly Immortal",     // 13. เซียนปฐพี
  "Heavenly Immortal",    // 14. เซียนสวรรค์
  "Mystic Immortal",      // 15. เซียนลี้ลับ
  "Golden Immortal",      // 16. เซียนทองคำ
  "Immortal King",        // 17. ราชาเซียน
  "Immortal Emperor",     // 18. จักรพรรดิเซียน
  "Immortal Venerable",   // 19. ผู้อาวุโสเซียน
  "Quasi-Saint",          // 20. กึ่งอริยะ
  "Saint",                // 21. อริยะ
  "Great Saint",          // 22. มหาอริยะ
  "Dao Ancestor",         // 23. บรรพชนเต๋า
  "World Deity",          // 24. เทพเจ้าแห่งโลก
  "Star Lord",            // 25. เจ้าแห่งดวงดาว
  "Galaxy Dominator",     // 26. จอมราชันย์กาแล็กซี
  "Universe Master",      // 27. เจ้าแห่งจักรวาล
  "Chaos Origin",         // 28. ต้นกำเนิดความโกลาหล
  "Void Conqueror",       // 29. ผู้พิชิตความว่างเปล่า
  "Supreme Overlord"      // 30. เอกอุเหนือสรรพสิ่ง
];

export const TIERS = ["Low", "Mid", "High"];

// Generate 90 levels (30 realms * 3 tiers)
export const REALMS = BASE_REALMS.flatMap(realm => 
  TIERS.map(tier => `${realm} - ${tier}`)
);

// --- ENDLESS SYSTEM CONSTANTS ---
export const TIER_NAMES = [
  "Mortal", "Spirit", "Earth", "Sky", "Heaven", 
  "Divine", "Saint", "Chaos", "Origin", "Eternal",
  "Creation", "Destruction", "Void", "Omni", "Absolute"
];

// --- ALCHEMY RECIPES ---
export interface Recipe {
  id: string;
  name: string;
  ingredients: { itemId: string; count: number }[];
  resultItem: Item;
  successRate: number; // 0-100
  description: string;
  tier: number;
}

// Deprecated static DB, kept for fallback
export const ITEMS_DB: Record<string, Item> = {
  'spirit_grass': { id: 'spirit_grass', name: 'Spirit Grass', type: 'HERB', rarity: 'COMMON', description: 'Common herb.', icon: '🌿', sellPrice: 10, buyPrice: 50, tier: 1 },
};
