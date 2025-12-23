import React, { useState, useMemo } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { Boss, StatType, TIER_NAMES } from '../types';
import { Skull, Sword, Zap, Crown, CheckCircle2, ChevronRight, ChevronLeft, Map } from 'lucide-react';

// --- Procedural Generation Config ---

const NAME_PREFIXES = [
  "Spirit", "Iron", "Blood", "Jade", "Nether", 
  "Azure", "Crimson", "Shadow", "Thunder", "Golden", 
  "Mystic", "Void", "Celestial", "Primordial", "Chaos"
];

const BEAST_TYPES = [
  "Rat", "Viper", "Wolf", "Boar", "Eagle", 
  "Tiger", "Bear", "Golem", "Demon", "Yaksha", 
  "Wyrm", "Dragon", "Phoenix", "Kirin", "Titan", "God"
];

const BOSS_IMAGES = [
  "https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?q=80&w=2535&auto=format&fit=crop", // Demon
  "https://images.unsplash.com/photo-1541414779316-956a5084c0d4?q=80&w=2533&auto=format&fit=crop", // Beast
  "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?q=80&w=2574&auto=format&fit=crop", // Spirit
  "https://images.unsplash.com/photo-1531384441138-2736e62e0919?q=80&w=2574&auto=format&fit=crop", // Humanoid
  "https://images.unsplash.com/photo-1599739343398-31623192257f?q=80&w=2574&auto=format&fit=crop", // Dragon
  "https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?q=80&w=2574&auto=format&fit=crop", // Tiger/Cat
];

// --- Generator Function ---
const generateBoss = (stage: number): Boss => {
  // Deterministic "random" based on stage number so the boss stays the same for the level
  const seed = stage * 12345; 
  
  // Name Gen
  const prefix = NAME_PREFIXES[stage % NAME_PREFIXES.length];
  const beast = BEAST_TYPES[Math.min(Math.floor((stage - 1) / 10), BEAST_TYPES.length - 1)]; // Change beast every 10 stages
  
  const tierIndex = Math.floor((stage - 1) / 10);
  const tierName = TIER_NAMES[Math.min(tierIndex, TIER_NAMES.length - 1)];
  const title = `The ${tierName} Guardian`;
  
  // Endless Scaling Math (Exponential)
  // HP increases by 15% every stage roughly, plus base
  const hp = Math.floor(200 * Math.pow(1.1, stage));
  const atk = Math.floor(15 * Math.pow(1.08, stage));
  // Qi reward scales well to allow keeping up
  const qi = Math.floor(100 * Math.pow(1.1, stage));
  
  const recommended = Math.floor(atk * 10); 

  return {
    id: stage,
    name: `${prefix} ${beast}`,
    title: title,
    description: `A ${tierName}-tier entity guarding layer ${stage} of the abyss.`,
    hp: hp,
    maxHp: hp,
    attack: atk,
    image: BOSS_IMAGES[stage % BOSS_IMAGES.length],
    recommendedPower: recommended,
    rewardQi: qi,
    weakness: stage % 3 === 0 ? StatType.STR : stage % 3 === 1 ? StatType.INT : undefined,
    drops: [] // Drops are handled in context dynamically
  };
};

