import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  FolderKanban,
  Receipt,
  MessageSquare,
  ArrowRight,
  CornerDownLeft,
} from 'lucide-react';
import { ChatSession, Invoice, Project } from '../types';

export type SearchCategoryFilter = 'ALL' | 'PROJECTS' | 'INVOICES' | 'CHATS';

interface GlobalSearchProps {
  projects: Project[];
  invoices: Invoice[];
  chatSessions: ChatSession[];
  isAdmin: boolean;
  onSelectProject: (project: Project) => void;
  onSelectInvoice: (invoice: Invoice) => void;
  onSelectChatSession: (session: ChatSession) => void;
}

type SearchResultItem =
  | {
      kind: 'project';
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      badgeClass: string;
      item: Project;
    }
  | {
      kind: 'invoice';
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      badgeClass: string;
      item: Invoice;
    }
  | {
      kind: 'chat';
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      badgeClass: string;
      item: ChatSession;
    };

function highlightMatch(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed || !text) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);

  return (
    <>
      {before}
      <mark className="bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded px-0.5 font-semibold">
        {match}
      </mark>
      {after}
    </>
  );
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({
  projects,
  invoices,
  chatSessions,
  isAdmin,
  onSelectProject,
  onSelectInvoice,
  onSelectChatSession,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<SearchCategoryFilter>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsMobileExpanded(true);
        setIsOpen(true);
        window.setTimeout(() => inputRef.current?.focus(), 0);
        return;
      }

      if (!isTyping && e.key === '/') {
        e.preventDefault();
        setIsMobileExpanded(true);
        setIsOpen(true);
        window.setTimeout(() => inputRef.current?.focus(), 0);
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setIsMobileExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { projectResults, invoiceResults, chatResults } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedProjects: SearchResultItem[] = projects
      .filter((p) => {
        if (!q) return true;
        const inPhases = p.phases?.some(
          (ph) =>
            ph.title.toLowerCase().includes(q) ||
            ph.description.toLowerCase().includes(q)
        );
        return (
          p.title.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.serviceType.toLowerCase().includes(q) ||
          p.status.toLowerCase().includes(q) ||
          Boolean(inPhases)
        );
      })
      .slice(0, q ? 6 : 3)
      .map((p) => ({
        kind: 'project',
        id: `project-${p.id}`,
        title: p.title,
        subtitle: `${isAdmin ? `${p.clientName} · ` : ''}${p.serviceType} · $${p.budget.toLocaleString()}`,
        badge: p.status,
        badgeClass:
          p.status === 'Paid' || p.status === 'Completed'
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : p.status === 'In Progress'
            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        item: p,
      }));

    const matchedInvoices: SearchResultItem[] = invoices
      .filter((inv) => {
        if (!q) return true;
        return (
          inv.id.toLowerCase().includes(q) ||
          inv.projectId.toLowerCase().includes(q) ||
          inv.clientName.toLowerCase().includes(q) ||
          inv.status.toLowerCase().includes(q) ||
          inv.date.toLowerCase().includes(q) ||
          String(inv.amount).includes(q) ||
          `$${inv.amount}`.includes(q)
        );
      })
      .slice(0, q ? 6 : 3)
      .map((inv) => ({
        kind: 'invoice',
        id: `invoice-${inv.id}`,
        title: `Invoice ${inv.id}`,
        subtitle: `${inv.clientName} · $${inv.amount.toLocaleString()} · Due ${inv.date}`,
        badge: inv.status,
        badgeClass:
          inv.status === 'Paid'
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : inv.status === 'Overdue'
            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        item: inv,
      }));

    const matchedChats: SearchResultItem[] = chatSessions
      .filter((chat) => {
        if (!q) return true;
        const inMessages = chat.messages?.some((m) =>
          m.content.toLowerCase().includes(q)
        );
        return (
          chat.participantName.toLowerCase().includes(q) ||
          chat.lastMessage.toLowerCase().includes(q) ||
          chat.id.toLowerCase().includes(q) ||
          Boolean(inMessages)
        );
      })
      .slice(0, q ? 6 : 3)
      .map((chat) => {
        const matchedMsg = q
          ? chat.messages?.find((m) => m.content.toLowerCase().includes(q))
          : undefined;
        const snippet = matchedMsg?.content || chat.lastMessage || 'No messages yet';
        return {
          kind: 'chat',
          id: `chat-${chat.id}`,
          title: chat.participantName,
          subtitle: snippet,
          badge: chat.unreadCount > 0 ? `${chat.unreadCount} unread` : chat.timestamp || 'Chat',
          badgeClass:
            chat.unreadCount > 0
              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
              : 'bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-slate-400',
          item: chat,
        };
      });

    return {
      projectResults: matchedProjects,
      invoiceResults: matchedInvoices,
      chatResults: matchedChats,
    };
  }, [projects, invoices, chatSessions, query, isAdmin]);

  const flatResults = useMemo(() => {
    const list: SearchResultItem[] = [];
    if (categoryFilter === 'ALL' || categoryFilter === 'PROJECTS') {
      list.push(...projectResults);
    }
    if (categoryFilter === 'ALL' || categoryFilter === 'INVOICES') {
      list.push(...invoiceResults);
    }
    if (categoryFilter === 'ALL' || categoryFilter === 'CHATS') {
      list.push(...chatResults);
    }
    return list;
  }, [categoryFilter, projectResults, invoiceResults, chatResults]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, categoryFilter]);

  const handleSelectResult = (result: SearchResultItem) => {
    if (result.kind === 'project') {
      onSelectProject(result.item);
    } else if (result.kind === 'invoice') {
      onSelectInvoice(result.item);
    } else {
      onSelectChatSession(result.item);
    }
    setIsOpen(false);
    setIsMobileExpanded(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setIsMobileExpanded(false);
      inputRef.current?.blur();
      return;
    }

    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    if (flatResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatResults[activeIndex];
      if (target) handleSelectResult(target);
    }
  };

  const renderIcon = (kind: SearchResultItem['kind']) => {
    if (kind === 'project') {
      return (
        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <FolderKanban size={16} />
        </div>
      );
    }
    if (kind === 'invoice') {
      return (
        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Receipt size={16} />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
        <MessageSquare size={16} />
      </div>
    );
  };

  const renderGroup = (
    title: string,
    items: SearchResultItem[],
    startOffset: number
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="py-1.5">
        <div className="px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {title}
        </div>
        {items.map((entry, idx) => {
          const flatIdx = startOffset + idx;
          const isHighlighted = flatIdx === activeIndex;
          return (
            <button
              key={entry.id}
              type="button"
              role="option"
              aria-selected={isHighlighted}
              onMouseEnter={() => setActiveIndex(flatIdx)}
              onClick={() => handleSelectResult(entry)}
              className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors ${
                isHighlighted
                  ? 'bg-blue-50/90 dark:bg-navy-800'
                  : 'hover:bg-slate-50 dark:hover:bg-navy-800/60'
              }`}
            >
              {renderIcon(entry.kind)}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {highlightMatch(entry.title, query)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {highlightMatch(entry.subtitle, query)}
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${entry.badgeClass}`}
              >
                {entry.badge}
              </span>
              <ArrowRight
                size={14}
                className={`shrink-0 transition-opacity ${
                  isHighlighted ? 'opacity-100 text-blue-500' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
    );
  };

  const totalCount =
    projectResults.length + invoiceResults.length + chatResults.length;

  let projectOffset = 0;
  let invoiceOffset = 0;
  let chatOffset = 0;
  if (categoryFilter === 'ALL') {
    projectOffset = 0;
    invoiceOffset = projectResults.length;
    chatOffset = projectResults.length + invoiceResults.length;
  }

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md">
      {/* Mobile Search Trigger */}
      {!isMobileExpanded && (
        <button
          type="button"
          onClick={() => {
            setIsMobileExpanded(true);
            setIsOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 0);
          }}
          aria-label="Open global search"
          className="sm:hidden p-2 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors ml-auto flex items-center justify-center"
        >
          <Search size={18} />
        </button>
      )}

      {/* Search Input */}
      <div
        className={`${
          isMobileExpanded
            ? 'fixed inset-x-3 top-2.5 z-50 sm:static sm:inset-auto sm:z-auto'
            : 'hidden sm:block'
        } relative`}
      >
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="global-search-listbox"
          aria-autocomplete="list"
          aria-label="Search projects, invoices, or chat sessions"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search projects, invoices, chats..."
          className="w-full bg-slate-100 dark:bg-navy-800/90 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 pl-10 pr-16 py-2 rounded-xl border border-slate-200/70 dark:border-navy-700/80 focus:border-blue-500 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-navy-900 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all"
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-navy-700 transition-colors"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded">
              Ctrl K
            </kbd>
          )}
          {isMobileExpanded && (
            <button
              type="button"
              onClick={() => {
                setIsMobileExpanded(false);
                setIsOpen(false);
              }}
              aria-label="Close mobile search"
              className="sm:hidden p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Dropdown Results */}
        {isOpen && (
          <div
            id="global-search-listbox"
            role="listbox"
            aria-label="Global search results"
            className="absolute left-0 right-0 mt-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-100 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950/60 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'ALL', label: `All (${totalCount})` },
                  { id: 'PROJECTS', label: `Projects (${projectResults.length})` },
                  { id: 'INVOICES', label: `Invoices (${invoiceResults.length})` },
                  { id: 'CHATS', label: `Chats (${chatResults.length})` },
                ] as { id: SearchCategoryFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    categoryFilter === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-navy-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-navy-800/70">
              {flatResults.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Search
                    size={22}
                    className="mx-auto text-slate-300 dark:text-slate-600 mb-2"
                  />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {query.trim()
                      ? `No results found for "${query.trim()}"`
                      : 'No projects, invoices, or chats yet'}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    Try searching by project title, client name, invoice ID, or message keyword.
                  </p>
                </div>
              ) : (
                <>
                  {(categoryFilter === 'ALL' || categoryFilter === 'PROJECTS') &&
                    renderGroup('Projects', projectResults, projectOffset)}
                  {(categoryFilter === 'ALL' || categoryFilter === 'INVOICES') &&
                    renderGroup('Invoices', invoiceResults, invoiceOffset)}
                  {(categoryFilter === 'ALL' || categoryFilter === 'CHATS') &&
                    renderGroup('Chat Sessions', chatResults, chatOffset)}
                </>
              )}
            </div>

            {flatResults.length > 0 && (
              <div className="px-3.5 py-2 border-t border-slate-100 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950/60 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>Use ↑↓ to navigate</span>
                <span className="inline-flex items-center gap-1">
                  <CornerDownLeft size={11} />
                  <span>Enter to open</span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalSearch;
