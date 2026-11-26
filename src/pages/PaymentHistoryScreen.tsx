import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  ArrowLeft,
  Calendar,
  CheckCircle,
  FileText,
  X,
  Receipt,
  Download,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Payment } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface PaymentHistoryScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const PaymentHistoryScreen: React.FC<PaymentHistoryScreenProps> = ({ onNavigate }) => {
  const { user, profile } = useAuth();
  const { t } = useTheme();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  useEffect(() => {
    async function loadPayments() {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data } = await supabase
          .from('payments')
          .select('*')
          .eq('user_id', user.id)
          .order('paid_at', { ascending: false });

        if (data && data.length > 0) {
          setPayments(data as Payment[]);
        } else {
          const isDemo = user.id.startsWith('00000000-');
          if (isDemo) {
            setPayments([
              {
                id: 'pay-1',
                user_id: user.id,
                amount: 240,
                currency: 'TND',
                method: 'flouci',
                status: 'paid',
                reference: 'GYM-TX-84920',
                paid_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: 'pay-2',
                user_id: user.id,
                amount: 90,
                currency: 'TND',
                method: 'cash',
                status: 'paid',
                reference: 'GYM-TX-71034',
                paid_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
              },
            ]);
          } else {
            setPayments([]);
          }
        }
      } catch (err) {
        console.warn('Payments load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPayments();
  }, [user]);

  const getMethodLabel = (method: string) => {
    switch (method.toLowerCase()) {
      case 'card':
        return t.methodCard;
      case 'd17':
        return t.methodD17;
      case 'flouci':
        return t.methodFlouci;
      case 'cash':
        return t.methodCash;
      default:
        return t.methodOther;
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('membership')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.paymentHistory}</h1>
        <div style={{ width: '40px' }} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : payments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <Receipt size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.noPaymentsFound}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Your transaction receipts and invoices will be cataloged here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {payments.map((p) => {
            const paidDate = new Date(p.paid_at);

            return (
              <div
                key={p.id}
                className="card card-interactive"
                onClick={() => setSelectedPayment(p)}
                style={{
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text)' }}>
                      {t.tndCurrency(p.amount)}
                    </span>
                    <span className={`status-badge ${p.status}`} style={{ fontSize: '10px' }}>
                      {p.status}
                    </span>
                  </div>

                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {paidDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} • {getMethodLabel(p.method)}
                  </div>

                  {p.reference && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {t.referenceNumber(p.reference)}
                    </div>
                  )}
                </div>

                <div style={{ color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 700 }}>
                  <FileText size={16} />
                  <span>Receipt</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Invoice Receipt Modal */}
      {selectedPayment && (
        <div className="modal-overlay" onClick={() => setSelectedPayment(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Receipt size={22} />
                <h3 style={{ fontSize: '18px', fontWeight: 900 }}>Payment Receipt</h3>
              </div>
              <button onClick={() => setSelectedPayment(null)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: 'var(--surface-card)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                border: '1px dashed var(--border)',
                marginBottom: '20px',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text)' }}>GYM'agine Center</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Official Payment Confirmation</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Member</span>
                  <strong>{profile?.full_name || 'Athlete'}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Amount</span>
                  <strong style={{ color: 'var(--primary)', fontSize: '16px' }}>
                    {t.tndCurrency(selectedPayment.amount)}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Method</span>
                  <span style={{ textTransform: 'capitalize' }}>{getMethodLabel(selectedPayment.method)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Reference</span>
                  <span>{selectedPayment.reference || 'GYM-TX-AUTO'}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Date</span>
                  <span>{new Date(selectedPayment.paid_at).toLocaleString()}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                  <span className={`status-badge ${selectedPayment.status}`} style={{ fontSize: '10px' }}>
                    {selectedPayment.status}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedPayment(null)}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
