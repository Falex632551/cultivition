import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserStats, ActivityLog, StatType, REALMS, BackgroundConfig, InventoryItem, Item, ITEMS_DB, TIER_NAMES } from '../types';

interface CultivationContextType {
  stats: UserStats;
  logs: ActivityLog[];
  bgConfig: BackgroundConfig;
  addActivity: (type: StatType, duration: number, description: string, difficultyModifier?: number) => void;
  feedDemon: (description: string, severity: number) => void; 
  attemptBreakthrough: () => { success: boolean; message: string; lostQi?: number }; 
  calculateCombatPower: () => { magic: number; physical: number };
  updateBgConfig: (config: Partial<BackgroundConfig>) => void;
  completeStage: (rewardQi: number, stageId: number) => void;
  levelUpRealm: () => void;
  // Inventory Methods
  addToInventory: (item: Item, quantity: number) => void;
  removeFromInventory: (itemId: string, quantity: number) => boolean;
  useItem: (itemId: string) => { success: boolean; message: string };
  gainAlchemyExp: (amount: number) => void;
  // Market & Equipment
  buyItem: (item: Item, quantity: number) => { success: boolean; message: string };
  sellItem: (itemId: string, quantity: number) => void;
  equipItem: (itemId: string) => void;
  unequipItem: (itemId: string) => void;
}

const CultivationContext = createContext<CultivationContextType | undefined>(undefined);

const INITIAL_STATS: UserStats = {
  int: 10,
  str: 10,
  spi: 10,
  wisdom: 100,
  bodyDensity: 1.0,
  manaPool: 100,
  qi: 0,
  realm: REALMS[0],
  gold: 100, // Starting Spirit Stones
  streak: 1,
  maxStage: 1,
  heartDemon: 0,
  inventory: [],
  alchemyExp: 0
};

const DEFAULT_BG: BackgroundConfig = {
  type: 'image',
  url: 'https://images.unsplash.com/photo-1517504746658-05041071427d?q=80&w=2574&auto=format&fit=crop',
  opacity: 0.3,
  isDefault: true
};

export const CultivationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('cultivation_stats');
    let parsed = saved ? JSON.parse(saved) : INITIAL_STATS;
    
    // Migration checks
    if (!REALMS.includes(parsed.realm)) {
       const found = REALMS.find(r => r.startsWith(parsed.realm));
       parsed.realm = found || REALMS[0];
    }
    if (parsed.maxStage === undefined) parsed.maxStage = 1;
    if (parsed.heartDemon === undefined) parsed.heartDemon = 0;
    if (parsed.inventory === undefined) parsed.inventory = [];
    if (parsed.alchemyExp === undefined) parsed.alchemyExp = 0;
    if (parsed.gold === undefined) parsed.gold = 100;
    
    return parsed;
  });

  const [logs, setLogs] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem('cultivation_logs');
    return saved ? JSON.parse(saved) : [];
  });

  const [bgConfig, setBgConfig] = useState<BackgroundConfig>(() => {
    const saved = localStorage.getItem('cultivation_bg');
    return saved ? JSON.parse(saved) : DEFAULT_BG;
  });

  useEffect(() => {
    localStorage.setItem('cultivation_stats', JSON.stringify(stats));
    localStorage.setItem('cultivation_logs', JSON.stringify(logs));
    if (bgConfig.url.startsWith('http') || bgConfig.isDefault) {
       localStorage.setItem('cultivation_bg', JSON.stringify(bgConfig));
    }
  }, [stats, logs, bgConfig]);

  const updateBgConfig = (newConfig: Partial<BackgroundConfig>) => {
    setBgConfig(prev => ({ ...prev, ...newConfig }));
  };

  const addActivity = (type: StatType, duration: number, description: string, difficultyModifier: number = 1) => {
    let valueEarned = 0;
    
    setStats(prev => {
      const newStats = { ...prev };
      
      const demonPenalty = Math.max(0, prev.heartDemon / 100);
      const efficiency = 1 - (demonPenalty * 0.5);

      if (type === StatType.INT) {
        const wisdomGain = duration * difficultyModifier * efficiency; 
        valueEarned = wisdomGain;
        newStats.wisdom += wisdomGain;
        newStats.int += Math.floor(wisdomGain / 100); 
      } else if (type === StatType.STR) {
        const strengthGain = (duration / 10) * difficultyModifier * efficiency;
        valueEarned = strengthGain;
        newStats.str += strengthGain;
        newStats.bodyDensity += 0.001; 
      } else if (type === StatType.SPI) {
        const qiGain = ((duration * 8) + (prev.spi * 0.2)) * efficiency;
        valueEarned = qiGain;
        newStats.qi += qiGain;
        newStats.spi += Math.floor(duration / 30);
        
        if (newStats.heartDemon > 0) {
           newStats.heartDemon = Math.max(0, newStats.heartDemon - (duration * 0.5));
        }
      }

      return newStats;
    });

    setLogs(prev => [{
      id: Date.now().toString(),
      type,
      description,
      durationMinutes: duration,
      timestamp: Date.now(),
      valueEarned
    }, ...prev]);
  };

  const feedDemon = (description: string, severity: number) => {
     const demonGain = severity * 2;
     setStats(prev => ({
        ...prev,
        heartDemon: Math.min(100, prev.heartDemon + demonGain)
     }));
     
     setLogs(prev => [{
      id: Date.now().toString(),
      type: 'DEMON' as any,
      description: `Succumbed to Demon: ${description}`,
      durationMinutes: 0,
      timestamp: Date.now(),
      valueEarned: demonGain
    }, ...prev]);
  };

  const levelUpRealm = () => {
     attemptBreakthrough();
  };

  const attemptBreakthrough = (): { success: boolean; message: string; lostQi?: number } => {
    const currentRealmIndex = REALMS.indexOf(stats.realm);
    if (currentRealmIndex >= REALMS.length - 1) return { success: false, message: "Max Realm Reached" };

    const requiredQi = 500 + (currentRealmIndex * 250);
    
    if (stats.qi < requiredQi) {
       return { success: false, message: "Insufficient Qi Foundation" };
    }

    const totalStats = stats.int + stats.str + stats.spi;
    const statBonus = totalStats / 10;
    const demonPenalty = stats.heartDemon;
    
    let successChance = 40 + statBonus - demonPenalty;
    successChance = Math.min(90, Math.max(10, successChance));

    const roll = Math.random() * 100;
    
    if (roll <= successChance) {
       setStats(prev => ({
          ...prev,
          realm: REALMS[currentRealmIndex + 1],
          qi: prev.qi - requiredQi,
          heartDemon: Math.max(0, prev.heartDemon - 20) 
       }));
       return { success: true, message: "Breakthrough Successful! The Heavens Acknowledge You." };
    } else {
       const lostQi = Math.floor(requiredQi * 0.3);
       setStats(prev => ({
          ...prev,
          qi: Math.max(0, prev.qi - lostQi)
       }));
       return { success: false, message: "Tribulation Failed! Your foundation crumbles.", lostQi };
    }
  };
  
  // --- ENDLESS LOOT GENERATION ---
  const generateLoot = (stageId: number): Item => {
     const tier = Math.ceil(stageId / 10);
     const tierName = TIER_NAMES[Math.min(tier - 1, TIER_NAMES.length - 1)] || `Tier ${tier}`;
     
     const types = ['HERB', 'MATERIAL'];
     const selectedType = types[Math.floor(Math.random() * types.length)];
     
     // Price Scaling: Linear base + Exponential Tier
     const baseValue = tier * 20; 
     
     if (selectedType === 'HERB') {
        return {
           id: `herb_${tier}`,
           name: `${tierName} Spirit Grass`,
           type: 'HERB',
           rarity: tier > 5 ? 'RARE' : 'COMMON',
           tier: tier,
           description: `A spiritual herb found in the ${tierName} layer of the abyss.`,
           icon: '🌿',
           sellPrice: baseValue,
           buyPrice: baseValue * 5
        };
     } else {
        return {
           id: `core_${tier}`,
           name: `${tierName} Beast Core`,
           type: 'MATERIAL',
           rarity: 'UNCOMMON',
           tier: tier,
           description: `Concentrated energy from a ${tierName} beast.`,
           icon: '🔮',
           sellPrice: baseValue * 1.5,
           buyPrice: baseValue * 7.5
        };
     }
  };

  const completeStage = (rewardQi: number, stageId: number) => {
    // Drop Rate logic
    const dropChance = 0.7; 
    let dropItem: Item | null = null;

    if (Math.random() < dropChance) {
       dropItem = generateLoot(stageId);
    }
    
    // Endless Gold Reward: Scales to match Gacha costs
    // Base 50 * Stage + Bonus exponential for high stages to feel rich
    const goldReward = Math.floor((stageId * 50) + (Math.pow(stageId, 1.2)));

    setStats(prev => {
      const newInventory = [...prev.inventory];
      if (dropItem) {
        const existing = newInventory.find(i => i.id === dropItem!.id);
        if (existing) {
           existing.quantity += 1;
        } else {
           newInventory.push({ ...dropItem!, quantity: 1 });
        }
      }

      return {
        ...prev,
        qi: prev.qi + rewardQi,
        gold: prev.gold + goldReward,
        maxStage: Math.max(prev.maxStage, stageId + 1),
        inventory: newInventory
      };
    });
    
    if (dropItem) {
        setLogs(prev => [{
            id: Date.now().toString() + 'loot',
            type: StatType.SPI,
            description: `Found ${dropItem!.name} and ${goldReward} Spirit Stones.`,
            durationMinutes: 0,
            timestamp: Date.now(),
            valueEarned: 0
        }, ...prev]);
    }
  };

  const calculateCombatPower = () => {
    // Calculate Base Stats (The Cultivator's Body)
    let baseMagic = (10 * stats.int) + (stats.wisdom * 0.5);
    let basePhysical = (stats.str * stats.bodyDensity * 5); 
    
    // Add Equipment Stats (The Artifacts)
    stats.inventory.forEach(item => {
      if (item.isEquipped && item.stats) {
        if (item.stats.str) basePhysical += item.stats.str;
        if (item.stats.int) baseMagic += item.stats.int;
        if (item.stats.spi) {
          basePhysical += item.stats.spi * 0.5;
          baseMagic += item.stats.spi * 0.5;
        }
      }
    });

    const efficiency = 1 - (stats.heartDemon * 0.002); 
    return { 
       magic: baseMagic * efficiency, 
       physical: basePhysical * efficiency 
    };
  };

  // --- Inventory Methods ---
  const addToInventory = (item: Item, quantity: number) => {
    setStats(prev => {
       const newInventory = [...prev.inventory];
       const existing = newInventory.find(i => i.id === item.id);
       if (existing) {
          existing.quantity += quantity;
       } else {
          newInventory.push({ ...item, quantity });
       }
       return { ...prev, inventory: newInventory };
    });
  };

  const removeFromInventory = (itemId: string, quantity: number): boolean => {
     let success = false;
     setStats(prev => {
        const newInventory = [...prev.inventory];
        const idx = newInventory.findIndex(i => i.id === itemId);
        if (idx > -1 && newInventory[idx].quantity >= quantity) {
           // If removing an equipped item, force unequip
           if (newInventory[idx].isEquipped && newInventory[idx].quantity <= quantity) {
             newInventory[idx].isEquipped = false;
           }

           newInventory[idx].quantity -= quantity;
           if (newInventory[idx].quantity <= 0) {
              newInventory.splice(idx, 1);
           }
           success = true;
           return { ...prev, inventory: newInventory };
        }
        return prev;
     });
     return success;
  };

  const useItem = (itemId: string): { success: boolean; message: string } => {
     const item = stats.inventory.find(i => i.id === itemId);
     if (!item || item.quantity <= 0) return { success: false, message: "Item not found" };
     
     // Equip Logic for Artifacts
     if (item.type === 'ARTIFACT') {
       if (item.isEquipped) {
         unequipItem(itemId);
         return { success: true, message: `Unequipped ${item.name}`};
       } else {
         equipItem(itemId);
         return { success: true, message: `Equipped ${item.name}`};
       }
     }

     if (!item.effect) return { success: false, message: "This item cannot be consumed." };

     let message = "";
     setStats(prev => {
        const newStats = { ...prev };
        const effect = item.effect!;
        
        switch (effect.type) {
           case 'RESTORE_QI':
              newStats.qi += effect.value;
              message = `Restored ${effect.value} Qi.`;
              break;
           case 'BOOST_STR':
              newStats.str += effect.value;
              message = `Body strengthened! Might increased by ${effect.value}.`;
              break;
           case 'BOOST_INT':
              newStats.int += effect.value;
              message = `Mind expanded! Wisdom increased by ${effect.value}.`;
              break;
           case 'CLEANSE_DEMON':
              newStats.heartDemon = Math.max(0, newStats.heartDemon - effect.value);
              message = `Heart Demon suppressed by ${effect.value}%.`;
              break;
        }

        const newInventory = [...newStats.inventory];
        const idx = newInventory.findIndex(i => i.id === itemId);
        if (idx > -1) {
           newInventory[idx].quantity -= 1;
           if (newInventory[idx].quantity <= 0) newInventory.splice(idx, 1);
        }
        newStats.inventory = newInventory;

        return newStats;
     });

     return { success: true, message };
  };

  const gainAlchemyExp = (amount: number) => {
    setStats(prev => ({
       ...prev,
       alchemyExp: (prev.alchemyExp || 0) + amount
    }));
  };

  // --- Market & Equipment ---
  
  const buyItem = (item: Item, quantity: number) => {
    const totalCost = item.buyPrice * quantity;
    if (stats.gold < totalCost) return { success: false, message: "Not enough Spirit Stones!" };
    
    setStats(prev => ({ ...prev, gold: prev.gold - totalCost }));
    addToInventory(item, quantity);
    return { success: true, message: `Purchased ${quantity}x ${item.name}` };
  };

  const sellItem = (itemId: string, quantity: number) => {
    const item = stats.inventory.find(i => i.id === itemId);
    if (!item || item.quantity < quantity) return;

    const totalVal = item.sellPrice * quantity;
    removeFromInventory(itemId, quantity);
    setStats(prev => ({ ...prev, gold: prev.gold + totalVal }));
  };

  const equipItem = (itemId: string) => {
    setStats(prev => {
       const newInventory = [...prev.inventory];
       const itemIdx = newInventory.findIndex(i => i.id === itemId);
       if (itemIdx === -1) return prev;

       const itemToEquip = newInventory[itemIdx];
       if (itemToEquip.type !== 'ARTIFACT' || !itemToEquip.slot) return prev;

       // Unequip others in same slot
       newInventory.forEach(i => {
         if (i.isEquipped && i.slot === itemToEquip.slot && i.id !== itemId) {
           i.isEquipped = false;
         }
       });

       newInventory[itemIdx].isEquipped = true;
       return { ...prev, inventory: newInventory };
    });
  };

  const unequipItem = (itemId: string) => {
     setStats(prev => {
        const newInventory = prev.inventory.map(i => i.id === itemId ? { ...i, isEquipped: false } : i);
        return { ...prev, inventory: newInventory };
     });
  };

  return (
    <CultivationContext.Provider value={{ stats, logs, bgConfig, updateBgConfig, addActivity, feedDemon, attemptBreakthrough, levelUpRealm, calculateCombatPower, completeStage, addToInventory, removeFromInventory, useItem, gainAlchemyExp, buyItem, sellItem, equipItem, unequipItem }}>
      {children}
    </CultivationContext.Provider>
  );
};

export const useCultivation = () => {
  const context = useContext(CultivationContext);
  if (!context) throw new Error('useCultivation must be used within a CultivationProvider');
  return context;
};