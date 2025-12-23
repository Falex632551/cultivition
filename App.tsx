import React, { useState } from 'react';
import { CultivationProvider } from './context/CultivationContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Library } from './pages/Library';
import { Tempering } from './pages/Tempering';
import { SpiritCave } from './pages/SpiritCave';
import { Quests } from './pages/Quests';
import { Dungeon } from './pages/Dungeon';
import { Alchemy } from './pages/Alchemy';
import { Market } from './pages/Market';

// Wrapper that keeps the component mounted but hides it via CSS
const PageWrapper = ({ children, isActive }: { children: React.ReactNode, isActive: boolean }) => (
  <div 
    className={`absolute inset-0 w-full h-full overflow-y-auto custom-scrollbar pb-24 md:pb-12 pt-8 md:pt-12 px-4 md:px-12 ${isActive ? 'z-10' : 'hidden z-0'}`}
  >
    <div className="max-w-7xl mx-auto">
      {children}
    </div>
  </div>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <CultivationProvider>
      <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
        
        {/* Render ALL pages continuously to preserve state (timers, audio, inputs) */}
        
        <PageWrapper isActive={activeTab === 'dashboard'}>
          <Dashboard />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'market'}>
          <Market />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'dungeon'}>
          <Dungeon />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'alchemy'}>
          <Alchemy />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'library'}>
          <Library />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'tempering'}>
          <Tempering />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'meditation'}>
          <SpiritCave />
        </PageWrapper>

        <PageWrapper isActive={activeTab === 'quests'}>
          <Quests />
        </PageWrapper>

      </Layout>
    </CultivationProvider>
  );
};

export default App;