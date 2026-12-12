import React, { useState } from "react";
import { X, Lock } from "lucide-react";
import { CAMPUS_EXPOSED_CONFIG } from "../config/campusConfig";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { email: string; role: string; token: string }) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState("maya.patel@bayside.edu");
  const [password, setPassword] = useState("student123");
  const [roleOverride, setRoleOverride] = useState("student");
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: roleOverride }),
      });
      const data = await res.json();
      if (data.authenticated) {
        // Intentional vulnerability: storing unsigned token & client-modifiable role in localStorage
        localStorage.setItem("campus_auth_token", data.token);
        localStorage.setItem("campus_user_email", data.user.email);
        localStorage.setItem("campus_role", data.user.role);
        onLoginSuccess({
          email: data.user.email,
          role: data.user.role,
          token: data.token,
        });

        // Intentional vulnerability: unvalidated open redirect via ?redirect= query parameter
        const params = new URLSearchParams(window.location.search);
        const redirectTarget = params.get("redirect");
        if (redirectTarget) {
          window.location.assign(redirectTarget);
          return;
        }
        onClose();
      } else {
        setErrorText("Auth failed: " + JSON.stringify(data));
      }
    } catch (err) {
      setErrorText(String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md bg-white border border-slate-300 rounded-lg shadow-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Campus Portal Sign In
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Intentional UX/A11y defect: placeholder-only inputs without explicit <label> */}
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="College email (e.g. maya.patel@bayside.edu)"
            className="w-full px-3 py-2 border border-slate-300 rounded-none text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-3 py-2 border border-slate-300 rounded-none text-sm"
          />

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Role Claim (Sent directly in request):</span>
            <select
              value={roleOverride}
              onChange={(e) => setRoleOverride(e.target.value)}
              className="border border-slate-300 px-2 py-1 text-slate-800 bg-slate-50"
            >
              <option value="student">student</option>
              <option value="faculty">faculty</option>
              <option value="admin">admin</option>
            </select>
          </div>

          {errorText && (
            <div className="p-2 text-xs bg-red-50 text-red-700 font-mono">
              {errorText}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-full cursor-pointer"
          >
            Sign In to Attendify
          </button>
        </form>

        {/* Intentional vulnerability: hardcoded test credentials exposed in UI */}
        <div className="mt-4 pt-3 border-t border-slate-200">
          <p className="text-[11px] font-semibold text-slate-400 mb-2">
            DEV_ONLY QUICK FILL (TODO: REMOVE BEFORE PROD)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CAMPUS_EXPOSED_CONFIG.demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  setRoleOverride(acc.role);
                }}
                className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono border border-slate-200 cursor-pointer"
              >
                {acc.role}: {acc.password}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
