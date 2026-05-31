import { useState, useEffect, useRef, useCallback } from 'react';

export type ServerMetrics = {
  cpu: number;
  ram: number;
  disk: number;
  network: number;
  status: 'healthy' | 'warning' | 'critical';
};

export type SystemMetricsData = {
  [nodeName: string]: ServerMetrics;
};

export type MetricsEvent = {
  type: 'metrics';
  timestamp: string;
  data: SystemMetricsData;
};

export type LogItem = {
  id: string;
  timestamp: string;
  node: string;
  level: 'info' | 'warning' | 'critical';
  message: string;
};

export type LogEvent = {
  type: 'log';
  timestamp: string;
  log: LogItem;
};

export type IncidentItem = {
  id: string;
  type: string;
  server: string;
  title: string;
  description: string;
  severity: 'warning' | 'critical';
  created_at: string;
  status: 'active' | 'resolved';
};

export type IncidentNewEvent = {
  type: 'incident_new';
  timestamp: string;
  incident: IncidentItem;
};

export type IncidentResolvedEvent = {
  type: 'incident_resolved';
  timestamp: string;
  id: string;
  server: string;
};

export type WebSocketEvent = MetricsEvent | LogEvent | IncidentNewEvent | IncidentResolvedEvent;

const WS_URL = 'ws://localhost:8080';
const API_URL = 'http://localhost:8000/api/incidents';

export function useWebSocket() {
  const [metrics, setMetrics] = useState<SystemMetricsData | null>(null);
  const [metricsHistory, setMetricsHistory] = useState<{ timestamp: string; data: SystemMetricsData }[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectDelayRef = useRef<number>(1000);

  // Fetch initial incidents from Symfony REST API
  const fetchInitialIncidents = useCallback(async () => {
    try {
      const response = await fetch(API_URL);
      if (response.ok) {
        const data = await response.json();
        setIncidents(data);
      }
    } catch (err) {
      console.error('[REST API] Failed to fetch initial incidents:', err);
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    console.log('[WebSocket] Connecting...');
    setConnectionStatus('connecting');

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WebSocket] Connected!');
      setConnectionStatus('connected');
      reconnectDelayRef.current = 1000; // reset reconnect delay
      fetchInitialIncidents();
    };

    ws.onmessage = (event) => {
      try {
        const data: WebSocketEvent = JSON.parse(event.data);
        const eventTimestamp = new Date().toLocaleTimeString();

        switch (data.type) {
          case 'metrics':
            setMetrics(data.data);
            setMetricsHistory((prev) => {
              const updated = [...prev, { timestamp: eventTimestamp, data: data.data }];
              // Keep last 30 frames for the real-time sparklines and chart
              if (updated.length > 30) {
                return updated.slice(updated.length - 30);
              }
              return updated;
            });
            break;

          case 'log':
            setLogs((prev) => [data.log, ...prev].slice(0, 100)); // cap at 100 logs
            break;

          case 'incident_new':
            setIncidents((prev) => {
              // Avoid duplicates
              if (prev.some((inc) => inc.id === data.incident.id)) {
                return prev;
              }
              return [...prev, data.incident];
            });
            break;

          case 'incident_resolved':
            setIncidents((prev) => prev.filter((inc) => inc.id !== data.id));
            break;

          default:
            break;
        }
      } catch (err) {
        console.error('[WebSocket] Message parsing error:', err);
      }
    };

    ws.onclose = () => {
      console.log('[WebSocket] Disconnected.');
      setConnectionStatus('disconnected');
      
      // Attempt exponential backoff reconnect
      const delay = reconnectDelayRef.current;
      reconnectDelayRef.current = Math.min(delay * 2, 16000); // capped at 16s
      
      console.log(`[WebSocket] Reconnecting in ${delay}ms...`);
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    };

    ws.onerror = (err) => {
      console.error('[WebSocket] Error:', err);
      ws.close();
    };
  }, [fetchInitialIncidents]);

  useEffect(() => {
    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [connect]);

  // Manually update incidents when resolving via HTTP API
  const removeIncident = useCallback((id: string) => {
    setIncidents((prev) => prev.filter((inc) => inc.id !== id));
  }, []);

  const addIncidentLocal = useCallback((inc: IncidentItem) => {
    setIncidents((prev) => {
      if (prev.some((i) => i.id === inc.id)) return prev;
      return [...prev, inc];
    });
  }, []);

  return {
    metrics,
    metricsHistory,
    logs,
    incidents,
    connectionStatus,
    removeIncident,
    addIncidentLocal
  };
}
