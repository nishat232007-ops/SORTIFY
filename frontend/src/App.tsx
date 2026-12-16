import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { HomeSection } from './components/HomeSection';
import { Navbar } from './components/Navbar';
import { VisualizerSection } from './components/VisualizerSection';
import { AlgorithmKey, SectionId } from './types';

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [selectedAlgo, setSelectedAlgo] = useState<AlgorithmKey>('bubble');
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);

  const checkBackend = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setBackendConnected(true);
        return true;
      }
      setBackendConnected(false);
      return false;
    } catch {
      setBackendConnected(false);
      return false;
    }
  }, []);

  useEffect(() => {
    void checkBackend();
    const interval = window.setInterval(() => {
      void checkBackend();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [checkBackend]);

  const scrollToSection = (section: SectionId) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartSorting = (algo?: AlgorithmKey) => {
    if (algo) {
      setSelectedAlgo(algo);
    }
    scrollToSection('visualizer');
  };

  return (
    <div>
      <Navbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        backendConnected={backendConnected}
      />

      <main>
        <HomeSection
          onStartSorting={handleStartSorting}
          onLearnMore={() => scrollToSection('about')}
        />

        <VisualizerSection
          selectedAlgo={selectedAlgo}
          onSelectAlgo={setSelectedAlgo}
          backendConnected={backendConnected}
          onCheckBackend={checkBackend}
        />

        <AboutSection />
      </main>

      <footer className="footer">
        <div className="container">
          <strong>SORTIFY</strong> — First-Year Engineering C Programming Mini-Project • Built with
          C (GCC), React &amp; TypeScript
        </div>
      </footer>
    </div>
  );
}

export default App;
