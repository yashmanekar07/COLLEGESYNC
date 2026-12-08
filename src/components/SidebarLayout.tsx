import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  FileLock2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { ActiveTab } from '../types/campus';
import { UserAvatar } from './UserAvatar';

interface NavItem {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function SidebarLayout({
  activeTab,
  onSelectTab,
  children,
}: {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  children: React.ReactNode;
}) {
  const { currentUser, store, signOut } = useCampus();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!currentUser) return null;

  const myHubIds = new Set(
    store.studentHub.filter((m) => m.uploadedById === currentUser.id).map((m) => m.id)
  );
  const pendingHubRequests = store.hubAccessRequests.filter(
    (r) => myHubIds.has(r.materialId) && r.status === 'pending'
  ).length;
  const openDirectRequestsForMe = store.noteRequests.filter(
    (r) => r.mode === 'direct' && r.targetStudentId === currentUser.id && r.status === 'open'
  ).length;
  const unreadMessagesCount = (store.messages ?? []).filter(
    (m) => m.receiverId === currentUser.id && !m.readAt
  ).length;

  const navItems: NavItem[] =
    currentUser.role === 'teacher'
      ? [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          ...(currentUser.isClassTeacher
            ? [{ id: 'class-students' as ActiveTab, label: 'My Class Students', icon: Users }]
            : []),
          { id: 'faculty-vault', label: 'Faculty Vault', icon: FileLock2 },
          {
            id: 'student-hub',
            label: 'Student Hub',
            icon: BookOpen,
            badge: pendingHubRequests || undefined,
          },
          { id: 'request-board', label: 'Request Board', icon: MessageSquare },
          { id: 'assignments', label: 'Assignments', icon: ClipboardList },
          {
            id: 'messages',
            label: 'Messages & Contacts',
            icon: MessageCircle,
            badge: unreadMessagesCount || undefined,
          },
          { id: 'analytics', label: 'Attendance & Analytics', icon: BarChart3 },
          { id: 'settings', label: 'Settings', icon: Settings },
        ]
      : [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          {
            id: 'student-hub',
            label: 'Student Hub',
            icon: BookOpen,
            badge: pendingHubRequests || undefined,
          },
          {
            id: 'request-board',
            label: 'Request Board',
            icon: MessageSquare,
            badge: openDirectRequestsForMe || undefined,
          },
          { id: 'assignments', label: 'My Assignments', icon: ClipboardList },
          {
            id: 'messages',
            label: 'Messages & Contacts',
            icon: MessageCircle,
            badge: unreadMessagesCount || undefined,
          },
          { id: 'analytics', label: 'Growth & Attendance', icon: BarChart3 },
          { id: 'settings', label: 'Settings', icon: Settings },
        ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Overview';

  const handleNavClick = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0D0818]/90 backdrop-blur-xl border-r border-[#2B2042] w-64">
      <div className="h-16 px-5 border-b border-[#2B2042] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-display text-lg font-bold tracking-wide text-white whitespace-nowrap">
            CampusSync
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeNavIndicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 shadow-md shadow-rose-600/25"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`relative z-10 font-mono text-xs px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#2B2042] space-y-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar user={currentUser} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{currentUser.fullName}</p>
            <p className="text-xs text-slate-400 truncate">
              {currentUser.role === 'teacher'
                ? currentUser.isClassTeacher
                  ? 'Class Teacher'
                  : 'Faculty'
                : 'Student'}{' '}
              · <span className="font-mono text-amber-300/90">{currentUser.roleId}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#140D22] border border-[#2B2042] hover:border-rose-500/40 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs lg:hidden flex"
          onClick={() => setMobileOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 border-b border-[#2B2042] bg-[#0D0818]/80 backdrop-blur-xl flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg border border-[#2B2042] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-rose-300/80 font-display tracking-wide">CampusSync</span>
              <span className="text-slate-600">/</span>
              <span className="font-medium text-white truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
              {currentUser.department}
            </span>
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#161024] border border-[#2B2042] hover:border-rose-500/45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset / Settings
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
