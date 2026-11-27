import React from 'react';
import {
  BarChart3,
  Bot,
  Box,
  Brain,
  Calendar,
  Cloud,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Github,
  Globe,
  Layers,
  Mail,
  MessageSquare,
  Music,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Video,
  Zap,
} from 'lucide-react';

export function SlackBrandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M5.042 15.123a2.52 2.52 0 0 1 2.52-2.52h2.52v5.04a2.52 2.52 0 0 1-2.52 2.52 2.52 2.52 0 0 1-2.52-2.52v-2.52zM15.123 18.958a2.52 2.52 0 0 1-2.52 2.52v-2.52h-2.52a2.52 2.52 0 0 1 0-5.04h5.04a2.52 2.52 0 0 1 0 5.04zM18.958 8.877a2.52 2.52 0 0 1-2.52 2.52h-2.52V6.357a2.52 2.52 0 0 1 2.52-2.52 2.52 2.52 0 0 1 2.52 2.52v2.52zM8.877 5.042a2.52 2.52 0 0 1 2.52-2.52v2.52h2.52a2.52 2.52 0 0 1 0 5.04H8.877a2.52 2.52 0 0 1 0-5.04z" />
    </svg>
  );
}

export function renderIntegrationIcon(iconKey: string, className = 'w-4 h-4') {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'barchart':
      return <BarChart3 className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'send':
      return <Send className={className} />;
    case 'slack':
      return <SlackBrandIcon className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'creditcard':
      return <CreditCard className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'music':
      return <Music className={className} />;
    default:
      return <Globe className={className} />;
  }
}
