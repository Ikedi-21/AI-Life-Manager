'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Settings, Volume2, X } from 'lucide-react';
import {
  getAvailableTimezones,
  SUPPORTED_LANGUAGES,
} from '../lib/utils/timezones';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialWakeTime: string;
  initialSleepTime: string;
  initialEnergyProfile: string;
  initialReminderTone: string;
  initialTimezone?: string;
  initialLanguage?: string;
  onSave: (settings: {
    wakeTime: string;
    sleepTime: string;
    energyProfile: string;
    reminderTone: string;
    timezone: string;
    language: string;
  }) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialWakeTime,
  initialSleepTime,
  initialEnergyProfile,
  initialReminderTone,
  initialTimezone = 'UTC',
  initialLanguage = 'en',
  onSave,
}) => {
  const t = useTranslations('settings');

  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [energyProfile, setEnergyProfile] = useState('balanced');
  const [reminderTone, setReminderTone] = useState('chime');

  const [timezone, setTimezone] = useState('UTC');
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [language, setLanguage] = useState('en');

  const [isSaving, setIsSaving] = useState(false);
  const availableTimezones = getAvailableTimezones();

  useEffect(() => {
    if (isOpen) {
      setWakeTime(initialWakeTime || '07:00');
      setSleepTime(initialSleepTime || '23:00');
      setEnergyProfile(initialEnergyProfile || 'balanced');
      setReminderTone(initialReminderTone || 'chime');
      const tz = initialTimezone || 'UTC';
      setTimezone(tz);
      setTimezoneSearch(tz);
      setLanguage(initialLanguage || 'en');
    }
  }, [
    isOpen,
    initialWakeTime,
    initialSleepTime,
    initialEnergyProfile,
    initialReminderTone,
    initialTimezone,
    initialLanguage,
  ]);

  if (!isOpen) return null;

  const handlePreviewTone = () => {
    if (reminderTone === 'none') return;
    try {
      const audio = new Audio(`/audio/${reminderTone}.wav`);
      audio.play().catch((err) => {
        console.warn('Audio play failed:', err);
      });
    } catch (e) {
      console.error('Audio play error:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        wakeTime,
        sleepTime,
        energyProfile,
        reminderTone,
        timezone: timezone || 'UTC',
        language: language || 'en',
      });
      onClose();
    } catch (err: any) {
      console.error('Failed to save settings:', err.message, err.details, err.hint, err.code);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredTimezones = availableTimezones.filter((tz) =>
    tz.toLowerCase().includes(timezoneSearch.toLowerCase())
  );

  const inputClasses =
    'w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment focus:outline-none focus:border-brass transition-colors font-mono';
  const labelClasses = 'block text-xs font-semibold text-slate-light mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm p-4 sm:p-5 space-y-4 max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto safe-area-bottom">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <Settings className="w-5 h-5 text-brass" strokeWidth={1.75} />
            <span>{t('title')}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 text-slate-ui hover:text-parchment p-2 -mr-2 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>{t('wakeTime')}</label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className={inputClasses}
              />
            </div>
            <div>
              <label className={labelClasses}>{t('sleepTime')}</label>
              <input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label className={labelClasses}>{t('energyRhythm')}</label>
            <select
              value={energyProfile}
              onChange={(e) => setEnergyProfile(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment focus:outline-none focus:border-brass transition-colors"
            >
              <option value="morning_person">{t('morningPerson')}</option>
              <option value="balanced">{t('balanced')}</option>
              <option value="night_owl">{t('nightOwl')}</option>
            </select>
          </div>

          {/* Timezone (Searchable IANA list) */}
          <div className="relative">
            <label className={labelClasses}>{t('timezone')}</label>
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
              className={inputClasses}
            />
            {timezoneSearch &&
              timezoneSearch !== timezone &&
              filteredTimezones.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 max-h-36 overflow-y-auto bg-ink-light border border-slate-ui/20 rounded-lg shadow-lg z-30">
                  {filteredTimezones.slice(0, 15).map((tz) => (
                    <button
                      key={tz}
                      type="button"
                      onClick={() => {
                        setTimezone(tz);
                        setTimezoneSearch(tz);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs text-parchment hover:bg-slate-ui/20 font-mono"
                    >
                      {tz}
                    </button>
                  ))}
                </div>
              )}
          </div>

          {/* Language Selection */}
          <div>
            <label className={labelClasses}>{t('language')}</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment focus:outline-none focus:border-brass transition-colors"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-ui mt-1 italic">
              {t('languageSavedNote')}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className={labelClasses}>{t('reminderTone')}</label>
            <div className="flex space-x-2">
              <select
                value={reminderTone}
                onChange={(e) => setReminderTone(e.target.value)}
                className="flex-1 px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment focus:outline-none focus:border-brass transition-colors"
              >
                <option value="chime">{t('chime')}</option>
                <option value="two_tone">{t('twoTone')}</option>
                <option value="click">{t('click')}</option>
                <option value="none">{t('mute')}</option>
              </select>
              {reminderTone !== 'none' && (
                <button
                  type="button"
                  onClick={handlePreviewTone}
                  className="px-3 bg-ink hover:bg-ink-hover text-brass border border-slate-ui/15 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors"
                  title={t('preview')}
                >
                  <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{t('preview')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-ui/15">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors">
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 py-2 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold transition-colors"
            >
              {isSaving ? t('saving') : t('saveSettings')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
