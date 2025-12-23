import React, { useState, useEffect, useRef } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { StatType } from '../types';
import { Sword, Flame, Scroll, Plus, Trash2, Play, Pause, RotateCcw, Save, X, Check, Activity, Shield, Clock, Music } from 'lucide-react';

// --- Types ---
type MoveType = 'TIME' | 'REPS';

interface MartialMove {
  id: string;
  name: string;
  type: MoveType;
  value: number; // Seconds or Rep Count
}

interface Scripture {
  id: string;
  title: string;
  description: string;
  rounds: number;
  moves: MartialMove[];
}

// --- Default Data ---
const PRESET_MOVES = [
  { name: 'Push-ups (Earth Stance)', type: 'REPS', defaultVal: 20 },
  { name: 'Squats (Mountain Stance)', type: 'REPS', defaultVal: 30 },
  { name: 'Plank (Iron Bridge)', type: 'TIME', defaultVal: 60 },
  { name: 'Lunges (Crane Step)', type: 'REPS', defaultVal: 20 },
  { name: 'High Knees (Wind Sprint)', type: 'TIME', defaultVal: 45 },
  { name: 'Meditation (Qi Recovery)', type: 'TIME', defaultVal: 30 },
];

const DEFAULT_SCRIPTURES: Scripture[] = [
  {
    id: 'basic_foundation',
    title: 'Foundation Forging',
    description: 'The basic set for body tempering.',
    rounds: 3,
    moves: [
      { id: 'm1', name: 'Push-ups (Earth Stance)', type: 'REPS', value: 15 },
      { id: 'm2', name: 'Squats (Mountain Stance)', type: 'REPS', value: 20 },
      { id: 'm3', name: 'Plank (Iron Bridge)', type: 'TIME', value: 45 },
    ]
  }
];

// --- Audio Assets ---
const SOUNDS = {
  gong: 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73467.mp3', // Start/End
  woodblock: 'https://cdn.pixabay.com/download/audio/2022/03/09/audio_8741d4c222.mp3', // Tick
  drum: 'https://cdn.pixabay.com/download/audio/2022/03/24/audio_07885565aa.mp3', // Phase Change
  flute: 'https://cdn.pixabay.com/download/audio/2021/08/09/audio_88447e769f.mp3', // Rest
};

export const Tempering: React.FC = () => {
  const { addActivity } = useCultivation();
  
  // View State
  const [view, setView] = useState<'PAVILION' | 'INSCRIBE' | 'ARENA'>('PAVILION');
  
  // Data State
  const [library, setLibrary] = useState<Scripture[]>(() => {
    const saved = localStorage.getItem('martial_scriptures');
    return saved ? JSON.parse(saved) : DEFAULT_SCRIPTURES;
  });
  
  // Builder State
  const [draftScripture, setDraftScripture] = useState<Scripture>({
    id: '', title: '', description: '', rounds: 3, moves: []
  });

  // Player State
  const [activeScripture, setActiveScripture] = useState<Scripture | null>(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [phase, setPhase] = useState<'WORK' | 'REST' | 'READY'>('READY');
  const [timer, setTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Audio Refs
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

  // --- Effects ---

  useEffect(() => {
    localStorage.setItem('martial_scriptures', JSON.stringify(library));
  }, [library]);

  useEffect(() => {
    // Preload sounds
    Object.entries(SOUNDS).forEach(([key, src]) => {
      audioRefs.current[key] = new Audio(src);
      audioRefs.current[key].volume = 0.4;
    });
  }, []);

  // Timer Logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (view === 'ARENA' && !isPaused && phase !== 'READY') {
      if (timer > 0) {
        interval = setInterval(() => {
          setTimer(prev => prev - 1);
          // Tick sound for last 5 seconds
          if (timer <= 5 && timer > 0) playSound('woodblock');
        }, 1000);
      } else {
        handlePhaseComplete();
      }
    }
    return () => clearInterval(interval);
  }, [view, isPaused, phase, timer]);

  // --- Audio Helpers ---
  const playSound = (key: string) => {
    if (audioRefs.current[key]) {
      audioRefs.current[key].currentTime = 0;
      audioRefs.current[key].play().catch(() => {});
    }
  };

  // --- Builder Functions ---
  const startInscribing = () => {
    setDraftScripture({
      id: Date.now().toString(),
      title: '',
      description: '',
      rounds: 3,
      moves: []
    });
    setView('INSCRIBE');
  };

  const addMoveToDraft = (preset: typeof PRESET_MOVES[0]) => {
    setDraftScripture(prev => ({
      ...prev,
      moves: [...prev.moves, {
        id: Date.now().toString(),
        name: preset.name,
        type: preset.type as MoveType,
        value: preset.defaultVal
      }]
    }));
  };

  const saveScripture = () => {
    if (!draftScripture.title) return;
    setLibrary([...library, draftScripture]);
    setView('PAVILION');
  };

  const deleteScripture = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLibrary(library.filter(s => s.id !== id));
  };

  // --- Arena Functions ---
  const enterArena = (scripture: Scripture) => {
    setActiveScripture(scripture);
    setCurrentRound(1);
    setCurrentMoveIndex(0);
    setPhase('READY');
    setTimer(5); // 5s countdown
    setIsPaused(false);
    setView('ARENA');
  };

  const handlePhaseComplete = () => {
    if (!activeScripture) return;

    if (phase === 'READY') {
      playSound('gong');
      setPhase('WORK');
      const move = activeScripture.moves[currentMoveIndex];
      setTimer(move.type === 'TIME' ? move.value : 0);
    } else if (phase === 'WORK') {
      // Finished a move
      playSound('flute');
      setPhase('REST');
      setTimer(15); // Default rest 15s
    } else if (phase === 'REST') {
      // Rest over, next move
      playSound('drum');
      const nextIndex = currentMoveIndex + 1;
      
      if (nextIndex < activeScripture.moves.length) {
        setCurrentMoveIndex(nextIndex);
        setPhase('WORK');
        const move = activeScripture.moves[nextIndex];
        setTimer(move.type === 'TIME' ? move.value : 0);
      } else {
        // Round Complete
        if (currentRound < activeScripture.rounds) {
          setCurrentRound(prev => prev + 1);
          setCurrentMoveIndex(0);
          setPhase('REST'); // Extended rest between rounds? keeping simple for now
          setTimer(30); // Long rest
        } else {
          finishWorkout();
        }
      }
    }
  };

  const manualCompleteRep = () => {
    handlePhaseComplete();
  };

  const finishWorkout = () => {
    if (!activeScripture) return;
    playSound('gong');
    const totalTime = activeScripture.moves.reduce((acc, m) => acc + (m.type === 'TIME' ? m.value : 30), 0) * activeScripture.rounds / 60;
    
    addActivity(StatType.STR, totalTime, `Cultivated: ${activeScripture.title}`, 1.2);
    setView('PAVILION');
  };

  // --- RENDER ---

  if (view === 'ARENA' && activeScripture) {
    const currentMove = activeScripture.moves[currentMoveIndex];
    const isReps = currentMove.type === 'REPS' && phase === 'WORK';
    
    return (
      <div className="fixed inset-0 z-50 bg-[#fffbf0] flex flex-col items-center justify-center animate-fade-in text-[#1a1a1a]">
        {/* Background Visuals */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper.png')] opacity-80 pointer-events-none"></div>
        <div className="absolute top-0 w-full h-1/2 bg-gradient-to-b from-[#aa3a3a]/5 to-transparent"></div>

        {/* Header Info */}
        <div className="absolute top-8 w-full px-8 flex justify-between items-center z-10">
           <div className="text-[#888] font-serif uppercase tracking-widest text-xs">
              Round {currentRound} / {activeScripture.rounds}
           </div>
           <button onClick={() => setView('PAVILION')} className="text-[#555] hover:text-[#aa3a3a]"><X size={24}/></button>
        </div>

        {/* Main Content */}
        <div className="relative z-10 flex flex-col items-center w-full max-w-md px-6">
           
           {/* Phase Label */}
           <div className={`text-xl font-serif uppercase tracking-[0.5em] mb-8 animate-pulse font-bold
              ${phase === 'WORK' ? 'text-[#aa3a3a]' : phase === 'REST' ? 'text-[#5c7a68]' : 'text-[#bcab88]'}
           `}>
              {phase === 'READY' ? 'Prepare Spirit' : phase === 'REST' ? 'Regulate Qi' : 'Martial Arts'}
           </div>

           {/* Central Visualization */}
           <div className="relative w-72 h-72 flex items-center justify-center mb-12">
              {/* Spinning Ring */}
              <div className={`absolute inset-0 rounded-full border-4 border-dashed transition-all duration-1000 opacity-20
                 ${phase === 'WORK' ? 'border-[#aa3a3a] animate-[spin_10s_linear_infinite]' : 
                   phase === 'REST' ? 'border-[#5c7a68] animate-[spin_15s_linear_infinite_reverse]' : 'border-[#bcab88]'}
              `}></div>
              
              {/* Incense Stick Effect (For Time) */}
              {!isReps && (
                <div className="absolute inset-0 flex items-end justify-center overflow-hidden rounded-full opacity-20">
                   <div 
                    className={`w-full transition-all duration-1000 ease-linear ${phase === 'REST' ? 'bg-[#5c7a68]' : 'bg-[#aa3a3a]'}`}
                    style={{ height: `${(timer / (phase === 'REST' ? 15 : currentMove.value || 1)) * 100}%` }}
                   ></div>
                </div>
              )}

              {/* Data Display */}
              <div className="z-10 text-center">
                 {phase === 'READY' || phase === 'REST' || !isReps ? (
                   <div className="text-8xl font-brush text-[#1a1a1a] tabular-nums">
                     {timer}
                   </div>
                 ) : (
                   <div className="flex flex-col items-center">
                     <div className="text-8xl font-brush text-[#1a1a1a] tabular-nums mb-2">{currentMove.value}</div>
                     <div className="text-xs text-[#aa3a3a] uppercase tracking-widest font-bold">Reps</div>
                   </div>
                 )}
              </div>
           </div>

           {/* Move Name */}
           <div className="text-center mb-12 min-h-[5rem]">
              <h2 className="text-3xl font-serif text-[#1a1a1a] mb-2 font-bold">
                {phase === 'REST' ? 'Rest & Recover' : phase === 'READY' ? 'Get Ready' : currentMove.name}
              </h2>
              {phase === 'WORK' && (
                 <p className="text-[#666] text-sm uppercase tracking-widest">
                   {isReps ? "Complete the forms" : "Hold the stance"}
                 </p>
              )}
           </div>

           {/* Controls */}
           <div className="flex gap-6">
              {isReps ? (
                 <button 
                   onClick={manualCompleteRep}
                   className="w-20 h-20 rounded-full bg-[#aa3a3a] text-white flex items-center justify-center hover:scale-105 transition-all shadow-lg"
                 >
                    <Check size={32} />
                 </button>
              ) : (
                <button 
                  onClick={() => setIsPaused(!isPaused)}
                  className="w-16 h-16 rounded-full border-2 border-[#1a1a1a] text-[#1a1a1a] flex items-center justify-center hover:bg-[#1a1a1a] hover:text-white transition-all"
                >
                   {isPaused ? <Play size={24} /> : <Pause size={24} />}
                </button>
              )}
           </div>
        </div>
      </div>
    );
  }

  // --- VIEW: INSCRIBE (BUILDER) ---
  if (view === 'INSCRIBE') {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 animate-fade-in text-[#1a1a1a]">
        <div className="flex items-center justify-between mb-8">
           <h2 className="text-3xl font-serif text-[#aa3a3a]">Inscribe Scripture</h2>
           <div className="flex gap-4">
              <button onClick={() => setView('PAVILION')} className="text-[#555] hover:text-[#aa3a3a] uppercase text-xs tracking-widest font-bold">Discard</button>
              <button onClick={saveScripture} className="btn-seal px-6 py-2 text-xs flex items-center gap-2">
                 <Save size={14}/> Seal
              </button>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Left: Settings & Moves */}
           <div className="lg:col-span-2 space-y-6">
              <div className="ink-card p-6 space-y-4">
                 <input 
                   type="text" 
                   value={draftScripture.title}
                   onChange={(e) => setDraftScripture({...draftScripture, title: e.target.value})}
                   placeholder="Name of the Art..."
                   className="w-full bg-transparent border-b-2 border-[#1a1a1a] text-2xl font-serif text-[#1a1a1a] focus:border-[#aa3a3a] outline-none pb-2 placeholder-[#ccc]"
                 />
                 <textarea 
                   value={draftScripture.description}
                   onChange={(e) => setDraftScripture({...draftScripture, description: e.target.value})}
                   placeholder="Description of the cultivation method..."
                   className="w-full bg-[#fff] border border-[#ccc] p-3 text-sm text-[#333] focus:border-[#aa3a3a] outline-none h-20 resize-none font-serif"
                 />
                 <div className="flex items-center gap-4">
                    <span className="text-xs uppercase text-[#666] tracking-widest font-bold">Cycles (Rounds)</span>
                    <input 
                      type="number" 
                      min="1" max="10"
                      value={draftScripture.rounds}
                      onChange={(e) => setDraftScripture({...draftScripture, rounds: parseInt(e.target.value)})}
                      className="w-16 bg-[#fff] border border-[#ccc] p-2 text-center text-[#1a1a1a]"
                    />
                 </div>
              </div>

              {/* Moves List (The Scroll) */}
              <div className="relative min-h-[400px] bg-[#fffbf0] border-y-8 border-[#3d4c53] shadow-lg p-8">
                 
                 {draftScripture.moves.length === 0 && (
                   <div className="text-center py-20 opacity-30 text-[#aa3a3a] font-serif italic text-xl">
                      The scroll is blank. Add forms from the right.
                   </div>
                 )}

                 <div className="space-y-4 relative z-10">
                    {draftScripture.moves.map((move, idx) => (
                       <div key={move.id} className="flex items-center gap-4 p-3 border-b border-[#e0dad0] group">
                          <span className="text-[#ccc] font-serif text-lg">{idx + 1}</span>
                          <div className="flex-1">
                             <div className="text-[#1a1a1a] font-serif text-lg font-bold">{move.name}</div>
                          </div>
                          <div className="flex items-center gap-2">
                             <input 
                               type="number" 
                               value={move.value}
                               onChange={(e) => {
                                  const newMoves = [...draftScripture.moves];
                                  newMoves[idx].value = parseInt(e.target.value);
                                  setDraftScripture({...draftScripture, moves: newMoves});
                               }}
                               className="w-16 bg-transparent text-right text-[#aa3a3a] font-serif text-xl border-b border-transparent focus:border-[#aa3a3a] outline-none"
                             />
                             <span className="text-[10px] uppercase text-[#666] tracking-widest w-8 text-right">
                                {move.type === 'TIME' ? 'Sec' : 'Reps'}
                             </span>
                          </div>
                          <button 
                            onClick={() => {
                               const newMoves = draftScripture.moves.filter((_, i) => i !== idx);
                               setDraftScripture({...draftScripture, moves: newMoves});
                            }}
                            className="text-[#ccc] hover:text-[#aa3a3a]"
                          >
                             <Trash2 size={16}/>
                          </button>
                       </div>
                    ))}
                 </div>
              </div>
           </div>

           {/* Right: Palette */}
           <div className="ink-card p-6 h-fit sticky top-8">
              <h3 className="text-xs uppercase text-[#aa3a3a] tracking-widest mb-4 border-b border-[#e0dad0] pb-2 font-bold">Martial Forms</h3>
              <div className="grid grid-cols-1 gap-2">
                 {PRESET_MOVES.map(preset => (
                    <button 
                      key={preset.name}
                      onClick={() => addMoveToDraft(preset)}
                      className="text-left p-3 hover:bg-[#aa3a3a]/5 border border-transparent hover:border-[#aa3a3a]/30 transition-all group"
                    >
                       <div className="text-[#333] font-serif text-sm group-hover:text-[#aa3a3a] font-bold">{preset.name}</div>
                       <div className="text-[10px] text-[#888] uppercase tracking-wide flex justify-between">
                          <span>{preset.type}</span>
                          <Plus size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#aa3a3a]" />
                       </div>
                    </button>
                 ))}
              </div>
           </div>
        </div>
      </div>
    );
  }

  // --- VIEW: PAVILION (LIBRARY) ---
  return (
    <div className="space-y-8 py-8">
      
      {/* Header */}
      <header className="flex flex-col items-center justify-center mb-8 text-center border-b border-[#e0dad0] pb-8">
        <div className="w-16 h-16 rounded-full bg-[#fce8e8] border border-[#aa3a3a] flex items-center justify-center mb-4 shadow-md">
           <Sword className="text-[#aa3a3a]" size={32} />
        </div>
        <h2 className="text-4xl font-serif text-[#1a1a1a] mb-2 font-bold">
          Martial Grounds
        </h2>
        <p className="text-[#666] font-serif italic max-w-lg">
          "Tempering the body is tempering the spirit. Select a scripture to begin cultivation."
        </p>
      </header>

      {/* Scripture Shelf */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {/* Create New Card */}
         <button 
           onClick={startInscribing}
           className="border-2 border-dashed border-[#ccc] bg-[#fff] hover:border-[#aa3a3a] hover:bg-[#fffbf0] transition-all p-8 flex flex-col items-center justify-center gap-4 group min-h-[250px] rounded-lg"
         >
            <div className="w-12 h-12 rounded-full border border-[#ccc] flex items-center justify-center text-[#ccc] group-hover:text-[#aa3a3a] group-hover:border-[#aa3a3a] transition-all">
               <Plus size={24} />
            </div>
            <span className="text-xs uppercase tracking-widest text-[#888] group-hover:text-[#aa3a3a] font-bold">Inscribe New Scroll</span>
         </button>

         {/* Scriptures */}
         {library.map(scripture => (
            <div 
              key={scripture.id} 
              className="ink-card p-0 group relative hover:-translate-y-1 transition-transform duration-300 flex flex-col"
            >
               {/* Decorative Spine */}
               <div className="h-2 w-full bg-[#aa3a3a]"></div>
               
               <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                     <div>
                        <h3 className="text-xl font-serif text-[#1a1a1a] group-hover:text-[#aa3a3a] transition-colors font-bold">{scripture.title}</h3>
                        <span className="text-[10px] text-[#888] uppercase tracking-widest font-bold">{scripture.moves.length} Forms • {scripture.rounds} Cycles</span>
                     </div>
                     <button onClick={(e) => deleteScripture(scripture.id, e)} className="text-[#ccc] hover:text-[#aa3a3a] transition-colors"><Trash2 size={16}/></button>
                  </div>
                  
                  <p className="text-sm text-[#555] font-serif mb-6 line-clamp-2 italic">{scripture.description}</p>
                  
                  <div className="mt-auto pt-4 border-t border-[#e0dad0] flex justify-between items-center">
                     <div className="flex gap-2">
                        {scripture.moves.slice(0, 3).map((m, i) => (
                           <div key={i} className={`w-1 h-6 bg-[#e0dad0] group-hover:bg-[#aa3a3a] transition-colors duration-500 delay-[${i*100}ms]`}></div>
                        ))}
                     </div>
                     <button 
                       onClick={() => enterArena(scripture)}
                       className="text-[#aa3a3a] border border-[#aa3a3a] px-4 py-2 text-xs uppercase tracking-widest font-bold hover:bg-[#aa3a3a] hover:text-white transition-all rounded-sm"
                     >
                        Cultivate
                     </button>
                  </div>
               </div>
            </div>
         ))}
      </div>
    </div>
  );
};