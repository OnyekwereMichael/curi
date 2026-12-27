import { webOrigin } from '../../lib/native';
import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useToast } from '../../components/ui/Toast';
import { supabase } from '../../lib/superbase';
import { AuthShell, AuthMascot, AuthHeadline, AuthButton } from '../../components/auth/AuthKit';
import { Envelope } from '../../components/flow/scenes';

export function CheckEmailScreen() {
    const location = useLocation();
    const navigate = useNavigate();
    const { showToast } = useToast();
    // Read once: the location changes while this screen is still animating out.
    const [email] = useState(() => (location.state as { email?: string } | null)?.email);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(false);

    // If someone lands here directly without an email in state (e.g. refreshed
    // the page), there's nothing useful to show — send them back to sign up.
    if (!email) {
        return (
            <AuthShell label="Hmm" onClose={() => navigate('/signup')}>
                <AuthMascot mood="thinking" message="I lost track of that one." />
                <AuthHeadline before="We couldn't find" accent="that" after=" session" sub="Let's start again from sign up." />
                <p className="au-foot">
                    <Link to="/signup" className="au-link">Back to sign up</Link>
                </p>
            </AuthShell>
        );
    }

    async function handleResend() {
        if (!email) return;
        setResending(true);
        const { error } = await supabase.auth.resend({
            type: 'signup',
            email,
            options: {
                emailRedirectTo: `${webOrigin()}/install-nudge`,
            },
        });
        setResending(false);

        if (error) {
            showToast(error.message, { type: 'error' });
            return;
        }

        showToast('Confirmation email sent.', { type: 'success' });
        setCooldown(true);
        setTimeout(() => setCooldown(false), 30000); // simple 30s resend cooldown
    }

    return (
        <AuthShell label="Almost there" onClose={() => navigate('/signup')}>
            <AuthMascot mood="thinking" message="Go check your inbox!" />
            <Envelope body="#C96F53" front="#D9846A" flap="#A94A30" size={150} />
            <AuthHeadline
                before="Check your"
                accent="email"
                sub={<>We sent a confirmation link to <strong style={{ color: 'var(--au-ink)', fontWeight: 800 }}>{email}</strong></>}
            />

            <div className="au-panel">
                <p className="au-note center">
                    Click the link in that email to activate your account. Once confirmed, come back and log in.
                </p>
            </div>

            <AuthButton
                variant="ghost"
                onClick={handleResend}
                isLoading={resending}
                disabled={cooldown}
                type="button"
            >
                {cooldown ? 'Email sent — try again shortly' : 'Resend confirmation email'}
            </AuthButton>

            <p className="au-foot">
                Already confirmed? <Link to="/login" className="au-link">Log in</Link>
            </p>
        </AuthShell>
    );
}
