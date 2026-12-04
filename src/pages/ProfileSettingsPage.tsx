import React, { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AVATAR_PRESETS = [
  {
    label: 'Portrait 1',
    url: '/src/assets/images/avatar_testimonial_maya_1796403538349.jpg',
  },
  {
    label: 'Portrait 2',
    url: '/src/assets/images/avatar_testimonial_arjun_1796403538104.jpg',
  },
];

export default function ProfileSettingsPage() {
  const { user, updateProfile, notify } = useAuth();
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [preferredLocation, setPreferredLocation] = useState(user?.preferredLocation || '');
  const [preferredRolesText, setPreferredRolesText] = useState(
    (user?.preferredRoles || []).join(', ')
  );
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [theme, setTheme] = useState<'light' | 'dark'>(user?.theme || 'light');
  const [notifications, setNotifications] = useState(
    user?.notifications || {
      applicationReminders: true,
      weeklyJobDigest: true,
      atsTips: true,
    }
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        fullName,
        headline,
        avatarUrl,
        preferredLocation,
        preferredRoles: preferredRolesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        theme,
        notifications,
      });
      notify('Profile and account preferences updated.');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-blue-700 text-white flex items-center justify-center font-display text-lg font-bold">
                {fullName.slice(0, 2).toUpperCase() || 'RA'}
              </div>
            )}
            <div>
              <h2 className="font-display text-lg font-bold">{fullName || 'Your Profile'}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setAvatarUrl(preset.url)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                      avatarUrl === preset.url
                        ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Use {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Preferred Work Location
            </label>
            <input
              type="text"
              value={preferredLocation}
              onChange={(e) => setPreferredLocation(e.target.value)}
              placeholder="e.g. San Francisco, CA or Remote"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Preferred Job Roles (comma separated)
            </label>
            <input
              type="text"
              value={preferredRolesText}
              onChange={(e) => setPreferredRolesText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Core Skills (used for Job Finder match scoring)
            </label>
            <textarea
              rows={2}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, TypeScript, Node.js, SQL, Product Strategy"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Career Summary Readout from Profile */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-display text-sm font-bold mb-2">Education History</h3>
          {user?.education?.length ? (
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {user.education.map((edu) => (
                <li key={edu.id}>
                  <strong>{edu.degree} in {edu.field}</strong> · {edu.institution} ({edu.startDate}–{edu.endDate})
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Syncs with your Resume Builder education entries.</p>
          )}
        </div>

        <div>
          <h3 className="font-display text-sm font-bold mb-2">Experience Highlights</h3>
          {user?.experience?.length ? (
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {user.experience.map((exp) => (
                <li key={exp.id}>
                  <strong>{exp.role}</strong> at {exp.company} ({exp.startDate}–{exp.current ? 'Present' : exp.endDate})
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Syncs with your Resume Builder experience entries.</p>
          )}
        </div>
      </div>

      {/* Theme & Notifications */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="font-display text-sm font-bold mb-2">Interface Theme</h3>
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md ${
                theme === 'light'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md ${
                theme === 'dark'
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Dark Mode
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <h3 className="font-display text-sm font-bold">Notification Preferences</h3>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={notifications.applicationReminders}
              onChange={(e) =>
                setNotifications({ ...notifications, applicationReminders: e.target.checked })
              }
            />
            Interview & application follow-up reminders
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={notifications.weeklyJobDigest}
              onChange={(e) =>
                setNotifications({ ...notifications, weeklyJobDigest: e.target.checked })
              }
            />
            Weekly matched job recommendations digest
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={notifications.atsTips}
              onChange={(e) =>
                setNotifications({ ...notifications, atsTips: e.target.checked })
              }
            />
            ATS optimization tips when new job descriptions match your profile
          </label>
        </div>
      </div>
    </form>
  );
}
