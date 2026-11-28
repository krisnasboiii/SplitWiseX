import React, { useEffect, useState } from 'react';
import { apiRequest } from './api/client';
import type { HealthCheckResponse } from './types';
import { Activity, CheckCircle2, Database, Layers, ShieldCheck, Wifi, WifiOff } from 'lucide-react';

export default function App() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkHealth() {
      setLoading(true);
      setError(null);
      const res = await apiRequest<any>('/health');
      if (res.success) {
        const payload = res.data || res;
        setHealth({
          success: true,
          message: payload.message || res.message,
          timestamp: payload.timestamp,
          uptimeSeconds: payload.uptimeSeconds,
          environment: payload.environment,
          database: payload.database,
        });
      } else {
        setError(res.error?.message || 'Failed to connect to backend server');
      }
      setLoading(false);
    }

    checkHealth();
  }, []);

  return (
    <div className="min-h-screen bg-[#010736] text-[#FCF1D0] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl bg-[#0D1C42] border border-[#22396F]/40 p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#22396F] to-[#0D1C42] border border-[#22396F] flex items-center justify-center shadow-inner">
            <span className="font-display font-black text-2xl text-[#34D399]">X</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0]">
              SplitWiseX
            </h1>
            <p className="text-xs text-[#FCF1D0]/60">Phase 1: Foundation & Architecture Handshake</p>
          </div>
        </div>

        {/* Status Card */}
        <div className="space-y-4">
          <div className="rounded-xl bg-[#010736]/70 border border-[#22396F]/50 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-[#FCF1D0]/60 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#34D399]" /> Backend API Handshake
              </span>
              {loading ? (
                <span className="text-xs text-amber-400 animate-pulse">Connecting...</span>
              ) : health ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#34D399]">
                  <Wifi className="w-3.5 h-3.5" /> Online (200 OK)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F87171]">
                  <WifiOff className="w-3.5 h-3.5" /> Offline
                </span>
              )}
            </div>

            {loading && (
              <p className="text-sm text-[#FCF1D0]/70 py-2">Probing backend at http://localhost:5000/api/health...</p>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
                {error}
              </div>
            )}

            {health && (
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <span className="text-[#FCF1D0]/50 block">Environment:</span>
                  <span className="font-mono text-[#FCF1D0] capitalize">{health.environment}</span>
                </div>
                <div>
                  <span className="text-[#FCF1D0]/50 block">Server Uptime:</span>
                  <span className="font-mono text-[#FCF1D0]">{health.uptimeSeconds}s</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-[#22396F]/30 flex items-center justify-between">
                  <span className="text-[#FCF1D0]/50 flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-[#34D399]" /> Database Engine:
                  </span>
                  <span className="font-mono text-xs text-[#FCF1D0]">{health.database}</span>
                </div>
              </div>
            )}
          </div>

          {/* Architecture Checklist */}
          <div className="rounded-xl bg-[#010736]/40 border border-[#22396F]/30 p-4 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#FCF1D0]/80 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#22396F]" /> Foundation Features Ready
            </h3>
            <ul className="text-xs space-y-1.5 text-[#FCF1D0]/80">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Express 5 + Helmet + CORS with Credentials</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Prisma Client (v6.4.1) Generated with Integer Paise Schema</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Centralized Zod & Prisma Error Handling Middleware</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                <span>React 19 + TypeScript + Tailwind v4 Midnight Palette</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-[#FCF1D0]/50">
            SplitWiseX Architecture · Ready for Phase 2: Authentication
          </p>
        </div>
      </div>
    </div>
  );
}
