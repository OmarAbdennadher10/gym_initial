import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const InstallPwaPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [showIosGuide, setShowIosGuide] = useState<boolean>(false);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    // 1. Check if already installed / running in standalone mode
    const standaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://');

    setIsStandalone(standaloneMode);
    if (standaloneMode) return;

    // 2. Check if user previously dismissed today
    const lastDismissed = localStorage.getItem('gym_pwa_prompt_dismissed');
    if (lastDismissed) {
      const diffHours = (Date.now() - parseInt(lastDismissed, 10)) / (1000 * 60 * 60);
      if (diffHours < 24) {
        setDismissed(true);
      }
    }

    // 3. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari = isAppleDevice && !userAgent.includes('crios') && !userAgent.includes('fxios');
    setIsIOS(isSafari);

    // 4. Capture Chromium beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('gym_pwa_prompt_dismissed', Date.now().toString());
  };

  // Do not render if standalone or dismissed or no prompt available (and not iOS)
  if (isStandalone || dismissed || (!deferredPrompt && !isIOS)) {
    return null;
  }

  return (
    <>
      {/* Sleek Floating Install Banner */}
      <div
        className="pwa-install-banner"
        style={{
          position: 'fixed',
          bottom: '84px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 32px)',
          maxWidth: '480px',
          backgroundColor: '#12151B',
          border: '1px solid rgba(204, 255, 0, 0.3)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65), 0 0 20px rgba(204, 255, 0, 0.12)',
          borderRadius: '16px',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          zIndex: 998,
          backdropFilter: 'blur(16px)',
          animation: 'fadeInUp 0.3s ease-out',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'rgba(204, 255, 0, 0.12)',
              border: '1px solid rgba(204, 255, 0, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Smartphone size={22} color="var(--primary)" />
          </div>
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text)', lineHeight: 1.2 }}>
              Install Gym Center App
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Add to home screen for fast offline workouts & telemetry
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleInstallClick}
            className="btn btn-primary"
            style={{
              padding: '7px 14px',
              fontSize: '12.5px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              borderRadius: '9999px',
            }}
          >
            <Download size={14} />
            <span>Install</span>
          </button>
          <button
            onClick={handleDismiss}
            className="btn-icon"
            style={{ width: '30px', height: '30px', border: 'none', color: 'var(--text-muted)' }}
            title="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* iOS Safari Instruction Modal */}
      {showIosGuide && (
        <div
          className="modal-overlay"
          onClick={() => setShowIosGuide(false)}
          style={{ zIndex: 1000 }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '380px', textAlign: 'center', padding: '24px' }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(204, 255, 0, 0.15)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Smartphone size={28} />
            </div>

            <h3 style={{ fontSize: '19px', fontWeight: 900, marginBottom: '8px' }}>
              Install on iOS
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', lineHeight: 1.5, marginBottom: '20px' }}>
              To install Gym Center on your iPhone or iPad home screen:
            </p>

            <div
              style={{
                backgroundColor: 'var(--surface-elevated)',
                borderRadius: '12px',
                padding: '16px',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                fontSize: '13px',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: '#000',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    flexShrink: 0,
                  }}
                >
                  1
                </span>
                <span>
                  Tap the <strong>Share</strong> button <Share size={14} style={{ verticalAlign: 'middle', margin: '0 2px' }} /> in Safari's bottom toolbar.
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: '#000',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    flexShrink: 0,
                  }}
                >
                  2
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare size={14} style={{ verticalAlign: 'middle', margin: '0 2px' }} />.
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: '#000',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    flexShrink: 0,
                  }}
                >
                  3
                </span>
                <span>
                  Confirm by tapping <strong>Add</strong> in the top-right corner.
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              className="btn btn-primary"
              style={{ width: '100%', padding: '10px', fontWeight: 800 }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
