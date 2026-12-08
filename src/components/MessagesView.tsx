import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  ImagePlus,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Send,
  Smile,
  SmilePlus,
  Tag,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { UserAccount } from '../types/campus';
import { formatDateTime, readFileAsDataUrl } from '../utils/fileHelpers';
import { UserAvatar } from './UserAvatar';

type ContactRoleFilter = 'all' | 'teacher' | 'student';

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '🎉', '🙌', '💡', '😂', '🙏'];

const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: 'Reactions & Vibes',
    emojis: ['👋', '😊', '🙌', '👍', '🔥', '❤️', '🎉', '👏', '😂', '🤝', '✨', '🙏'],
  },
  {
    label: 'Study & Campus',
    emojis: ['📚', '💻', '🧠', '📝', '✅', '💡', '🚀', '📅', '⏰', '🎓', '📊', '🔬'],
  },
  {
    label: 'Status & Feedback',
    emojis: ['⭐', '🌟', '💯', '🤔', '⚡', '📌', '🏆', '👀', '📎', '🖼️', '☕', '🌴'],
  },
];

export function MessagesView({
  initialPeerId,
  onConsumedInitialPeer,
}: {
  initialPeerId?: string | null;
  onConsumedInitialPeer?: () => void;
}) {
  const {
    currentUser,
    store,
    sendDirectMessage,
    markConversationRead,
    toggleMessageReaction,
  } = useCampus();

  const [roleFilter, setRoleFilter] = useState<ContactRoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [subjectLine, setSubjectLine] = useState('');
  const [showSubjectInput, setShowSubjectInput] = useState(false);
  const [draftBody, setDraftBody] = useState('');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  // Pictures & Emojis state
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactPickerMsgId, setReactPickerMsgId] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<{
    imageUrl: string;
    imageName: string;
  } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    name: string;
  } | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (!currentUser) return null;

  const otherUsers = useMemo(
    () => store.users.filter((u) => u.id !== currentUser.id),
    [store.users, currentUser.id]
  );

  const contactSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return otherUsers
      .filter((u) => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.roleId.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
        );
      })
      .map((peer) => {
        const thread = store.messages.filter(
          (m) =>
            (m.senderId === currentUser.id && m.receiverId === peer.id) ||
            (m.senderId === peer.id && m.receiverId === currentUser.id)
        );
        const sorted = [...thread].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        const lastMessage = sorted[sorted.length - 1] ?? null;
        const unreadCount = thread.filter(
          (m) => m.senderId === peer.id && m.receiverId === currentUser.id && !m.readAt
        ).length;
        return {
          peer,
          lastMessage,
          unreadCount,
          lastTimestamp: lastMessage ? new Date(lastMessage.createdAt).getTime() : 0,
        };
      })
      .sort((a, b) => {
        if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
        if (b.lastTimestamp !== a.lastTimestamp) return b.lastTimestamp - a.lastTimestamp;
        if (a.peer.role !== b.peer.role) return a.peer.role === 'teacher' ? -1 : 1;
        return a.peer.fullName.localeCompare(b.peer.fullName);
      });
  }, [otherUsers, roleFilter, searchQuery, store.messages, currentUser.id]);

  useEffect(() => {
    if (initialPeerId && otherUsers.some((u) => u.id === initialPeerId)) {
      setRoleFilter('all');
      setSelectedPeerId(initialPeerId);
      onConsumedInitialPeer?.();
    }
  }, [initialPeerId, otherUsers, onConsumedInitialPeer]);

  useEffect(() => {
    if (!selectedPeerId && contactSummaries.length > 0) {
      setSelectedPeerId(contactSummaries[0].peer.id);
    }
  }, [selectedPeerId, contactSummaries]);

  const activePeer: UserAccount | null = useMemo(
    () => otherUsers.find((u) => u.id === selectedPeerId) ?? null,
    [otherUsers, selectedPeerId]
  );

  useEffect(() => {
    if (activePeer) {
      markConversationRead(activePeer.id);
    }
    setReactPickerMsgId(null);
  }, [activePeer?.id, store.messages.length]);

  const activeMessages = useMemo(() => {
    if (!activePeer) return [];
    return store.messages
      .filter(
        (m) =>
          (m.senderId === currentUser.id && m.receiverId === activePeer.id) ||
          (m.senderId === activePeer.id && m.receiverId === currentUser.id)
      )
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [store.messages, currentUser.id, activePeer]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activePeer?.id, activeMessages.length]);

  const totalUnread = useMemo(
    () => store.messages.filter((m) => m.receiverId === currentUser.id && !m.readAt).length,
    [store.messages, currentUser.id]
  );

  const handleInsertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftBody((prev) => `${prev}${emoji}`);
      return;
    }
    const start = el.selectionStart ?? draftBody.length;
    const end = el.selectionEnd ?? draftBody.length;
    const next = `${draftBody.slice(0, start)}${emoji}${draftBody.slice(end)}`;
    setDraftBody(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + emoji.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Please select a valid picture (.jpg, .png, .webp, .gif).');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('Picture must be 4 MB or smaller.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setPendingImage({ imageUrl: dataUrl, imageName: file.name });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || (!draftBody.trim() && !pendingImage)) return;
    sendDirectMessage(
      activePeer.id,
      draftBody,
      showSubjectInput ? subjectLine : undefined,
      pendingImage ?? undefined
    );
    setDraftBody('');
    setSubjectLine('');
    setShowSubjectInput(false);
    setPendingImage(null);
    setShowEmojiPicker(false);
    setImageError(null);
  };

  const handleCopy = async (value: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const quickTemplates = useMemo(() => {
    if (!activePeer) return [];
    if (currentUser.role === 'teacher' && activePeer.role === 'teacher') {
      return [
        { label: 'Lab Coordination', text: 'Can we align our lab assessment slots for this week? 📅' },
        { label: 'Circular Review', text: 'Please review the updated internal schedule in the Faculty Vault ✅' },
      ];
    }
    if (currentUser.role === 'teacher' && activePeer.role === 'student') {
      return [
        { label: 'Attendance Check-In', text: 'Please meet me during mentoring hours to review your attendance recovery plan 💡' },
        { label: 'Submission Follow-Up', text: 'Reminder to upload your pending coursework before the deadline closes ⏰' },
      ];
    }
    if (currentUser.role === 'student' && activePeer.role === 'teacher') {
      return [
        { label: 'Doubt / Office Hours', text: 'Good afternoon! Could I stop by during office hours to clarify a lecture topic? 🤔' },
        { label: 'Assignment Query', text: 'Hello, I had a quick question about the latest assignment 📝' },
      ];
    }
    return [
      { label: 'Study Session', text: 'Want to review our Unit Test notes together after today’s lab? 📚💻' },
      { label: 'Notes Check', text: 'Hey! Could you share a snapshot of today’s board notes? 📸' },
    ];
  }, [currentUser.role, activePeer]);

  const getRoleDisplay = (u: UserAccount) => {
    if (u.role === 'teacher') {
      return u.isClassTeacher ? 'Class Teacher' : 'Faculty';
    }
    return 'Student';
  };

  const teacherCount = otherUsers.filter((u) => u.role === 'teacher').length;
  const studentCount = otherUsers.filter((u) => u.role === 'student').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            Campus Messages & Contact Directory
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Direct messaging with picture sharing, emoji reactions, and verified college contact details across faculty and students.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#161024] border border-[#2B2042] text-slate-300 font-mono tabular-nums">
            {otherUsers.length} Contacts · {totalUnread} Unread
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch min-h-[620px]">
        {/* Left Sidebar: Contacts & Threads */}
        <div className="lg:col-span-4 tech-surface border border-[#2B2042] rounded-xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[#2B2042] space-y-3">
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0E0819] border border-[#2B2042] rounded-lg">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  roleFilter === 'all'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All ({otherUsers.length})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('teacher')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  roleFilter === 'teacher'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Teachers ({teacherCount})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('student')}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  roleFilter === 'student'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Students ({studentCount})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search faculty or students..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#2B2042]/70 max-h-[560px]">
            {contactSummaries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No faculty or student contacts match your search.
              </div>
            ) : (
              contactSummaries.map(({ peer, lastMessage, unreadCount }) => {
                const isSelected = activePeer?.id === peer.id;
                const previewText = lastMessage
                  ? lastMessage.body || (lastMessage.imageUrl ? '🖼️ Shared a picture' : '')
                  : '';
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => setSelectedPeerId(peer.id)}
                    className={`w-full p-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#221738] border-l-2 border-l-rose-500'
                        : 'hover:bg-[#1E1433]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <UserAvatar user={peer} size="md" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {peer.fullName}
                          </span>
                          <span
                            className={`text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${
                              peer.role === 'teacher'
                                ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                                : 'text-rose-300 bg-rose-500/10 border-rose-500/30'
                            }`}
                          >
                            {getRoleDisplay(peer)}
                          </span>
                        </div>

                        <p className="text-[11px] font-mono text-slate-400 truncate">
                          {peer.roleId} · {peer.department}
                        </p>

                        {lastMessage ? (
                          <p className="text-xs text-slate-300 truncate">
                            {lastMessage.senderId === currentUser.id ? 'You: ' : ''}
                            {previewText}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 italic">
                            Start a conversation or share notes
                          </p>
                        )}
                      </div>
                    </div>

                    {unreadCount > 0 && (
                      <span className="mt-0.5 px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-rose-500 text-white rounded tabular-nums shrink-0">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Contact Info + Conversation Thread */}
        <div className="lg:col-span-8 tech-surface border border-[#2B2042] rounded-xl flex flex-col overflow-hidden">
          {activePeer ? (
            <>
              {/* Active Contact Header & Quick Contact Strip */}
              <div className="p-5 border-b border-[#2B2042] bg-[#0E0819]/70 space-y-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar user={activePeer} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-white truncate">
                        {activePeer.fullName}
                      </h3>
                      <span className="text-xs font-mono text-amber-300/90">
                        {activePeer.roleId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">
                      {getRoleDisplay(activePeer)} · {activePeer.department}
                      {activePeer.assignedClass ? ` · Assigned: ${activePeer.assignedClass}` : ''}
                      {activePeer.semester ? ` · ${activePeer.semester}` : ''}
                    </p>
                  </div>
                </div>

                {/* Direct Contact Details Strip */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`mailto:${activePeer.email}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#161024] border border-[#2B2042] hover:border-rose-500/45 rounded-lg text-slate-200 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-rose-400" />
                    <span className="truncate max-w-[220px]">{activePeer.email}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(activePeer.email, 'email')}
                    className="p-1.5 text-xs bg-[#161024] border border-[#2B2042] hover:border-rose-500/45 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Copy email"
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {activePeer.phone && (
                    <>
                      <a
                        href={`tel:${activePeer.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono bg-[#161024] border border-[#2B2042] hover:border-amber-500/45 rounded-lg text-slate-200 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-amber-400" />
                        <span>{activePeer.phone}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(activePeer.phone!, 'phone')}
                        className="p-1.5 text-xs bg-[#161024] border border-[#2B2042] hover:border-amber-500/45 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy phone number"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </>
                  )}

                  {currentUser.role === 'teacher' &&
                    activePeer.role === 'student' &&
                    activePeer.parentContact && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-300">
                        <span className="text-slate-400">Guardian:</span>
                        <span>{activePeer.parentName || 'Parent'}</span>
                        <span className="font-mono text-amber-300">
                          ({activePeer.parentContact})
                        </span>
                      </span>
                    )}
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[380px] min-h-[260px]">
                {activeMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 mb-3">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-200">
                      No messages with {activePeer.fullName} yet 👋
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">
                      Send a direct message, share a study photo, or react with emojis below.
                    </p>
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
                      ([, ids]) => ids.length > 0
                    );
                    const isReactOpen = reactPickerMsgId === msg.id;

                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16 }}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`group relative max-w-[84%] rounded-xl px-4 py-3 space-y-2 ${
                            isMine
                              ? 'bg-gradient-to-br from-rose-600/90 to-amber-500/85 text-white shadow-md shadow-rose-900/20'
                              : 'bg-[#1D1430] border border-[#2B2042] text-slate-100'
                          }`}
                        >
                          {msg.subject && (
                            <p
                              className={`text-[11px] font-semibold uppercase tracking-wider ${
                                isMine ? 'text-amber-100' : 'text-amber-300'
                              }`}
                            >
                              {msg.subject}
                            </p>
                          )}

                          {msg.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({
                                  url: msg.imageUrl!,
                                  name: msg.imageName || 'CampusSync Picture',
                                })
                              }
                              className="block rounded-lg overflow-hidden border border-white/15 hover:border-amber-300/60 transition-colors cursor-pointer"
                            >
                              <img
                                src={msg.imageUrl}
                                alt={msg.imageName || 'Shared attachment'}
                                referrerPolicy="no-referrer"
                                className="max-h-56 w-auto max-w-full object-cover"
                              />
                            </button>
                          )}

                          {msg.body && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                          )}

                          <div
                            className={`flex items-center justify-between gap-3 text-[10px] ${
                              isMine ? 'text-white/80' : 'text-slate-400'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setReactPickerMsgId(isReactOpen ? null : msg.id)
                              }
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                                isMine
                                  ? 'hover:bg-white/15 text-white/85'
                                  : 'hover:bg-[#2B2042] text-slate-400 hover:text-amber-300'
                              }`}
                              title="React with emoji"
                            >
                              <SmilePlus className="w-3 h-3" />
                              <span>React</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <span>{formatDateTime(msg.createdAt)}</span>
                              {isMine && (
                                <span className="inline-flex items-center gap-0.5">
                                  <CheckCheck className="w-3 h-3" />
                                  <span>{msg.readAt ? 'Seen' : 'Sent'}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Floating Quick Reaction Bar */}
                          {isReactOpen && (
                            <div
                              className={`flex items-center gap-1 p-1.5 rounded-lg bg-[#120B20] border border-[#3B2C59] shadow-xl mt-1 ${
                                isMine ? 'self-end' : 'self-start'
                              }`}
                            >
                              {QUICK_REACTIONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    toggleMessageReaction(msg.id, emoji);
                                    setReactPickerMsgId(null);
                                  }}
                                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#2B2042] text-base transition-transform hover:scale-110 cursor-pointer"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Reaction Chips Under Bubble */}
                        {reactionEntries.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 px-1">
                            {reactionEntries.map(([emoji, userIds]) => {
                              const iReacted = userIds.includes(currentUser.id);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => toggleMessageReaction(msg.id, emoji)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-md border transition-colors cursor-pointer ${
                                    iReacted
                                      ? 'bg-rose-500/20 border-rose-500/50 text-white'
                                      : 'bg-[#161024] border-[#2B2042] text-slate-300 hover:border-[#3B2C59]'
                                  }`}
                                >
                                  <span>{emoji}</span>
                                  <span className="font-mono text-[11px] tabular-nums">
                                    {userIds.length}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="relative p-4 border-t border-[#2B2042] bg-[#0E0819]/80 space-y-2.5"
              >
                {/* Emoji Picker Popover */}
                <AnimatePresence>
                  {showEmojiPicker && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.14 }}
                      className="absolute bottom-full left-4 mb-2 z-30 w-72 sm:w-80 bg-[#140D22] border border-[#3B2C59] rounded-xl p-3.5 shadow-2xl space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">Insert Emoji</span>
                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker(false)}
                          className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                        {EMOJI_GROUPS.map((group) => (
                          <div key={group.label} className="space-y-1">
                            <p className="text-[11px] font-medium text-slate-400">{group.label}</p>
                            <div className="grid grid-cols-6 gap-1">
                              {group.emojis.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleInsertEmoji(emoji)}
                                  className="h-8 flex items-center justify-center rounded-md hover:bg-[#2B2042] text-lg transition-transform hover:scale-110 cursor-pointer"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Quick templates & Subject toggle */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {quickTemplates.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => setDraftBody(tpl.text)}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-[#161024] border border-[#2B2042] hover:border-rose-500/45 rounded-md transition-colors cursor-pointer"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSubjectInput((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                      showSubjectInput
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-[#161024] border-[#2B2042] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Tag className="w-3 h-3" />
                    <span>{showSubjectInput ? 'Remove Topic' : 'Add Topic'}</span>
                  </button>
                </div>

                {showSubjectInput && (
                  <input
                    type="text"
                    value={subjectLine}
                    onChange={(e) => setSubjectLine(e.target.value)}
                    placeholder="Optional topic (e.g., Lab Viva Slot, CS301 Doubt, Notes Snapshot)..."
                    className="w-full px-3.5 py-2 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                )}

                {imageError && (
                  <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    {imageError}
                  </div>
                )}

                {/* Pending Picture Attachment Preview */}
                {pendingImage && (
                  <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#161024] border border-[#3B2C59]">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={pendingImage.imageUrl}
                        alt={pendingImage.imageName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-md object-cover border border-rose-500/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">
                          {pendingImage.imageName}
                        </p>
                        <p className="text-[11px] text-amber-300">Ready to attach to message</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingImage(null)}
                      className="p-1.5 text-slate-400 hover:text-rose-300 rounded-md cursor-pointer"
                      aria-label="Remove picture"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  {/* Emoji Picker Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((prev) => !prev)}
                    className={`p-3 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      showEmojiPicker
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-[#161024] border-[#2B2042] text-slate-300 hover:text-white hover:border-rose-500/45'
                    }`}
                    title="Insert emoji"
                    aria-label="Insert emoji"
                  >
                    <Smile className="w-4 h-4" />
                  </button>

                  {/* Picture Upload Button */}
                  <label
                    className="p-3 rounded-lg bg-[#161024] border border-[#2B2042] text-slate-300 hover:text-white hover:border-rose-500/45 transition-colors cursor-pointer shrink-0"
                    title="Attach picture"
                    aria-label="Attach picture"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                  </label>

                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (draftBody.trim() || pendingImage) {
                          handleSend(e);
                        }
                      }
                    }}
                    placeholder={`Message ${activePeer.fullName} (add text, emojis, or pictures)...`}
                    className="flex-1 p-3 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 resize-none"
                  />

                  <button
                    type="submit"
                    disabled={!draftBody.trim() && !pendingImage}
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 rounded-lg transition-all shadow-md shadow-rose-600/20 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-400">
              Select a faculty member or student from the directory to view contact details and start messaging.
            </div>
          )}
        </div>
      </div>

      {/* Picture Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full bg-[#120B20] border border-[#3B2C59] rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#2B2042] flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-white truncate">
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  download={lightboxImage.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                  aria-label="Close picture preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 flex items-center justify-center bg-[#090510]">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
