import React, { useState, useEffect, useRef } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { REALMS, BASE_REALMS, TIERS } from '../types';
import { Scroll, Brain, Flame, Wind, Crown, Sparkles, TrendingUp, ArrowUpCircle, Ghost, AlertTriangle, Zap, Book, Lock, CheckCircle2, X, Sword, Shield, Gem } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export const Dashboard: React.FC = () => {
  const { stats, calculateCombatPower, logs, attemptBreakthrough, feedDemon } = useCultivation();
  const { magic, physical } = calculateCombatPower();
  
  const currentRealmIndex = REALMS.indexOf(stats.realm);
  const nextRealmIndex = currentRealmIndex + 1;
  
  const qiRequirement = 500 + (currentRealmIndex * 250);
  const progress = Math.min((stats.qi / qiRequirement) * 100, 100);
  const canLevelUp = stats.qi >= qiRequirement && nextRealmIndex < REALMS.length;

  const [realmName, tier] = stats.realm.includes('-') 
    ? stats.realm.split(' - ') 
    : [stats.realm, ''];

  const statData = [
    { name: 'Wisdom', value: stats.int, color: '#3d4c53' }, 
    { name: 'Might', value: stats.str, color: '#aa3a3a' }, 
    { name: 'Spirit', value: stats.spi, color: '#5c7a68' }, 
  ];

  // Filter Equipped Items
  const weapon = stats.inventory.find(i => i.isEquipped && i.slot === 'WEAPON');
  const robe = stats.inventory.find(i => i.isEquipped && i.slot === 'ROBE');
  const relic = stats.inventory.find(i => i.isEquipped && i.slot === 'RELIC');

  // UI State for Modals
  const [showTribulation, setShowTribulation] = useState(false);
  const [tribulationResult, setTribulationResult] = useState<{success: boolean; message: string; lostQi?: number} | null>(null);
  const [isProcessingTribulation, setIsProcessingTribulation] = useState(false);

  const [showDemonInput, setShowDemonInput] = useState(false);
  const [badHabit, setBadHabit] = useState('');

  const [showRealmHierarchy, setShowRealmHierarchy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to current realm in hierarchy view
  useEffect(() => {
    if (showRealmHierarchy && scrollRef.current) {
       const currentEl = document.getElementById('current-realm-card');
       if (currentEl) {
          currentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
       }
    }
  }, [showRealmHierarchy]);

  // Calculate Chance for UI
  const calculateChance = () => {
    const totalStats = stats.int + stats.str + stats.spi;
    const statBonus = totalStats / 10;
    const demonPenalty = stats.heartDemon;
    let successChance = 40 + statBonus - demonPenalty;
    return Math.floor(Math.min(90, Math.max(10, successChance)));
  };

  const handleBreakthrough = () => {
    setIsProcessingTribulation(true);
    // Simulate intense moment
    setTimeout(() => {
       const result = attemptBreakthrough();
       setTribulationResult(result);
       setIsProcessingTribulation(false);
    }, 2000);
  };

  const handleFeedDemon = () => {
    if (!badHabit) return;
    feedDemon(badHabit, 5); // Flat 5 severity for simplicity
    setBadHabit('');
    setShowDemonInput(false);
  };

  return (
    <div className="space-y-12 pb-20 relative">
      
      {/* --- Header: The Sect Banner --- */}
      <header className="relative py-12 border-b-2 border-double border-[#e0dad0]">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6 relative z-10">
          <div className="relative pl-8">
             <div className="absolute left-0 top-2 bottom-2 w-1 bg-[#aa3a3a] opacity-80"></div>
             
             <div className="flex items-center gap-4">
                <h1 className="text-6xl md:text-8xl font-brush text-[#1a1a1a] opacity-90 leading-tight">
                  {realmName}
                </h1>
                <button 
                  onClick={() => setShowRealmHierarchy(true)}
                  className="mt-4 p-2 text-[#bcab88] hover:text-[#aa3a3a] transition-colors border border-transparent hover:border-[#e0dad0] rounded-full"
                  title="View Realm Hierarchy"
                >
                   <Book size={24} />
                </button>
             </div>
             
             {tier && (
               <div className="mt-2 flex items-center gap-2">
                 <div className="h-[1px] w-12 bg-[#bcab88]"></div>
                 <span className="text-xl font-serif text-[#aa3a3a] tracking-[0.2em] font-bold uppercase">{tier} Rank</span>
               </div>
             )}
             
             <div className="flex items-center gap-6 mt-6">
               <div className="px-3 py-1 bg-[#f2f0e6] border border-[#ccc] text-[#666] text-xs font-serif uppercase tracking-widest rounded-sm">
                 Cycle {stats.streak}
               </div>
               <div className="flex items-center gap-2 text-[#c5a059] font-serif font-bold">
                 <Gem size={14}/> {stats.gold} Stones
               </div>
             </div>
          </div>
          
          <div className="w-full md:w-auto flex flex-col items-end">
            <div className="flex items-center justify-end gap-2 text-[#bcab88] mb-2">
               <Sparkles size={16} />
               <span className="text-xs uppercase tracking-[0.3em] font-bold text-[#666]">Qi Essence</span>
            </div>
            
            <div className="text-5xl font-serif text-[#1a1a1a] tabular-nums">
              {Math.floor(stats.qi)} <span className="text-xl text-[#aaa] align-top">/ {qiRequirement}</span>
            </div>
            
            {/* Qi Progress Bar */}
            <div className="mt-4 w-full md:w-80 h-4 bg-[#f2f0e6] relative overflow-hidden rounded-sm shadow-inner border border-[#e0e0e0]">
               <div 
                className="h-full bg-[#aa3a3a] relative"
                style={{ 
                  width: `${progress}%`,
                  transition: 'width 1s cubic-bezier(0.25, 1, 0.5, 1)',
                  maskImage: 'url(https://www.transparenttextures.com/patterns/black-scales.png)'
                }}
               >
                 <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
               </div>
            </div>
            
            <div className="flex justify-between w-full md:w-80 mt-3">
               <span className="text-[10px] text-[#888] uppercase tracking-wider font-bold">Saturation {progress.toFixed(1)}%</span>
               {canLevelUp && (
                 <button 
                   onClick={() => setShowTribulation(true)}
                   className="btn-seal px-4 py-1 text-xs uppercase tracking-widest flex items-center gap-2 animate-bounce"
                 >
                   <ArrowUpCircle size={14} /> Attempt Breakthrough
                 </button>
               )}
            </div>
          </div>
        </div>
      </header>

      {/* --- Main Dashboard Grid --- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Combat & Demon & Equipment */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Equipment Slots */}
          <div className="ink-card p-4">
             <div className="text-xs text-[#888] uppercase tracking-widest font-bold mb-4 flex items-center gap-2"><Sword size={12}/> Artifacts Equipped</div>
             <div className="grid grid-cols-3 gap-2">
                {/* Weapon */}
                <div className="aspect-square border border-[#e0dad0] bg-[#fff] rounded flex flex-col items-center justify-center p-2 text-center relative group">
                   {weapon ? (
                     <>
                        <div className="text-2xl">{weapon.icon}</div>
                        <div className="text-[9px] mt-1 truncate w-full font-serif">{weapon.name}</div>
                     </>
                   ) : (
                     <div className="opacity-20"><Sword size={24}/></div>
                   )}
                   <div className="absolute top-1 left-1 text-[8px] text-[#aaa] uppercase">Wpn</div>
                </div>

                {/* Robe */}
                <div className="aspect-square border border-[#e0dad0] bg-[#fff] rounded flex flex-col items-center justify-center p-2 text-center relative group">
                   {robe ? (
                     <>
                        <div className="text-2xl">{robe.icon}</div>
                        <div className="text-[9px] mt-1 truncate w-full font-serif">{robe.name}</div>
                     </>
                   ) : (
                     <div className="opacity-20"><Shield size={24}/></div>
                   )}
                   <div className="absolute top-1 left-1 text-[8px] text-[#aaa] uppercase">Arm</div>
                </div>

                {/* Relic */}
                <div className="aspect-square border border-[#e0dad0] bg-[#fff] rounded flex flex-col items-center justify-center p-2 text-center relative group">
                   {relic ? (
                     <>
                        <div className="text-2xl">{relic.icon}</div>
                        <div className="text-[9px] mt-1 truncate w-full font-serif">{relic.name}</div>
                     </>
                   ) : (
                     <div className="opacity-20"><Gem size={24}/></div>
                   )}
                   <div className="absolute top-1 left-1 text-[8px] text-[#aaa] uppercase">Rel</div>
                </div>
             </div>
          </div>

          {/* Combat Chart */}
          <div className="ink-card p-2 min-h-[400px] flex flex-col items-center justify-center relative">
             <div className="relative w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {statData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#fffbf0', border: '1px solid #ccc' }} />
                  </PieChart>
                </ResponsiveContainer>
                
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <div className="text-[10px] text-[#888] uppercase tracking-[0.2em] mb-1">Combat Power</div>
                  <div className="text-4xl font-brush text-[#1a1a1a]">{Math.floor(magic + physical)}</div>
                </div>
             </div>

             <div className="w-full px-8 pb-4 space-y-2 text-sm">
                <div className="flex justify-between border-b border-dashed border-[#e0dad0] pb-1">
                   <span className="text-[#5c7a68]">Magical</span>
                   <span>{magic.toFixed(0)}</span>
                </div>
                <div className="flex justify-between border-b border-dashed border-[#e0dad0] pb-1">
                   <span className="text-[#aa3a3a]">Physical</span>
                   <span>{physical.toFixed(0)}</span>
                </div>
             </div>
          </div>

          {/* Heart Demon Section */}
          <div className="ink-card p-6 bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] text-[#e5e5e5] relative overflow-hidden group">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] opacity-20"></div>
              
              <div className="relative z-10">
                 <div className="flex justify-between items-start mb-4">
                    <h3 className="font-serif text-lg text-purple-400 flex items-center gap-2">
                       <Ghost size={20} /> Heart Demons
                    </h3>
                    <div className="text-2xl font-brush text-purple-500">{stats.heartDemon.toFixed(0)}%</div>
                 </div>
                 
                 <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden mb-4">
                    <div 
                      className="h-full bg-purple-600 transition-all duration-500" 
                      style={{ width: `${stats.heartDemon}%` }}
                    ></div>
                 </div>

                 <p className="text-xs text-gray-400 mb-4 italic">
                    Corruption reduces cultivation efficiency by {(stats.heartDemon * 0.5).toFixed(1)}%.
                 </p>

                 {showDemonInput ? (
                    <div className="flex gap-2">
                       <input 
                         autoFocus
                         type="text" 
                         value={badHabit}
                         onChange={e => setBadHabit(e.target.value)}
                         placeholder="What was your sin?"
                         className="flex-1 bg-gray-800 border border-gray-600 rounded px-2 text-xs text-white focus:border-purple-500 outline-none"
                         onKeyDown={e => e.key === 'Enter' && handleFeedDemon()}
                       />
                       <button onClick={handleFeedDemon} className="px-3 bg-purple-600 text-xs font-bold rounded hover:bg-purple-500">Log</button>
                    </div>
                 ) : (
                    <button 
                      onClick={() => setShowDemonInput(true)}
                      className="w-full py-2 border border-purple-500/30 text-purple-400 text-xs uppercase tracking-widest hover:bg-purple-500/10 transition-colors rounded"
                    >
                       Confess Weakness
                    </button>
                 )}
              </div>
          </div>
        </div>

        {/* Right Column: Stats */}
        <div className="lg:col-span-8 space-y-8">
           
           <div className="flex items-center gap-4 mb-4">
             <div className="h-[1px] flex-1 bg-[#e0dad0]" />
             <h3 className="text-lg font-serif text-[#888] tracking-[0.3em] uppercase flex items-center gap-3">
               <Scroll size={18} className="text-[#aa3a3a]" /> Foundation Pillars
             </h3>
             <div className="h-[1px] flex-1 bg-[#e0dad0]" />
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             {/* Wisdom */}
             <div className="ink-card p-6 flex flex-row md:flex-col justify-between items-center md:items-start group">
                 <div>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="p-3 bg-[#e0e8e4] text-[#3d4c53] rounded-sm">
                          <Brain size={24} />
                       </div>
                       <span className="font-serif text-[#3d4c53] text-lg font-bold">Wisdom</span>
                    </div>
                    <div className="text-4xl font-serif text-[#1a1a1a] mb-2">{stats.int.toFixed(0)}</div>
                    <div className="text-xs text-[#888]">Root: {stats.wisdom.toFixed(0)}</div>
                 </div>
             </div>

             {/* Might */}
             <div className="ink-card p-6 flex flex-row md:flex-col justify-between items-center md:items-start group">
                 <div>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="p-3 bg-[#fce8e8] text-[#aa3a3a] rounded-sm">
                          <Flame size={24} />
                       </div>
                       <span className="font-serif text-[#aa3a3a] text-lg font-bold">Might</span>
                    </div>
                    <div className="text-4xl font-serif text-[#1a1a1a] mb-2">{stats.str.toFixed(1)}</div>
                    <div className="text-xs text-[#888]">Density: {stats.bodyDensity.toFixed(2)}x</div>
                 </div>
             </div>

             {/* Spirit */}
             <div className="ink-card p-6 flex flex-row md:flex-col justify-between items-center md:items-start group">
                 <div>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="p-3 bg-[#e8f5e9] text-[#5c7a68] rounded-sm">
                          <Wind size={24} />
                       </div>
                       <span className="font-serif text-[#5c7a68] text-lg font-bold">Spirit</span>
                    </div>
                    <div className="text-4xl font-serif text-[#1a1a1a] mb-2">{stats.spi.toFixed(0)}</div>
                    <div className="text-xs text-[#888]">Mana: {(stats.spi * 20).toFixed(0)}</div>
                 </div>
             </div>
           </div>

           {/* Activity Log */}
           <div className="ink-card p-8">
             <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#e0dad0]">
               <h4 className="font-serif text-[#1a1a1a] flex items-center gap-3 text-xl">
                 <TrendingUp size={20} className="text-[#bcab88]" /> Destiny Records
               </h4>
               <span className="font-brush text-2xl text-[#ccc]">因果</span>
             </div>
             
             <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
              {logs.slice(0, 10).map(log => (
                <div key={log.id} className="flex items-center justify-between p-4 rounded bg-[#fff] border border-[#f2f0e6] hover:border-[#bcab88] transition-colors shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                      log.type === 'INT' ? 'border-[#3d4c53] text-[#3d4c53]' :
                      log.type === 'STR' ? 'border-[#aa3a3a] text-[#aa3a3a]' :
                      log.type === 'DEMON' ? 'border-purple-600 text-purple-600' :
                      'border-[#5c7a68] text-[#5c7a68]'
                    }`}>
                      {log.type === 'INT' ? <Brain size={14}/> : log.type === 'STR' ? <Flame size={14}/> : log.type === 'DEMON' ? <Ghost size={14}/> : <Wind size={14}/>}
                    </div>
                    <div>
                      <div className="font-serif text-[#333] font-medium">{log.description}</div>
                      <div className="text-[10px] text-[#888] uppercase tracking-wider">{new Date(log.timestamp).toLocaleDateString()} • {new Date(log.timestamp).toLocaleTimeString()}</div>
                    </div>
                  </div>
                  <div className="text-right font-serif">
                    <div className={log.type === 'DEMON' ? 'text-purple-600 font-bold' : 'text-[#aa3a3a] font-bold'}>
                       {log.type === 'DEMON' ? '+' : '+'}{log.valueEarned.toFixed(1)}
                    </div>
                  </div>
                </div>
              ))}
             </div>
           </div>
        </div>
      </div>

      {/* --- TRIBULATION MODAL --- */}
      {showTribulation && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in">
            <div className="max-w-md w-full p-8 border-4 border-double border-[#aa3a3a] bg-[#1a1a1a] text-[#f2f0e6] relative text-center">
               <button onClick={() => { setShowTribulation(false); setTribulationResult(null); }} className="absolute top-4 right-4 text-gray-500 hover:text-white"><Zap size={24}/></button>

               {!tribulationResult ? (
                 <>
                    <h2 className="text-3xl font-brush text-[#aa3a3a] mb-2 uppercase tracking-widest">Heavenly Tribulation</h2>
                    <p className="text-gray-400 font-serif text-sm italic mb-8">
                       The path to the {REALMS[nextRealmIndex]} requires defying the heavens. Failure will damage your cultivation base.
                    </p>

                    <div className="bg-[#111] p-6 mb-8 border border-gray-800">
                       <div className="flex justify-between mb-2">
                          <span className="text-gray-400 text-xs uppercase">Success Chance</span>
                          <span className="text-[#bcab88] font-bold">{calculateChance()}%</span>
                       </div>
                       <div className="w-full h-1 bg-gray-700">
                          <div className="h-full bg-[#bcab88]" style={{ width: `${calculateChance()}%` }}></div>
                       </div>
                       
                       <div className="mt-4 text-left space-y-1">
                          <div className="flex justify-between text-xs">
                             <span className="text-gray-500">Stat Foundation Bonus</span>
                             <span className="text-green-500">+{((stats.int+stats.str+stats.spi)/10).toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between text-xs">
                             <span className="text-gray-500">Heart Demon Penalty</span>
                             <span className="text-red-500">-{stats.heartDemon}%</span>
                          </div>
                       </div>
                    </div>

                    {!isProcessingTribulation ? (
                       <button 
                         onClick={handleBreakthrough}
                         className="w-full py-4 bg-[#aa3a3a] hover:bg-red-600 text-white font-bold uppercase tracking-[0.2em] transition-colors"
                       >
                          Face the Lightning
                       </button>
                    ) : (
                       <div className="flex flex-col items-center gap-4 py-4">
                          <Zap size={48} className="text-yellow-400 animate-bounce" />
                          <span className="text-yellow-400 font-serif animate-pulse">Enduring Tribulation...</span>
                       </div>
                    )}
                 </>
               ) : (
                 <div className="py-8 animate-fade-in">
                    {tribulationResult.success ? (
                       <>
                          <Crown size={64} className="mx-auto text-yellow-400 mb-6" />
                          <h3 className="text-2xl font-bold text-yellow-400 mb-2">Breakthrough Successful!</h3>
                          <p className="text-gray-300 mb-8">{tribulationResult.message}</p>
                       </>
                    ) : (
                       <>
                          <AlertTriangle size={64} className="mx-auto text-red-500 mb-6" />
                          <h3 className="text-2xl font-bold text-red-500 mb-2">Tribulation Failed</h3>
                          <p className="text-gray-300 mb-2">{tribulationResult.message}</p>
                          <p className="text-red-400 text-sm font-bold mb-8">Lost {tribulationResult.lostQi} Qi</p>
                       </>
                    )}
                    <button 
                       onClick={() => { setShowTribulation(false); setTribulationResult(null); }}
                       className="px-8 py-2 border border-gray-600 hover:bg-gray-800 text-gray-300"
                    >
                       Close
                    </button>
                 </div>
               )}
            </div>
         </div>
      )}

      {/* --- REALM HIERARCHY MODAL --- */}
      {showRealmHierarchy && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in p-4">
            <div className="w-full max-w-2xl h-[80vh] bg-[#fdfbf7] flex flex-col relative rounded-lg border-2 border-[#bcab88] overflow-hidden">
               
               {/* Header */}
               <div className="p-6 bg-[#fffbf0] border-b border-[#e0dad0] flex justify-between items-center">
                  <div>
                     <h2 className="text-2xl font-serif text-[#1a1a1a] font-bold">Realm Hierarchy</h2>
                     <p className="text-xs text-[#888] font-serif uppercase tracking-widest mt-1">
                        30 Stages of Ascension • 90 Steps to Divinity
                     </p>
                  </div>
                  <button onClick={() => setShowRealmHierarchy(false)} className="text-[#888] hover:text-[#aa3a3a]"><X size={24}/></button>
               </div>

               {/* Scrollable List */}
               <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[url('https://www.transparenttextures.com/patterns/rice-paper-2.png')]" ref={scrollRef}>
                  <div className="relative">
                     {/* Timeline Line */}
                     <div className="absolute left-6 top-4 bottom-4 w-1 bg-[#e0dad0]"></div>

                     {BASE_REALMS.map((majorRealm, idx) => {
                        const majorIndexStart = idx * 3;
                        const isPast = currentRealmIndex > majorIndexStart + 2;
                        const isCurrentMajor = currentRealmIndex >= majorIndexStart && currentRealmIndex <= majorIndexStart + 2;
                        
                        return (
                           <div key={majorRealm} className={`mb-8 relative pl-16 transition-opacity duration-500 ${isPast ? 'opacity-50 grayscale' : 'opacity-100'}`}>
                              
                              {/* Major Realm Marker */}
                              <div className={`absolute left-4 -translate-x-1/2 w-6 h-6 rounded-full border-2 z-10 flex items-center justify-center bg-[#fdfbf7]
                                 ${isCurrentMajor 
                                    ? 'border-[#aa3a3a] text-[#aa3a3a] shadow-[0_0_15px_rgba(170,58,58,0.5)]' 
                                    : isPast ? 'border-[#5c7a68] text-[#5c7a68]' : 'border-[#ccc] text-[#ccc]'}
                              `}>
                                 <div className={`w-2 h-2 rounded-full ${isCurrentMajor ? 'bg-[#aa3a3a] animate-pulse' : isPast ? 'bg-[#5c7a68]' : 'bg-[#ccc]'}`}></div>
                              </div>

                              <h3 className={`text-xl font-brush mb-3 ${isCurrentMajor ? 'text-[#aa3a3a] scale-105 origin-left' : 'text-[#1a1a1a]'}`}>
                                 {majorRealm}
                              </h3>

                              <div className="grid grid-cols-3 gap-2">
                                 {TIERS.map((tier, tIdx) => {
                                    const absoluteIndex = majorIndexStart + tIdx;
                                    const isCurrentSub = absoluteIndex === currentRealmIndex;
                                    const isCompleted = absoluteIndex < currentRealmIndex;
                                    const isLocked = absoluteIndex > currentRealmIndex;

                                    return (
                                       <div 
                                          key={tier}
                                          id={isCurrentSub ? 'current-realm-card' : undefined}
                                          className={`p-3 border rounded text-center transition-all duration-300
                                             ${isCurrentSub 
                                                ? 'bg-[#aa3a3a] text-white border-[#aa3a3a] shadow-lg transform scale-105' 
                                                : isCompleted 
                                                   ? 'bg-[#e0e8e4] text-[#5c7a68] border-[#5c7a68]/30' 
                                                   : 'bg-[#fff] text-[#ccc] border-[#eee]'}
                                          `}
                                       >
                                          <div className="text-[10px] uppercase tracking-widest font-bold mb-1">{tier}</div>
                                          {isCurrentSub && <div className="text-[10px] animate-pulse">Current</div>}
                                          {isCompleted && <CheckCircle2 size={12} className="mx-auto"/>}
                                          {isLocked && <Lock size={12} className="mx-auto"/>}
                                       </div>
                                    );
                                 })}
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>

            </div>
         </div>
      )}

    </div>
  );
};