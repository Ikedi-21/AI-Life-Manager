'use client';

import React, { useState } from 'react';
import { supabase } from '../lib/supabase/client';
import { BrandMark } from './BrandMark';

interface AuthFormProps {
  onSuccess: () => void;
}

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [energyProfile, setEnergyProfile] = useState('balanced');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data.user) {
          // Update profile preferences
          await supabase.from('profiles').upsert({
            id: data.user.id,
            wake_time: wakeTime,
            sleep_time: sleepTime,
            energy_profile: energyProfile,
          });
        }
        onSuccess();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-ink">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-sm p-6 space-y-5">
        <div className="text-center space-y-3">
          <BrandMark size={56} variant="icon" className="mx-auto" />
          <div>
            <h1 className="font-display text-xl font-bold text-parchment">ALIM</h1>
            <p className="text-xs text-slate-light font-mono uppercase tracking-[0.1em] mt-0.5">
              {isSignUp ? 'Create an energy-aware account' : 'Sign in to your daily planner'}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-sienna/10 border border-sienna/30 rounded-lg text-xs text-sienna">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-parchment mb-1">Email</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment placeholder-slate-ui focus:outline-none focus:border-brass"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-parchment mb-1">Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment placeholder-slate-ui focus:outline-none focus:border-brass"
            />
          </div>

          {isSignUp && (
            <div className="space-y-3 pt-2 border-t border-slate-ui/15">
              <p className="text-xs font-semibold text-brass uppercase tracking-wider">Onboarding Preferences</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-light mb-0.5">Wake Time</label>
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-light mb-0.5">Sleep Time</label>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-light mb-0.5">Energy Rhythm</label>
                <select
                  value={energyProfile}
                  onChange={(e) => setEnergyProfile(e.target.value)}
                  className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment"
                >
                  <option value="morning_person">Morning Peak (Early Bird)</option>
                  <option value="balanced">Balanced Throughout Day</option>
                  <option value="night_owl">Evening Peak (Night Owl)</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-bold transition-colors mt-2"
          >
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg(null);
            }}
            className="text-xs text-brass hover:underline"
          >
            {isSignUp
              ? 'Already have an account? Sign in'
              : "Don't have an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
};
