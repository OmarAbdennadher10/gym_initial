import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Calendar,
  CheckCircle,
  ArrowLeft,
  Sparkles,
  History,
  ShieldCheck,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Membership, MembershipPlan } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface MembershipScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const MembershipScreen: React.FC<MembershipScreenProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [activeMembership, setActiveMembership] = useState<Membership | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);

  // Renew modal
  const [showPlansModal, setShowPlansModal] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        // 1. Fetch active membership
        const { data: memData } = await supabase
          .from('memberships')
          .select('*, membership_plans(*)')
          .eq('user_id', user.id)
          .order('end_date', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (memData) {
          setActiveMembership(memData as Membership);
        }

        // 2. Fetch available membership plans
        const { data: plansData } = await supabase
          .from('membership_plans')
          .select('*')
          .eq('is_active', true)
          .order('price', { ascending: true });

        if (plansData) {
          setPlans(plansData as MembershipPlan[]);
        } else {
          setPlans([]);
        }
      } catch (err) {
        console.warn('Membership load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const channel = supabase
      .channel('gymagine_membership_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'membership_plans' }, () => {
        loadData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memberships' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Compute days remaining
  let daysRemaining = 0;
  if (activeMembership) {
    const end = new Date(activeMembership.end_date);
    const now = new Date();
    daysRemaining = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  } else {
    daysRemaining = 24; // Default preview
  }

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('profile')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.membership}</h1>
        <button
          onClick={() => onNavigate('membership/payments')}
          className="btn-icon"
          title={t.paymentHistory}
        >
          <History size={18} />
        </button>
      </div>

      {/* Active Membership Status Card */}
      <div
        className="card"
        style={{
          padding: '28px 24px',
          background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))',
          borderColor: 'rgba(204, 255, 0, 0.25)',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
            <ShieldCheck size={20} />
            <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
              GYM'agine Club Pass
            </span>
          </div>

          <span className="status-badge active" style={{ fontSize: '11px' }}>
            {activeMembership?.status || t.membershipActive}
          </span>
        </div>

        <h2 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '6px' }}>
          {activeMembership?.membership_plans?.name || 'Annual VIP Gold Pass'}
        </h2>

        <div style={{ fontSize: '36px', fontWeight: 900, fontStyle: 'italic', color: 'var(--primary)', margin: '14px 0 6px' }}>
          {t.daysRemaining(daysRemaining)}
        </div>

        <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px' }}>
          <div>
            {t.startDate}: <strong style={{ color: 'var(--text)' }}>{activeMembership?.start_date || '2026-01-01'}</strong>
          </div>
          <div>
            {t.endDate}: <strong style={{ color: 'var(--text)' }}>{activeMembership?.end_date || '2026-12-31'}</strong>
          </div>
        </div>
      </div>

      {/* Action Row: Renew Plan or View Receipts */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px' }}>
        <button
          onClick={() => setShowPlansModal(true)}
          className="btn btn-primary"
          style={{ flex: 1, padding: '14px' }}
        >
          <Sparkles size={18} />
          <span>Upgrade or Renew Plan</span>
        </button>

        <button
          onClick={() => onNavigate('membership/payments')}
          className="btn btn-outline"
          style={{ flex: 1, padding: '14px' }}
        >
          <History size={18} />
          <span>{t.paymentHistory}</span>
        </button>
      </div>

      {/* Available Plans Catalog */}
      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Club Membership Tiers</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {plans.map((p) => (
          <div
            key={p.id}
            className="card"
            style={{
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 900, fontSize: '17px', color: 'var(--text)' }}>{p.name}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 6px' }}>
                {p.duration_days} Days Access • {p.description || 'Full club access'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--primary)' }}>
                {t.tndCurrency(p.price)}
              </div>
            </div>

            <button
              onClick={() => alert(`To activate the "${p.name}" plan, please visit the reception counter or pay via D17 / Flouci.`)}
              className="btn btn-outline"
              style={{ padding: '8px 14px', fontSize: '13px' }}
            >
              Select Plan
            </button>
          </div>
        ))}
      </div>

      {/* Upgrade / Renew Modal */}
      {showPlansModal && (
        <div className="modal-overlay" onClick={() => setShowPlansModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '8px' }}>Renew or Upgrade</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginBottom: '20px' }}>
              Gym memberships can be renewed instantly at the front reception turnstile or via mobile payment (D17, Flouci, Card).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              {plans.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{p.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{p.duration_days} Days</div>
                  </div>
                  <div style={{ fontWeight: 900, color: 'var(--primary)', fontSize: '16px' }}>
                    {t.tndCurrency(p.price)}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowPlansModal(false)}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
