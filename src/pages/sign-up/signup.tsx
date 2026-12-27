import { isNativeApp } from '../../lib/native';
import { webOrigin } from '../../lib/native';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Eye, EyeOff } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/superbase';
import { markFreshSignup } from '../../lib/pendingOnboarding';
import { friendlyAuthError } from '../../lib/authErrors';
import {
    AuthShell,
    AuthMascot,
    AuthHeadline,
    AuthField,
    AuthButton,
    AuthAlert,
    GoogleMark,
} from '../../components/auth/AuthKit';
import { SUCCESS_HOLD_MS, wait } from '../../components/flow/variants';

export function SignupScreen() {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const formik = useFormik({
        initialValues: {
            name: '',
            email: '',
            password: '',
        },
        validationSchema: Yup.object({
            name: Yup.string()
                .trim()
                .max(50, 'Name must be 50 characters or fewer')
                .matches(/^[A-Za-z' -]+$/, 'Use only letters, spaces, hyphens and apostrophes')
                .required('Name is required'),
            email: Yup.string()
                .email('Enter a valid email address')
                .required('Email is required'),
            password: Yup.string()
                .min(8, 'Password must be at least 8 characters')
                .max(72, 'Password must be 72 characters or fewer')
                .matches(/^[\x20-\x7E]+$/, 'Use standard letters, numbers and symbols (no emoji)')
                .required('Password is required'),
        }),
        onSubmit: async (values, { setSubmitting }) => {
            setFormError(null);

            // Fallback to email if name is somehow empty, though it's required by validation
            const seed = values.name || values.email;
            const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}&mouth=smile,twinkle,default`;

            // Breadcrumb for install-nudge: this is a brand-new account, route
            // it through onboarding. Set before the request — emailRedirectTo
            // below only takes effect after a page reload (the confirmation
            // link), so there's no later point in this component to set it.
            markFreshSignup();

            const { data, error } = await supabase.auth.signUp({
                email: values.email,
                password: values.password,
                options: {
                    data: {
                        full_name: values.name,
                        avatar_url: avatarUrl
                    },
                    // Keep this the already-allow-listed /install-nudge — Supabase
                    // silently falls back to the project's Site URL for any
                    // emailRedirectTo that isn't in its own allow-list, which is
                    // indistinguishable from "onboarding doesn't show."
                    emailRedirectTo: `${webOrigin()}/install-nudge`,
                },
            });

            if (error) {
                setFormError(friendlyAuthError(error));
                setSubmitting(false);
                return;
            }

            if (data.user) {
                supabase.functions.invoke('send-welcome-email', {
                    body: {
                        userId: data.user.id,
                        email: values.email,
                        firstName: values.name,
                    },
                }).catch(console.error);
            }

            setSuccess(true);
            await wait(SUCCESS_HOLD_MS);

            if (data.session) {
                // Confirmation is off, or this account was pre-confirmed — go straight in.
                navigate('/install-nudge');
            } else {
                // Confirmation is required — no session yet. Tell them to check email.
                navigate('/check-email', { state: { email: values.email } });
            }
        },
    });

    async function handleGoogleSignUp() {
        setFormError(null);
        setGoogleLoading(true);
        markFreshSignup();

        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${webOrigin()}/install-nudge` },
        });

        if (error) {
            setFormError(friendlyAuthError(error));
            setGoogleLoading(false);
        }
        // On success, the browser redirects away — no further action needed here.
    }

    // The otter reacts to the name being typed (only once it is a valid name).
    const nameOk = formik.values.name.trim().length >= 2 && !formik.errors.name;
    const firstName = formik.values.name.trim().split(/\s+/)[0];
    const bubble = formError
        ? "Oops, something's off. Check the details?"
        : nameOk
            ? `${firstName}! I like that name.`
            : "Hi, I'm Curi! What's your name?";
    const mood = formError ? 'curious' : nameOk ? 'excited' : 'waving';

    return (
        <AuthShell label="Let's get you set up" onClose={() => navigate(-1)}>
            <AuthMascot mood={mood} message={bubble} />
            <AuthHeadline
                before="Let's get you"
                accent="started"
                sub="Your first word is waiting. It takes a minute."
            />

            {/* Form-level error banner */}
            <AnimatePresence>
                {formError && <AuthAlert>{formError}</AuthAlert>}
            </AnimatePresence>

            {/* Google Sign Up */}
            {!isNativeApp && (
            <AuthButton
                variant="ghost"
                onClick={handleGoogleSignUp}
                isLoading={googleLoading}
                type="button"
            >
                <GoogleMark />
                Continue with Google
            </AuthButton>
            )}

            {/* Divider */}
            {!isNativeApp && <div className="au-or"><span className="au-mono">or</span></div>}

            {/* Email/Password Form */}
            <form onSubmit={formik.handleSubmit} className="au-form" noValidate>
                <AuthField
                    label="Name"
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Jane Doe"
                    maxLength={50}
                    autoComplete="name"
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    value={formik.values.name}
                    showValid
                    error={formik.errors.name}
                    touched={formik.touched.name}
                />

                <AuthField
                    label="Email"
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    value={formik.values.email}
                    showValid
                    error={formik.errors.email}
                    touched={formik.touched.email}
                />

                <AuthField
                    label="Password"
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    value={formik.values.password}
                    error={formik.errors.password}
                    touched={formik.touched.password}
                    rightElement={
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="au-eye"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                    }
                />

                <AuthButton type="submit" isLoading={formik.isSubmitting} success={success} arrow>
                    Create account
                </AuthButton>
            </form>

            {/* Footer Links */}
            <p className="au-foot">
                Already have an account? <Link to="/login" className="au-link">Log in</Link>
            </p>
            <p className="au-legal">
                By creating an account, you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.
            </p>
        </AuthShell>
    );
}
