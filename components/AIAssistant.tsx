import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { Project, User as UserType } from '../types';
import * as api from '../lib/api';

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  user: UserType;
}

interface ChatMessage {
  id: number;
  text: string;
  sender: 'user' | 'ai';
}

type AssistantRole = 'assistant' | 'strategist' | 'analyst';
type GeminiModelOption = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

const AIAssistant: React.FC<AIAssistantProps> = ({ isOpen, onClose, user }) => {
  const firstName = user.name ? user.name.split(' ')[0] : 'there';
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      text: `Hi ${firstName}! I'm the Bonniface Assistant. Ask me about your projects, invoices, strategy bookings, or AI & Data Science services.`,
      sender: 'ai',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [roleMode, setRoleMode] = useState<AssistantRole>('assistant');
  const [selectedModel, setSelectedModel] =
    useState<GeminiModelOption>('gemini-3.1-flash-lite');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isThinking]);

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isThinking) return;

    setInputValue('');
    const userMsg: ChatMessage = {
      id: Date.now(),
      text: trimmed,
      sender: 'user',
    };

    const history = messages
      .filter((m) => m.id !== 1)
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      const data = await api.sendAIChatMessage({
        message: trimmed,
        history,
        model: selectedModel,
        role: roleMode,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: data.reply,
          sender: 'ai',
        },
      ]);
    } catch (error: any) {
      console.error('AI Chat Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text:
            error?.message ||
            'I encountered an error reaching the intelligence service. Please try again.',
          sender: 'ai',
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Bonniface AI Assistant"
      className="fixed bottom-24 right-6 w-80 md:w-96 h-[540px] bg-white dark:bg-navy-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-navy-700 flex flex-col overflow-hidden z-50 animate-in slide-in-from-bottom-10 fade-in duration-300"
    >
      {/* Header */}
      <div className="p-4 bg-blue-600 dark:bg-cobalt-600 text-white shrink-0 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/20 rounded-lg">
              <Bot size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm">Bonniface AI</h3>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-[10px] opacity-90">
                  {selectedModel === 'gemini-4-hydrogen'
                    ? 'Gemini 4 Hydrogen'
                    : 'Gemini 3.1 Flash Lite'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="p-1 hover:bg-white/20 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <select
            aria-label="Assistant role"
            value={roleMode}
            onChange={(e) => setRoleMode(e.target.value as AssistantRole)}
            className="flex-1 bg-white/15 border border-white/20 rounded-lg px-2 py-1 text-white focus:outline-none"
          >
            <option value="assistant" className="text-slate-900">
              Role: Portal Concierge
            </option>
            <option value="strategist" className="text-slate-900">
              Role: AI Strategist
            </option>
            <option value="analyst" className="text-slate-900">
              Role: Data Analyst
            </option>
          </select>
          <select
            aria-label="AI model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as GeminiModelOption)}
            className="bg-white/15 border border-white/20 rounded-lg px-2 py-1 text-white focus:outline-none"
          >
            <option value="gemini-4-hydrogen" className="text-slate-900">
              Hydrogen
            </option>
            <option value="gemini-3.1-flash-lite" className="text-slate-900">
              Flash Lite
            </option>
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-navy-950/50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`flex items-end gap-2 max-w-[85%] ${
                msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  msg.sender === 'user'
                    ? 'bg-slate-200 dark:bg-navy-700'
                    : 'bg-blue-100 dark:bg-cobalt-500/20 text-blue-600 dark:text-cobalt-400'
                }`}
              >
                {msg.sender === 'user' ? <User size={14} /> : <Sparkles size={14} />}
              </div>
              <div
                className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-white dark:bg-navy-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-navy-700 rounded-bl-none'
                }`}
              >
                {msg.text}
              </div>
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="flex justify-start">
            <div className="flex items-end gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-cobalt-500/20 text-blue-600 dark:text-cobalt-400 flex items-center justify-center shrink-0">
                <Loader2 size={14} className="animate-spin" />
              </div>
              <div className="bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 p-3 rounded-2xl rounded-bl-none shadow-sm">
                <div className="flex gap-1">
                  <span
                    className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 shrink-0">
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-navy-950 p-2 rounded-xl border border-transparent focus-within:border-blue-500 dark:focus-within:border-cobalt-500 transition-colors">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder="Ask about projects, budgets..."
            aria-label="Message Bonniface AI"
            disabled={isThinking}
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputValue.trim() || isThinking}
            aria-label="Send message"
            className="p-2 bg-blue-600 dark:bg-cobalt-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;