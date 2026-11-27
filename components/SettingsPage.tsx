import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import {
  User as UserIcon,
  Bell,
  Shield,
  Palette,
  Save,
  Loader2,
  Check,
  Database,
  AlertCircle,
  Mail,
  Send,
} from 'lucide-react';
import * as api from '../lib/api';

interface SettingsPageProps {
  user: User;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onRefresh?: () => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  isDarkMode,
  toggleTheme,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [currency, setCurrency] = useState('USD');
  const [fullName, setFullName] = useState(user.name);
  const [bio, setBio] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [dailyDigestOptIn, setDailyDigestOptIn] = useState<boolean>(
    user.dailyDigestOptIn !== false
  );
  const [isUpdatingDigestPref, setIsUpdatingDigestPref] = useState(false);
  const [isRunningDigests, setIsRunningDigests] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const savedCurrency = localStorage.getItem('user_currency');
    if (savedCurrency) {
      setCurrency(savedCurrency);
    }
    setDailyDigestOptIn(user.dailyDigestOptIn !== false);
  }, [user.dailyDigestOptIn]);

  const handleToggleDailyDigest = async () => {
    const nextValue = !dailyDigestOptIn;
    setDailyDigestOptIn(nextValue);
    setIsUpdatingDigestPref(true);
    setStatusMessage(null);
    const ok = await api.updateUserProfile(user.id, {
      dailyDigestOptIn: nextValue,
    });
    setIsUpdatingDigestPref(false);
    if (ok) {
      if (onRefresh) onRefresh();
      setStatusMessage({
        type: 'success',
        text: nextValue
          ? 'Daily Project Summary digest emails enabled.'
          : 'Daily Project Summary digest emails paused for your account.',
      });
    } else {
      setDailyDigestOptIn(!nextValue);
      setStatusMessage({
        type: 'error',
        text: 'Failed to update daily digest preference.',
      });
    }
  };

  const handleRunAllDigests = async () => {
    setIsRunningDigests(true);
    setStatusMessage(null);
    try {
      const res = await api.runAllDailyDigests();
      setStatusMessage({
        type: 'success',
        text: `Checked ${res.checkedProjects} active project(s); dispatched ${res.dispatchedProjects} digest(s) (${res.totalEmailsSent} email(s) sent).`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to run scheduled daily project digests.',
      });
    } finally {
      setIsRunningDigests(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    setStatusMessage(null);

    localStorage.setItem('user_currency', currency);

    const success = await api.updateUserProfile(user.id, {
      fullName,
      displayCurrency: currency,
      bio,
    });

    setIsSaving(false);

    if (success) {
      setSaveSuccess(true);
      setStatusMessage({ type: 'success', text: 'Profile preferences saved.' });
      if (onRefresh) onRefresh();
      window.setTimeout(() => setSaveSuccess(false), 3000);
    } else {
      setStatusMessage({
        type: 'error',
        text: 'Failed to update profile. Please try again.',
      });
    }
  };

  const handleSeedData = async () => {
    setIsSeeding(true);
    setStatusMessage(null);
    try {
      await api.generateSampleData(user.id, user.name);
      if (onRefresh) onRefresh();
      setStatusMessage({
        type: 'success',
        text: 'Sample projects and invoices created. Check your Dashboard.',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to generate sample data.',
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
  ];

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto w-full h-full overflow-y-auto pt-4 lg:pt-8">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
        Settings
      </h2>

      {statusMessage && (
        <div
          role="status"
          className={`mb-6 p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
              : 'bg-red-500/10 border-red-500/20 text-red-500'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <Check size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Settings Sidebar */}
        <div className="w-full lg:w-64 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-50 dark:bg-cobalt-600/10 text-blue-600 dark:text-white font-medium'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
              }`}
            >
              <tab.icon size={20} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-6 lg:p-8 shadow-sm">
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-navy-800 pb-4">
                Profile Information
              </h3>
              <div className="flex items-center gap-6">
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-20 h-20 rounded-full border-2 border-slate-200 dark:border-navy-700 object-cover"
                />
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  Signed in with Google ({user.role})
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-lg p-2.5 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-lg p-2.5 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Display Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-lg p-2.5 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (&euro;)</option>
                    <option value="GBP">GBP (&pound;)</option>
                    <option value="GHS">GHS (&#8373;)</option>
                    <option value="NGN">NGN (&#8358;)</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Bio
                  </label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-lg p-2.5 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Tell us about your team and goals..."
                  />
                </div>
              </div>

              {/* Data Management Section */}
              <div className="pt-6 border-t border-slate-100 dark:border-navy-800">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Workspace Sample Data
                </h4>
                <button
                  type="button"
                  onClick={handleSeedData}
                  disabled={isSeeding}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium transition-colors"
                >
                  {isSeeding ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Database size={16} />
                  )}
                  <span>Generate Sample Projects</span>
                </button>
                <p className="text-xs text-slate-400 mt-2">
                  Populates your workspace with sample AI &amp; Data Science projects if none exist yet.
                </p>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  id="save-btn"
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-colors ${
                    saveSuccess
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isSaving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : saveSuccess ? (
                    <Check size={18} />
                  ) : (
                    <Save size={18} />
                  )}
                  <span>
                    {isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Changes'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-navy-800 pb-4">
                Notification Preferences
              </h3>

              {/* Persisted Daily Project Summary Digest Preference */}
              <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-cobalt-900/15 border border-blue-200 dark:border-cobalt-700/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-blue-600 text-white mt-0.5 shrink-0">
                    <Mail size={18} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                      Daily Project Summary Digest (React Email &amp; Resend)
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      Receive a daily summary email with recent project activity, uploaded deliverables, messages, and pending tasks.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={dailyDigestOptIn}
                  disabled={isUpdatingDigestPref}
                  onClick={handleToggleDailyDigest}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    dailyDigestOptIn ? 'bg-blue-600' : 'bg-slate-300 dark:bg-navy-700'
                  }`}
                >
                  <span
                    className={`${
                      dailyDigestOptIn ? 'translate-x-6' : 'translate-x-1'
                    } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                  />
                </button>
              </div>

              {user.role === UserRole.ADMIN && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Dispatch Due Daily Digests
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Trigger daily summary emails immediately for all active projects whose scheduled UTC window is due.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isRunningDigests}
                    onClick={handleRunAllDigests}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 disabled:opacity-60 transition-colors"
                  >
                    {isRunningDigests ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Send size={14} />
                    )}
                    <span>{isRunningDigests ? 'Running...' : 'Run Daily Digests'}</span>
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {[
                  'Email me when a project is updated',
                  'Email me when I receive a message',
                  'Send notifications for new invoices',
                  'Booking confirmation alerts',
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-navy-800/50 transition-colors"
                  >
                    <span className="text-slate-700 dark:text-slate-300">{item}</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        defaultChecked={i < 3}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-navy-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600" />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-navy-800 pb-4">
                Theme Settings
              </h3>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white">
                    Dark Mode
                  </h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Toggle between light and dark themes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle dark mode"
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    isDarkMode ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`${
                      isDarkMode ? 'translate-x-6' : 'translate-x-1'
                    } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                  />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-navy-800 pb-4">
                Authentication &amp; Access
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Your session is authenticated via Google Sign-In and verified on every API request using Firebase ID tokens. Manage two-step verification directly in your Google Account security settings.
              </p>
              <a
                href="https://myaccount.google.com/security"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
              >
                Manage Google Account Security
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;