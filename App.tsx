import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ProjectList from './components/ProjectList';
import ProjectDetails from './components/ProjectDetails';
import ChatInterface from './components/ChatInterface';
import NewProjectWizard from './components/NewProjectWizard';
import InvoicesPage from './components/InvoicesPage';
import SettingsPage from './components/SettingsPage';
import AddPaymentMethod from './components/AddPaymentMethod';
import AIAssistant from './components/AIAssistant';
import LandingPage from './components/LandingPage';
import BookingsPage from './components/BookingsPage';
import { MyWorkPage } from './components/MyWorkPage';
import GlobalSearch from './components/GlobalSearch';
import {
  User,
  UserRole,
  ViewState,
  Project,
  PaymentMethod,
  Invoice,
  ChatSession,
  Booking,
} from './types';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './src/lib/firebase';
import * as api from './lib/api';

const VIEW_TITLES: Record<ViewState, string> = {
  OVERVIEW: 'Dashboard',
  PROJECTS: 'Projects',
  PROJECT_DETAILS: 'Project Details',
  MESSAGES: 'Messages',
  BOOKINGS: 'Bookings',
  NEW_PROJECT: 'Start New Project',
  INVOICES: 'Invoices',
  BILLING: 'Billing & Invoices',
  ADD_PAYMENT_METHOD: 'Add Payment Method',
  SETTINGS: 'Settings',
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>('OVERVIEW');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [focusedInvoice, setFocusedInvoice] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [focusedChatSession, setFocusedChatSession] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [isAIOpen, setIsAIOpen] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [navMode, setNavMode] = useState<'LANDING' | 'WORK' | 'APP'>('LANDING');

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const loadData = useCallback(async (user: User) => {
    setIsLoadingData(true);
    try {
      const isAdmin = user.role === UserRole.ADMIN;
      const [
        fetchedProjects,
        fetchedInvoices,
        fetchedPaymentMethods,
        fetchedChats,
        fetchedBookings,
      ] = await Promise.all([
        api.fetchProjects(user.id, isAdmin),
        api.fetchInvoices(user.name, isAdmin),
        api.fetchPaymentMethods(user.id),
        api.fetchUserChats(user.id),
        api.fetchBookings(user.id, isAdmin),
      ]);

      setProjects(fetchedProjects);
      setInvoices(fetchedInvoices);
      setPaymentMethods(fetchedPaymentMethods);
      setChatSessions(fetchedChats);
      setBookings(fetchedBookings);

      setSelectedProject((prev) =>
        prev ? fetchedProjects.find((p) => p.id === prev.id) || prev : null
      );
    } catch (error) {
      console.error('Failed to load portal data:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const dbUser = await api.fetchCurrentUser();
        if (dbUser) {
          setCurrentUser(dbUser);
          setNavMode('APP');
          await loadData(dbUser);
        }
      } else {
        setCurrentUser(null);
        setProjects([]);
        setInvoices([]);
        setPaymentMethods([]);
        setChatSessions([]);
        setBookings([]);
        setNavMode((prev) => (prev === 'APP' ? 'LANDING' : prev));
      }
    });
    return () => unsubscribe();
  }, [loadData]);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setNavMode('LANDING');
    setIsMobileMenuOpen(false);
  };

  const renderContent = () => {
    if (isLoadingData && projects.length === 0 && invoices.length === 0) {
      return (
        <div className="flex items-center justify-center h-full text-slate-500 gap-2">
          <Loader />
          <span>Syncing portal data...</span>
        </div>
      );
    }
    if (!currentUser) return null;

    switch (currentView) {
      case 'OVERVIEW':
        return (
          <Dashboard
            user={currentUser}
            projects={projects}
            invoices={invoices}
            onNavigate={setCurrentView}
            isDarkMode={isDarkMode}
            toggleTheme={toggleTheme}
            onProjectClick={(p) => {
              setSelectedProject(p);
              setCurrentView('PROJECT_DETAILS');
            }}
            onToggleAI={() => setIsAIOpen((prev) => !prev)}
          />
        );
      case 'PROJECTS':
        return (
          <ProjectList
            projects={projects}
            onProjectClick={(p) => {
              setSelectedProject(p);
              setCurrentView('PROJECT_DETAILS');
            }}
          />
        );
      case 'PROJECT_DETAILS':
        if (!selectedProject) {
          return (
            <ProjectList
              projects={projects}
              onProjectClick={(p) => {
                setSelectedProject(p);
                setCurrentView('PROJECT_DETAILS');
              }}
            />
          );
        }
        return (
          <ProjectDetails
            project={selectedProject}
            currentUser={currentUser}
            chatSessions={chatSessions}
            onOpenMessages={() => setCurrentView('MESSAGES')}
            onBack={() => setCurrentView('PROJECTS')}
          />
        );
      case 'MESSAGES':
        return (
          <ChatInterface
            sessions={chatSessions}
            currentUser={currentUser}
            focusedSession={focusedChatSession}
            onRefresh={() => loadData(currentUser)}
          />
        );
      case 'BOOKINGS':
        return (
          <BookingsPage
            user={currentUser}
            bookings={bookings}
            onRefresh={() => loadData(currentUser)}
          />
        );
      case 'NEW_PROJECT':
        return (
          <NewProjectWizard
            user={currentUser}
            onProjectCreated={(p) => {
              setProjects((prev) => [p, ...prev]);
              loadData(currentUser);
              setCurrentView('PROJECTS');
            }}
          />
        );
      case 'INVOICES':
      case 'BILLING':
        return (
          <InvoicesPage
            user={currentUser}
            invoices={invoices}
            paymentMethods={paymentMethods}
            focusedInvoice={focusedInvoice}
            onNavigate={setCurrentView}
            onInvoicePaid={() => {
              loadData(currentUser);
            }}
          />
        );
      case 'ADD_PAYMENT_METHOD':
        return (
          <AddPaymentMethod
            onNavigate={setCurrentView}
            onSave={(m) => setPaymentMethods((p) => [...p, m])}
            userId={currentUser.id}
          />
        );
      case 'SETTINGS':
        return (
          <SettingsPage
            user={currentUser}
            isDarkMode={isDarkMode}
            toggleTheme={toggleTheme}
            onRefresh={() => loadData(currentUser)}
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full text-slate-500 dark:text-slate-400">
            Select a view from the sidebar.
          </div>
        );
    }
  };

  if (navMode === 'LANDING') {
    return (
      <div className={isDarkMode ? 'dark' : ''}>
        <LandingPage
          currentUser={currentUser}
          onLogin={() => {
            if (currentUser) setNavMode('APP');
          }}
          onNavigateToWork={() => setNavMode('WORK')}
        />
        <AIAssistant
          isOpen={isAIOpen}
          onClose={() => setIsAIOpen(false)}
          projects={projects}
          user={
            currentUser || {
              id: 'guest',
              name: 'Guest',
              email: '',
              role: UserRole.CLIENT,
              avatarUrl: '',
            }
          }
        />
        {!isAIOpen && (
          <button
            type="button"
            onClick={() => setIsAIOpen(true)}
            aria-label="Open Bonniface AI Assistant"
            className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-105 z-50"
          >
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full absolute top-3 right-3 animate-pulse" />
            <BotIcon />
          </button>
        )}
      </div>
    );
  }

  if (navMode === 'WORK') {
    return (
      <div className={isDarkMode ? 'dark' : ''}>
        <MyWorkPage onBack={() => setNavMode('LANDING')} />
      </div>
    );
  }

  const unreadMessagesCount = chatSessions.reduce(
    (sum, s) => sum + (s.unreadCount || 0),
    0
  );

  return (
    <div className="flex bg-slate-50 dark:bg-navy-950 min-h-screen font-sans transition-colors duration-300">
      <Sidebar
        user={currentUser}
        currentView={currentView}
        onChangeView={setCurrentView}
        onLogout={handleLogout}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
      <main className="flex-1 lg:ml-64 w-full min-w-0 h-screen flex flex-col overflow-hidden relative bg-slate-50 dark:bg-navy-950">
        {currentUser && (
          <header className="h-16 lg:h-20 bg-white dark:bg-navy-900 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between gap-3 px-4 lg:px-8 shrink-0 z-30 transition-colors duration-300">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-white rounded-xl border border-slate-200 dark:border-navy-700 shrink-0"
              >
                <Menu size={18} />
              </button>
              <h1 className="text-lg lg:text-2xl font-bold text-slate-900 dark:text-white truncate">
                {VIEW_TITLES[currentView] || 'Portal'}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-5 flex-1 justify-end min-w-0">
              <GlobalSearch
                projects={projects}
                invoices={invoices}
                chatSessions={chatSessions}
                isAdmin={currentUser.role === UserRole.ADMIN}
                onSelectProject={(project) => {
                  setSelectedProject(project);
                  setCurrentView('PROJECT_DETAILS');
                }}
                onSelectInvoice={(invoice) => {
                  setFocusedInvoice({ id: invoice.id, nonce: Date.now() });
                  setCurrentView(
                    currentUser.role === UserRole.ADMIN ? 'INVOICES' : 'BILLING'
                  );
                }}
                onSelectChatSession={(session) => {
                  setFocusedChatSession({ id: session.id, nonce: Date.now() });
                  setCurrentView('MESSAGES');
                }}
              />

              <button
                type="button"
                onClick={() => setCurrentView('MESSAGES')}
                aria-label="Open messages and alerts"
                className="relative p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
              >
                <Bell size={20} />
                {unreadMessagesCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-navy-900" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-orange-100 dark:bg-navy-800 flex items-center justify-center text-orange-500 dark:text-blue-400 transition-colors shrink-0"
              >
                {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
              </button>

              <button
                type="button"
                onClick={() => setCurrentView('SETTINGS')}
                aria-label="Open account settings"
                className="hidden sm:block shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-9 h-9 lg:w-10 lg:h-10 rounded-full border-2 border-slate-200 dark:border-navy-700 object-cover"
                />
              </button>
            </div>
          </header>
        )}

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {renderContent()}
        </div>
      </main>
      {currentUser && (
        <AIAssistant
          isOpen={isAIOpen}
          onClose={() => setIsAIOpen(false)}
          projects={projects}
          user={currentUser}
        />
      )}
    </div>
  );
};

const BotIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
    <path d="m4.93 10.93 1.41 1.41" />
    <path d="M2 18h2" />
    <path d="M20 18h2" />
    <path d="m19.07 10.93-1.41 1.41" />
    <path d="M22 22v-2a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2" />
    <path d="m16 13 2 2" />
    <path d="m8 13-2 2" />
    <path d="m12 15 2 2" />
    <path d="m10 17 2 2" />
  </svg>
);

const Loader = () => (
  <svg
    className="animate-spin h-8 w-8 text-blue-600 dark:text-cobalt-500"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

export default App;