import { isNativeApp } from '../../lib/native';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircleIcon, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

import { urlBase64ToUint8Array } from '../../lib/utils';
import { usePlatform } from '../../lib/usePlatform';
import { useToast } from '../../components/ui/Toast';
import { supabase } from '../../lib/superbase';
import logo from '../../../public/icon-192.png'
import { AuthShell, AuthMascot, AuthHeadline, AuthButton } from '../../components/auth/AuthKit';
import { SuccessCheck } from '../../components/flow/scenes';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export function NotificationPermission() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { platform, isStandalone } = usePlatform();
  const [isGranted, setIsGranted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const isIosNonStandalone = platform === 'ios' && !isStandalone;

  const completeNotificationStep = () => {
    localStorage.setItem('notification_prompted', 'true');
    navigate('/home', { replace: true });
  };

  useEffect(() => {
    // The installed app has no push notifications yet, so there is nothing to ask.
    if (isNativeApp) {
      completeNotificationStep();
      return;
    }
    async function checkExistingStatus() {
      if (!user) return;
      const { data } = await supabase
        .from('users')
        .select('notifications_enabled')
        .eq('id', user.id)
        .maybeSingle();

      if (data && data.notifications_enabled === true) {
        completeNotificationStep();
      }
    }
    checkExistingStatus();
  }, [user]);

  async function updateNotificationPreference(enabled: boolean) {
    if (!user) return;
    const { error } = await supabase
      .from('users')
      .update({ notifications_enabled: enabled })
      .eq('id', user.id);

    if (error) console.error('Failed to update notifications preference:', error.message);
    else window.dispatchEvent(new CustomEvent('notification_pref_changed', { detail: { enabled } }));
  }

  async function createAndSavePushSubscription() {
    if (!user) return;

    try {
      const registration = await navigator.serviceWorker.ready;

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      const { data: dbUser } = await supabase
        .from('users')
        .select('notification_token')
        .eq('id', user.id)
        .single();

      const dbTokens = Array.isArray(dbUser?.notification_token)
          ? dbUser!.notification_token
          : (dbUser?.notification_token ? [dbUser.notification_token] : []);

      const subJson = subscription.toJSON();
      const endpointExists = dbTokens.some((t: any) => t.endpoint === subJson.endpoint);
      const newTokens = endpointExists ? dbTokens : [...dbTokens, subJson];

      const { error } = await supabase
        .from('users')
        .update({
          notifications_enabled: true,
          notification_token: newTokens,
        })
        .eq('id', user.id);

      if (error) console.error('Failed to save push subscription:', error.message);
      else window.dispatchEvent(new CustomEvent('notification_pref_changed', { detail: { enabled: true } }));
    } catch (err) {
      console.error('Failed to create push subscription:', err);
      // Do NOT mark notifications_enabled=true without a token —
      // that causes the user to appear opted-in but never receive anything.
      // Just silently skip; the user can retry from Settings.
    }
  }

  const handleNotificationGranted = async () => {
    setIsGranted(true);
    await createAndSavePushSubscription();
    setTimeout(() => {
      completeNotificationStep();
    }, 1200);
  };

  const handleNotificationDenied = async () => {
    // Reverted back to safe behavior: don't ask browser, just update DB to false
    await updateNotificationPreference(false);
    completeNotificationStep();
  };

  const handleEnableClick = async () => {
    if (isIosNonStandalone) {
      showToast('To enable notifications on iPhone, add this app to your Home Screen first.');
      return;
    }

    if (!('Notification' in window)) {
      showToast('Your browser does not support push notifications.');
      return;
    }

    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        showToast('Push notifications enabled!');
        await handleNotificationGranted();
      } else {
        showToast('Notification permission denied by browser.');
      }
    } catch {
      Notification.requestPermission((permission) => {
        if (permission === 'granted') {
          showToast('Push notifications enabled!');
          handleNotificationGranted();
        } else {
          showToast('Notification permission denied by browser.');
        }
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell label={isGranted ? 'All done' : 'One last thing'}>
      {!isGranted ? (
        <React.Fragment key="ask">
          <AuthMascot mood="curious" message="I promise I won't be annoying." />
          <AuthHeadline
            before="Can I tap you on the"
            accent="shoulder"
            after="?"
            sub="One ping when your daily word is ready, and one gentle nudge in the evening only if you haven't played. That's it."
          />

          {/* Notification preview */}
          <div className="au-panel">
            <div className="au-notif">
              <img src={logo} alt="Curi logo" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="au-notif-top">
                  <b>Curi</b>
                  <span className="au-mono">8:00 AM</span>
                </div>
                <p>Today's word is a strange one. Come see.</p>
              </div>
            </div>
          </div>

          <div className="au-panel">
            <div className="au-benefit">
              <span className="au-benefit-dot sage"><Check size={14} strokeWidth={3.4} /></span>
              <div>
                <b>Keep your streak alive</b>
                <span>The easiest way to stay consistent and build a learning habit.</span>
              </div>
            </div>
            <div className="au-benefit">
              <span className="au-benefit-dot sun"><AlertCircleIcon size={14} strokeWidth={2.8} /></span>
              <div>
                <b>Zero spam. Just one reminder.</b>
                <span>We only send you one notification a day, right when it's ready.</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="au-actions">
            <AuthButton onClick={handleEnableClick} isLoading={loading} arrow>
              Turn on reminders
            </AuthButton>
            <button type="button" onClick={handleNotificationDenied} className="au-textbtn">
              Not now
            </button>
          </div>
        </React.Fragment>
      ) : (
        <React.Fragment key="done">
          <SuccessCheck />
          <AuthMascot mood="proud" message="Yay! See you tomorrow." />
          <AuthHeadline
            before="You're all"
            accent="set"
            after="!"
            sub="Your daily reminder is scheduled. Your next word will find you."
          />
          <div className="au-actions">
            <AuthButton onClick={completeNotificationStep} arrow>
              Continue to Home
            </AuthButton>
          </div>
        </React.Fragment>
      )}
    </AuthShell>
  );
}
