import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/AppShell';
import { ProLock } from '../../components/ProLock';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { getFamily, joinFamily, leaveFamily, newFamilyLink, previewFamily, removeMember, type Family } from '../../services/family';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const SEATS = 3; // besides the owner

export function FamilyPage() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const code = params.get('join');
  const [family, setFamily] = useState<Family | null>(null);
  const [inviter, setInviter] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [next, from] = await Promise.all([getFamily(), code ? previewFamily(code) : null]);
      setFamily(next);
      setInviter(from);
    } catch {
      setFailed(true);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Every change is decided by the server, then read back. */
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      await load();
    } catch (e) {
      toast.error('That did not work', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // A full reload, so every screen picks up the new membership.
  const join = () => run(async () => {
    await joinFamily(code!);
    window.location.assign('/family');
  });

  async function share(inviteCode: string) {
    const url = `${window.location.origin}/family?join=${inviteCode}`;
    try {
      if (navigator.share) await navigator.share({ text: 'Join my Curi family', url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      }
    } catch {
      // The share sheet was closed.
    }
  }

  return (
    <AppShell title="Family">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">Your family</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Four people on one Curi Max plan, each with their own account and streak. Everyone gets everything in Pro, and the daily AI limits are shared.
          </p>
        </div>

        {failed ? (
          <div className={card}>
            <p className="text-sm text-ink-900">Couldn't load your family.</p>
            <Button variant="secondary" className="mt-3" onClick={() => void load()}>Try again</Button>
          </div>
        ) : !family ? (
          <Skeleton className="h-40 w-full" />
        ) : family.role === 'owner' ? (
          <>
            {code && <p className={`${card} text-sm text-ink-900`}>You have your own Max plan, so you can't join another family.</p>}
            <ul className="flex flex-col gap-3" aria-label="Seats">
              {family.members.map((m) => (
                <li key={m.id} className={`${card} flex items-center justify-between gap-3`}>
                  <span className="text-sm font-semibold text-ink-900">{m.name ?? 'Curi member'}</span>
                  <button
                    disabled={busy}
                    onClick={() => window.confirm(`Remove ${m.name ?? 'this person'}? They lose Pro features at once.`) && void run(() => removeMember(m.id))}
                    className="text-sm font-semibold text-ember-600 disabled:opacity-60"
                  >
                    Remove
                  </button>
                </li>
              ))}
              {Array.from({ length: Math.max(SEATS - family.members.length, 0) }, (_, i) => (
                <li key={i} className="rounded-card border border-dashed border-line-strong p-4 text-sm text-ink-500">Free seat</li>
              ))}
            </ul>
            {family.members.length < SEATS && <Button onClick={() => void share(family.code)}>Share invite link</Button>}
            <button disabled={busy} onClick={() => void run(newFamilyLink)} className="self-center text-xs font-semibold text-ink-500 disabled:opacity-60">
              Make a new link (the old one stops working)
            </button>
          </>
        ) : family.role === 'member' ? (
          <div className={`${card} flex flex-col gap-3`}>
            <p className="text-sm font-semibold text-ink-900">You're in {family.ownerName ?? 'a Curi member'}'s family.</p>
            <p className="text-sm text-ink-500">
              {family.active ? 'You have everything in Curi Pro.' : 'Their Max plan has ended, so the family features are paused.'}
            </p>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => window.confirm('Leave this family? You lose the family features.') && void run(async () => {
                await leaveFamily();
                window.location.assign('/family');
              })}
            >
              Leave family
            </Button>
          </div>
        ) : code ? (
          <div className={`${card} flex flex-col gap-3`}>
            {inviter ? (
              <>
                <p className="text-sm font-semibold text-ink-900">{inviter} invited you to their family.</p>
                <p className="text-sm text-ink-500 leading-6">
                  They will see your name in their family list. If you already pay for a plan of your own, it keeps renewing until you cancel it.
                </p>
                <Button onClick={join} isLoading={busy} disabled={busy}>Join family</Button>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-900">That invite link is no longer valid. Ask for a new one.</p>
                <Button variant="secondary" onClick={() => setParams({})}>OK</Button>
              </>
            )}
          </div>
        ) : (
          <ProLock tier="max" text="Family seats come with Curi Max. If someone in your family has it, ask them for their invite link." />
        )}
      </div>
    </AppShell>
  );
}
