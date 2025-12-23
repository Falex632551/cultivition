import React, { useState, useMemo } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { Item, TIER_NAMES, ArtifactSlot, Rarity } from '../types';
import { Store, Coins, ShoppingBag, ArrowRight, Dna, Star, Sword, Shield, Gem, Sparkles } from 'lucide-react';

export const Market: React.FC = () => {
  const { stats, buyItem, sellItem, addToInventory } = useCultivation();
  const [activeTab, setActiveTab] = useState<'MERCHANT' | 'STALL' | 'DESTINY'>('MERCHANT');
  const [isGachaRolling, setIsGachaRolling] = useState(false);
  const [gachaResult, setGachaResult] = useState<Item | null>(null);

  // --- Dynamic Shop Inventory based on Tier ---
  const shopInventory = useMemo(() => {
    const maxTier = Math.max(1, Math.ceil(stats.maxStage / 10));
    // Show only the last 5 tiers to keep the list endless but clean
    const minTier = Math.max(1, maxTier - 4);
    const items: Item[] = [];

    for (let t = minTier; t <= maxTier; t++) {
        const tierName = TIER_NAMES[Math.min(t-1, TIER_NAMES.length-1)] || `Tier ${t}`;
        // Price scales with tier
        const basePrice = t * 20;

        items.push({
           id: `herb_${t}`,
           name: `${tierName} Spirit Grass`,
           type: 'HERB',
           rarity: 'COMMON',
           tier: t,
           description: `Alchemy material of the ${tierName} realm.`,
           icon: '🌿',
           sellPrice: basePrice,
           buyPrice: basePrice * 5
        });
        items.push({
           id: `core_${t}`,
           name: `${tierName} Beast Core`,
           type: 'MATERIAL',
           rarity: 'UNCOMMON',
           tier: t,
           description: `Power source of a ${tierName} beast.`,
           icon: '🔮',
           sellPrice: basePrice * 1.5,
           buyPrice: basePrice * 7.5
        });
    }
    return items.reverse(); // Show highest tier first
  }, [stats.maxStage]);

  // --- Gacha Logic ---
  const gachaCost = Math.max(1, Math.ceil(stats.maxStage / 10)) * 500;

  const rollDestiny = () => {
    if (stats.gold < gachaCost) {
       alert("Insufficient Spirit Stones!");
       return;
    }

    // Deduct cost hack
    const dummy: Item = { id: 'fate_token', name: 'Fate Token', type: 'MATERIAL', rarity: 'COMMON', description: '', tier: 1, icon: '', sellPrice: 0, buyPrice: gachaCost };
    const tx = buyItem(dummy, 1); 
    if (!tx.success) return; 

    setIsGachaRolling(true);
    setGachaResult(null);

    setTimeout(() => {
       const tier = Math.max(1, Math.ceil(stats.maxStage / 10));
       const tierName = TIER_NAMES[Math.min(tier - 1, TIER_NAMES.length - 1)] || `Tier ${tier}`;
       
       const slots: ArtifactSlot[] = ['WEAPON', 'ROBE', 'RELIC'];
       const slot = slots[Math.floor(Math.random() * slots.length)];
       
       const rarities: Rarity[] = ['COMMON', 'UNCOMMON', 'RARE', 'MYTHICAL', 'HEAVENLY'];
       // Weighted Random
       const roll = Math.random();
       let rarity: Rarity = 'COMMON';
       if (roll > 0.98) rarity = 'HEAVENLY';
       else if (roll > 0.90) rarity = 'MYTHICAL';
       else if (roll > 0.75) rarity = 'RARE';
       else if (roll > 0.50) rarity = 'UNCOMMON';

       const multipliers = { COMMON: 1, UNCOMMON: 1.5, RARE: 2.5, MYTHICAL: 4, HEAVENLY: 8 };
       
       // Endless Stats Calculation: Exponential Growth to match Boss HP (1.1^Stage)
       // Base Power ≈ Tier * 10 * (1.15 ^ Tier)
       const basePower = tier * 10 * Math.pow(1.15, tier);
       const finalPower = Math.floor(basePower * multipliers[rarity]);

       const artifact: Item = {
          id: `art_${Date.now()}`,
          name: `${rarity} ${tierName} ${slot === 'WEAPON' ? 'Sword' : slot === 'ROBE' ? 'Armor' : 'Amulet'}`,
          type: 'ARTIFACT',
          rarity: rarity,
          tier: tier,
          slot: slot,
          description: `A Tier ${tier} artifact imbued with endless energy.`,
          icon: slot === 'WEAPON' ? '⚔️' : slot === 'ROBE' ? '🥋' : '📿',
          buyPrice: 0,
          sellPrice: Math.floor(finalPower * 10), // Sell price reflects power
          stats: {
             str: slot === 'WEAPON' ? finalPower : slot === 'ROBE' ? Math.floor(finalPower/2) : 0,
             int: slot === 'RELIC' ? finalPower : 0,
             spi: slot === 'ROBE' ? Math.floor(finalPower/2) : slot === 'RELIC' ? Math.floor(finalPower/2) : 0
          }
       };

       addToInventory(artifact, 1);
       setGachaResult(artifact);
       setIsGachaRolling(false);
    }, 2000);
  };

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-8 animate-fade-in relative min-h-screen">
       
       {/* Header */}
       <header className="flex flex-col items-center justify-center border-b border-[#e0dad0] pb-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[#f9f9f9] border-2 border-[#c5a059] flex items-center justify-center mb-4 shadow-lg">
             <Store size={32} className="text-[#c5a059]" />
          </div>
          <h2 className="text-4xl font-serif text-[#1a1a1a] font-bold">Pavilion of Heavens</h2>
          <div className="flex items-center gap-2 mt-4 bg-[#fff] px-4 py-2 rounded-full border border-[#ccc]">
             <Coins size={16} className="text-[#c5a059]" />
             <span className="font-bold text-[#1a1a1a] tabular-nums">{stats.gold.toLocaleString()}</span>
             <span className="text-xs text-[#888] uppercase">Spirit Stones</span>
          </div>
       </header>

       {/* Tabs */}
       <div className="flex justify-center gap-4 border-b border-[#e0dad0] pb-1">
          <button 
            onClick={() => setActiveTab('MERCHANT')}
            className={`px-6 py-3 font-serif uppercase tracking-widest text-sm transition-all
               ${activeTab === 'MERCHANT' ? 'border-b-2 border-[#aa3a3a] text-[#aa3a3a]' : 'text-[#888] hover:text-[#1a1a1a]'}
            `}
          >
             Merchant
          </button>
          <button 
            onClick={() => setActiveTab('STALL')}
            className={`px-6 py-3 font-serif uppercase tracking-widest text-sm transition-all
               ${activeTab === 'STALL' ? 'border-b-2 border-[#aa3a3a] text-[#aa3a3a]' : 'text-[#888] hover:text-[#1a1a1a]'}
            `}
          >
             My Stall (Sell)
          </button>
          <button 
            onClick={() => setActiveTab('DESTINY')}
            className={`px-6 py-3 font-serif uppercase tracking-widest text-sm transition-all flex items-center gap-2
               ${activeTab === 'DESTINY' ? 'border-b-2 border-[#6366f1] text-[#6366f1]' : 'text-[#888] hover:text-[#6366f1]'}
            `}
          >
             <Dna size={16}/> Destiny Draw
          </button>
       </div>

       {/* --- MERCHANT TAB --- */}
       {activeTab === 'MERCHANT' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
             <div className="col-span-full text-center text-xs text-[#888] font-serif italic mb-2">
                Showing resources for Tier {Math.max(1, Math.ceil(stats.maxStage / 10) - 4)} - {Math.ceil(stats.maxStage / 10)}
             </div>
             {shopInventory.map(item => (
                <div key={item.id} className="ink-card p-4 flex gap-4 group hover:border-[#bcab88]">
                   <div className="w-16 h-16 bg-[#f2f0e6] flex items-center justify-center text-3xl border border-[#e0dad0] rounded">
                      {item.icon}
                   </div>
                   <div className="flex-1">
                      <h4 className="font-serif font-bold text-[#1a1a1a]">{item.name}</h4>
                      <div className="text-xs text-[#888] mb-2">{item.description}</div>
                      <div className="flex justify-between items-center mt-auto">
                         <div className="text-[#c5a059] font-bold text-sm">{item.buyPrice.toLocaleString()} SS</div>
                         <button 
                           onClick={() => {
                              const res = buyItem(item, 1);
                              if (!res.success) alert(res.message);
                           }}
                           className="bg-[#f2f0e6] hover:bg-[#c5a059] hover:text-white text-[#555] px-3 py-1 text-xs uppercase font-bold rounded transition-colors"
                         >
                            Buy
                         </button>
                      </div>
                   </div>
                </div>
             ))}
          </div>
       )}

       {/* --- STALL TAB (SELL) --- */}
       {activeTab === 'STALL' && (
          <div className="animate-fade-in">
             {stats.inventory.length === 0 ? (
                <div className="text-center py-20 opacity-50 text-[#888] font-serif italic">Your spatial bag is empty.</div>
             ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {stats.inventory.map(item => (
                      <div key={item.id} className="ink-card p-4 flex gap-4 group">
                         <div className="w-16 h-16 bg-[#f2f0e6] flex items-center justify-center text-3xl border border-[#e0dad0] rounded relative">
                            {item.icon}
                            <span className="absolute -top-2 -right-2 bg-[#1a1a1a] text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">
                               {item.quantity}
                            </span>
                         </div>
                         <div className="flex-1">
                            <h4 className="font-serif font-bold text-[#1a1a1a]">{item.name}</h4>
                            <div className="text-xs text-[#c5a059] font-bold mt-1">Value: {item.sellPrice.toLocaleString()} SS</div>
                            
                            <div className="flex gap-2 mt-3">
                               <button 
                                 onClick={() => sellItem(item.id, 1)}
                                 className="flex-1 bg-[#fff] border border-[#ccc] hover:border-red-500 hover:text-red-500 text-[#555] px-2 py-1 text-xs uppercase font-bold rounded transition-colors"
                               >
                                  Sell 1
                               </button>
                               {item.quantity > 1 && (
                                  <button 
                                    onClick={() => sellItem(item.id, item.quantity)}
                                    className="flex-1 bg-[#fff] border border-[#ccc] hover:border-red-500 hover:text-red-500 text-[#555] px-2 py-1 text-xs uppercase font-bold rounded transition-colors"
                                  >
                                     Sell All
                                  </button>
                               )}
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
             )}
          </div>
       )}

       {/* --- DESTINY TAB (GACHA) --- */}
       {activeTab === 'DESTINY' && (
          <div className="flex flex-col items-center animate-fade-in">
             <div className="w-full max-w-lg ink-card p-8 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-indigo-500/5 pointer-events-none"></div>
                
                <Star size={48} className="mx-auto text-indigo-500 mb-4 animate-pulse" />
                <h3 className="text-2xl font-serif font-bold text-[#1a1a1a] mb-2">Seek Your Destiny</h3>
                <p className="text-[#666] text-sm mb-4">
                   Commune with the Heavens to obtain artifacts of your current realm.
                </p>
                <div className="inline-block bg-indigo-100 text-indigo-800 px-3 py-1 rounded text-xs font-bold uppercase tracking-widest mb-8">
                   Current Tier: {Math.max(1, Math.ceil(stats.maxStage / 10))}
                </div>

                {!isGachaRolling && !gachaResult && (
                   <button 
                     onClick={rollDestiny}
                     className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase tracking-widest transition-all shadow-lg hover:scale-[1.02]"
                   >
                      Offer {gachaCost.toLocaleString()} Stones
                   </button>
                )}

                {isGachaRolling && (
                   <div className="py-8">
                      <Sparkles size={48} className="mx-auto text-indigo-500 animate-spin" />
                      <div className="mt-4 text-indigo-500 font-serif animate-pulse">Divining Fate...</div>
                   </div>
                )}

                {gachaResult && !isGachaRolling && (
                   <div className="animate-[ink-spread_0.5s_ease-out_forwards]">
                      <div className="text-sm text-[#888] uppercase tracking-widest mb-2">The Heavens Bestow:</div>
                      <div className={`text-6xl mb-4 p-4 rounded-full bg-indigo-50 inline-block border-2 ${
                         gachaResult.rarity === 'HEAVENLY' ? 'border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.5)]' : 
                         gachaResult.rarity === 'MYTHICAL' ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'border-indigo-200'
                      }`}>
                         {gachaResult.icon}
                      </div>
                      <h4 className={`text-xl font-bold mb-1 ${
                         gachaResult.rarity === 'HEAVENLY' ? 'text-yellow-600' : 
                         gachaResult.rarity === 'MYTHICAL' ? 'text-red-600' : 'text-[#1a1a1a]'
                      }`}>
                         {gachaResult.name}
                      </h4>
                      <div className="text-xs font-bold bg-[#f2f0e6] inline-block px-2 py-1 rounded mb-4 text-[#555]">{gachaResult.rarity} Artifact</div>
                      
                      <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-[#fff] p-2 rounded border border-[#e0dad0] mb-6">
                         <div className="text-[#aa3a3a]">STR: +{gachaResult.stats?.str?.toLocaleString() || 0}</div>
                         <div className="text-[#3d4c53]">INT: +{gachaResult.stats?.int?.toLocaleString() || 0}</div>
                         <div className="text-[#5c7a68]">SPI: +{gachaResult.stats?.spi?.toLocaleString() || 0}</div>
                      </div>

                      <button onClick={() => setGachaResult(null)} className="text-sm text-indigo-600 hover:underline">Seek Again</button>
                   </div>
                )}
             </div>

             <div className="mt-8 text-center text-[#888] text-xs max-w-md">
                <p>Common (50%) • Uncommon (25%) • Rare (15%) • Mythical (8%) • Heavenly (2%)</p>
             </div>
          </div>
       )}

    </div>
  );
};