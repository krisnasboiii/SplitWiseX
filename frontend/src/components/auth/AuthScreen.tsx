import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';

const DEMO_PERSONAS = [
  { name: 'Arjun Mehta', username: 'arjun', role: 'Trip Organizer', initials: 'AM' },
  { name: 'Maya Lin', username: 'maya', role: 'Roommate', initials: 'ML' },
  { name: 'Rahul Sharma', username: 'rahul', role: 'Colleague', initials: 'RS' },
  { name: 'Priya Nair', username: 'priya', role: 'Foodie Club', initials: 'PN' },
];

export function AuthScreen() {
  const { login, register, error, loading, clearError } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [phone, setPhone] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier || !loginPassword) return;
    await login({ identifier, password: loginPassword });
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName || !username || !email || !registerPassword) return;
    await register({
      fullName,
      username: username.toLowerCase().trim(),
      email: email.toLowerCase().trim(),
      password: registerPassword,
      phone: phone.trim() || undefined,
    });
  }

  function handleQuickDemoLogin(usernameToLogin: string) {
    clearError();
    setMode('login');
    setIdentifier(usernameToLogin);
    setLoginPassword('Password@123');
    login({ identifier: usernameToLogin, password: 'Password@123' });
  }

  return (
    <div className="min-h-screen bg-[#010736] text-[#FCF1D0] flex flex-col items-center justify-center p-4 selection:bg-[#22396F] selection:text-[#FCF1D0]">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-gradient-to-br from-[#22396F] to-[#0D1C42] border border-[#22396F]/60 items-center justify-center shadow-xl shadow-[#010736] mb-3">
            <span className="font-display font-black text-3xl text-[#34D399]">X</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FCF1D0]">
            SplitWiseX
          </h1>
          <p className="text-sm text-[#FCF1D0]/60 mt-1">
            Fair expense sharing, instant group settlements.
          </p>
        </div>

        {/* 1-Click Demo Login Bar */}
        <div className="mb-6 rounded-2xl bg-[#0D1C42]/80 border border-[#22396F]/40 p-4 shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider font-semibold text-[#FCF1D0]/70 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" /> 1-Click Demo Personas
            </span>
            <span className="text-[10px] text-[#FCF1D0]/40 font-mono">Password: Password@123</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.username}
                type="button"
                onClick={() => handleQuickDemoLogin(p.username)}
                disabled={loading}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-[#010736]/60 hover:bg-[#22396F]/40 border border-[#22396F]/30 hover:border-[#34D399]/50 text-left transition-all group disabled:opacity-50"
              >
                <div className="w-8 h-8 rounded-lg bg-[#22396F] text-[#FCF1D0] font-display font-semibold text-xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  {p.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#FCF1D0] truncate">{p.name}</div>
                  <div className="text-[10px] text-[#FCF1D0]/50 truncate">@{p.username}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-6 sm:p-8 shadow-2xl">
          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-[#010736]/80 p-1 mb-6 border border-[#22396F]/30">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                clearError();
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-[#22396F] text-[#FCF1D0] shadow-md'
                  : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                clearError();
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-[#22396F] text-[#FCF1D0] shadow-md'
                  : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-[#F87171]/15 border border-[#F87171]/40 p-3 text-xs text-[#F87171]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3 w-4 h-4 text-[#FCF1D0]/40" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="arjun or arjun@splitwisex.dev"
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-[#FCF1D0]/40" />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#22396F] hover:bg-[#2b478b] text-[#FCF1D0] font-display font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#22396F]/30 transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span className="inline-block w-4 h-4 border-2 border-[#FCF1D0] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohit Sharma"
                  required
                  className="w-full px-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Username (unique handle)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs text-[#FCF1D0]/40 font-mono">@</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                    placeholder="rohit.sharma"
                    required
                    className="w-full pl-8 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 font-mono focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-2.5 w-4 h-4 text-[#FCF1D0]/40" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rohit@example.com"
                    required
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Password (min 6 characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-2.5 w-4 h-4 text-[#FCF1D0]/40" />
                  <input
                    type="password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-sm text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-3 py-3 px-4 rounded-xl bg-[#34D399] hover:bg-[#2ec28c] text-[#010736] font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#34D399]/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span className="inline-block w-4 h-4 border-2 border-[#010736] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Create Free Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-[#22396F]/30 flex items-center justify-center gap-1.5 text-[11px] text-[#FCF1D0]/50">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Encrypted with bcrypt & HttpOnly JWT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
