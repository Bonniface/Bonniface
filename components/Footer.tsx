import React from 'react';
import { Twitter, Linkedin, Mail, Phone } from 'lucide-react';
import boniAvatar from '../assets/boni_avatar.jpg';
import { CONTACT_INFO } from '../constants';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-8 px-6 border-t border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-950 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center">
          <img
            src={boniAvatar}
            alt="Bonniface Logo"
            className="w-8 h-8 rounded-lg object-cover shadow-lg"
          />
          <span className="font-bold text-slate-900 dark:text-white text-xl ml-3 tracking-wide">
            Bonniface
          </span>
        </div>
        <div className="text-slate-500 text-sm text-center">
          &copy; {new Date().getFullYear()} Bonniface. Creative Development &amp; AI ·{' '}
          <a
            href={CONTACT_INFO.mailtoUrl}
            className="hover:text-blue-600 dark:hover:text-white transition-colors"
          >
            {CONTACT_INFO.email}
          </a>{' '}
          ·{' '}
          <a
            href={CONTACT_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            {CONTACT_INFO.phoneDisplay}
          </a>
        </div>
        <div className="flex gap-4">
          <a
            href={CONTACT_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Bonniface"
            title={`WhatsApp ${CONTACT_INFO.phoneDisplay}`}
            className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors p-2 bg-slate-100 dark:bg-navy-900 rounded-full hover:bg-emerald-50 dark:hover:bg-navy-800"
          >
            <Phone size={18} />
          </a>
          <a
            href="https://twitter.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Twitter"
            className="text-slate-400 hover:text-blue-600 dark:hover:text-white transition-colors p-2 bg-slate-100 dark:bg-navy-900 rounded-full hover:bg-blue-50 dark:hover:bg-navy-800"
          >
            <Twitter size={18} />
          </a>
          <a
            href="https://linkedin.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="text-slate-400 hover:text-blue-600 dark:hover:text-white transition-colors p-2 bg-slate-100 dark:bg-navy-900 rounded-full hover:bg-blue-50 dark:hover:bg-navy-800"
          >
            <Linkedin size={18} />
          </a>
          <a
            href={CONTACT_INFO.mailtoUrl}
            aria-label="Email Bonniface"
            title={CONTACT_INFO.email}
            className="text-slate-400 hover:text-blue-600 dark:hover:text-white transition-colors p-2 bg-slate-100 dark:bg-navy-900 rounded-full hover:bg-blue-50 dark:hover:bg-navy-800"
          >
            <Mail size={18} />
          </a>
        </div>
      </div>
    </footer>
  );
};