'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { supabase } from '../lib/supabase/client';
import { BrandMark } from './BrandMark';
import {
  detectUserTimezone,
  detectUserLanguage,
  getAvailableTimezones,
  SUPPORTED_LANGUAGES,
} from '../lib/utils/timezones';

interface AuthFormProps {
  onSuccess: () => void;
}

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const t = useTranslations('auth');
  const tSettings = useTranslations('settings');

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [energyProfile, setEnergyProfile] = useState('balanced');

  const [timezone, setTimezone] = useState('UTC');
  const [language, setLanguage] = useState('en');
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const availableTimezones = getAvailableTimezones();

  useEffect(() => {
    const detectedTz = detectUserTimezone();
    const detectedLang = detectUserLanguage();
    setTimezone(detectedTz);
    setTimezoneSearch(detectedTz);
    setLanguage(detectedLang);
  }, []);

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
          await supabase.from('profiles').upsert({
            id: data.user.id,
            wake_time: `${wakeTime}:00`,
            sleep_time: `${sleepTime}:00`,
            energy_profile: energyProfile,
            timezone: timezone || 'UTC',
            language: language || 'en',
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

  const filteredTimezones = availableTimezones.filter((tz) =>
    tz.toLowerCase().includes(timezoneSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-ink">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-sm lg:max-w-md p-6 lg:p-8 space-y-5">
        <div className="text-center space-y-3">
          <BrandMark size={56} variant="icon" className="mx-auto" />
          <div>
            <h1 className="font-display text-xl font-bold text-parchment">ALIM</h1>
            <p className="text-xs text-slate-light font-mono uppercase tracking-[0.1em] mt-0.5">
              {isSignUp ? t('signUpTitle') : t('signInTitle')}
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
            <label className="block text-xs font-semibold text-parchment mb-1">{t('emailLabel')}</label>
            <input
              type="email"
              required
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment placeholder-slate-ui focus:outline-none focus:border-brass"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-parchment mb-1">{t('passwordLabel')}</label>
            <input
              type="password"
              required
              placeholder={t('passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment placeholder-slate-ui focus:outline-none focus:border-brass"
            />
          </div>

          {isSignUp && (
            <div className="space-y-3 pt-2 border-t border-slate-ui/15">
              <p className="text-xs font-semibold text-brass uppercase tracking-wider">
                {t('onboardingTitle')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-light mb-0.5">{t('wakeTimeLabel')}</label>
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-light mb-0.5">{t('sleepTimeLabel')}</label>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-light mb-0.5">{t('energyRhythmLabel')}</label>
                <select
                  value={energyProfile}
                  onChange={(e) => setEnergyProfile(e.target.value)}
                  className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment"
                >
                  <option value="morning_person">{tSettings('morningPerson')}</option>
                  <option value="balanced">{tSettings('balanced')}</option>
                  <option value="night_owl">{tSettings('nightOwl')}</option>
                </select>
              </div>

              {/* Timezone Auto-Detect & Selection */}
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="block text-xs text-slate-light">{t('timezoneLabel')}</label>
                  <span className="text-[10px] text-brass font-mono">{t('timezoneConfirmSub')}</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={timezoneSearch}
                    onChange={(e) => {
                      setTimezoneSearch(e.target.value);
                      if (availableTimezones.includes(e.target.value)) {
                        setTimezone(e.target.value);
                      }
                    }}
                    placeholder={t('timezonePlaceholder')}
                    className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono focus:outline-none focus:border-brass"
                  />
                  {timezoneSearch &&
                    timezoneSearch !== timezone &&
                    filteredTimezones.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 max-h-32 overflow-y-auto bg-ink-light border border-slate-ui/20 rounded-lg shadow-lg z-20">
                        {filteredTimezones.slice(0, 10).map((tz) => (
                          <button
                            key={tz}
                            type="button"
                            onClick={() => {
                              setTimezone(tz);
                              setTimezoneSearch(tz);
                            }}
                            className="w-full text-left px-2 py-1 text-xs text-parchment hover:bg-slate-ui/20 font-mono"
                          >
                            {tz}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <label className="block text-xs text-slate-light mb-0.5">
                  {t('languageLabel')}
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-xs text-parchment"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-bold transition-colors mt-2"
          >
            {loading ? t('processing') : isSignUp ? t('createAccount') : t('signIn')}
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
              ? t('alreadyHaveAccount')
              : t('noAccount')}
          </button>
        </div>
      </div>
    </div>
  );
};
