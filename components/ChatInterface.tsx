import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChatSession, User } from '../types';
import {
  Send,
  Paperclip,
  Search,
  MoreVertical,
  FileText,
  Image,
  Phone,
  Video,
  ChevronLeft,
  Loader2,
  X,
  Download,
  PlusCircle,
  MessageSquarePlus,
  AlertCircle,
} from 'lucide-react';
import * as api from '../lib/api';

interface ChatInterfaceProps {
  sessions: ChatSession[];
  currentUser: User;
  onRefresh?: () => void;
  focusedSession?: { id: string; nonce: number } | null;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  sessions,
  currentUser,
  onRefresh,
  focusedSession,
}) => {
  const [activeSessionId, setActiveSessionId] = useState<string>(
    focusedSession?.id || sessions[0]?.id || ''
  );
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (sessions.length > 0 && !activeSessionId) {
      setActiveSessionId(sessions[0].id);
    }
  }, [sessions, activeSessionId]);

  useEffect(() => {
    if (focusedSession?.id) {
      setActiveSessionId(focusedSession.id);
      setShowMobileChat(true);
    }
  }, [focusedSession]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.participantName.toLowerCase().includes(q) ||
        s.lastMessage.toLowerCase().includes(q)
    );
  }, [sessions, searchQuery]);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  const formatRelativeTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24 && date.getDate() === now.getDate()) {
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear()
    ) {
      return `Yesterday at ${date.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`;
    }

    if (days < 7) {
      return date.toLocaleDateString([], {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      });
    }

    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    if (activeSessionId) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSession, activeSessionId, attachedFile]);

  useEffect(() => {
    if (activeSessionId) {
      api.markRoomAsRead(activeSessionId, currentUser.id).then(() => {
        if (onRefreshRef.current) onRefreshRef.current();
      });
    }
  }, [activeSessionId, currentUser.id]);

  // Poll Cloud SQL backend cleanly for new messages while chat is open
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (onRefreshRef.current) {
        onRefreshRef.current();
      }
    }, 6000);
    return () => window.clearInterval(interval);
  }, [currentUser.id]);

  const handleSessionClick = (id: string) => {
    setActiveSessionId(id);
    setShowMobileChat(true);
  };

  const handleBackToList = () => {
    setShowMobileChat(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFile(e.target.files[0]);
    }
  };

  const handleStartChat = async () => {
    setNotice(null);
    setIsCreatingChat(true);
    try {
      if (currentUser.role === 'ADMIN') {
        setNotice(
          'Admin accounts respond to client conversations directly from the conversation list.'
        );
        return;
      }

      const roomId = await api.startSupportChat(currentUser.id);
      if (roomId) {
        if (onRefreshRef.current) {
          await onRefreshRef.current();
        }
        setActiveSessionId(roomId);
        setShowMobileChat(true);
      } else {
        setNotice(
          'Support agent account has not signed in yet. Once the studio admin signs in, a direct thread will open automatically.'
        );
      }
    } catch (error) {
      console.error('Error creating chat:', error);
      setNotice('Could not start support chat. Please try again.');
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !attachedFile) || !activeSessionId || isSending) {
      return;
    }

    setNotice(null);
    setIsSending(true);
    try {
      await api.sendMessage(
        activeSessionId,
        currentUser.id,
        newMessage,
        attachedFile || undefined
      );
      setNewMessage('');
      setAttachedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onRefreshRef.current) onRefreshRef.current();
    } catch (error) {
      console.error('Failed to send message:', error);
      setNotice('Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  if (!activeSession && sessions.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 bg-slate-50 dark:bg-navy-950 p-4">
        <div className="text-center p-6 max-w-sm">
          <div className="w-16 h-16 bg-blue-50 dark:bg-navy-900 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-500 dark:text-blue-400">
            <MessageSquarePlus size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            No active conversations
          </h3>
          <p className="mb-6 text-sm mx-auto">
            {currentUser.role !== 'ADMIN'
              ? 'Have a question? Start a direct chat with our support team.'
              : 'Client conversations appear here once clients submit projects or start a support thread.'}
          </p>

          {notice && (
            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs flex items-center gap-2 text-left">
              <AlertCircle size={14} className="shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {currentUser.role !== 'ADMIN' && (
            <button
              type="button"
              onClick={handleStartChat}
              disabled={isCreatingChat}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 mx-auto disabled:opacity-70"
            >
              {isCreatingChat ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <PlusCircle size={20} />
              )}
              <span>Start Support Chat</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex bg-slate-50 dark:bg-navy-950 pt-4 pb-4 px-4 lg:pl-0 transition-colors duration-300">
      {/* Sidebar List */}
      <div
        className={`${
          showMobileChat ? 'hidden' : 'flex'
        } lg:flex w-full lg:w-96 border-r lg:border-r border-slate-200 dark:border-navy-800 flex-col bg-white dark:bg-navy-900/50 rounded-2xl lg:rounded-r-none lg:rounded-l-2xl shadow-sm dark:shadow-none h-full`}
      >
        <div className="p-5 border-b border-slate-200 dark:border-navy-800 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Messages
            </h2>
          </div>
          <button
            type="button"
            onClick={handleStartChat}
            disabled={isCreatingChat}
            aria-label="Start new support chat"
            className="p-2 bg-slate-100 dark:bg-navy-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 rounded-lg transition-colors"
            title="Start New Chat"
          >
            {isCreatingChat ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <PlusCircle size={20} />
            )}
          </button>
        </div>

        {notice && (
          <div className="mx-4 mt-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="px-5 pb-2 pt-3">
          <div className="relative group">
            <Search
              className="absolute left-3 top-2.5 text-slate-400 group-focus-within:text-blue-500 transition-colors"
              size={18}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search conversations"
              className="w-full bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-navy-800 focus:border-blue-500 dark:focus:border-cobalt-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-cobalt-900/30 text-sm outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scroll-smooth py-2">
          {filteredSessions.map((session) => {
            const isUnread = session.unreadCount > 0;
            const lastMsg = session.messages[session.messages.length - 1];
            const isMe = lastMsg?.senderId === currentUser.id;
            const isActive = activeSessionId === session.id;

            return (
              <div
                key={session.id}
                onClick={() => handleSessionClick(session.id)}
                className={`group p-4 border-b border-slate-50 dark:border-navy-800 cursor-pointer transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-50/80 dark:bg-navy-800/80 border-l-4 border-l-blue-600 dark:border-l-cobalt-500 shadow-sm'
                    : 'hover:bg-slate-50 dark:hover:bg-navy-800/30 border-l-4 border-l-transparent'
                }`}
              >
                <div className="flex gap-4 items-center">
                  <div className="relative shrink-0">
                    <img
                      src={session.participantAvatar}
                      alt={session.participantName}
                      className={`w-12 h-12 rounded-full object-cover shadow-sm border border-slate-100 dark:border-navy-600 transition-transform duration-200 ${
                        isActive
                          ? 'scale-105 ring-2 ring-blue-100 dark:ring-navy-600'
                          : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-navy-900 rounded-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <h3
                          className={`text-base font-bold truncate ${
                            isActive || isUnread
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {session.participantName}
                        </h3>
                        {session.unreadCount > 0 && (
                          <span className="shrink-0 flex items-center justify-center bg-blue-600 dark:bg-cobalt-500 text-white text-[10px] font-bold px-1.5 h-4 rounded-full min-w-[1.2rem] shadow-sm shadow-blue-500/20">
                            {session.unreadCount > 99 ? '99+' : session.unreadCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs whitespace-nowrap ${
                          isUnread
                            ? 'text-blue-600 dark:text-blue-400 font-bold'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {formatRelativeTime(session.lastMessageDate) || session.timestamp}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <p
                        className={`text-sm truncate flex-1 pr-4 ${
                          isUnread
                            ? 'text-slate-900 dark:text-white font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isMe && (
                          <span className="text-slate-400 dark:text-slate-500 mr-1">
                            You:
                          </span>
                        )}
                        {session.lastMessage}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredSessions.length === 0 && (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-sm">
              No conversations matched your search.
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      {activeSession ? (
        <div
          className={`${
            !showMobileChat ? 'hidden' : 'flex'
          } lg:flex flex-1 flex-col bg-white dark:bg-navy-900 rounded-2xl lg:rounded-l-none lg:rounded-r-2xl border border-l-0 border-slate-200 dark:border-navy-800 relative overflow-hidden shadow-sm dark:shadow-none transition-colors duration-300 h-full`}
        >
          {/* Header */}
          <div className="h-20 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between px-4 lg:px-8 bg-white dark:bg-navy-900 z-10 shrink-0">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleBackToList}
                aria-label="Back to conversations"
                className="lg:hidden p-1 -ml-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <ChevronLeft size={24} />
              </button>

              <div className="relative">
                <img
                  src={activeSession.participantAvatar}
                  alt={activeSession.participantName}
                  className="w-10 h-10 rounded-full object-cover shadow-sm"
                />
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-navy-900 rounded-full" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeSession.participantName}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Direct Thread
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:gap-4 text-slate-400 dark:text-slate-400">
              <a
                href="https://zoom.us/start/videomeeting"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Start Zoom video call"
                className="hover:text-blue-600 dark:hover:text-white p-2 transition-colors"
              >
                <Video size={20} />
              </a>
              <a
                href="https://wa.me/233506162161"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message on WhatsApp (+233 50 616 2161)"
                title="WhatsApp +233 50 616 2161"
                className="hover:text-emerald-500 dark:hover:text-emerald-400 p-2 transition-colors"
              >
                <Phone size={20} />
              </a>
              <button
                type="button"
                onClick={() => onRefreshRef.current?.()}
                aria-label="Refresh thread"
                className="hover:text-blue-600 dark:hover:text-white p-2 transition-colors"
              >
                <MoreVertical size={20} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 bg-slate-50 dark:bg-navy-900/50">
            {activeSession.messages.map((msg) => {
              const isMe = msg.senderId === currentUser.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] lg:max-w-[70%] ${
                      isMe ? 'items-end' : 'items-start'
                    } flex flex-col`}
                  >
                    <div
                      className={`p-4 rounded-2xl shadow-sm ${
                        isMe
                          ? 'bg-blue-600 dark:bg-cobalt-600 text-white rounded-tr-sm'
                          : 'bg-white dark:bg-navy-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-navy-700 rounded-tl-sm'
                      }`}
                    >
                      {msg.content && (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      )}

                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className={`space-y-2 ${msg.content ? 'mt-3' : ''}`}>
                          {msg.attachments.map((file, idx) => (
                            <div key={idx}>
                              {file.type === 'img' ? (
                                <div className="rounded-lg overflow-hidden border border-white/20">
                                  <img
                                    src={file.url}
                                    alt="attachment"
                                    className="max-w-full h-auto max-h-64 object-cover"
                                  />
                                </div>
                              ) : (
                                <a
                                  href={file.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-3 p-2 rounded-lg ${
                                    isMe
                                      ? 'bg-blue-700 dark:bg-cobalt-700'
                                      : 'bg-slate-100 dark:bg-navy-900'
                                  } bg-opacity-50 hover:bg-opacity-80 transition-all cursor-pointer`}
                                >
                                  <div className="p-2 rounded bg-white/10 text-current">
                                    <FileText size={16} />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate">
                                      {file.name || 'Document'}
                                    </p>
                                    <p className="text-[10px] opacity-70 uppercase">
                                      File
                                    </p>
                                  </div>
                                  <Download size={14} className="opacity-70" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-1 px-1">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {formatRelativeTime(msg.createdAt) || msg.timestamp}
                      </span>
                      {isMe && msg.isRead && (
                        <span className="text-[10px] text-blue-400 font-medium">
                          Read
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Attachment Preview Area */}
          {attachedFile && (
            <div className="px-6 py-3 bg-slate-50 dark:bg-navy-950 border-t border-slate-200 dark:border-navy-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-navy-800 rounded-lg text-blue-600 dark:text-blue-400">
                  {attachedFile.type.startsWith('image/') ? (
                    <Image size={18} />
                  ) : (
                    <FileText size={18} />
                  )}
                </div>
                <div className="text-xs">
                  <p className="font-medium text-slate-900 dark:text-white truncate max-w-[200px]">
                    {attachedFile.name}
                  </p>
                  <p className="text-slate-500">
                    {(attachedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                aria-label="Remove attachment"
                className="p-1 hover:bg-slate-200 dark:hover:bg-navy-800 rounded-full text-slate-500 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Input */}
          <div className="p-4 lg:p-6 bg-white dark:bg-navy-900 border-t border-slate-200 dark:border-navy-800">
            <div className="flex items-center gap-3 bg-slate-100 dark:bg-navy-950 p-2 rounded-xl border border-transparent focus-within:border-blue-500 dark:focus-within:border-cobalt-500 transition-colors">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach file"
                className="p-2.5 text-slate-400 hover:text-blue-600 dark:hover:text-white hover:bg-white dark:hover:bg-navy-800 rounded-lg transition-colors"
              >
                <Paperclip size={20} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileSelect}
              />

              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type message..."
                aria-label="Message content"
                className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm px-2"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendMessage();
                }}
                disabled={isSending}
              />
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={(!newMessage.trim() && !attachedFile) || isSending}
                aria-label="Send message"
                className={`p-2.5 rounded-lg transition-all ${
                  newMessage.trim() || attachedFile
                    ? 'bg-blue-600 dark:bg-cobalt-600 text-white shadow-lg shadow-blue-600/20 dark:shadow-cobalt-600/20 hover:scale-105'
                    : 'bg-slate-200 dark:bg-navy-800 text-slate-400 dark:text-slate-500'
                }`}
              >
                {isSending ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Send size={20} />
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden lg:flex flex-1 items-center justify-center text-slate-400 bg-slate-50 dark:bg-navy-900/30 rounded-r-2xl border border-l-0 border-slate-200 dark:border-navy-800">
          <div className="text-center">
            <div className="w-16 h-16 bg-slate-100 dark:bg-navy-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Send size={24} />
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Select a conversation to start messaging
            </p>
            {currentUser.role !== 'ADMIN' && (
              <button
                type="button"
                onClick={handleStartChat}
                disabled={isCreatingChat}
                className="mt-4 px-5 py-2.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl text-sm font-medium transition-colors"
              >
                {isCreatingChat ? 'Starting...' : 'Or start a new chat'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatInterface;