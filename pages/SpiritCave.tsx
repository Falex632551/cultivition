import React, { useState, useEffect, useRef } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { StatType } from '../types';
import { Wind, Volume2, Moon, Sparkles, Flame, Cloud, Circle, Play, X, Feather, Droplets, Zap } from 'lucide-react';

// --- Types & Constants ---

type BreathPhase = 'INHALE' | 'HOLD_IN' | 'EXHALE' | 'HOLD_OUT';

interface CultivationManual {
  id: string;
  name: string;
  subTitle: string;
  description: string;
  element: 'WIND' | 'FIRE' | 'VOID' | 'WATER';
  timings: [number, number, number, number]; // Inhale, Hold, Exhale, Empty
  color: string;
  glowColor: string;
  icon: React.ElementType;
}

const MANUALS: CultivationManual[] = [
  { 
    id: 'azure_cloud', 
    name: 'Azure Cloud Scripture', 
    subTitle: 'Tranquil Spirit (4-7-8)',
    description: 'Drift like a cloud. Good for calming the heart demons and deep relaxation.',
    element: 'WIND', 
    timings: [4, 7, 8, 0],
    color: 'text-sky-600',
    glowColor: 'shadow-[0_0_50px_rgba(56,189,248,0.5)]',
    icon: Cloud
  },
  { 
    id: 'vermilion_phoenix', 
    name: 'Vermilion Phoenix Breath', 
    subTitle: 'Vitality Surge (4-4-4-4)',
    description: 'Ignite the dantian. Balances the flow of Qi and sharpens focus.',
    element: 'FIRE', 
    timings: [4, 4, 4, 4],
    color: 'text-orange-600',
    glowColor: 'shadow-[0_0_50px_rgba(249,115,22,0.5)]',
    icon: Flame
  },
  { 
    id: 'void_heart', 
    name: 'Void Heart Sutra', 
    subTitle: 'Mind Emptying (5-0-5-0)',
    description: 'Return to nothingness. Rhythmically cycles Qi to gather raw energy.',
    element: 'VOID', 
    timings: [5, 0, 5, 0],
    color: 'text-purple-600',
    glowColor: 'shadow-[0_0_50px_rgba(192,132,252,0.5)]',
    icon: Circle
  },
  { 
    id: 'tranquil_lake', 
    name: 'Tranquil Lake Art', 
    subTitle: 'Steady Flow (6-0-6-0)',
    description: 'Still waters run deep. Slow, deliberate breaths to expand capacity.',
    element: 'WATER', 
    timings: [6, 0, 6, 0],
    color: 'text-cyan-600',
    glowColor: 'shadow-[0_0_50px_rgba(34,211,238,0.5)]',
    icon: Droplets
  }
];

const SOUNDS = {
  bell: 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73467.mp3', // Start/End
  ambience: 'https://cdn.pixabay.com/download/audio/2022/08/02/audio_884fe92c21.mp3', // Deep drone
  exhale: 'https://cdn.pixabay.com/download/audio/2022/03/09/audio_8741d4c222.mp3', // Soft tick
};

// --- Main Component ---

export const SpiritCave: React.FC = () => {
  const { addActivity } = useCultivation();
  
  // View State
  const [view, setView] = useState<'SETUP' | 'MEDITATE' | 'SUMMARY'>('SETUP');

  // Config State
  const [duration, setDuration] = useState(10); // Minutes
  const [selectedManual, setSelectedManual] = useState<CultivationManual>(MANUALS[0]);
  const [isMuted, setIsMuted] = useState(false);

  // Runtime State
  const [timeLeft, setTimeLeft] = useState(0);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('INHALE');
  const [sessionQi, setSessionQi] = useState(0);

  // Refs
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- Audio Init ---
  useEffect(() => {
    Object.entries(SOUNDS).forEach(([key, src]) => {
      audioRefs.current[key] = new Audio(src);
    });
    audioRefs.current['ambience'].loop = true;
    audioRefs.current['ambience'].volume = 0.3;
    
    return () => {
      Object.values(audioRefs.current).forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
      });
    };
  }, []);

  // --- Timer & Breath Engine ---
  useEffect(() => {
    if (view === 'MEDITATE') {
      // Start Audio
      if (!isMuted) {
        audioRefs.current['bell'].play().catch(() => {});
        audioRefs.current['ambience'].play().catch(() => {});
      }

      // Initial State
      setBreathPhase('INHALE');

      // Main Loop
      let totalSeconds = duration * 60;
      let phaseIndex = 0; // 0=In, 1=Hold, 2=Out, 3=Hold
      let currentPhaseTime = 0;

      timerRef.current = setInterval(() => {
        // 1. Global Timer
        setTimeLeft(prev => {
          if (prev <= 1) {
            finishSession();
            return 0;
          }
          return prev - 1;
        });

        // 2. Breath Logic
        const phases: BreathPhase[] = ['INHALE', 'HOLD_IN', 'EXHALE', 'HOLD_OUT'];
        const currentPhaseDuration = selectedManual.timings[phaseIndex];

        currentPhaseTime++;

        // If phase complete (or skipped if duration is 0)
        if (currentPhaseTime >= currentPhaseDuration) {
          currentPhaseTime = 0;
          
          // Find next phase with > 0 duration
          let nextIndex = (phaseIndex + 1) % 4;
          while (selectedManual.timings[nextIndex] === 0) {
            nextIndex = (nextIndex + 1) % 4;
          }
          
          phaseIndex = nextIndex;
          setBreathPhase(phases[phaseIndex]);
        }

        // 3. Qi Accumulation (Visual Feedback)
        setSessionQi(prev => prev + (0.5 + (Math.random() * 0.2)));

      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      audioRefs.current['ambience'].pause();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [view]);

  const startSession = () => {
    setTimeLeft(duration * 60);
    setSessionQi(0);
    setView('MEDITATE');
  };

  const finishSession = () => {
    if (!isMuted) audioRefs.current['bell'].play().catch(() => {});
    setView('SUMMARY');
  };

  const saveLog = () => {
    addActivity(
      StatType.SPI, 
      duration, 
      `Cultivated: ${selectedManual.name}. Accumulated ${Math.floor(sessionQi)} Qi traces.`, 
      1.5
    );
    setView('SETUP');
  };

  // --- Helper Texts ---
  const getPhaseText = () => {
    switch (breathPhase) {
      case 'INHALE': return "Absorb Essence";
      case 'HOLD_IN': return "Condense Core";
      case 'EXHALE': return "Expel Impurities";
      case 'HOLD_OUT': return "Become Void";
    }
  };

  // --- RENDER ---
  return (
    <div className="h-full min-h-[calc(100vh-100px)] flex flex-col items-center justify-center relative overflow-hidden">
      
      {/* Background Ambience */}
      <div className={`absolute inset-0 z-0 transition-colors duration-1000 ${view === 'SETUP' ? 'bg-[#fffbf0]' : 'bg-gradient-to-b from-[#050505] to-[#1a1a1a]'}`}></div>
      
      {/* Dynamic Background Fog based on Manual (Only visible in meditate) */}
      <div className={`absolute inset-0 opacity-20 transition-opacity duration-1000 ${
         view === 'MEDITATE' ? 'opacity-30' : 'opacity-0'
      } ${
         selectedManual.element === 'FIRE' ? 'bg-orange-900' :
         selectedManual.element === 'WIND' ? 'bg-sky-900' :
         selectedManual.element === 'WATER' ? 'bg-cyan-900' : 'bg-purple-900'
      }`}></div>

      {/* --- VIEW: SETUP --- */}
      {view === 'SETUP' && (
        <div className="max-w-4xl w-full z-10 px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-8 h-full items-center">
           
           {/* Left: Configuration */}
           <div className="space-y-8">
              <div>
                <h2 className="text-4xl font-serif text-[#1a1a1a] mb-2 font-bold">Spirit Cave</h2>
                <p className="text-[#888] font-serif text-sm">"In stillness, the Dao reveals itself."</p>
              </div>

              {/* Manual Selection */}
              <div className="space-y-3">
                 <label className="text-[10px] uppercase text-[#aa3a3a] tracking-widest font-bold">Select Scripture</label>
                 <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                    {MANUALS.map(manual => {
                       const Icon = manual.icon;
                       const isSelected = selectedManual.id === manual.id;
                       return (
                          <button 
                            key={manual.id}
                            onClick={() => setSelectedManual(manual)}
                            className={`w-full p-4 border text-left transition-all duration-300 group relative overflow-hidden ink-card
                               ${isSelected 
                                 ? `border-[#aa3a3a] bg-[#aa3a3a]/5` 
                                 : 'border-[#ccc] bg-[#fff] hover:border-[#888]'}
                            `}
                          >
                             {/* Hover Glow */}
                             <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity ${manual.color.replace('text', 'bg')}`}></div>
                             
                             <div className="flex justify-between items-start relative z-10">
                                <div className="flex gap-4">
                                   <div className={`mt-1 ${isSelected ? manual.color : 'text-[#888]'} transition-colors`}>
                                      <Icon size={20} />
                                   </div>
                                   <div>
                                      <div className={`font-serif text-lg ${isSelected ? 'text-[#1a1a1a] font-bold' : 'text-[#555]'}`}>{manual.name}</div>
                                      <div className={`text-xs uppercase tracking-wider mb-1 ${isSelected ? manual.color : 'text-[#888]'}`}>{manual.subTitle}</div>
                                      <div className="text-[10px] text-[#666] leading-relaxed max-w-[250px]">{manual.description}</div>
                                   </div>
                                </div>
                                {isSelected && <Sparkles size={16} className="text-[#aa3a3a]" />}
                             </div>
                          </button>
                       );
                    })}
                 </div>
              </div>

              {/* Time */}
              <div className="space-y-3">
                 <label className="text-[10px] uppercase text-[#aa3a3a] tracking-widest font-bold">Incense Burn Time</label>
                 <div className="flex gap-2">
                    {[5, 10, 20, 30, 60].map(m => (
                       <button 
                         key={m} 
                         onClick={() => setDuration(m)}
                         className={`flex-1 py-2 border text-sm font-serif transition-all
                            ${duration === m ? 'border-[#aa3a3a] text-[#aa3a3a] bg-[#aa3a3a]/10' : 'border-[#ccc] text-[#555] bg-[#fff] hover:text-[#1a1a1a]'}
                         `}
                       >
                          {m}m
                       </button>
                    ))}
                 </div>
              </div>

              <div className="flex gap-4 pt-4">
                 <button 
                   onClick={startSession}
                   className="flex-1 btn-seal py-4 text-white font-bold uppercase tracking-widest hover:scale-[1.02] shadow-lg"
                 >
                    Begin Cultivation
                 </button>
                 <button 
                   onClick={() => setIsMuted(!isMuted)}
                   className={`px-4 border bg-[#fff] ${isMuted ? 'border-red-500 text-red-500' : 'border-[#ccc] text-[#555]'}`}
                 >
                    {isMuted ? <Volume2 size={20} className="line-through opacity-50"/> : <Volume2 size={20}/>}
                 </button>
              </div>
           </div>

           {/* Right: Preview Visual */}
           <div className="hidden md:flex flex-col items-center justify-center relative h-full">
              <div className={`w-64 h-64 rounded-full border border-[#e0dad0] flex items-center justify-center relative bg-[#fff]`}>
                 <div className={`absolute inset-0 rounded-full opacity-20 animate-pulse ${selectedManual.glowColor}`}></div>
                 <selectedManual.icon size={64} className={`animate-[drift_3s_infinite_alternate] ${selectedManual.color}`} />
                 <div className="absolute -bottom-12 text-xs uppercase tracking-[0.3em] text-[#888] text-center">
                    Attribute: {selectedManual.element}
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* --- VIEW: MEDITATE --- */}
      {view === 'MEDITATE' && (
        <div className="flex flex-col items-center justify-center w-full h-full relative z-20">
           
           {/* Top Info */}
           <div className="absolute top-12 text-center w-full px-8 flex justify-between items-start">
              <div className="text-left">
                 <div className="text-[10px] uppercase text-[#888] tracking-widest">Scripture</div>
                 <div className={`font-serif text-lg ${selectedManual.color}`}>{selectedManual.name}</div>
              </div>
              <button onClick={() => setView('SETUP')} className="text-[#888] hover:text-red-500 transition-colors"><X size={24}/></button>
           </div>

           {/* Central Breath Visualizer (The Core) */}
           <div className="relative w-96 h-96 flex items-center justify-center">
              
              {/* Expanding Rings */}
              <div 
                 className={`absolute inset-0 rounded-full border border-current opacity-20 transition-all duration-[4000ms] ease-in-out ${selectedManual.color}`}
                 style={{ 
                    transform: breathPhase === 'INHALE' || breathPhase === 'HOLD_IN' ? 'scale(1.2)' : 'scale(0.8)',
                    opacity: breathPhase === 'HOLD_IN' ? 0.5 : 0.1
                 }}
              />
              <div 
                 className={`absolute inset-12 rounded-full border-2 border-dashed border-current opacity-30 animate-[spin_30s_linear_infinite] ${selectedManual.color}`}
              />

              {/* Main Core Orb */}
              <div 
                 className={`relative rounded-full shadow-[0_0_80px_currentColor] transition-all duration-[4000ms] ease-in-out flex items-center justify-center ${selectedManual.color} ${selectedManual.glowColor}`}
                 style={{ 
                    width: breathPhase === 'INHALE' || breathPhase === 'HOLD_IN' ? '180px' : '100px',
                    height: breathPhase === 'INHALE' || breathPhase === 'HOLD_IN' ? '180px' : '100px',
                    backgroundColor: breathPhase === 'HOLD_IN' ? 'currentColor' : 'transparent',
                    borderWidth: '4px',
                    borderColor: 'currentColor',
                    opacity: breathPhase === 'HOLD_OUT' ? 0.3 : 1
                 }}
              >
                 <selectedManual.icon 
                    size={40} 
                    className={`text-white transition-opacity duration-1000 ${breathPhase === 'HOLD_IN' ? 'opacity-100' : 'opacity-50'}`} 
                 />
              </div>

              {/* Text Prompt */}
              <div className="absolute -bottom-24 text-center">
                 <h2 className="text-3xl font-serif text-[#e5e5e5] tracking-[0.2em] font-light animate-pulse transition-all duration-500">
                    {getPhaseText()}
                 </h2>
                 <p className="text-[10px] text-[#888] uppercase tracking-widest mt-2">
                    {breathPhase.replace('_', ' ')}
                 </p>
              </div>

           </div>

           {/* Stats Footer */}
           <div className="absolute bottom-12 w-full px-12 flex justify-between items-end">
              <div>
                 <div className="text-[10px] uppercase text-[#888] tracking-widest mb-1">Qi Gathered</div>
                 <div className="text-4xl font-serif text-emerald-400 tabular-nums drop-shadow-[0_0_10px_rgba(52,211,153,0.5)]">
                    {Math.floor(sessionQi)}
                 </div>
              </div>

              <div className="text-right">
                 <div className="text-[10px] uppercase text-[#888] tracking-widest mb-1">Time Remaining</div>
                 <div className="text-2xl font-serif text-[#e5e5e5] tabular-nums">
                    {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                 </div>
              </div>
           </div>

        </div>
      )}

      {/* --- VIEW: SUMMARY --- */}
      {view === 'SUMMARY' && (
        <div className="max-w-md w-full z-20 p-8 ink-card flex flex-col items-center text-center space-y-6">
           <div className="w-20 h-20 rounded-full border-2 border-emerald-500 bg-emerald-50 flex items-center justify-center mb-2">
              <Zap size={32} className="text-emerald-600" />
           </div>
           
           <div>
              <h2 className="text-3xl font-serif text-[#1a1a1a] mb-2 font-bold">Cultivation Complete</h2>
              <p className="text-[#888] text-sm">Your dantian is filled with new energy.</p>
           </div>

           <div className="grid grid-cols-2 gap-4 w-full bg-[#fff] p-4 border border-[#ccc]">
              <div>
                 <div className="text-[10px] uppercase text-[#555]">Time</div>
                 <div className="text-xl font-serif text-[#1a1a1a]">{duration} Min</div>
              </div>
              <div>
                 <div className="text-[10px] uppercase text-[#555]">Qi Gained</div>
                 <div className="text-xl font-serif text-emerald-600">+{Math.floor(sessionQi)}</div>
              </div>
           </div>

           <div className="w-full pt-4 border-t border-[#e0dad0]">
              <button 
                onClick={saveLog}
                className="w-full btn-seal py-3 text-white font-bold uppercase tracking-widest text-xs hover:scale-[1.02]"
              >
                 Absorb & Finish
              </button>
           </div>
        </div>
      )}

    </div>
  );
};