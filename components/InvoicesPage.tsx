import React, { useMemo, useState } from 'react';
import { Invoice, User, UserRole, ViewState, PaymentMethod } from '../types';
import {
  Download,
  Search,
  Filter,
  CreditCard,
  Plus,
  Check,
  ExternalLink,
  AlertCircle,
  Copy,
  Smartphone,
  Building2,
  Coins,
  X,
  MessageSquare,
} from 'lucide-react';
import { usePaystackPayment } from 'react-paystack';
import * as api from '../lib/api';
import { CONTACT_INFO, PAYMENT_CHANNELS, PaymentChannelInfo } from '../constants';

interface InvoicesPageProps {
  user: User;
  invoices: Invoice[];
  paymentMethods?: PaymentMethod[];
  onNavigate?: (view: ViewState) => void;
  onInvoicePaid?: (invoiceId: string, projectId: string) => void;
  focusedInvoice?: { id: string; nonce: number } | null;
}

const PayInvoiceButton = ({
  invoice,
  user,
  onPaid,
  onNotify,
  onOpenManualPay,
}: {
  invoice: Invoice;
  user: User;
  onPaid: (id: string, projectId: string) => void;
  onNotify: (msg: { type: 'success' | 'error'; text: string }) => void;
  onOpenManualPay: (invoice: Invoice) => void;
}) => {
  const publicKey = (import.meta as any).env?.VITE_PAYSTACK_PUBLIC_KEY || '';

  const config = {
    reference: new Date().getTime().toString(),
    email: user.email,
    amount: invoice.amount * 100,
    publicKey,
    currency: 'USD',
    metadata: {
      custom_fields: [
        {
          display_name: 'Invoice ID',
          variable_name: 'invoice_id',
          value: invoice.id,
        },
      ],
    },
  };

  const initializePayment = usePaystackPayment(config as any);

  const onPaystackSuccess = async () => {
    const success = await api.markInvoiceAsPaid(invoice.id, invoice.projectId);
    if (success) {
      onPaid(invoice.id, invoice.projectId);
      onNotify({
        type: 'success',
        text: `Payment recorded for invoice ${invoice.id}. Project status updated.`,
      });
    } else {
      onNotify({
        type: 'error',
        text: 'Payment completed, but status update failed. Please refresh.',
      });
    }
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (publicKey) {
          (initializePayment as any)(onPaystackSuccess, () => {});
        } else {
          onOpenManualPay(invoice);
        }
      }}
      className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm shadow-blue-600/20"
    >
      Pay Now
      <ExternalLink size={12} />
    </button>
  );
};

