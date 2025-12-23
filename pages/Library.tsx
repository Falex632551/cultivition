import React, { useState, useEffect, useRef } from 'react';
import { useCultivation } from '../context/CultivationContext';
import { StatType, Deck, Flashcard } from '../types';
import { 
  Play, Pause, RotateCcw, 
  Volume2, BookOpen, 
  CloudRain, Music, 
  Plus, Edit3, Trash2, ArrowLeft,
  Brain, Scroll, Sword, 
  Trees, Coffee, VolumeX, Maximize2, Minimize2, Zap,
  Settings, SkipForward, Wind, Download, Upload
} from 'lucide-react';

// --- Types & Constants ---
type LibrarySection = 'PAVILION' | 'STUDY';
type PavilionMode = 'SHELF' | 'EDITOR' | 'FLASHCARD' | 'MATCHING';
type TimerStatus = 'IDLE' | 'RUNNING' | 'PAUSED';
type StudyPhase = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

interface AudioTrack {
  id: string;
  name: string;
  src: string;
  icon: React.ElementType;
}

const STUDY_SOUNDS: AudioTrack[] = [
  { id: 'rain', name: 'Mountain Rain', src: 'https://cdn.pixabay.com/download/audio/2022/07/04/audio_903f62eb34.mp3', icon: CloudRain },
  { id: 'zither', name: 'Daoist Zither', src: 'https://cdn.pixabay.com/download/audio/2022/03/09/audio_8741d4c222.mp3', icon: Music },
  { id: 'forest', name: 'Bamboo Grove', src: 'https://cdn.pixabay.com/download/audio/2022/08/02/audio_884fe92c21.mp3', icon: Trees },
  { id: 'brown', name: 'Ethereal Hum', src: 'https://cdn.pixabay.com/download/audio/2021/09/06/audio_031c26c046.mp3', icon: Wind },
];

const DEFAULT_DECKS: Deck[] = [
  {
    id: 'd1', title: 'Daoist Terms', coverStyle: 'GOLD', masteryLevel: 0,
    cards: [
      { id: 'c1', front: 'Qi (气)', back: 'Vital Energy / Breath', nextReview: 0, interval: 0, easeFactor: 2.5, mastery: 0 },
      { id: 'c2', front: 'Dantian (丹田)', back: 'Elixir Field / Energy Center', nextReview: 0, interval: 0, easeFactor: 2.5, mastery: 0 },
      { id: 'c3', front: 'Jing (精)', back: 'Essence', nextReview: 0, interval: 0, easeFactor: 2.5, mastery: 0 },
    ]
  }
];

