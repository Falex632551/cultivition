import React, { useState, useRef } from 'react';
import { BookOpen, Sword, Moon, Home, Activity, Settings, X, Upload, Image as ImageIcon, RotateCcw, Skull, Feather, Beaker, Briefcase, Store } from 'lucide-react';
import { useCultivation } from '../context/CultivationContext';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { stats, bgConfig, updateBgConfig, useItem } = useCultivation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tempUrl, setTempUrl] = useState('');

  const navItems = [
    { id: 'dashboard', icon: Home, label: 'Sect', ch: '宗门' },
    { id: 'market', icon: Store, label: 'Market', ch: '坊市' }, // New
    { id: 'dungeon', icon: Skull, label: 'Hunt', ch: '历练' },
    { id: 'alchemy', icon: Beaker, label: 'Alchemy', ch: '丹阁' }, 
    { id: 'library', icon: BookOpen, label: 'Pavilion', ch: '藏经阁' },
    { id: 'tempering', icon: Sword, label: 'Grounds', ch: '演武场' },
    { id: 'meditation', icon: Moon, label: 'Cave', ch: '静室' },
    { id: 'quests', icon: Activity, label: 'Karma', ch: '因果' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      const isVideo = file.type.startsWith('video');
      updateBgConfig({
        type: isVideo ? 'video' : 'image',
        url: objectUrl,
        isDefault: false
      });
    }
  };

  const handleUrlSubmit = () => {
    if (tempUrl) {
      const isVideo = tempUrl.match(/\.(mp4|webm|ogg)$/i);
      updateBgConfig({
        type: isVideo ? 'video' : 'image',
        url: tempUrl,
        isDefault: false
      });
      setTempUrl('');
    }
  };

  const resetBackground = () => {
    updateBgConfig({
      type: 'image',
      url: 'https://images.unsplash.com/photo-1517504746658-05041071427d?q=80&w=2574&auto=format&fit=crop',
      opacity: 0.1, // Lighter opacity for light mode
      isDefault: true
    });
  };

  const handleUseItem = (itemId: string) => {
     const result = useItem(itemId);
     // If success and it was an equip action, we might want to close bag or show toast
     if (result.success) {
        // Optional: show a small toast notification here
     } else {
        alert(result.message);
     }
  };

  return (
    <div className="h-screen relative flex flex-col md:flex-row overflow-hidden bg-[#fdfbf7]">
      
      {/* --- Dynamic Background (Ink Wash) --- */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* If user sets an image, we apply it delicately */}
        {bgConfig.type === 'video' ? (
          <video 
            key={bgConfig.url} 
            src={bgConfig.url} 
            autoPlay loop muted playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-10 grayscale mix-blend-multiply"
          />
        ) : (
          <div 
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 grayscale opacity-20 mix-blend-multiply"
            style={{ 
              backgroundImage: `url('${bgConfig.url}')`,
            }} 
          />
        )}
        
        {/* Ink Wash Decorations (Fixed) */}
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-[url('https://www.transparenttextures.com/patterns/shattered-island.png')] opacity-10 bg-no-repeat bg-contain transform rotate-12"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-[url('https://www.transparenttextures.com/patterns/shattered-island.png')] opacity-10 bg-no-repeat bg-contain transform -rotate-12 scale-x-[-1]"></div>
      </div>

      {/* --- Desktop Navigation (Left Scroll) --- */}
      <nav className="hidden md:flex flex-col w-32 h-full z-50 py-8 px-4 border-r border-[#e0dad0] bg-[#fdfbf7] relative shadow-[10px_0_30px_-10px_rgba(0,0,0,0.05)]">
         {/* Logo Seal */}
         <div 
           className="w-16 h-16 mx-auto mb-8 bg-[#aa3a3a] text-[#fdfbf7] rounded-lg flex flex-col items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-transform"
           onClick={() => setIsSettingsOpen(true)}
         >
            <div className="border border-[#fdfbf7]/30 w-14 h-14 flex items-center justify-center rounded">
               <span className="font-brush text-3xl leading-none">{stats.realm.charAt(0)}</span>
            </div>
         </div>

         {/* Bag Button */}
         <button 
           onClick={() => setIsBagOpen(true)}
           className="mb-8 w-12 h-12 mx-auto rounded-full bg-[#f2f0e6] border border-[#ccc] flex items-center justify-center text-[#555] hover:text-[#aa3a3a] hover:border-[#aa3a3a] transition-all relative"
         >
            <Briefcase size={20} />
            {stats.inventory.length > 0 && (
               <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            )}
         </button>

         {/* Nav Items (Jade Tags) */}
         <div className="flex flex-col gap-4 items-center flex-1 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => {
               const isActive = activeTab === item.id;
               const Icon = item.icon;
               return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`group relative flex items-center justify-center w-12 h-20 transition-all duration-500 flex-shrink-0`}
                  >
                     {/* The Tag Body */}
                     <div className={`absolute inset-0 rounded-lg border transition-all duration-500 shadow-sm
                        ${isActive 
                           ? 'bg-[#5c7a68] border-[#5c7a68] translate-y-2' 
                           : 'bg-[#fff] border-[#e0dad0] group-hover:border-[#5c7a68] group-hover:translate-y-1'}
                     `}></div>
                     
                     {/* String/Hole at top */}
                     <div className="absolute top-2 w-2 h-2 rounded-full bg-[#333] z-20 opacity-20"></div>

                     {/* Content */}
                     <div className="relative z-10 flex flex-col items-center gap-2 pt-4 h-full">
                        <Icon size={16} className={`transition-colors ${isActive ? 'text-[#e0e8e4]' : 'text-[#888] group-hover:text-[#5c7a68]'}`} />
                        <span className={`writing-vertical font-serif text-xs font-bold tracking-widest transition-colors ${isActive ? 'text-[#fff]' : 'text-[#444]'}`}>
                           {item.ch}
                        </span>
                     </div>
                  </button>
               );
            })}
         </div>
      </nav>

      {/* --- Mobile Navigation (Bottom Scroll) --- */}
      <nav className="md:hidden fixed bottom-0 w-full h-20 bg-[#fdfbf7] border-t border-[#e0dad0] z-50 flex justify-around items-center px-2 shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.05)] overflow-x-auto">
         {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
               <button
                 key={item.id}
                 onClick={() => setActiveTab(item.id)}
                 className="flex flex-col items-center gap-1 p-2 relative flex-shrink-0"
               >
                  {isActive && (
                     <div className="absolute top-0 w-8 h-8 bg-[#aa3a3a] opacity-10 rounded-full blur-md animate-pulse"></div>
                  )}
                  <Icon size={20} className={isActive ? 'text-[#aa3a3a]' : 'text-[#888]'} strokeWidth={isActive ? 2.5 : 1.5} />
                  <span className={`text-[10px] font-serif ${isActive ? 'text-[#aa3a3a] font-bold' : 'text-[#888]'}`}>{item.label}</span>
               </button>
            );
         })}
         <button onClick={() => setIsBagOpen(true)} className="p-2 text-[#888] flex-shrink-0"><Briefcase size={20}/></button>
         <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-[#888] flex-shrink-0"><Settings size={20}/></button>
      </nav>

      {/* --- Main Content Area (Unfolding Scroll) --- */}
      <main className="flex-1 relative overflow-hidden z-10 p-4 md:p-8">
         <div key={activeTab} className="h-full w-full max-w-7xl mx-auto animate-unfold">
            {children}
         </div>
      </main>

      {/* --- Settings Modal --- */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1a1a1a]/40 backdrop-blur-sm animate-fade-in">
          <div className="ink-card w-full max-w-md p-8 relative m-4">
            
            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="absolute top-4 right-4 text-[#888] hover:text-[#aa3a3a] transition-colors"
            >
              <X size={24} />
            </button>

            <div className="text-center mb-8 pb-4 border-b border-[#e0dad0] border-dashed">
              <div className="w-12 h-12 mx-auto mb-2 bg-[#f2f0e6] rounded-full flex items-center justify-center border border-[#e0dad0]">
                 <Feather size={20} className="text-[#aa3a3a]" />
              </div>
              <h2 className="text-2xl font-serif text-[#1a1a1a]">Illusion Realm</h2>
              <p className="text-[#888] text-xs font-serif italic">Construct your inner world</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs uppercase text-[#888] tracking-widest font-bold">Local Artifact</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-[#ccc] bg-[#fff] p-6 rounded cursor-pointer hover:border-[#aa3a3a] hover:bg-[#fffbf0] transition-all text-center group"
                >
                   <ImageIcon className="mx-auto text-[#ccc] group-hover:text-[#aa3a3a] mb-2" size={24} />
                   <span className="text-xs text-[#888] group-hover:text-[#aa3a3a]">Click to manifest image/video</span>
                   <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*,video/*" className="hidden" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase text-[#888] tracking-widest font-bold">Spirit Link (URL)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={tempUrl}
                    onChange={(e) => setTempUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-[#fff] border border-[#ccc] px-3 py-2 text-sm text-[#333] focus:border-[#aa3a3a] outline-none font-serif"
                  />
                  <button onClick={handleUrlSubmit} className="bg-[#f2f0e6] border border-[#ccc] text-[#555] px-4 py-2 text-xs uppercase hover:bg-[#aa3a3a] hover:text-white transition-all font-bold">Set</button>
                </div>
              </div>

              <div className="space-y-2">
                 <div className="flex justify-between">
                    <label className="text-xs uppercase text-[#888] tracking-widest font-bold">Opacity</label>
                    <span className="text-xs text-[#555]">{(bgConfig.opacity * 100).toFixed(0)}%</span>
                 </div>
                 <input 
                   type="range" min="0.1" max="1" step="0.05"
                   value={bgConfig.opacity}
                   onChange={(e) => updateBgConfig({ opacity: parseFloat(e.target.value) })}
                   className="w-full h-1 bg-[#ccc] rounded-lg appearance-none cursor-pointer accent-[#aa3a3a]"
                 />
              </div>

              <div className="pt-4 border-t border-[#e0dad0] border-dashed flex justify-center">
                 <button onClick={resetBackground} className="flex items-center gap-2 text-xs text-[#888] hover:text-[#aa3a3a] transition-colors uppercase tracking-widest font-bold">
                   <RotateCcw size={12} /> Restore Primal Chaos
                 </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Inventory (Bag) Modal --- */}
      {isBagOpen && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1a1a1a]/40 backdrop-blur-sm animate-fade-in">
           <div className="ink-card w-full max-w-2xl p-0 relative m-4 flex flex-col max-h-[80vh]">
              <div className="p-6 border-b border-[#e0dad0] flex justify-between items-center bg-[#fffbf0]">
                 <h2 className="text-2xl font-serif text-[#1a1a1a] flex items-center gap-2"><Briefcase size={24} className="text-[#5c7a68]"/> Spatial Bag</h2>
                 <button onClick={() => setIsBagOpen(false)} className="text-[#888] hover:text-red-500"><X size={24}/></button>
              </div>
              
              <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-[#fff]">
                 {stats.inventory.length === 0 ? (
                    <div className="text-center py-12 text-[#ccc] font-serif italic">
                       The void is empty. Hunt in the abyss or craft in the Dan Pavilion to gather resources.
                    </div>
                 ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                       {stats.inventory.map(item => (
                          <div key={item.id} className={`border p-3 flex gap-4 transition-colors group ${item.isEquipped ? 'border-[#aa3a3a] bg-[#aa3a3a]/5' : 'border-[#e0dad0] hover:border-[#aa3a3a]'}`}>
                             <div className="text-4xl w-16 h-16 bg-[#f9f9f9] flex items-center justify-center border border-[#eee] rounded-sm relative">
                                {item.icon}
                                {item.isEquipped && <div className="absolute top-0 right-0 bg-[#aa3a3a] text-white text-[8px] px-1">E</div>}
                             </div>
                             <div className="flex-1">
                                <div className="flex justify-between">
                                   <h4 className="font-serif font-bold text-[#1a1a1a]">{item.name}</h4>
                                   <span className="text-xs bg-[#f2f0e6] px-2 py-0.5 rounded text-[#555]">x{item.quantity}</span>
                                </div>
                                <p className="text-xs text-[#888] mt-1 line-clamp-2">{item.description}</p>
                                {item.type === 'ARTIFACT' && item.stats && (
                                   <div className="flex gap-2 mt-1 text-[9px] uppercase font-bold text-[#5c7a68]">
                                      {item.stats.str && <span>+{item.stats.str} STR</span>}
                                      {item.stats.int && <span>+{item.stats.int} INT</span>}
                                      {item.stats.spi && <span>+{item.stats.spi} SPI</span>}
                                   </div>
                                )}
                                
                                {(item.effect || item.type === 'ARTIFACT') && (
                                   <button 
                                     onClick={() => handleUseItem(item.id)}
                                     className={`mt-3 text-[10px] px-3 py-1 uppercase tracking-widest ${item.isEquipped ? 'bg-[#aa3a3a] text-white' : 'bg-[#5c7a68] text-white hover:bg-[#4a6354]'}`}
                                   >
                                      {item.type === 'ARTIFACT' ? (item.isEquipped ? 'Unequip' : 'Equip') : 'Consume'}
                                   </button>
                                )}
                             </div>
                          </div>
                       ))}
                    </div>
                 )}
              </div>
           </div>
         </div>
      )}

    </div>
  );
};