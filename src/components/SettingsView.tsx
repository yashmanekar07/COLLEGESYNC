import React, { useState } from 'react';
import { Camera, CheckCircle2, RotateCcw, Shield } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { readFileAsDataUrl } from '../utils/fileHelpers';
import { UserAvatar } from './UserAvatar';

export function SettingsView() {
  const { currentUser, resetDemoData, signOut, updateCurrentUserAvatar } = useCampus();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [avatarSaved, setAvatarSaved] = useState(false);

  if (!currentUser) return null;

  const handleReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setResetDone(true);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/') || file.size > 4 * 1024 * 1024) return;
    const dataUrl = await readFileAsDataUrl(file);
    updateCurrentUserAvatar(dataUrl);
    setAvatarSaved(true);
    window.setTimeout(() => setAvatarSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white tracking-tight">Account & Workspace Settings</h2>
        <p className="text-sm text-slate-400 mt-1">
          Inspect your active role profile, update your profile picture, or restore the pre-loaded hackathon dataset.
        </p>
      </div>

      {/* Active Profile Card */}
      <div className="tech-surface border border-[#2B2042] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <UserAvatar user={currentUser} size="lg" />
            <div>
              <h3 className="text-base font-semibold text-white">{currentUser.fullName}</h3>
              <p className="text-xs text-slate-400">
                {currentUser.role === 'teacher'
                  ? currentUser.isClassTeacher
                    ? `Class Teacher (${currentUser.assignedClass})`
                    : 'Subject Faculty'
                  : 'Student Account'}{' '}
                · <span className="font-mono">{currentUser.roleId}</span>
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 rounded-lg cursor-pointer shrink-0 self-start sm:self-auto">
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <span>{avatarSaved ? 'Picture Updated ✅' : 'Change Picture'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[#2B2042]">
          <div>
            <span className="text-slate-400 block">College Email</span>
            <span className="text-slate-100 font-medium">{currentUser.email}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Department / Division</span>
            <span className="text-slate-100 font-medium">{currentUser.department}</span>
          </div>
        </div>
      </div>

      {/* Reset Demo Data */}
      <div className="tech-surface border border-[#2B2042] rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-white">Reset Demo Data</h3>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">
              Clears local browser edits and restores the default 2 teachers, 6 students, Faculty Vault files, Student Hub permissions, note requests, assignments, attendance, and login lockouts. You will be returned to the sign-in screen.
            </p>
          </div>
        </div>

        {resetDone && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Demo data restored successfully.</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#2B2042] flex-wrap">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">Confirm full reset?</span>
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg cursor-pointer"
              >
                Yes, Restore Seed Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#0E0819] border border-[#2B2042] rounded-lg cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
