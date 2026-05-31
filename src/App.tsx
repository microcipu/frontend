import { useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { MetricsGrid } from './components/MetricsGrid';
import { MainChart } from './components/MainChart';
import { ServerGrid } from './components/ServerGrid';
import { IncidentPanel } from './components/IncidentPanel';
import { TerminalLog } from './components/TerminalLog';
import { SimulatorControl } from './components/SimulatorControl';

function App() {
  const [currentNode, setCurrentNode] = useState<string>('Web-01');
  const {
    metrics,
    metricsHistory,
    logs,
    incidents,
    connectionStatus,
    removeIncident,
    addIncidentLocal
  } = useWebSocket();

  const getConnectionBadge = () => {
    if (connectionStatus === 'connected') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          color: 'var(--accent-emerald)',
          fontSize: '11px',
          fontWeight: '700',
          padding: '4px 10px',
          borderRadius: '16px',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-emerald)', display: 'inline-block' }}></span>
          STREAMING LIVE
        </span>
      );
    }
    if (connectionStatus === 'connecting') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          color: 'var(--accent-amber)',
          fontSize: '11px',
          fontWeight: '700',
          padding: '4px 10px',
          borderRadius: '16px',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-amber)',
            display: 'inline-block',
            animation: 'pulse-badge 1s infinite'
          }}></span>
          CONNECTING GATEWAY
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: 'rgba(244, 63, 94, 0.1)',
        border: '1px solid rgba(244, 63, 94, 0.25)',
        color: 'var(--accent-rose)',
        fontSize: '11px',
        fontWeight: '700',
        padding: '4px 10px',
        borderRadius: '16px',
        textTransform: 'uppercase',
        letterSpacing: '0.05em'
      }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-rose)', display: 'inline-block' }}></span>
        GATEWAY OFFLINE
      </span>
    );
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Dashboard Top Header Bar */}
      <header style={{
        padding: '18px 24px',
        borderBottom: '1px solid var(--border-glass)',
        background: 'rgba(10, 12, 16, 0.4)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Logo Brand */}
          <div style={{
            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-violet))',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 16px rgba(6, 182, 212, 0.3)'
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a0c10" strokeWidth="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.02em', background: 'linear-gradient(to right, #ffffff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              NEXUS // OBSERVE
            </h1>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginTop: '1px' }}>
              Real-time DevOps Telemetry Node Gateway
            </span>
          </div>
        </div>

        {/* Connection status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {getConnectionBadge()}
          <span style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)'
          }}>
            v1.0.4-dev
          </span>
        </div>
      </header>

      {/* Main Grid Layout Dashboard */}
      <main className="grid-dashboard" style={{ flex: 1 }}>
        
        {/* Core telemetry cards spanning full column row */}
        <MetricsGrid 
          currentNode={currentNode} 
          metrics={metrics} 
          history={metricsHistory} 
        />

        {/* Large telemetry line chart (cols 1-8) */}
        <MainChart 
          currentNode={currentNode} 
          history={metricsHistory} 
        />

        {/* Cluster VM Selectors (cols 9-12) */}
        <ServerGrid 
          currentNode={currentNode} 
          onSelectNode={setCurrentNode} 
          metrics={metrics} 
        />

        {/* Streaming syslog console terminal (cols 1-8) */}
        <TerminalLog 
          logs={logs} 
        />

        {/* Simulated event injectors (cols 9-12) */}
        <SimulatorControl 
          connectionStatus={connectionStatus} 
          addIncidentLocal={addIncidentLocal} 
        />

        {/* Active Incident Center (cols 9-12, row grouped) */}
        <IncidentPanel 
          incidents={incidents} 
          removeIncident={removeIncident} 
        />

      </main>

      {/* Footer */}
      <footer style={{
        padding: '16px',
        textAlign: 'center',
        fontSize: '11px',
        color: 'var(--text-muted)',
        borderTop: '1px solid rgba(255,255,255,0.03)',
        marginTop: 'auto',
        fontFamily: 'var(--font-mono)'
      }}>
        $ echo "SYSTEM NOMINAL - ALL DEPLOYMENTS STABLE"
      </footer>

      <style>{`
        @keyframes pulse-badge {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default App;