export const Dungeon: React.FC = () => {
  const { stats, calculateCombatPower, completeStage } = useCultivation();
  const { magic, physical } = calculateCombatPower();
  
  // UI State
  const [selectedBoss, setSelectedBoss] = useState<Boss | null>(null);
  const [inBattle, setInBattle] = useState(false);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [pageOffset, setPageOffset] = useState(0); 
  
  // Battle State
  const [bossHp, setBossHp] = useState(0);
  const [playerHp, setPlayerHp] = useState(0);
  const [playerMaxHp, setPlayerMaxHp] = useState(0);
  const [turn, setTurn] = useState(0);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);

  const visibleStages = useMemo(() => {
    const currentMax = stats.maxStage;
    const stages: Boss[] = [];
    
    // Always add the next challenge (Current Max)
    stages.push(generateBoss(currentMax));
    
    // Add previous stages based on offset
    for (let i = 1; i <= 5; i++) {
       const stageNum = currentMax - i - (pageOffset * 5);
       if (stageNum > 0) {
         stages.push(generateBoss(stageNum));
       }
    }
    
    return stages;
  }, [stats.maxStage, pageOffset]);

  // --- Battle System ---

  const startBattle = (boss: Boss) => {
    setSelectedBoss(boss);
    setBossHp(boss.maxHp);
    
    // Player HP scaling
    const calculatedHp = Math.floor((stats.bodyDensity * stats.spi * 10) + (stats.str * 5) + 100);
    setPlayerHp(calculatedHp);
    setPlayerMaxHp(calculatedHp);
    
    setInBattle(true);
    setBattleLog([`Battle start! The ${boss.name} roars.`]);
    setTurn(1);
    setIsPlayerTurn(true);
  };

  const handleAttack = (type: 'PHYSICAL' | 'MAGIC') => {
    if (!selectedBoss || !isPlayerTurn) return;

    let damage = 0;
    const critChance = Math.random();
    const isCrit = critChance > 0.85; 
    
    if (type === 'PHYSICAL') {
      damage = physical * (Math.random() * 0.4 + 0.8); 
      if (selectedBoss.weakness === StatType.STR) damage *= 1.5;
    } else {
      damage = magic * (Math.random() * 0.4 + 0.8);
      if (selectedBoss.weakness === StatType.INT) damage *= 1.5;
    }
    
    if (isCrit) damage *= 2;
    damage = Math.floor(damage);

    const newBossHp = Math.max(0, bossHp - damage);
    setBossHp(newBossHp);
    
    const moveName = type === 'PHYSICAL' ? "Palm Strike" : "Spirit Finger";
    setBattleLog(prev => [`Turn ${turn}: ${moveName} deals ${damage}${isCrit ? ' (CRIT!)' : ''}`, ...prev]);

    if (newBossHp <= 0) {
      setBattleLog(prev => ["VICTORY! The beast dissolves into Qi.", ...prev]);
      setTimeout(() => {
        completeStage(selectedBoss.rewardQi, selectedBoss.id);
        setInBattle(false);
        setSelectedBoss(null);
        setTurn(0);
      }, 1500);
      return;
    }

    setIsPlayerTurn(false);
    setTimeout(() => bossTurn(newBossHp), 800);
  };

  const bossTurn = (currentBossHp: number) => {
    if (!selectedBoss) return;
    
    const damage = Math.floor(selectedBoss.attack * (Math.random() * 0.4 + 0.8));
    const newPlayerHp = Math.max(0, playerHp - damage);
    setPlayerHp(newPlayerHp);

    setBattleLog(prev => [`The ${selectedBoss.name} attacks for ${damage}.`, ...prev]);

    if (newPlayerHp <= 0) {
      setBattleLog(prev => ["DEFEAT! Meditate and try again.", ...prev]);
      setTimeout(() => {
        setInBattle(false);
      }, 2000);
      return;
    }

    setTurn(prev => prev + 1);
    setIsPlayerTurn(true);
  };

  // --- RENDER BATTLE ---
  if (inBattle && selectedBoss) {
    return (
      <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center relative overflow-hidden animate-fade-in">
        {/* Battle Background */}
        <div className="absolute inset-0 z-0 bg-[#fdfbf7]">
           <img src={selectedBoss.image} className="w-full h-full object-cover opacity-10 blur-sm mix-blend-multiply" alt="battle bg" />
           <div className="absolute inset-0 bg-gradient-to-t from-[#fdfbf7] via-transparent to-[#fdfbf7]"></div>
        </div>

        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8 p-4 items-center">
          
          {/* Boss Side */}
          <div className="flex flex-col items-center order-1 md:order-2">
             <div className="relative mb-8 group">
                {/* Boss Aura */}
                <div className="absolute inset-0 bg-red-500 blur-[60px] opacity-20 group-hover:opacity-40 transition-opacity rounded-full"></div>
                
                <div className="w-56 h-56 md:w-72 md:h-72 rounded-full overflow-hidden border-4 border-[#aa3a3a] shadow-2xl relative z-10 bg-black">
                   <img src={selectedBoss.image} className="w-full h-full object-cover opacity-90" alt="boss" />
                </div>
                
                {/* Boss Name Tag */}
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-[#fdfbf7] border border-[#aa3a3a] px-6 py-2 shadow-lg z-20 whitespace-nowrap">
                   <div className="text-xs font-serif text-[#aa3a3a] uppercase tracking-widest text-center">{selectedBoss.title}</div>
                   <div className="text-xl font-brush text-[#1a1a1a] text-center">{selectedBoss.name}</div>
                   <div className="text-xs text-[#555] text-center mt-1">Difficulty: {selectedBoss.recommendedPower} Power</div>
                </div>
             </div>
             
             {/* Boss HP Bar */}
             <div className="w-64 h-2 bg-[#e0dad0] rounded-full overflow-hidden relative mt-4">
                <div 
                   className="h-full bg-[#aa3a3a] transition-all duration-500 ease-out"
                   style={{ width: `${(bossHp / selectedBoss.maxHp) * 100}%` }}
                />
             </div>
             <div className="text-[#aa3a3a] font-mono text-sm mt-1">{bossHp} / {selectedBoss.maxHp}</div>
          </div>

          {/* Player Side (Controls) */}
          <div className="ink-card p-6 flex flex-col justify-between h-[500px] order-2 md:order-1 relative">
             <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper-2.png')] opacity-50 pointer-events-none"></div>

             {/* Player Stats */}
             <div className="relative z-10">
                <div className="flex justify-between items-center mb-2">
                   <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full border border-[#5c7a68] bg-[#5c7a68]/10 flex items-center justify-center">
                         <span className="font-brush text-[#5c7a68]">我</span>
                      </div>
                      <div className="text-[#1a1a1a] font-serif font-bold">Daoist</div>
                   </div>
                   <div className="text-[#5c7a68] font-mono font-bold">{playerHp} HP</div>
                </div>
                <div className="w-full h-2 bg-[#e0dad0] rounded-full overflow-hidden mb-6">
                   <div 
                      className="h-full bg-[#5c7a68] transition-all duration-500"
                      style={{ width: `${(playerHp / playerMaxHp) * 100}%` }}
                   />
                </div>
             </div>

             {/* Combat Log */}
             <div className="flex-1 bg-[#fffbf0] border-y border-[#e0dad0] p-4 mb-6 overflow-y-auto custom-scrollbar space-y-3 relative z-10 shadow-inner">
                {battleLog.map((log, i) => (
                   <div key={i} className={`text-sm font-serif border-b border-dashed border-[#e0dad0]/50 pb-1 ${i === 0 ? "text-[#1a1a1a] font-bold" : "text-[#888]"}`}>
                      {log}
                   </div>
                ))}
             </div>

             {/* Actions */}
             <div className="grid grid-cols-2 gap-4 relative z-10">
                <button 
                  onClick={() => handleAttack('PHYSICAL')}
                  disabled={!isPlayerTurn}
                  className="btn-seal py-4 bg-[#aa3a3a] flex flex-col items-center gap-1 disabled:opacity-50 disabled:grayscale hover:-translate-y-1 transition-transform"
                >
                   <Sword size={24} />
                   <span className="text-xs tracking-widest">Martial Art</span>
                </button>
                <button 
                   onClick={() => handleAttack('MAGIC')}
                   disabled={!isPlayerTurn}
                   className="btn-seal py-4 bg-[#3d4c53] flex flex-col items-center gap-1 disabled:opacity-50 disabled:grayscale hover:-translate-y-1 transition-transform"
                >
                   <Zap size={24} />
                   <span className="text-xs tracking-widest">Spirit Spell</span>
                </button>
             </div>
             
             <button onClick={() => setInBattle(false)} className="mt-4 text-[10px] text-[#888] hover:text-[#aa3a3a] uppercase tracking-widest text-center relative z-10">
                Flee Battle
             </button>
          </div>

        </div>
      </div>
    );
  }

  // --- RENDER MAP SELECTION ---
  return (
    <div className="max-w-6xl mx-auto space-y-12 py-8 relative min-h-screen">
      
      {/* Header */}
      <header className="flex flex-col items-center justify-center text-center pb-8 border-b border-[#e0dad0] border-double relative">
        <div className="w-20 h-20 rounded-full bg-[#fce8e8] border-2 border-[#aa3a3a] flex items-center justify-center mb-6 shadow-lg rotate-45 transform hover:rotate-0 transition-transform duration-500">
           <Skull className="text-[#aa3a3a] -rotate-45 hover:rotate-0 transition-transform duration-500" size={36} />
        </div>
        <h2 className="text-5xl font-brush text-[#1a1a1a] mb-2">
          Endless Abyss
        </h2>
        <div className="flex items-center gap-2 text-[#888] font-serif italic text-sm">
           <Map size={14} />
           <span>"The Dao is infinite, and so are the trials."</span>
        </div>
        
        {/* Stats Summary */}
        <div className="mt-8 flex gap-8">
           <div className="text-center">
              <div className="text-xs uppercase tracking-widest text-[#aa3a3a] font-bold">Physical</div>
              <div className="text-2xl font-serif text-[#1a1a1a]">{Math.floor(physical)}</div>
           </div>
           <div className="w-px h-10 bg-[#e0dad0]"></div>
           <div className="text-center">
              <div className="text-xs uppercase tracking-widest text-[#3d4c53] font-bold">Spiritual</div>
              <div className="text-2xl font-serif text-[#1a1a1a]">{Math.floor(magic)}</div>
           </div>
        </div>
      </header>

      <div className="space-y-8">
        {/* CURRENT FRONTIER (Main Boss) */}
        <div className="relative">
           <div className="flex items-center gap-4 mb-6">
              <div className="h-px flex-1 bg-[#aa3a3a]/30"></div>
              <h3 className="text-xl font-serif text-[#aa3a3a] uppercase tracking-[0.3em] font-bold flex items-center gap-2">
                 <Crown size={20}/> Current Frontier
              </h3>
              <div className="h-px flex-1 bg-[#aa3a3a]/30"></div>
           </div>

           {/* The Main Boss Card */}
           {(() => {
              const boss = visibleStages[0]; // First element is current max stage
              return (
                 <div className="ink-card group overflow-visible relative max-w-4xl mx-auto">
                    {/* Glowing effect behind */}
                    <div className="absolute inset-0 bg-red-500/5 blur-3xl rounded-full opacity-50 pointer-events-none"></div>

                    <div className="flex flex-col md:flex-row">
                       {/* Image Half */}
                       <div className="w-full md:w-2/5 h-64 md:h-auto relative overflow-hidden">
                          <img src={boss.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale group-hover:grayscale-0" alt="boss" />
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#fffbf0]/90 md:bg-gradient-to-l md:from-transparent md:to-[#000]/20"></div>
                          
                          <div className="absolute top-4 left-4 bg-[#aa3a3a] text-white px-3 py-1 text-xs font-bold uppercase shadow-lg">
                             Stage {boss.id}
                          </div>
                       </div>

                       {/* Content Half */}
                       <div className="p-8 flex-1 flex flex-col justify-center relative bg-[#fffbf0]">
                          <div className="mb-6">
                             <div className="text-xs text-[#aa3a3a] uppercase tracking-widest font-bold mb-1">{boss.title}</div>
                             <h2 className="text-4xl font-brush text-[#1a1a1a] mb-2">{boss.name}</h2>
                             <p className="text-sm text-[#555] font-serif italic">{boss.description}</p>
                          </div>

                          <div className="grid grid-cols-3 gap-4 border-y border-[#e0dad0] py-4 mb-6">
                             <div className="text-center border-r border-[#e0dad0]">
                                <div className="text-[10px] text-[#888] uppercase">Power</div>
                                <div className="font-bold text-[#1a1a1a]">{boss.attack}</div>
                             </div>
                             <div className="text-center border-r border-[#e0dad0]">
                                <div className="text-[10px] text-[#888] uppercase">Health</div>
                                <div className="font-bold text-[#1a1a1a]">{boss.hp}</div>
                             </div>
                             <div className="text-center">
                                <div className="text-[10px] text-[#888] uppercase">Qi Reward</div>
                                <div className="font-bold text-[#c5a059]">{boss.rewardQi}</div>
                             </div>
                          </div>

                          <button 
                            onClick={() => startBattle(boss)}
                            className="w-full btn-seal py-4 text-sm tracking-widest uppercase hover:scale-[1.02] transition-transform shadow-lg"
                          >
                             Challenge the Frontier
                          </button>
                       </div>
                    </div>
                 </div>
              );
           })()}
        </div>

        {/* MEMORY OF TRIALS (Previous Stages List) */}
        {visibleStages.length > 1 && (
           <div className="pt-12">
              <div className="flex items-center gap-4 mb-8">
                 <div className="h-px flex-1 bg-[#e0dad0]"></div>
                 <h3 className="text-sm font-serif text-[#888] uppercase tracking-[0.2em] font-bold">Memory of Trials</h3>
                 <div className="h-px flex-1 bg-[#e0dad0]"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-80 hover:opacity-100 transition-opacity">
                 {visibleStages.slice(1).map(boss => (
                    <div key={boss.id} className="ink-card p-4 flex gap-4 items-center group cursor-pointer hover:border-[#bcab88]" onClick={() => startBattle(boss)}>
                       <div className="w-16 h-16 bg-[#111] shrink-0 overflow-hidden rounded border border-[#333]">
                          <img src={boss.image} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" alt="prev boss" />
                       </div>
                       <div className="flex-1">
                          <div className="flex justify-between items-start">
                             <div className="text-xs text-[#888] uppercase">Stage {boss.id}</div>
                             <div className="text-[#5c7a68] text-xs font-bold flex items-center gap-1"><CheckCircle2 size={10}/> Cleared</div>
                          </div>
                          <div className="font-serif font-bold text-[#1a1a1a]">{boss.name}</div>
                          <div className="text-xs text-[#c5a059] mt-1">Reward: {boss.rewardQi} Qi</div>
                       </div>
                       <ChevronRight className="text-[#e0dad0] group-hover:text-[#aa3a3a]" size={20} />
                    </div>
                 ))}
              </div>

              {/* Pagination (Fake simple one for infinite list feeling) */}
              <div className="flex justify-center gap-4 mt-8">
                 <button 
                   onClick={() => setPageOffset(prev => prev + 1)}
                   className="p-2 border border-[#e0dad0] rounded hover:border-[#aa3a3a] text-[#888] hover:text-[#aa3a3a]"
                   disabled={stats.maxStage < 5}
                 >
                    <ChevronLeft size={20} />
                 </button>
                 <span className="text-xs font-serif text-[#888] uppercase tracking-widest self-center">Archives</span>
                 <button 
                   onClick={() => setPageOffset(prev => Math.max(0, prev - 1))}
                   className="p-2 border border-[#e0dad0] rounded hover:border-[#aa3a3a] text-[#888] hover:text-[#aa3a3a]"
                   disabled={pageOffset === 0}
                 >
                    <ChevronRight size={20} />
                 </button>
              </div>
           </div>
        )}
      </div>
    </div>
  );
};