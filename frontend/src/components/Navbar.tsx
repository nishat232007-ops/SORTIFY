import { BarChart3 } from 'lucide-react';
import { SectionId } from '../types';

interface NavbarProps {
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
  backendConnected: boolean | null;
}

export function Navbar({ activeSection, onNavigate, backendConnected }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand-logo"
          onClick={() => onNavigate('home')}
          aria-label="Go to SORTIFY home"
        >
          <span className="brand-mark">
            <BarChart3 size={22} />
          </span>
          <span className="brand-text">
            <span className="brand-name">SORTIFY</span>
            <span className="brand-sub">Number Sorting Visualizer</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-link ${activeSection === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`nav-link ${activeSection === 'visualizer' ? 'active' : ''}`}
            onClick={() => onNavigate('visualizer')}
          >
            Sorting Visualizer
          </button>
          <button
            type="button"
            className={`nav-link ${activeSection === 'about' ? 'active' : ''}`}
            onClick={() => onNavigate('about')}
          >
            About
          </button>
        </nav>

        <div
          className={`backend-pill ${backendConnected ? 'online' : 'offline'}`}
          title="Live connection status to the C (GCC) sorting server"
        >
          <span className={`status-dot ${backendConnected ? 'online' : 'offline'}`} />
          {backendConnected === null
            ? 'Checking C Backend...'
            : backendConnected
              ? 'C Backend Connected'
              : 'C Backend Offline'}
        </div>
      </div>
    </header>
  );
}
