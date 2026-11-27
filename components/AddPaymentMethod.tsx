import React, { useState } from 'react';
import { ViewState, PaymentMethod } from '../types';
import {
  CreditCard,
  Lock,
  ChevronLeft,
  Check,
  Loader2,
  AlertCircle,
  Smartphone,
  Building2,
  Coins,
} from 'lucide-react';
import * as api from '../lib/api';

interface AddPaymentMethodProps {
  onNavigate: (view: ViewState) => void;
  onSave?: (method: PaymentMethod) => void;
  userId: string;
}

type MethodKind = 'MTN MoMo' | 'Telecel Cash' | 'CBG Bank' | 'Binance Pay' | 'VISA';

const AddPaymentMethod: React.FC<AddPaymentMethodProps> = ({
  onNavigate,
  onSave,
  userId,
}) => {
  const [methodKind, setMethodKind] = useState<MethodKind>('MTN MoMo');
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [accountNumber, setAccountNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [holderName, setHolderName] = useState('');

  const isCard = methodKind === 'VISA';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const digits = accountNumber.replace(/\D/g, '');
      if (digits.length < 4) {
        setError('Please enter at least the last 4 digits of your number or ID.');
        setIsLoading(false);
        return;
      }

      const newMethod: Omit<PaymentMethod, 'id'> = {
        last4: digits.slice(-4),
        brand: methodKind,
        expiry: isCard ? expiry.trim() : 'N/A',
        isDefault: false,
      };

      const savedMethod = await api.createPaymentMethod(newMethod, userId);

      if (savedMethod) {
        if (onSave) onSave(savedMethod);
        setIsSaved(true);
        setTimeout(() => {
          onNavigate('BILLING');
        }, 1400);
      } else {
        setError('Failed to save payment method. Please check your details.');
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const methodOptions: { kind: MethodKind; label: string; icon: React.ReactNode }[] = [
    { kind: 'MTN MoMo', label: 'MTN MoMo', icon: <Smartphone size={16} /> },
    { kind: 'Telecel Cash', label: 'Telecel Cash', icon: <Smartphone size={16} /> },
    { kind: 'CBG Bank', label: 'CBG Bank', icon: <Building2 size={16} /> },
    { kind: 'Binance Pay', label: 'Binance Pay', icon: <Coins size={16} /> },
    { kind: 'VISA', label: 'Card', icon: <CreditCard size={16} /> },
  ];

  return (
    <div className="p-4 lg:p-8 max-w-2xl mx-auto w-full h-full overflow-y-auto pt-4 lg:pt-8 flex flex-col">
      <button
        type="button"
        onClick={() => onNavigate('BILLING')}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white mb-6 w-fit transition-colors"
      >
        <ChevronLeft size={20} />
        Back to Billing
      </button>

      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Add Payment Method
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">
          Save your preferred Mobile Money wallet, CBG bank account, Binance Pay ID, or card for faster billing.
        </p>

        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-500 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {isSaved ? (
          <div className="flex flex-col items-center justify-center py-12 text-center animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-500 mb-6">
              <Check size={40} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              {methodKind} Saved
            </h3>
            <p className="text-slate-500 dark:text-slate-400">
              Redirecting back to billing...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Payment Channel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {methodOptions.map((opt) => (
                  <button
                    key={opt.kind}
                    type="button"
                    onClick={() => setMethodKind(opt.kind)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      methodKind === opt.kind
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-navy-950 border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                {methodKind === 'Binance Pay'
                  ? 'Your Binance Pay ID'
                  : methodKind === 'CBG Bank'
                  ? 'Account Number'
                  : isCard
                  ? 'Card Number'
                  : 'Mobile Money Number'}
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder={
                  methodKind === 'Binance Pay'
                    ? 'e.g. 38912926'
                    : methodKind === 'CBG Bank'
                    ? 'e.g. 0909862600001'
                    : isCard
                    ? '0000 0000 0000 0000'
                    : 'e.g. 0531514705'
                }
                className="w-full bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white px-4 py-3 rounded-xl border border-slate-200 dark:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                required
                maxLength={24}
              />
            </div>

            {isCard && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Expiry Date
                </label>
                <input
                  type="text"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="MM/YY"
                  className="w-full bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white px-4 py-3 rounded-xl border border-slate-200 dark:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  required
                  maxLength={5}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Account / Wallet Holder Name
              </label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white px-4 py-3 rounded-xl border border-slate-200 dark:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                required
              />
            </div>

            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('BILLING')}
                disabled={isLoading}
                className="flex-1 bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 font-semibold py-3 rounded-xl hover:bg-slate-200 dark:hover:bg-navy-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <Lock size={18} />
                )}
                {isLoading ? 'Saving...' : 'Save Method'}
              </button>
            </div>

            <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1">
              <Lock size={12} />
              <span>Only the last 4 digits and channel label are stored in your profile.</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddPaymentMethod;