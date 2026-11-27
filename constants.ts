import { User, UserRole } from './types';
import boniAvatar from './assets/boni_avatar.jpg';

export const ADMIN_USER: User = {
  id: 'u-admin',
  name: 'Bonniface',
  email: 'kalongboniface97@gmail.com',
  role: UserRole.ADMIN,
  avatarUrl: boniAvatar,
};

export const CLIENT_USER: User = {
  id: 'u-client-1',
  name: 'Sarah Johnson',
  email: 'sarah@acmecorp.com',
  role: UserRole.CLIENT,
  avatarUrl: 'https://picsum.photos/seed/sarah/200/200',
};

export const CONTACT_INFO = {
  name: 'Bonniface Kalong',
  email: 'kalongboniface97@gmail.com',
  phone: '+233506162161',
  phoneDisplay: '+233 50 616 2161',
  whatsappUrl: 'https://wa.me/233506162161',
  telUrl: 'tel:+233506162161',
  mailtoUrl: 'mailto:kalongboniface97@gmail.com',
};

export interface PaymentChannelInfo {
  id: string;
  label: string;
  category: 'Mobile Money' | 'Bank Transfer' | 'Crypto Pay';
  provider: string;
  accountNumber: string;
  accountName: string;
  instructions: string;
  accentClass: string;
}

export const PAYMENT_CHANNELS: PaymentChannelInfo[] = [
  {
    id: 'mtn-momo',
    label: 'MTN Mobile Money',
    category: 'Mobile Money',
    provider: 'MTN MoMo',
    accountNumber: '0531514705',
    accountName: 'Bonniface Kalong',
    instructions: 'Send via MTN MoMo and include your Invoice ID as reference.',
    accentClass: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  },
  {
    id: 'telecel-cash',
    label: 'Telecel Cash',
    category: 'Mobile Money',
    provider: 'Telecel Cash',
    accountNumber: '0506162161',
    accountName: 'Bonniface Kalong',
    instructions: 'Send via Telecel Cash and share your Invoice ID as reference.',
    accentClass: 'border-red-500/30 bg-red-500/10 text-red-400',
  },
  {
    id: 'cbg-bank',
    label: 'CBG Bank Transfer',
    category: 'Bank Transfer',
    provider: 'Consolidated Bank Ghana (CBG)',
    accountNumber: '0909862600001',
    accountName: 'Bonniface Kalong',
    instructions: 'Local or SWIFT transfer to CBG Account 0909862600001.',
    accentClass: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  },
  {
    id: 'binance-pay',
    label: 'Binance Pay',
    category: 'Crypto Pay',
    provider: 'Binance Pay ID',
    accountNumber: '38912926',
    accountName: 'Bonniface Kalong',
    instructions: 'Zero-fee crypto transfer to Binance Pay ID 38912926.',
    accentClass: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400',
  },
];

// Deprecated: Using Database
export const MOCK_PAYMENT_METHODS = [];
export const MOCK_PROJECTS = [];
export const MOCK_INVOICES = [];
export const ADMIN_CHATS = [];
export const CLIENT_CHATS = [];
export const REVENUE_DATA = [];