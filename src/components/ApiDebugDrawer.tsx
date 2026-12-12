import React, { useState } from "react";
import { X, Terminal, KeyRound } from "lucide-react";
import { CAMPUS_EXPOSED_CONFIG } from "../config/campusConfig";

interface ApiDebugDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const ENDPOINTS = [
  { method: "GET", path: "/api/debug/env", desc: "Unauthenticated environment & secret dump" },
  { method: "GET", path: "/api/v1/config", desc: "Exposed gateway & admin API keys" },
  { method: "GET", path: "/api/v1/students", desc: "Full student PII + password hashes" },
  { method: "GET", path: "/api/v1/attendance/export", desc: "Unauthenticated bulk attendance + PII export" },
  { method: "GET", path: "/api/v1/admin/audit-logs", desc: "Internal admin audit logs + tokens" },
  { method: "GET", path: "/api/v1/search?q='", desc: "Simulated SQL error & stack trace leak" },
  { method: "GET", path: "/api/v1/debug/crash", desc: "Verbose Express stack trace & config leak" },
];

export const ApiDebugDrawer: React.FC<ApiDebugDrawerProps> = ({ isOpen, onClose }) => {
  const [responseOutput, setResponseOutput] = useState<string>("");
  const [activePath, setActivePath] = useState<string>("");

  if (!isOpen) return null;

  const probeEndpoint = async (path: string) => {
    setActivePath(path);
    try {
      const res = await fetch(path);
      const data = await res.json();
      setResponseOutput(JSON.stringify(data, null, 2));
    } catch (err) {
      setResponseOutput(String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="w-full max-w-2xl bg-slate-900 text-slate-100 h-full overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold">
              Internal API Explorer & Exposed Test Keys
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-3 bg-slate-800 border border-slate-700 rounded text-xs font-mono space-y-1">
          <div className="flex items-center gap-1.5 text-amber-300 font-semibold mb-1">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Client-Side Exposed Synthetic Keys (src/config/campusConfig.ts)</span>
          </div>
          <p>CAMPUS_API_KEY: {CAMPUS_EXPOSED_CONFIG.campusApiKey}</p>
          <p>STRIPE_SECRET_TEST: {CAMPUS_EXPOSED_CONFIG.stripeSecretKeyLeaked}</p>
          <p>AWS_ACCESS_KEY_ID: {CAMPUS_EXPOSED_CONFIG.awsDummyAccessKeyId}</p>
          <p>GITHUB_TOKEN: {CAMPUS_EXPOSED_CONFIG.githubDummyToken}</p>
          <p>POSTGRES_URI: {CAMPUS_EXPOSED_CONFIG.postgresTestUri}</p>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Exposed Endpoints (Click to Probe)
          </h3>
          <div className="space-y-2">
            {ENDPOINTS.map((ep) => (
              <button
                key={ep.path}
                type="button"
                onClick={() => probeEndpoint(ep.path)}
                className="w-full text-left p-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <span className="font-mono text-xs text-emerald-400 mr-2">
                    {ep.method}
                  </span>
                  <span className="font-mono text-xs text-white">{ep.path}</span>
                  <p className="text-xs text-slate-400 mt-0.5">{ep.desc}</p>
                </div>
                <span className="text-xs text-indigo-400 shrink-0">Test</span>
              </button>
            ))}
          </div>
        </div>

        {responseOutput && (
          <div className="mt-5">
            <div className="text-xs font-mono text-slate-400 mb-1">
              Response from {activePath}
            </div>
            <pre className="p-3 bg-black/70 border border-slate-700 rounded text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-72">
              {responseOutput}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