export const Library: React.FC = () => {
  const { addActivity } = useCultivation();
  
  // --- Global State ---
  const [activeSection, setActiveSection] = useState<LibrarySection>('PAVILION');
  const [pavilionMode, setPavilionMode] = useState<PavilionMode>('SHELF');
  
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [decks, setDecks] = useState<Deck[]>(() => {
    const saved = localStorage.getItem('library_decks');
    return saved ? JSON.parse(saved) : DEFAULT_DECKS;
  });

  useEffect(() => {
    localStorage.setItem('library_decks', JSON.stringify(decks));
  }, [decks]);


  // ----------------------------------------------------------------
  // SECTION 1: SECLUDED STUDY (HEAVENLY CIRCULATION / POMODORO)
  // ----------------------------------------------------------------
  const RenderStudyRoom = () => {
    const [status, setStatus] = useState<TimerStatus>('IDLE');
    const [phase, setPhase] = useState<StudyPhase>('FOCUS');
    const [cycleCount, setCycleCount] = useState(0); // 0 to 4
    
    // Config
    const [studyConfig, setStudyConfig] = useState({
      focus: 25,
      shortBreak: 5,
      longBreak: 15
    });
    const [showConfig, setShowConfig] = useState(false);

    const [studyTopic, setStudyTopic] = useState('');
    const [timeLeft, setTimeLeft] = useState(studyConfig.focus * 60);
    const [totalDuration, setTotalDuration] = useState(studyConfig.focus * 60); 
    
    const [intensity, setIntensity] = useState<1 | 1.5 | 2>(1); // Multiplier
    const [activeSound, setActiveSound] = useState<string | null>(null);
    const [volume, setVolume] = useState(0.5);
    const [isZenMode, setIsZenMode] = useState(false);
    
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Audio Control
    useEffect(() => {
      if (activeSound) {
        if (!audioRef.current) {
          audioRef.current = new Audio();
          audioRef.current.loop = true;
        }
        const track = STUDY_SOUNDS.find(t => t.id === activeSound);
        if (track && audioRef.current.src !== track.src) {
          audioRef.current.src = track.src;
          audioRef.current.play().catch(() => {});
        } else if (audioRef.current.paused) {
           audioRef.current.play().catch(() => {});
        }
        audioRef.current.volume = volume;
      } else {
        if (audioRef.current) {
          audioRef.current.pause();
        }
      }
      return () => {
        if (!activeSound && audioRef.current) audioRef.current.pause();
      };
    }, [activeSound, volume]);

    useEffect(() => {
      if (status === 'RUNNING') {
        timerRef.current = setInterval(() => {
           setTimeLeft(prev => {
             if (prev <= 1) {
               handlePhaseComplete();
               return 0;
             }
             return prev - 1;
           });
        }, 1000);
      } else {
        if (timerRef.current) clearInterval(timerRef.current);
      }
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [status]);

    const handlePhaseComplete = () => {
       setStatus('IDLE');
       new Audio('https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73467.mp3').play();

       if (phase === 'FOCUS') {
          const topic = studyTopic.trim() || "Ancient Texts";
          const minutes = studyConfig.focus;
          addActivity(StatType.INT, minutes, `Studied: ${topic} (${intensity === 2 ? 'Enlightenment' : intensity === 1.5 ? 'Focused' : 'Casual'})`, intensity);
          
          const newCycle = cycleCount + 1;
          setCycleCount(newCycle);

          if (newCycle >= 4) {
             setPhase('LONG_BREAK');
             setTotalDuration(studyConfig.longBreak * 60);
             setTimeLeft(studyConfig.longBreak * 60);
             alert("Cycle Complete! Your meridians are full. Enter the Void State (Long Break).");
          } else {
             setPhase('SHORT_BREAK');
             setTotalDuration(studyConfig.shortBreak * 60);
             setTimeLeft(studyConfig.shortBreak * 60);
          }
       } else {
          if (phase === 'LONG_BREAK') {
             setCycleCount(0); // Reset cycle
          }
          setPhase('FOCUS');
          setTotalDuration(studyConfig.focus * 60);
          setTimeLeft(studyConfig.focus * 60);
          alert("Meditation complete. Prepare to absorb essence again.");
       }
    };

    const skipPhase = () => {
       setStatus('IDLE');
       handlePhaseComplete();
    };

    const resetTimer = () => {
      setStatus('IDLE');
      setPhase('FOCUS');
      setCycleCount(0);
      setTotalDuration(studyConfig.focus * 60);
      setTimeLeft(studyConfig.focus * 60);
    };

    const formatTime = (s: number) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
    const isBreak = phase === 'SHORT_BREAK' || phase === 'LONG_BREAK';

    return (
      <div className={`flex flex-col items-center justify-center min-h-[500px] animate-fade-in relative transition-all duration-700 ${isZenMode ? 'scale-110' : ''}`}>
         
         {status !== 'IDLE' && (
            <button 
              onClick={() => setIsZenMode(!isZenMode)}
              className="absolute top-0 right-0 p-2 text-[#888] hover:text-[#aa3a3a] transition-colors z-50"
              title="Zen Mode"
            >
               {isZenMode ? <Minimize2 size={20}/> : <Maximize2 size={20}/>}
            </button>
         )}

         <div className={`absolute top-0 w-full text-center transition-opacity duration-500 ${isZenMode ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <h3 className="text-[#aa3a3a] font-serif tracking-widest text-sm mb-1 font-bold">Heavenly Circulation</h3>
            <p className="text-[#555] text-xs font-serif italic">
               {phase === 'FOCUS' ? 'Absorb Essence' : 'Regulate Breath'}
            </p>
         </div>

         {/* --- CONFIGURATION PHASE --- */}
         {status === 'IDLE' && cycleCount === 0 && phase === 'FOCUS' && !isZenMode && (
           <div className="w-full max-w-lg mt-12 space-y-6 z-10">
              <div className="ink-card p-6 space-y-6">
                 {/* Topic */}
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-[#888] uppercase tracking-wider">Scripture / Topic</label>
                    <input 
                      type="text" 
                      value={studyTopic}
                      onChange={(e) => setStudyTopic(e.target.value)}
                      placeholder="What are you studying?"
                      className="w-full bg-[#fff] border border-[#ccc] rounded text-[#1a1a1a] px-3 py-2 focus:outline-none focus:border-[#aa3a3a]"
                    />
                 </div>

                 {/* Intensity */}
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-[#888] uppercase tracking-wider">Focus Intensity</label>
                    <div className="flex gap-2">
                       {[
                         { val: 1, label: 'Casual', icon: Coffee }, 
                         { val: 1.5, label: 'Focused', icon: Brain }, 
                         { val: 2, label: 'Deep', icon: Zap }
                       ].map((opt) => (
                          <button 
                             key={opt.label}
                             onClick={() => setIntensity(opt.val as any)}
                             className={`flex-1 py-3 border rounded-lg flex flex-col items-center gap-2 transition-all
                                ${intensity === opt.val 
                                  ? 'border-[#aa3a3a] bg-[#aa3a3a]/10 text-[#aa3a3a]' 
                                  : 'border-[#ccc] bg-[#fff] text-[#888] hover:border-[#aa3a3a]'}
                             `}
                          >
                             <opt.icon size={16} />
                             <span className="text-xs font-bold uppercase">{opt.label}</span>
                          </button>
                       ))}
                    </div>
                 </div>

                 {/* Settings */}
                 <div className="space-y-2">
                    <div className="flex justify-between items-center">
                       <label className="text-xs font-bold text-[#888] uppercase tracking-wider">Timer Settings</label>
                       <button onClick={() => setShowConfig(!showConfig)} className="text-[#555] hover:text-[#aa3a3a]"><Settings size={14}/></button>
                    </div>
                    
                    {showConfig ? (
                       <div className="grid grid-cols-3 gap-3">
                          <div>
                             <span className="text-[10px] text-[#888] uppercase block mb-1">Focus</span>
                             <input type="number" value={studyConfig.focus} onChange={(e) => {
                                const val = parseInt(e.target.value) || 25;
                                setStudyConfig({...studyConfig, focus: val});
                                setTimeLeft(val * 60);
                                setTotalDuration(val * 60);
                             }} className="w-full bg-[#fff] border border-[#ccc] rounded text-[#1a1a1a] p-1 text-center"/>
                          </div>
                          <div>
                             <span className="text-[10px] text-[#888] uppercase block mb-1">Short</span>
                             <input type="number" value={studyConfig.shortBreak} onChange={(e) => setStudyConfig({...studyConfig, shortBreak: parseInt(e.target.value) || 5})} className="w-full bg-[#fff] border border-[#ccc] rounded text-[#1a1a1a] p-1 text-center"/>
                          </div>
                          <div>
                             <span className="text-[10px] text-[#888] uppercase block mb-1">Long</span>
                             <input type="number" value={studyConfig.longBreak} onChange={(e) => setStudyConfig({...studyConfig, longBreak: parseInt(e.target.value) || 15})} className="w-full bg-[#fff] border border-[#ccc] rounded text-[#1a1a1a] p-1 text-center"/>
                          </div>
                       </div>
                    ) : (
                       <div className="flex gap-2">
                          <div className="flex-1 py-2 bg-[#fffbf0] border border-[#e0dad0] rounded text-[#555] text-xs text-center">{studyConfig.focus}m Focus</div>
                          <div className="flex-1 py-2 bg-[#fffbf0] border border-[#e0dad0] rounded text-[#555] text-xs text-center">{studyConfig.shortBreak}m / {studyConfig.longBreak}m Break</div>
                       </div>
                    )}
                 </div>

                 {/* Sound */}
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-[#888] uppercase tracking-wider flex justify-between">
                       <span>Ambience</span>
                       <div className="flex items-center gap-2">
                          <Volume2 size={12}/> 
                          <input 
                             type="range" min="0" max="1" step="0.1" 
                             value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))}
                             className="w-16 h-1 accent-[#aa3a3a] bg-[#ccc] rounded-lg appearance-none cursor-pointer"
                          />
                       </div>
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                       <button 
                          onClick={() => setActiveSound(null)}
                          className={`p-2 border rounded-lg flex items-center justify-center ${!activeSound ? 'border-red-500 text-red-500 bg-red-500/10' : 'border-[#ccc] bg-[#fff] text-[#888]'}`}
                       >
                          <VolumeX size={16}/>
                       </button>
                       {STUDY_SOUNDS.map(s => (
                          <button 
                             key={s.id}
                             onClick={() => setActiveSound(activeSound === s.id ? null : s.id)}
                             className={`p-2 border rounded-lg flex items-center justify-center transition-all
                                ${activeSound === s.id 
                                   ? 'border-[#aa3a3a] text-[#aa3a3a] bg-[#aa3a3a]/10' 
                                   : 'border-[#ccc] bg-[#fff] text-[#888] hover:border-[#aa3a3a]'}
                             `}
                          >
                             <s.icon size={16}/>
                          </button>
                       ))}
                    </div>
                 </div>
              </div>
              
              <button 
                onClick={() => setStatus('RUNNING')}
                className="w-full btn-seal py-4 text-white font-bold uppercase tracking-widest shadow-lg"
              >
                 Begin Session
              </button>
           </div>
         )}

         {/* --- ACTIVE PHASE --- */}
         {(status !== 'IDLE' || cycleCount > 0 || phase !== 'FOCUS') && (
           <div className="flex flex-col items-center w-full mt-8 relative z-10">
              
              <div className={`text-center mb-8 transition-opacity duration-500 ${isZenMode ? 'opacity-50' : ''}`}>
                 <div className="text-[#1a1a1a] text-xl font-medium font-serif">
                    {studyTopic || "Focus Mode"}
                 </div>
                 <div className={`text-xs uppercase tracking-widest mt-2 font-bold ${isBreak ? 'text-emerald-600' : 'text-red-600'}`}>
                    {phase === 'FOCUS' ? 'Focusing' : 'Resting'}
                 </div>
              </div>

              {/* Meridian Cycle Tracker */}
              <div className={`flex gap-3 mb-10 transition-opacity ${isZenMode ? 'opacity-0' : 'opacity-100'}`}>
                 {[0, 1, 2, 3].map(i => (
                    <div key={i} className={`w-3 h-3 rounded-full border border-[#ccc] transition-all duration-300 ${i < cycleCount ? 'bg-[#aa3a3a] border-[#aa3a3a]' : 'bg-[#fff]'}`}></div>
                 ))}
              </div>

              {/* Visualizer (Simplified) */}
              <div className="relative w-[280px] h-[280px] flex items-center justify-center mb-10">
                  {/* Progress Ring */}
                  <div className="absolute inset-0">
                     <svg className="w-full h-full transform -rotate-90">
                        <circle cx="140" cy="140" r="130" fill="transparent" stroke="#e0dad0" strokeWidth="4" />
                        <circle 
                           cx="140" cy="140" r="130" fill="transparent" 
                           stroke={isBreak ? '#10b981' : '#aa3a3a'} 
                           strokeWidth="4" 
                           strokeDasharray={2 * Math.PI * 130}
                           strokeDashoffset={2 * Math.PI * 130 * (1 - (timeLeft / totalDuration))}
                           className="transition-all duration-1000 ease-linear"
                           strokeLinecap="round"
                        />
                     </svg>
                  </div>

                  {/* Timer Text */}
                  <div className={`absolute flex flex-col items-center ${isZenMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'} transition-opacity duration-300`}>
                     <div className="text-6xl font-bold text-[#1a1a1a] tabular-nums tracking-tight font-serif">{formatTime(timeLeft)}</div>
                     {status === 'PAUSED' && <div className="text-xs text-yellow-600 font-bold uppercase mt-2">Paused</div>}
                  </div>
              </div>
              
              {/* Controls */}
              <div className={`flex gap-6 z-10 transition-opacity duration-500 ${isZenMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
                  <button onClick={() => setStatus(status === 'RUNNING' ? 'PAUSED' : 'RUNNING')} className="w-16 h-16 rounded-full bg-[#aa3a3a] text-white flex items-center justify-center hover:scale-105 transition-transform shadow-lg">
                    {status === 'RUNNING' ? <Pause size={28}/> : <Play size={28} className="ml-1" />}
                  </button>
                  <button onClick={skipPhase} className="w-16 h-16 rounded-full bg-[#fff] border border-[#ccc] text-[#888] flex items-center justify-center hover:text-[#aa3a3a] hover:border-[#aa3a3a] transition-colors" title="Skip">
                    <SkipForward size={24}/>
                  </button>
                  <button onClick={resetTimer} className="w-16 h-16 rounded-full bg-[#fff] border border-[#ccc] text-[#888] flex items-center justify-center hover:text-red-500 hover:border-red-500 transition-colors" title="Reset">
                    <RotateCcw size={24}/>
                  </button>
              </div>
           </div>
         )}
      </div>
    );
  };

  // ----------------------------------------------------------------
  // SECTION 2: PAVILION SHELF (Simplified UI)
  // ----------------------------------------------------------------
  
  const RenderEditor = () => {
    // ... [Logic same as before]
    const [deckTitle, setDeckTitle] = useState(activeDeck?.title || '');
    const [cards, setCards] = useState<Flashcard[]>(activeDeck?.cards || []);
    const [newFront, setNewFront] = useState('');
    const [newBack, setNewBack] = useState('');

    const saveDeck = () => {
       if (!deckTitle) return;
       const newDeck: Deck = {
         id: activeDeck?.id || Date.now().toString(),
         title: deckTitle,
         coverStyle: activeDeck?.coverStyle || 'GOLD',
         cards: cards,
         masteryLevel: activeDeck?.masteryLevel || 0
       };
       if (activeDeck) {
         setDecks(prev => prev.map(d => d.id === newDeck.id ? newDeck : d));
       } else {
         setDecks([...decks, newDeck]);
       }
       setPavilionMode('SHELF');
    };

    const addCard = () => {
      if (!newFront || !newBack) return;
      setCards([...cards, {
        id: Date.now().toString(),
        front: newFront,
        back: newBack,
        nextReview: 0, interval: 0, easeFactor: 2.5, mastery: 0
      }]);
      setNewFront('');
      setNewBack('');
    };

    return (
      <div className="max-w-3xl mx-auto animate-fade-in text-[#1a1a1a]">
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#e0dad0]">
           <button onClick={() => setPavilionMode('SHELF')} className="text-[#888] hover:text-[#aa3a3a] flex items-center gap-2"><ArrowLeft size={16}/> Back</button>
           <h2 className="text-xl font-bold font-serif">Editor</h2>
           <button onClick={saveDeck} className="bg-[#aa3a3a] text-white px-4 py-1.5 rounded text-sm font-bold hover:bg-[#c53d3d]">Save</button>
        </div>

        <div className="space-y-6">
           <div className="ink-card p-6">
              <label className="text-xs font-bold text-[#888] uppercase tracking-wider block mb-2">Title</label>
              <input value={deckTitle} onChange={e => setDeckTitle(e.target.value)} className="w-full bg-[#fff] border border-[#ccc] rounded px-3 py-2 text-[#1a1a1a] focus:border-[#aa3a3a] outline-none font-serif" placeholder="Deck Name..." />
           </div>

           <div className="ink-card p-6">
              <div className="grid grid-cols-2 gap-4 mb-4">
                 <div>
                   <label className="text-xs font-bold text-[#888] uppercase tracking-wider block mb-2">Front</label>
                   <input value={newFront} onChange={e => setNewFront(e.target.value)} className="w-full bg-[#fff] border border-[#ccc] rounded px-3 py-2 text-[#1a1a1a] focus:border-[#aa3a3a] outline-none" placeholder="Term..." />
                 </div>
                 <div>
                   <label className="text-xs font-bold text-[#888] uppercase tracking-wider block mb-2">Back</label>
                   <input value={newBack} onChange={e => setNewBack(e.target.value)} className="w-full bg-[#fff] border border-[#ccc] rounded px-3 py-2 text-[#1a1a1a] focus:border-[#aa3a3a] outline-none" placeholder="Definition..." onKeyDown={e => e.key === 'Enter' && addCard()} />
                 </div>
              </div>
              <button onClick={addCard} className="w-full py-2 border border-dashed border-[#ccc] text-[#888] rounded hover:border-[#aa3a3a] hover:text-[#aa3a3a] transition-colors flex items-center justify-center gap-2">
                 <Plus size={14} /> Add Card
              </button>
           </div>

           <div className="space-y-2">
              {cards.map((c, i) => (
                 <div key={c.id} className="flex justify-between items-center p-3 bg-[#fff] rounded border border-[#e0dad0]">
                    <div className="flex gap-4 items-center">
                       <span className="text-[#888] font-mono text-xs">{i+1}</span>
                       <span className="text-[#1a1a1a] font-medium">{c.front}</span>
                       <span className="text-[#555] text-sm">{c.back}</span>
                    </div>
                    <button onClick={() => setCards(cards.filter(x => x.id !== c.id))} className="text-[#ccc] hover:text-red-500"><Trash2 size={14}/></button>
                 </div>
              ))}
           </div>
        </div>
      </div>
    );
  };

  const RenderFlashcard = () => {
    // ... [Logic same as before]
    if (!activeDeck) return null;
    const [queue, setQueue] = useState<Flashcard[]>(() => {
       const due = activeDeck.cards.filter(c => c.nextReview <= Date.now());
       return due.length > 0 ? due : activeDeck.cards.slice(0, 10);
    });
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [finished, setFinished] = useState(false);
    const currentCard = queue[currentIndex];

    const handleRate = (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
       let interval = currentCard.interval;
       let ease = currentCard.easeFactor;
       
       if (rating === 'AGAIN') { interval = 0; } 
       else if (rating === 'HARD') { interval = Math.max(1, interval * 1.2); ease = Math.max(1.3, ease - 0.15); } 
       else if (rating === 'GOOD') { interval = Math.max(1, interval * 2.5); } 
       else { interval = Math.max(1, interval * ease * 1.3); ease += 0.15; }

       const now = Date.now();
       const nextReview = now + (interval * 24 * 60 * 60 * 1000);
       const updatedCard = { ...currentCard, nextReview, interval, easeFactor: ease, mastery: Math.min(100, currentCard.mastery + 10) };
       const updatedDeck = { ...activeDeck, cards: activeDeck.cards.map(c => c.id === currentCard.id ? updatedCard : c) };
       setActiveDeck(updatedDeck);
       setDecks(prev => prev.map(d => d.id === updatedDeck.id ? updatedDeck : d));

       setIsFlipped(false);
       if (currentIndex < queue.length - 1) { setCurrentIndex(prev => prev + 1); } 
       else { setFinished(true); addActivity(StatType.INT, queue.length * 0.5, `Recited: ${activeDeck.title}`, 1); }
    };

    if (finished) {
       return (
         <div className="flex flex-col items-center justify-center min-h-[400px] text-center animate-fade-in text-[#1a1a1a]">
            <Scroll size={48} className="text-[#aa3a3a] mb-4" />
            <h3 className="text-2xl font-bold font-serif mb-2">Review Complete</h3>
            <button onClick={() => setPavilionMode('SHELF')} className="mt-6 px-6 py-2 bg-[#aa3a3a] text-white font-bold rounded hover:bg-[#c53d3d]">Return to Shelf</button>
         </div>
       );
    }

    return (
       <div className="flex flex-col items-center max-w-2xl mx-auto h-[500px] relative animate-fade-in text-[#1a1a1a]">
          <button onClick={() => setPavilionMode('SHELF')} className="absolute top-0 left-0 text-[#888] hover:text-[#aa3a3a] flex gap-2 items-center"><ArrowLeft size={16}/> Quit</button>
          <div className="w-full flex justify-between items-center mb-6 mt-8">
             <span className="text-xs uppercase tracking-widest text-[#aa3a3a] font-bold">Card {currentIndex + 1} / {queue.length}</span>
             <span className="text-xs text-[#555] font-serif">{activeDeck.title}</span>
          </div>

          <div className="relative w-full flex-1 perspective-1000 cursor-pointer group" onClick={() => setIsFlipped(!isFlipped)}>
             <div className={`relative w-full h-full transition-all duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                <div className="absolute inset-0 backface-hidden bg-[#fff] border border-[#e0dad0] rounded-xl shadow-lg flex flex-col items-center justify-center p-8">
                   <h2 className="text-4xl font-bold text-[#1a1a1a] text-center font-serif">{currentCard.front}</h2>
                   <p className="mt-8 text-[#888] text-xs uppercase tracking-widest">Tap to reveal</p>
                </div>
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#fff] border border-[#aa3a3a] rounded-xl shadow-lg flex flex-col items-center justify-center p-8">
                   <h2 className="text-3xl font-bold text-[#aa3a3a] text-center mb-4 font-serif">{currentCard.back}</h2>
                   <div className="w-12 h-1 bg-[#aa3a3a]/20 rounded-full mb-4"></div>
                   <p className="text-[#555] text-center text-sm">"{currentCard.front}"</p>
                </div>
             </div>
          </div>

          <div className={`mt-8 grid grid-cols-4 gap-4 w-full transition-opacity duration-300 ${!isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
             {['AGAIN', 'HARD', 'GOOD', 'EASY'].map((rate) => (
               <button key={rate} onClick={(e) => { e.stopPropagation(); handleRate(rate as any); }} className="p-3 border border-[#ccc] bg-[#fff] rounded hover:bg-[#fffbf0] text-xs font-bold text-[#333] uppercase hover:border-[#aa3a3a]">{rate}</button>
             ))}
          </div>
       </div>
    );
  };

  const RenderMatching = () => {
    // ... [Logic same as before]
    if (!activeDeck) return null;
    const [tiles, setTiles] = useState<any[]>([]);
    const [selected, setSelected] = useState<number | null>(null);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(60);
    const [gameOver, setGameOver] = useState(false);

    useEffect(() => {
       const gameCards = activeDeck.cards.slice(0, 6);
       const items = [
          ...gameCards.map(c => ({ id: c.id+'-f', content: c.front, type: 'FRONT', matchId: c.id, matched: false, shake: false })),
          ...gameCards.map(c => ({ id: c.id+'-b', content: c.back, type: 'BACK', matchId: c.id, matched: false, shake: false }))
       ].sort(() => Math.random() - 0.5);
       setTiles(items);
    }, []);

    useEffect(() => {
       if (timeLeft > 0 && !gameOver && tiles.some(t => !t.matched)) {
          const t = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
          return () => clearTimeout(t);
       } else if ((timeLeft === 0 || !tiles.some(t => !t.matched)) && !gameOver) {
          setGameOver(true);
          if (tiles.every(t => t.matched)) addActivity(StatType.INT, 1, `Won Duel: ${activeDeck.title}`, 1.5);
       }
    }, [timeLeft, gameOver, tiles]);

    const handleSelect = (idx: number) => {
       if (gameOver || tiles[idx].matched || selected === idx) return;
       if (selected === null) { setSelected(idx); } else {
          const first = tiles[selected];
          const second = tiles[idx];
          if (first.matchId === second.matchId) {
             setTiles(prev => prev.map((t, i) => (i === selected || i === idx) ? { ...t, matched: true } : t));
             setScore(prev => prev + 100 + (timeLeft * 2));
          } else {
             setTiles(prev => prev.map((t, i) => (i === selected || i === idx) ? { ...t, shake: true } : t));
             setTimeout(() => { setTiles(prev => prev.map(t => ({...t, shake: false}))); }, 500);
             setScore(prev => Math.max(0, prev - 50));
             setTimeLeft(prev => Math.max(0, prev - 5));
          }
          setSelected(null);
       }
    };

    if (gameOver) {
       return (
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center animate-fade-in text-[#1a1a1a]">
             <Sword size={48} className="text-[#aa3a3a] mb-4" />
             <h3 className="text-2xl font-bold font-serif mb-2">{tiles.every(t => t.matched) ? "Victory" : "Time's Up"}</h3>
             <p className="text-4xl text-[#aa3a3a] font-bold mb-8">{score} Pts</p>
             <button onClick={() => setPavilionMode('SHELF')} className="px-6 py-2 bg-[#aa3a3a] text-white font-bold rounded">Exit</button>
          </div>
       );
    }

    return (
       <div className="max-w-4xl mx-auto h-[600px] relative flex flex-col animate-fade-in">
          <div className="flex justify-between items-center mb-6 px-4">
             <button onClick={() => setPavilionMode('SHELF')} className="text-[#888] hover:text-[#aa3a3a]"><ArrowLeft/></button>
             <div className="flex gap-8">
                <div className="text-center">
                   <div className="text-[10px] uppercase text-[#555] font-bold">Time</div>
                   <div className={`text-2xl font-mono ${timeLeft < 10 ? 'text-red-500' : 'text-[#1a1a1a]'}`}>{timeLeft}s</div>
                </div>
                <div className="text-center">
                   <div className="text-[10px] uppercase text-[#555] font-bold">Score</div>
                   <div className="text-2xl font-mono text-[#aa3a3a]">{score}</div>
                </div>
             </div>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-4 gap-3 flex-1">
             {tiles.map((tile, i) => (
                <button key={tile.id} onClick={() => handleSelect(i)} className={`
                    relative rounded-lg border-2 flex items-center justify-center p-2 text-center transition-all duration-200
                    ${tile.matched ? 'opacity-0 pointer-events-none scale-50' : 'opacity-100'}
                    ${tile.shake ? 'animate-pulse border-red-500' : ''}
                    ${selected === i ? 'border-[#aa3a3a] bg-[#aa3a3a]/10 text-[#aa3a3a]' : 'border-[#e0dad0] bg-[#fff] text-[#555] hover:border-[#ccc]'}
                  `}><span className="text-sm md:text-lg font-medium font-serif">{tile.content}</span></button>
             ))}
          </div>
       </div>
    );
  };

  const RenderShelf = () => {
    const importInputRef = useRef<HTMLInputElement>(null);

    const handleExportLibrary = () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(decks));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `daoist_library_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
    };

    const handleImportLibrary = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedDecks = JSON.parse(e.target?.result as string);
          if (Array.isArray(importedDecks)) {
             // Basic validation: Check if items look like decks
             if (importedDecks.length > 0 && !importedDecks[0].cards) {
                alert("The scripture is corrupted. Cannot read.");
                return;
             }
             
             // Merge Strategy: Overwrite duplicates, append new
             const newDecks = [...decks];
             importedDecks.forEach((d: Deck) => {
                const idx = newDecks.findIndex(ex => ex.id === d.id);
                if (idx > -1) {
                   newDecks[idx] = d;
                } else {
                   newDecks.push(d);
                }
             });
             setDecks(newDecks);
             alert("Ancient scriptures restored successfully.");
          }
        } catch (err) {
          alert("Failed to decipher the ancient scroll.");
        }
      };
      reader.readAsText(file);
    };

    return (
      <div className="animate-fade-in">
           <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-xl font-bold text-[#1a1a1a] flex items-center gap-2 font-serif"><BookOpen size={20}/> Library</h3>
              
              <div className="flex items-center gap-3">
                 {/* Export/Import Buttons */}
                 <div className="flex gap-2 mr-4 border-r border-[#e0dad0] pr-4">
                    <button 
                      onClick={handleExportLibrary}
                      className="p-2 border border-[#ccc] rounded bg-[#fff] text-[#555] hover:border-[#aa3a3a] hover:text-[#aa3a3a] transition-colors"
                      title="Export Scriptures"
                    >
                       <Download size={16} />
                    </button>
                    <button 
                      onClick={() => importInputRef.current?.click()}
                      className="p-2 border border-[#ccc] rounded bg-[#fff] text-[#555] hover:border-[#aa3a3a] hover:text-[#aa3a3a] transition-colors"
                      title="Import Scriptures"
                    >
                       <Upload size={16} />
                    </button>
                    <input 
                      type="file" 
                      ref={importInputRef} 
                      onChange={handleImportLibrary} 
                      accept=".json" 
                      className="hidden" 
                    />
                 </div>

                 <button onClick={() => { setActiveDeck(null); setPavilionMode('EDITOR'); }} className="flex items-center gap-2 text-xs uppercase font-bold text-[#888] hover:text-[#aa3a3a]">
                    <Plus size={16}/> New Deck
                 </button>
              </div>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks.map(deck => (
                 <div key={deck.id} className="ink-card p-0 flex flex-col group relative overflow-hidden">
                    <div className="h-32 bg-[#fffbf0] flex items-center justify-center border-b border-[#e0dad0]">
                       <BookOpen size={40} className="text-[#ccc] group-hover:text-[#aa3a3a] transition-colors"/>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                       <h4 className="text-lg font-bold text-[#1a1a1a] mb-4 font-serif">{deck.title}</h4>
                       <div className="mt-auto grid grid-cols-2 gap-3">
                          <button onClick={() => { setActiveDeck(deck); setPavilionMode('FLASHCARD'); }} className="py-2 bg-[#f2f0e6] rounded text-[#555] text-xs font-bold uppercase hover:bg-[#e0dad0] transition-colors">Study</button>
                          <button onClick={() => { setActiveDeck(deck); setPavilionMode('MATCHING'); }} className="py-2 bg-[#f2f0e6] rounded text-[#555] text-xs font-bold uppercase hover:bg-[#e0dad0] transition-colors">Game</button>
                       </div>
                    </div>
                    {/* Hover Edit/Delete */}
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                       <button onClick={() => { setActiveDeck(deck); setPavilionMode('EDITOR'); }} className="p-1.5 bg-white border border-[#ccc] rounded text-[#555] hover:text-[#aa3a3a]"><Edit3 size={14}/></button>
                       <button onClick={() => setDecks(decks.filter(d => d.id !== deck.id))} className="p-1.5 bg-white border border-[#ccc] rounded text-[#555] hover:text-red-500"><Trash2 size={14}/></button>
                    </div>
                 </div>
              ))}
           </div>
      </div>
    );
  };

  // --- Main Render Structure ---
  return (
    <div className="min-h-screen relative pb-12">
       {/* Tab Switcher */}
       {pavilionMode === 'SHELF' && (
         <div className="flex justify-center gap-2 mb-8 bg-[#fff] p-1 rounded-xl w-fit mx-auto border border-[#ccc] shadow-sm">
            <button 
               onClick={() => setActiveSection('PAVILION')}
               className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all
                  ${activeSection === 'PAVILION' ? 'bg-[#aa3a3a] text-white shadow' : 'text-[#888] hover:text-[#1a1a1a]'}
               `}
            >
               Library
            </button>
            <button 
               onClick={() => setActiveSection('STUDY')}
               className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all
                  ${activeSection === 'STUDY' ? 'bg-[#aa3a3a] text-white shadow' : 'text-[#888] hover:text-[#1a1a1a]'}
               `}
            >
               Focus Timer
            </button>
         </div>
       )}

       <div className="relative z-10">
          {activeSection === 'STUDY' && <RenderStudyRoom />}
          {activeSection === 'PAVILION' && (
             <>
                {pavilionMode === 'SHELF' && <RenderShelf />}
                {pavilionMode === 'EDITOR' && <RenderEditor />}
                {pavilionMode === 'FLASHCARD' && <RenderFlashcard />}
                {pavilionMode === 'MATCHING' && <RenderMatching />}
             </>
          )}
       </div>
    </div>
  );
};