const InvoicesPage: React.FC<InvoicesPageProps> = ({
  user,
  invoices,
  paymentMethods = [],
  onNavigate,
  onInvoicePaid,
  focusedInvoice,
}) => {
  const isAdmin = user.role === UserRole.ADMIN;
  const [searchQuery, setSearchQuery] = useState(focusedInvoice?.id || '');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Paid' | 'Pending' | 'Overdue'>('ALL');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<PaymentChannelInfo>(
    PAYMENT_CHANNELS[0]
  );
  const [txReference, setTxReference] = useState('');
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  React.useEffect(() => {
    if (focusedInvoice?.id) {
      setSearchQuery(focusedInvoice.id);
      setStatusFilter('ALL');
    }
  }, [focusedInvoice]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
      const matchesQuery =
        !q ||
        inv.id.toLowerCase().includes(q) ||
        inv.projectId.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [invoices, searchQuery, statusFilter]);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleConfirmDirectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice || isRecordingPayment) return;
    setIsRecordingPayment(true);
    try {
      const success = await api.markInvoiceAsPaid(
        payingInvoice.id,
        payingInvoice.projectId
      );
      if (success) {
        if (onInvoicePaid) {
          onInvoicePaid(payingInvoice.id, payingInvoice.projectId);
        }
        setNotice({
          type: 'success',
          text: `${selectedChannel.label} payment recorded for invoice ${payingInvoice.id}${
            txReference.trim() ? ` (Ref: ${txReference.trim()})` : ''
          }.`,
        });
        setPayingInvoice(null);
        setTxReference('');
      } else {
        setNotice({
          type: 'error',
          text: 'Could not update invoice status. Please try again.',
        });
      }
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const handleDownloadInvoice = (inv: Invoice) => {
    const csv = [
      'Invoice ID,Project ID,Client,Date,Amount (USD),Status',
      `${inv.id},${inv.projectId},"${inv.clientName.replace(/"/g, '""')}",${inv.date},${inv.amount},${inv.status}`,
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${inv.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-500';
      case 'Pending':
        return 'bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-500';
      case 'Overdue':
        return 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-500';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const renderChannelIcon = (category: PaymentChannelInfo['category']) => {
    if (category === 'Mobile Money') return <Smartphone size={18} />;
    if (category === 'Bank Transfer') return <Building2 size={18} />;
    return <Coins size={18} />;
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto w-full h-full overflow-y-auto pt-4 lg:pt-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            {isAdmin ? 'Invoices' : 'Billing & Invoices'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Manage all client invoices and accepted payment channels.'
              : 'Pay seamlessly via Mobile Money, CBG Bank Transfer, Binance Pay, or saved cards.'}
          </p>
        </div>

        {!isAdmin && onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('ADD_PAYMENT_METHOD')}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-md transition-colors"
          >
            <Plus size={18} />
            <span>Add Payment Method</span>
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className={`mb-6 p-3.5 rounded-xl border text-sm flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
              : 'bg-red-500/10 border-red-500/20 text-red-500'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <Check size={16} />
            ) : (
              <AlertCircle size={16} />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Accepted Direct Payment Channels */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Direct Payment Channels (MoMo, Bank &amp; Binance Pay)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Recipient: {CONTACT_INFO.name} · Questions? WhatsApp {CONTACT_INFO.phoneDisplay}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PAYMENT_CHANNELS.map((ch) => (
            <div
              key={ch.id}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`p-2 rounded-xl border ${ch.accentClass}`}>
                  {renderChannelIcon(ch.category)}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {ch.category}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                  {ch.label}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {ch.provider}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-3 py-2">
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {ch.accountNumber}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(ch.id, ch.accountNumber)}
                  aria-label={`Copy ${ch.label} number`}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  {copiedId === ch.id ? (
                    <>
                      <Check size={13} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {!isAdmin && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Saved Payment Methods
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentMethods.map((pm) => (
              <div
                key={pm.id}
                className="p-5 border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/10 rounded-2xl flex flex-col justify-between h-36 relative group transition-all hover:shadow-md"
              >
                <div className="flex justify-between items-start">
                  <CreditCard
                    className="text-blue-600 dark:text-blue-400"
                    size={24}
                  />
                  {pm.isDefault && (
                    <span className="bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">
                      Default
                    </span>
                  )}
                </div>
                <div>
                  <p className="font-mono text-slate-900 dark:text-white text-lg tracking-wider mb-1">
                    &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull;{' '}
                    {pm.last4}
                  </p>
                  <div className="flex justify-between items-end">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {pm.expiry && pm.expiry !== 'N/A' ? `Expires ${pm.expiry}` : 'Active'}
                    </p>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {pm.brand}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('ADD_PAYMENT_METHOD')}
              className="p-5 border border-dashed border-slate-300 dark:border-navy-700 rounded-2xl flex flex-col items-center justify-center h-36 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-navy-800/50 hover:border-blue-300 dark:hover:border-blue-700 transition-all gap-2 group"
            >
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-navy-800 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 flex items-center justify-center transition-colors">
                <Plus size={20} />
              </div>
              <span className="text-sm font-medium">Add MoMo / Bank / Card</span>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Invoice History
          </h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={16}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoices..."
                aria-label="Search invoices"
                className="w-full bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-navy-700 focus:outline-none focus:border-blue-500 dark:focus:border-cobalt-500 text-sm"
              />
            </div>
            <div className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-navy-700 rounded-lg text-slate-600 dark:text-slate-300 text-sm">
              <Filter size={15} />
              <select
                aria-label="Filter invoices by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent focus:outline-none text-sm"
              >
                <option value="ALL">All</option>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-navy-950/50 border-b border-slate-200 dark:border-navy-800">
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Invoice ID
                </th>
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Project ID
                </th>
                {isAdmin && (
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Client
                  </th>
                )}
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Amount
                </th>
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {filteredInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="hover:bg-slate-50 dark:hover:bg-navy-800/50 transition-colors group"
                >
                  <td className="p-4 font-medium text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                    {inv.id}
                  </td>
                  <td className="p-4 text-sm text-slate-500 dark:text-slate-400">
                    {inv.projectId}
                  </td>
                  {isAdmin && (
                    <td className="p-4 text-sm text-slate-900 dark:text-white">
                      {inv.clientName}
                    </td>
                  )}
                  <td className="p-4 text-sm text-slate-500 dark:text-slate-400">
                    {inv.date}
                  </td>
                  <td className="p-4 font-mono text-sm text-slate-900 dark:text-white font-semibold">
                    ${inv.amount.toLocaleString()}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        inv.status
                      )}`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {!isAdmin &&
                      (inv.status === 'Pending' || inv.status === 'Overdue') &&
                      onInvoicePaid ? (
                        <PayInvoiceButton
                          invoice={inv}
                          user={user}
                          onPaid={onInvoicePaid}
                          onNotify={setNotice}
                          onOpenManualPay={(target) => {
                            setPayingInvoice(target);
                            setTxReference('');
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(inv)}
                          aria-label={`Download invoice ${inv.id}`}
                          className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-cobalt-400 transition-colors rounded-lg hover:bg-blue-50 dark:hover:bg-navy-800"
                          title="Download Invoice CSV"
                        >
                          <Download size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="p-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Direct Payment Modal (MoMo / CBG Bank / Binance Pay) */}
      {payingInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete Invoice Payment"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Pay Invoice {payingInvoice.id}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Amount Due:{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    ${payingInvoice.amount.toLocaleString()} USD
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                aria-label="Close payment modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_CHANNELS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedChannel.id === ch.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-slate-200 dark:border-navy-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {ch.label}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {ch.accountNumber}
                  </div>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedChannel.provider}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('modal-copy', selectedChannel.accountNumber)
                  }
                  className="text-xs text-blue-600 dark:text-blue-400 font-semibold inline-flex items-center gap-1"
                >
                  <Copy size={12} />
                  <span>
                    {copiedId === 'modal-copy' ? 'Copied!' : 'Copy Number / ID'}
                  </span>
                </button>
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                {selectedChannel.accountNumber}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Account Name: {selectedChannel.accountName} · {selectedChannel.instructions}
              </p>
            </div>

            <form onSubmit={handleConfirmDirectPayment} className="space-y-4">
              <div>
                <label
                  htmlFor="payment-ref"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Transaction ID / Reference (optional)
                </label>
                <input
                  id="payment-ref"
                  type="text"
                  value={txReference}
                  onChange={(e) => setTxReference(e.target.value)}
                  placeholder="e.g. TXN-984210 or Binance Order ID"
                  className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`${CONTACT_INFO.whatsappUrl}?text=${encodeURIComponent(
                    `Hi Bonniface, I just sent $${payingInvoice.amount} via ${selectedChannel.label} (${selectedChannel.accountNumber}) for invoice ${payingInvoice.id}.${
                      txReference.trim() ? ` Ref: ${txReference.trim()}` : ''
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                >
                  <MessageSquare size={14} />
                  <span>Send Receipt on WhatsApp</span>
                </a>
                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors"
                >
                  {isRecordingPayment
                    ? 'Recording Payment...'
                    : 'Confirm Payment Sent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoicesPage;