import React, { useState, useEffect, useRef } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { Scroll, Plus, Check, X, Sparkles, Sword, Coins, Clock, Sun, Moon, Sunset, ShoppingBag, Stamp, RefreshCw, Calendar, Shield, Brain, Wind } from 'lucide-react';
import { StatType } from '../types';

// --- Types ---
type PriorityTier = 'HEAVEN' | 'EARTH' | 'MORTAL';
type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANY';
type QuestSource = 'SYSTEM' | 'USER';

interface Mission {
  id: string;
  title: string;
  description?: string;
  priority: PriorityTier;
  timeSlot: TimeSlot;
  reward: number; // Contribution Points (CP)
  statType: StatType;
  completed: boolean;
  completedAt?: number;
  source: QuestSource;
}

interface RewardItem {
  id: string;
  name: string;
  cost: number;
  icon: string;
  description: string;
}

interface QuestTemplate {
  title: string;
  priority: PriorityTier;
  statType: StatType;
  reward: number;
  timeSlot: TimeSlot;
}

// --- Constants ---
const PRIORITIES: Record<PriorityTier, { label: string, color: string, border: string, bg: string }> = {
  HEAVEN: { label: 'Heaven Rank (Critical)', color: 'text-red-600', border: 'border-red-600', bg: 'bg-red-50' },
  EARTH: { label: 'Earth Rank (High)', color: 'text-[#b08d55]', border: 'border-[#b08d55]', bg: 'bg-[#b08d55]/10' },
  MORTAL: { label: 'Mortal Rank (Normal)', color: 'text-emerald-600', border: 'border-emerald-600', bg: 'bg-emerald-50' },
};

const TIME_SLOTS: Record<TimeSlot, { label: string, icon: React.ElementType }> = {
  MORNING: { label: 'Morning Dew', icon: Sun },
  AFTERNOON: { label: 'High Sun', icon: Sword },
  EVENING: { label: 'Twilight', icon: Sunset },
  ANY: { label: 'Anytime', icon: Clock },
};

const DEFAULT_REWARDS: RewardItem[] = [
  { id: '1', name: 'Spirit Elixir (Bubble Tea)', cost: 150, icon: '🧋', description: 'Restore morale with a sweet elixir.' },
  { id: '2', name: 'Scripture Reading (1 Ep Series)', cost: 200, icon: '📜', description: 'Leisure time to watch 1 episode.' },
  { id: '3', name: 'Gaming (1 Hour)', cost: 300, icon: '🎮', description: 'Enter the illusion realm for 60 minutes.' },
  { id: '4', name: 'Feast of Kings (Cheat Meal)', cost: 500, icon: '🍖', description: 'Consume rich foods without guilt.' },
  { id: '5', name: 'Acquire Artifact (Buy Book/Item)', cost: 1000, icon: '🎁', description: 'Purchase a real-world item < $20.' },
];

// --- THE QUEST POOL (Diverse Random Quests) ---
const QUEST_POOL: QuestTemplate[] = [
  // --- STR (Body Tempering) ---
  { title: 'Hold Horse Stance (3 Min)', priority: 'MORTAL', statType: StatType.STR, reward: 20, timeSlot: 'ANY' },
  { title: '50 Push-ups', priority: 'EARTH', statType: StatType.STR, reward: 50, timeSlot: 'ANY' },
  { title: 'Walk 5,000 Steps', priority: 'EARTH', statType: StatType.STR, reward: 60, timeSlot: 'ANY' },
  { title: 'No Sugar for 6 Hours', priority: 'MORTAL', statType: StatType.STR, reward: 30, timeSlot: 'ANY' },
  { title: 'Stretch / Yoga (15 Min)', priority: 'MORTAL', statType: StatType.STR, reward: 25, timeSlot: 'MORNING' },
  { title: 'Drink 2 Liters of Water', priority: 'MORTAL', statType: StatType.STR, reward: 20, timeSlot: 'ANY' },
  { title: 'Cold Shower (Body Hardening)', priority: 'HEAVEN', statType: StatType.STR, reward: 80, timeSlot: 'MORNING' },
  
  // --- INT (Wisdom) ---
  { title: 'Read 10 Pages of a Book', priority: 'EARTH', statType: StatType.INT, reward: 40, timeSlot: 'EVENING' },
  { title: 'Learn 5 New Vocabulary Words', priority: 'MORTAL', statType: StatType.INT, reward: 20, timeSlot: 'ANY' },
  { title: 'Deep Work (45 Min)', priority: 'EARTH', statType: StatType.INT, reward: 50, timeSlot: 'AFTERNOON' },
  { title: 'Plan Tomorrow\'s Schedule', priority: 'MORTAL', statType: StatType.INT, reward: 15, timeSlot: 'EVENING' },
  { title: 'Write a Journal Entry', priority: 'MORTAL', statType: StatType.INT, reward: 25, timeSlot: 'EVENING' },
  { title: 'Solve a Logic Puzzle', priority: 'MORTAL', statType: StatType.INT, reward: 20, timeSlot: 'ANY' },
  
  // --- SPI (Spirit) ---
  { title: 'Meditation (10 Min)', priority: 'EARTH', statType: StatType.SPI, reward: 40, timeSlot: 'MORNING' },
  { title: 'Tidy Up Room / Altar', priority: 'MORTAL', statType: StatType.SPI, reward: 30, timeSlot: 'ANY' },
  { title: 'Perform a Good Deed', priority: 'HEAVEN', statType: StatType.SPI, reward: 100, timeSlot: 'ANY' },
  { title: 'Digital Detox (1 Hour)', priority: 'EARTH', statType: StatType.SPI, reward: 60, timeSlot: 'EVENING' },
  { title: 'Deep Breathing (5 Min)', priority: 'MORTAL', statType: StatType.SPI, reward: 15, timeSlot: 'ANY' },
  { title: 'Listen to Calming Music', priority: 'MORTAL', statType: StatType.SPI, reward: 10, timeSlot: 'EVENING' },
];

export const Quests: React.FC = () => {
  const { addActivity } = useCultivation();
  
  // --- State ---
  const [missions, setMissions] = useState<Mission[]>(() => {
    const saved = localStorage.getItem('sect_missions_v2');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [points, setPoints] = useState<number>(() => {
    return parseInt(localStorage.getItem('sect_points') || '0');
  });

  const [activeTab, setActiveTab] = useState<'SYSTEM' | 'USER'>('SYSTEM');
  const [showTreasury, setShowTreasury] = useState(false);
  const [slashingId, setSlashingId] = useState<string | null>(null);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<PriorityTier>('MORTAL');
  const [newTimeSlot, setNewTimeSlot] = useState<TimeSlot>('MORNING');

  // Audio Refs
  const slashSound = useRef<HTMLAudioElement | null>(null);
  const stampSound = useRef<HTMLAudioElement | null>(null);
  const coinSound = useRef<HTMLAudioElement | null>(null);

  // --- Initialization & Daily Reset Logic ---
  useEffect(() => {
    slashSound.current = new Audio('https://cdn.pixabay.com/download/audio/2022/03/24/audio_77778216cb.mp3');
    slashSound.current.volume = 0.5;
    stampSound.current = new Audio('https://cdn.pixabay.com/download/audio/2022/03/15/audio_771842d06e.mp3');
    stampSound.current.volume = 0.6;
    coinSound.current = new Audio('https://cdn.pixabay.com/download/audio/2022/03/25/audio_51cc6e5828.mp3');
    coinSound.current.volume = 0.4;

    checkDailyReset();
  }, []);

  useEffect(() => {
    localStorage.setItem('sect_missions_v2', JSON.stringify(missions));
  }, [missions]);

  useEffect(() => {
    localStorage.setItem('sect_points', points.toString());
  }, [points]);

  const checkDailyReset = () => {
    const lastReset = localStorage.getItem('sect_last_reset');
    const today = new Date().toDateString();

    if (lastReset !== today) {
      generateDailyQuests();
      localStorage.setItem('sect_last_reset', today);
    }
  };

  const generateDailyQuests = () => {
    // Keep user quests, remove old system quests
    const userQuests = missions.filter(m => m.source === 'USER');
    
    // Pick 5 random unique quests from pool
    const newQuests: Mission[] = [];
    const poolCopy = [...QUEST_POOL];
    
    for (let i = 0; i < 5; i++) {
      if (poolCopy.length === 0) break;
      const randomIndex = Math.floor(Math.random() * poolCopy.length);
      const template = poolCopy.splice(randomIndex, 1)[0];
      
      newQuests.push({
        id: `sys_${Date.now()}_${i}`,
        title: template.title,
        priority: template.priority,
        timeSlot: template.timeSlot,
        reward: template.reward,
        statType: template.statType,
        completed: false,
        source: 'SYSTEM'
      });
    }

    setMissions([...userQuests, ...newQuests]);
  };

  // --- Actions ---

  const addUserQuest = () => {
    if (!newTitle.trim()) return;
    const mission: Mission = {
      id: `usr_${Date.now()}`,
      title: newTitle,
      priority: newPriority,
      timeSlot: newTimeSlot,
      reward: newPriority === 'HEAVEN' ? 30 : newPriority === 'EARTH' ? 20 : 10,
      statType: StatType.INT, // Default
      completed: false,
      source: 'USER'
    };
    setMissions(prev => [...prev, mission]);
    setNewTitle('');
  };

  const completeMission = (id: string, reward: number, title: string, statType: StatType) => {
    setSlashingId(id);
    slashSound.current?.play().catch(() => {});

    setTimeout(() => {
       stampSound.current?.play().catch(() => {});
       coinSound.current?.play().catch(() => {});
       
       setMissions(prev => prev.map(m => 
         m.id === id ? { ...m, completed: true, completedAt: Date.now() } : m
       ));
       
       setPoints(prev => prev + reward);
       
       // Log activity in context
       addActivity(statType, 1, `Quest Complete: ${title}`, 0.5);

       setSlashingId(null);
    }, 600);
  };

  const deleteMission = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMissions(missions.filter(m => m.id !== id));
  };

  const redeemReward = (item: RewardItem) => {
    if (points >= item.cost) {
      if (window.confirm(`Exchange ${item.cost} CP for "${item.name}"?`)) {
        setPoints(prev => prev - item.cost);
        coinSound.current?.play().catch(() => {});
        alert(`You have acquired: ${item.name}!`);
      }
    } else {
      alert("Insufficient Contribution Points!");
    }
  };

  // --- Filtering ---
  const displayedMissions = missions.filter(m => m.source === activeTab);
  const sortedMissions = [...displayedMissions].sort((a, b) => {
    if (a.completed === b.completed) return 0;
    return a.completed ? 1 : -1;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-8 relative">
      
      {/* --- Header --- */}
      <header className="flex flex-col md:flex-row items-center justify-between mb-8 border-b border-[#e0dad0] border-double pb-8 gap-6">
        <div className="flex items-center gap-6">
           <div className="w-20 h-20 rounded-lg bg-[#fff] border-2 border-[#aa3a3a] flex items-center justify-center shadow-lg relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-20"></div>
              <Scroll className="text-[#aa3a3a] relative z-10" size={40} />
           </div>
           <div>
              <h2 className="text-4xl font-serif text-[#1a1a1a] tracking-widest mb-1">
                Karma Hall
              </h2>
              <div className="flex gap-4 text-xs font-serif text-[#666]">
                 <span className="flex items-center gap-1"><Calendar size={12}/> Daily Reset: Midnight</span>
                 <span className="flex items-center gap-1 text-[#aa3a3a]"><RefreshCw size={12}/> {new Date().toLocaleDateString()}</span>
              </div>
           </div>
        </div>

        {/* Contribution Points Display */}
        <div 
          onClick={() => setShowTreasury(true)}
          className="cursor-pointer group relative bg-[#fff] border border-[#ccc] px-6 py-3 rounded-full flex items-center gap-3 hover:border-[#aa3a3a] transition-all shadow-sm"
        >
           <Coins className="text-[#c5a059] group-hover:animate-spin" size={20} />
           <div className="text-right">
              <div className="text-[10px] text-[#888] uppercase tracking-widest">Sect Contribution</div>
              <div className="text-xl font-serif text-[#1a1a1a] tabular-nums">{points.toLocaleString()} <span className="text-xs text-[#c5a059]">CP</span></div>
           </div>
           <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
        </div>
      </header>

      {/* --- Tabs --- */}
      <div className="flex border-b border-[#e0dad0]">
        <button 
          onClick={() => setActiveTab('SYSTEM')}
          className={`flex-1 py-4 text-sm font-serif uppercase tracking-widest transition-colors flex items-center justify-center gap-2
            ${activeTab === 'SYSTEM' ? 'text-[#aa3a3a] border-b-2 border-[#aa3a3a] bg-[#aa3a3a]/5' : 'text-[#888] hover:text-[#1a1a1a]'}
          `}
        >
           <Scroll size={16}/> Sect Mandates (Daily)
        </button>
        <button 
          onClick={() => setActiveTab('USER')}
          className={`flex-1 py-4 text-sm font-serif uppercase tracking-widest transition-colors flex items-center justify-center gap-2
            ${activeTab === 'USER' ? 'text-[#aa3a3a] border-b-2 border-[#aa3a3a] bg-[#aa3a3a]/5' : 'text-[#888] hover:text-[#1a1a1a]'}
          `}
        >
           <Plus size={16}/> Personal Writs
        </button>
      </div>

      {/* --- User Quest Input (Only visible on USER tab) --- */}
      {activeTab === 'USER' && (
        <div className="ink-card p-4 mt-6 animate-fade-in">
           <div className="flex flex-col md:flex-row gap-4">
              <input 
                type="text" 
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Issue a new personal writ..."
                className="flex-1 bg-transparent border-b border-[#ccc] text-[#1a1a1a] px-4 py-2 font-serif placeholder-[#888] focus:outline-none focus:border-[#aa3a3a] transition-colors"
                onKeyDown={(e) => e.key === 'Enter' && addUserQuest()}
              />
              
              <div className="flex gap-2">
                 <select 
                   value={newPriority}
                   onChange={(e) => setNewPriority(e.target.value as PriorityTier)}
                   className="bg-[#fff] border border-[#ccc] text-[#555] text-xs uppercase px-3 py-2 outline-none focus:border-[#aa3a3a]"
                 >
                    <option value="HEAVEN">Heaven Rank</option>
                    <option value="EARTH">Earth Rank</option>
                    <option value="MORTAL">Mortal Rank</option>
                 </select>

                 <select 
                   value={newTimeSlot}
                   onChange={(e) => setNewTimeSlot(e.target.value as TimeSlot)}
                   className="bg-[#fff] border border-[#ccc] text-[#555] text-xs uppercase px-3 py-2 outline-none focus:border-[#aa3a3a]"
                 >
                    <option value="MORNING">Morning</option>
                    <option value="AFTERNOON">Afternoon</option>
                    <option value="EVENING">Evening</option>
                    <option value="ANY">Anytime</option>
                 </select>

                 <button 
                   onClick={addUserQuest}
                   className="bg-[#aa3a3a]/10 text-[#aa3a3a] border border-[#aa3a3a]/50 hover:bg-[#aa3a3a] hover:text-white px-6 py-2 transition-all font-serif font-bold uppercase tracking-widest text-xs flex items-center gap-2"
                 >
                   <Stamp size={14} /> Seal
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* --- Mission List --- */}
      <div className="grid grid-cols-1 gap-4 mt-6">
        {sortedMissions.length === 0 && (
           <div className="text-center py-12 border border-dashed border-[#ccc] rounded-lg opacity-50">
              <Sun size={48} className="mx-auto mb-4 text-[#888]" />
              <p className="font-serif text-[#666]">
                {activeTab === 'SYSTEM' 
                  ? "The Sect has issued no mandates today. (Wait for reset)" 
                  : "Your personal scroll is blank."}
              </p>
           </div>
        )}

        {sortedMissions.map(mission => {
           const tier = PRIORITIES[mission.priority];
           const SlotIcon = TIME_SLOTS[mission.timeSlot].icon;
           
           return (
             <div 
               key={mission.id} 
               onClick={() => !mission.completed && completeMission(mission.id, mission.reward, mission.title, mission.statType)}
               className={`group relative p-6 border-l-4 transition-all duration-300 overflow-hidden cursor-pointer min-h-[100px] flex items-center justify-between ink-card
                 ${mission.completed 
                   ? 'bg-[#e0dad0] border-l-[#888] opacity-60 grayscale' 
                   : `bg-[#fffbf0] ${tier.border} hover:shadow-md hover:translate-x-1`}
               `}
             >
                {/* --- SLASH ANIMATION --- */}
                {slashingId === mission.id && (
                  <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center">
                     <div className="w-[120%] h-2 bg-[#1a1a1a] blur-sm animate-[slash_0.3s_ease-out_forwards] rotate-[-15deg]"></div>
                  </div>
                )}

                {/* --- STAMP ANIMATION --- */}
                {mission.completed && (
                   <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 animate-[stamp_0.3s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
                      <div className="w-32 h-32 border-4 border-red-800 rounded-full flex items-center justify-center rotate-[-20deg] opacity-80 mix-blend-multiply bg-red-100/30 backdrop-blur-sm">
                         <span className="text-red-800 font-serif font-black text-2xl uppercase tracking-widest">Completed</span>
                      </div>
                   </div>
                )}

                {/* Left: Info */}
                <div className="z-10 flex-1">
                   <div className="flex items-center gap-3 mb-2">
                      <span className={`text-[9px] uppercase px-2 py-0.5 rounded border ${tier.color} ${tier.bg} border-opacity-30 tracking-widest`}>
                         {tier.label}
                      </span>
                      <span className="text-[9px] text-[#888] uppercase tracking-widest flex items-center gap-1">
                         <SlotIcon size={10} /> {mission.timeSlot}
                      </span>
                      {mission.statType === StatType.STR && <Shield size={10} className="text-red-600"/>}
                      {mission.statType === StatType.INT && <Brain size={10} className="text-blue-600"/>}
                      {mission.statType === StatType.SPI && <Wind size={10} className="text-emerald-600"/>}
                   </div>
                   <h3 className={`text-xl font-serif ${mission.completed ? 'text-[#666] line-through' : 'text-[#1a1a1a]'}`}>
                      {mission.title}
                   </h3>
                </div>

                {/* Right: Actions */}
                <div className="z-10 flex items-center gap-4">
                   <div className="text-right mr-4">
                      <div className={`text-lg font-serif tabular-nums ${mission.completed ? 'text-[#666]' : 'text-[#c5a059]'}`}>
                        +{mission.reward}
                      </div>
                      <div className="text-[8px] uppercase tracking-widest text-[#888]">CP</div>
                   </div>

                   {!mission.completed ? (
                      <div className="w-12 h-12 rounded-full border border-[#ccc] flex items-center justify-center group-hover:border-[#aa3a3a] group-hover:text-[#aa3a3a] transition-all bg-[#fff]">
                         <Sword size={20} className="text-[#888] group-hover:text-[#aa3a3a]" />
                      </div>
                   ) : (
                      mission.source === 'USER' && (
                        <button onClick={(e) => deleteMission(mission.id, e)} className="text-[#888] hover:text-red-500 p-2">
                           <X size={20} />
                        </button>
                      )
                   )}
                </div>

             </div>
           );
        })}
      </div>

      {/* --- TREASURY MODAL --- */}
      {showTreasury && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="ink-card w-full max-w-3xl p-8 relative m-4 border-[#e0dad0]">
               
               <button 
                 onClick={() => setShowTreasury(false)}
                 className="absolute top-4 right-4 text-[#888] hover:text-red-500"
               >
                  <X size={24} />
               </button>

               <div className="text-center mb-8 border-b border-[#e0dad0] pb-6">
                  <ShoppingBag size={40} className="mx-auto text-[#aa3a3a] mb-4" />
                  <h2 className="text-3xl font-serif text-[#1a1a1a]">Sect Treasury</h2>
                  <p className="text-[#666] font-serif text-sm mt-2">Exchange your contribution points for earthly pleasures.</p>
                  <div className="mt-4 inline-block px-4 py-2 bg-[#fff] border border-[#ccc] rounded text-xs text-[#666]">
                     Available: <span className="text-[#aa3a3a] font-bold text-lg">{points.toLocaleString()} CP</span>
                  </div>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto custom-scrollbar pr-2">
                  {DEFAULT_REWARDS.map(item => {
                     const canAfford = points >= item.cost;
                     return (
                       <div key={item.id} className={`p-4 border bg-[#fff] flex flex-col gap-3 group transition-all
                          ${canAfford ? 'border-[#ccc] hover:border-[#aa3a3a]' : 'border-[#e5e5e5] opacity-50'}
                       `}>
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-4">
                                <span className="text-3xl bg-[#f9f9f9] w-12 h-12 flex items-center justify-center rounded-full border border-[#eee]">{item.icon}</span>
                                <div>
                                   <div className="font-serif text-[#1a1a1a] text-lg">{item.name}</div>
                                   <div className="text-[10px] text-[#888] uppercase tracking-widest">{item.cost} CP</div>
                                </div>
                             </div>
                          </div>
                          
                          <p className="text-xs text-[#666] font-serif italic border-t border-[#f0f0f0] pt-2">{item.description}</p>
                          
                          <button 
                            onClick={() => redeemReward(item)}
                            disabled={!canAfford}
                            className={`w-full py-2 text-xs uppercase font-bold transition-colors
                               ${canAfford 
                                 ? 'bg-[#aa3a3a]/10 text-[#aa3a3a] hover:bg-[#aa3a3a] hover:text-white border border-[#aa3a3a]/30' 
                                 : 'bg-[#eee] text-[#999] cursor-not-allowed'}
                            `}
                          >
                             {canAfford ? 'Redeem' : 'Insufficient CP'}
                          </button>
                       </div>
                     );
                  })}
               </div>
            </div>
         </div>
      )}

      <style>{`
        @keyframes slash {
          0% { width: 0; opacity: 0; transform: translateX(-50%) rotate(-45deg); }
          50% { opacity: 1; }
          100% { width: 150%; opacity: 0; transform: translateX(-50%) rotate(-45deg); }
        }
        @keyframes stamp {
          0% { transform: translate(-50%, -50%) scale(3); opacity: 0; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
      `}</style>

    </div>
  );
};