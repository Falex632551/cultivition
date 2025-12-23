import React, { useState, useMemo } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { Recipe, TIER_NAMES, Item } from '../types';
import { Beaker, Flame, ArrowRight, RefreshCw, AlertTriangle, Sparkles, Filter } from 'lucide-react';

export const Alchemy: React.FC = () => {
  const { stats, addToInventory, removeFromInventory, gainAlchemyExp } = useCultivation();
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isCrafting, setIsCrafting] = useState(false);
  const [result, setResult] = useState<{ success: boolean, msg: string } | null>(null);
  const [tierFilter, setTierFilter] = useState(0); // 0 = All

  // --- ENDLESS RECIPE GENERATION ---
  // Generate recipes based on the highest dungeon stage the user has unlocked.
  // If user is at Stage 35 (Tier 4), they should see recipes for Tier 1-4.
  const proceduralRecipes = useMemo(() => {
    const maxTier = Math.max(1, Math.ceil(stats.maxStage / 10));
    const recipes: Recipe[] = [];

    for (let t = 1; t <= maxTier; t++) {
       const tierName = TIER_NAMES[Math.min(t - 1, TIER_NAMES.length - 1)] || `Tier ${t}`;
       const baseSuccess = Math.max(10, 100 - (t * 5) + (stats.alchemyExp * 0.1)); // Harder tiers, easier with XP

       // Recipe 1: Qi Pill (Uses Herb)
       recipes.push({
          id: `recipe_qi_${t}`,
          name: `${tierName} Qi Gathering Pill`,
          tier: t,
          description: `Refined from ${tierName} Spirit Grass. Grants massive Qi.`,
          successRate: Math.min(100, Math.floor(baseSuccess)),
          ingredients: [{ itemId: `herb_${t}`, count: 3 }],
          resultItem: {
             id: `pill_qi_${t}`,
             name: `${tierName} Qi Pill`,
             type: 'PILL',
             rarity: t > 5 ? 'RARE' : 'UNCOMMON',
             tier: t,
             description: `Instantly restores ${100 * Math.pow(2, t-1)} Qi.`,
             icon: '💊',
             sellPrice: t * 50,
             buyPrice: t * 200,
             effect: { type: 'RESTORE_QI', value: 100 * Math.pow(2, t-1) }
          }
       });

       // Recipe 2: Body Pill (Uses Beast Core)
       recipes.push({
          id: `recipe_body_${t}`,
          name: `${tierName} Body Tempering Pill`,
          tier: t,
          description: `Forged from ${tierName} Beast Cores. Strengthens the physique.`,
          successRate: Math.min(100, Math.floor(baseSuccess - 10)), // Harder
          ingredients: [{ itemId: `core_${t}`, count: 2 }, { itemId: `herb_${t}`, count: 1 }],
          resultItem: {
             id: `pill_body_${t}`,
             name: `${tierName} Body Pill`,
             type: 'PILL',
             rarity: 'RARE',
             tier: t,
             description: `Permanently increases Might by ${(0.5 * Math.pow(1.5, t-1)).toFixed(1)}.`,
             icon: '💪',
             sellPrice: t * 100,
             buyPrice: t * 400,
             effect: { type: 'BOOST_STR', value: parseFloat((0.5 * Math.pow(1.5, t-1)).toFixed(1)) }
          }
       });
    }

    return recipes.reverse(); // Show highest tier first
  }, [stats.maxStage, stats.alchemyExp]);

  const filteredRecipes = tierFilter === 0 
    ? proceduralRecipes 
    : proceduralRecipes.filter(r => r.tier === tierFilter);

  const canCraft = (recipe: Recipe) => {
    return recipe.ingredients.every(ing => {
      const invItem = stats.inventory.find(i => i.id === ing.itemId);
      return invItem && invItem.quantity >= ing.count;
    });
  };

  const handleCraft = () => {
    if (!selectedRecipe || !canCraft(selectedRecipe)) return;

    setIsCrafting(true);
    setResult(null);

    setTimeout(() => {
      // Consume Ingredients
      selectedRecipe.ingredients.forEach(ing => {
         removeFromInventory(ing.itemId, ing.count);
      });

      // Calculate Success
      const roll = Math.random() * 100;
      if (roll <= selectedRecipe.successRate) {
         addToInventory(selectedRecipe.resultItem, 1);
         gainAlchemyExp(selectedRecipe.tier); // Gain XP
         setResult({ success: true, msg: `Success! Refined ${selectedRecipe.resultItem.name}.` });
      } else {
         setResult({ success: false, msg: `Failure! The furnace exploded and materials were lost.` });
      }
      setIsCrafting(false);
    }, 2000); 
  };

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-8 animate-fade-in">
       
       <header className="text-center border-b border-[#e0dad0] pb-8">
          <div className="w-16 h-16 mx-auto bg-[#fff] border-2 border-[#5c7a68] rounded-full flex items-center justify-center mb-4 text-[#5c7a68]">
             <Beaker size={32} />
          </div>
          <h2 className="text-4xl font-serif text-[#1a1a1a] font-bold">Dan Pavilion</h2>
          <p className="text-[#888] font-serif italic mt-2">"Fire transforms the myriad herbs into immortality."</p>
          <div className="mt-4 text-xs font-serif text-[#5c7a68] uppercase tracking-widest">
             Alchemy Mastery: {stats.alchemyExp} EXP
          </div>
       </header>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Recipe List */}
          <div className="md:col-span-1 space-y-4">
             <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs uppercase text-[#aa3a3a] tracking-widest font-bold">Secret Recipes</h3>
                <div className="flex items-center gap-2">
                   <Filter size={12} className="text-[#888]" />
                   <select 
                     className="text-xs bg-transparent border-none outline-none text-[#555]"
                     value={tierFilter}
                     onChange={(e) => setTierFilter(parseInt(e.target.value))}
                   >
                      <option value={0}>All Tiers</option>
                      {Array.from({length: Math.ceil(stats.maxStage/10)}).map((_, i) => (
                         <option key={i+1} value={i+1}>Tier {i+1}</option>
                      ))}
                   </select>
                </div>
             </div>
             
             <div className="max-h-[500px] overflow-y-auto custom-scrollbar space-y-2 pr-2">
               {filteredRecipes.map(recipe => (
                  <button
                    key={recipe.id}
                    onClick={() => { setSelectedRecipe(recipe); setResult(null); }}
                    className={`w-full text-left p-4 border transition-all duration-300 relative overflow-hidden group
                       ${selectedRecipe?.id === recipe.id 
                          ? 'border-[#5c7a68] bg-[#5c7a68]/5' 
                          : 'border-[#e0dad0] bg-[#fff] hover:border-[#888]'}
                    `}
                  >
                     <div className="flex justify-between items-start relative z-10">
                        <div>
                           <div className="font-serif font-bold text-[#1a1a1a] text-sm">{recipe.name}</div>
                           <div className="text-[10px] text-[#888] mt-1">{recipe.description}</div>
                        </div>
                        <div className={`text-[10px] font-bold uppercase tracking-wide ${canCraft(recipe) ? 'text-emerald-600' : 'text-red-400'}`}>
                           {canCraft(recipe) ? 'Craft' : 'Lack'}
                        </div>
                     </div>
                  </button>
               ))}
             </div>
          </div>

          {/* Crafting Area */}
          <div className="md:col-span-2 ink-card p-8 flex flex-col items-center justify-center relative min-h-[400px]">
             
             {selectedRecipe ? (
               <>
                  <div className="flex items-center gap-8 mb-12 w-full justify-center">
                     {/* Ingredients */}
                     <div className="flex flex-col gap-2">
                        {selectedRecipe.ingredients.map(ing => {
                           // Mock item info for display since we don't have it in static DB anymore
                           // We can derive name from ID for display or use inventory find
                           const userHas = stats.inventory.find(i => i.id === ing.itemId)?.quantity || 0;
                           // Helper to get display name
                           const displayName = ing.itemId.includes('herb') ? 'Spirit Grass' : 'Beast Core';
                           const tierNum = ing.itemId.split('_')[1];
                           
                           return (
                              <div key={ing.itemId} className="flex items-center gap-3 bg-[#fff] border border-[#e0dad0] p-2 rounded w-48">
                                 <span className="text-xl">{ing.itemId.includes('herb') ? '🌿' : '🔮'}</span>
                                 <div className="flex-1">
                                    <div className="text-xs font-bold text-[#1a1a1a]">T{tierNum} {displayName}</div>
                                    <div className={`text-[10px] font-bold ${userHas >= ing.count ? 'text-emerald-600' : 'text-red-500'}`}>
                                       {userHas} / {ing.count}
                                    </div>
                                 </div>
                              </div>
                           );
                        })}
                     </div>

                     {/* Arrow */}
                     <div className="text-[#ccc]">
                        <ArrowRight size={32} />
                     </div>

                     {/* Result */}
                     <div className="w-32 h-32 bg-[#fff] border-2 border-[#5c7a68] rounded-full flex flex-col items-center justify-center shadow-[0_0_20px_rgba(92,122,104,0.2)]">
                        <span className="text-4xl mb-2">{selectedRecipe.resultItem.icon}</span>
                        <span className="text-xs text-[#5c7a68] font-bold text-center px-2 line-clamp-2">{selectedRecipe.resultItem.name}</span>
                     </div>
                  </div>

                  {/* Furnace Graphic / Animation area */}
                  <div className="mb-8 text-center">
                     <div className="text-sm text-[#888] uppercase tracking-widest mb-2">Success Rate</div>
                     <div className="text-3xl font-serif text-[#1a1a1a]">{selectedRecipe.successRate}%</div>
                  </div>

                  {/* Action Button */}
                  {!result ? (
                     <button
                        onClick={handleCraft}
                        disabled={!canCraft(selectedRecipe) || isCrafting}
                        className={`btn-seal px-12 py-4 text-sm uppercase tracking-widest font-bold flex items-center gap-2
                           ${!canCraft(selectedRecipe) ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:scale-105'}
                        `}
                     >
                        {isCrafting ? (
                           <>
                              <RefreshCw size={18} className="animate-spin" /> Refining...
                           </>
                        ) : (
                           <>
                              <Flame size={18} /> Ignite Furnace
                           </>
                        )}
                     </button>
                  ) : (
                     <div className="text-center animate-fade-in">
                        {result.success ? (
                           <div className="flex flex-col items-center text-emerald-600">
                              <Sparkles size={48} className="mb-4" />
                              <h3 className="text-2xl font-serif font-bold">Refinement Successful!</h3>
                              <p className="text-sm mt-2">{result.msg}</p>
                           </div>
                        ) : (
                           <div className="flex flex-col items-center text-red-500">
                              <AlertTriangle size={48} className="mb-4" />
                              <h3 className="text-2xl font-serif font-bold">Furnace Failure</h3>
                              <p className="text-sm mt-2">{result.msg}</p>
                           </div>
                        )}
                        <button onClick={() => setResult(null)} className="mt-6 text-[#888] underline hover:text-[#1a1a1a]">Try Again</button>
                     </div>
                  )}
               </>
             ) : (
                <div className="text-center opacity-40">
                   <Beaker size={64} className="mx-auto mb-4 text-[#888]" />
                   <p className="font-serif text-lg text-[#666]">Select a recipe to begin alchemy.</p>
                </div>
             )}

          </div>

       </div>
    </div>
  );
};