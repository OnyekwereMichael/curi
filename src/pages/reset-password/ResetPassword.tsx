import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Check, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Reveal, SpinTick } from '../../components/flow/Reveal';
import { FlowButton } from '../../components/flow/FlowButton';
import { SuccessCheck } from '../../components/flow/scenes';
import { stagger, SUCCESS_HOLD_MS, wait } from '../../components/flow/variants';
import { Input } from '../../components/ui/Input';
import { Otter } from '../../components/Otter';
import { supabase } from '../../lib/superbase';
import { useAuth } from '../../contexts/AuthContext';
import { friendlyAuthError } from '../../lib/authErrors';

/**
 * Lands here from the "reset your password" email link. Supabase parses the
 * recovery token out of the URL and signs the browser into a temporary
 * session for it (handled by the client automatically) — so a session being
 * present here *is* the signal that the link was valid; nothing else on this
 * page checks the token itself.
 */
export function ResetPasswordScreen() {
    const navigate = useNavigate();
    const { session, loading } = useAuth();
    const [formError, setFormError] = useState<string | null>(null);
    const [done, setDone] = useState(false);
    const [success, setSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const formik = useFormik({
        initialValues: { password: '', confirm: '' },
        validationSchema: Yup.object({
            password: Yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
            confirm: Yup.string()
                .oneOf([Yup.ref('password')], 'Passwords must match')
                .required('Confirm your new password'),
        }),
        onSubmit: async (values, { setSubmitting }) => {
            setFormError(null);
            const { error } = await supabase.auth.updateUser({ password: values.password });
            if (error) {
                setSubmitting(false);
                setFormError(friendlyAuthError(error));
                return;
            }
            setSuccess(true);
            await wait(SUCCESS_HOLD_MS);
            setDone(true);
        },
    });

    if (loading) {
        return (
            <div className="min-h-screen bg-paper flex items-center justify-center">
                <p className="text-faded-ink text-sm">Loading...</p>
            </div>
        );
    }

    if (!session) {
        return (
            <div className="min-h-screen bg-paper flex flex-col items-center justify-center px-6 text-center font-ui">
                <Otter mood="sleepy" size={72} className="mb-4" />
                <h1 className="font-display text-xl font-bold text-ink-900 mb-2">This link has expired</h1>
                <p className="text-ink-500 text-sm mb-6 max-w-xs">
                    Reset links only work once and don't last long. Request a new one to keep going.
                </p>
                <Link to="/forgot-password" className="text-ember-600 font-medium hover:underline text-sm">
                    Request a new link
                </Link>
            </div>
        );
    }

    if (done) {
        return (
            <div className="min-h-screen bg-paper flex flex-col items-center justify-center px-6 text-center font-ui">
                <SuccessCheck color="var(--ember-500)" ink="var(--paper)" />
                <motion.div className="w-full max-w-xs flex flex-col items-center" variants={stagger}>
                    <Reveal className="flex flex-col items-center">
                        <Otter mood="cheering" size={80} className="mt-6 mb-4" />
                        <h1 className="font-display text-xl font-bold text-ink-900 mb-2">Password updated</h1>
                        <p className="text-ink-500 text-sm mb-6">You're all set — and already signed in.</p>
                    </Reveal>
                    <Reveal className="w-full">
                        <FlowButton onClick={() => navigate('/home')}>Continue to Curi</FlowButton>
                    </Reveal>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-paper flex flex-col font-ui text-ink">
            <header className="p-6 max-w-lg mx-auto w-full">
                <Link to="/" className="font-display font-semibold text-xl text-ink tracking-tight">
                    Curi
                </Link>
            </header>

            <main className="flex-1 flex flex-col justify-center items-center px-6 pb-20">
                <motion.div className="w-full max-w-md" variants={stagger}>
                    <Reveal className="text-center mb-8">
                        <h1 className="font-display text-3xl font-bold text-ink mb-2">Choose a new password</h1>
                        <p className="text-faded-ink text-sm">Make it something you'll remember.</p>
                    </Reveal>

                    {formError && (
                        <div className="mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                            {formError}
                        </div>
                    )}

                    <Reveal>
                    <form onSubmit={formik.handleSubmit} className="flex flex-col gap-5">
                        <Input
                            label="New password"
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            value={formik.values.password}
                            error={formik.errors.password}
                            touched={formik.touched.password}
                            rightElement={
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="flow-icon-swap p-1.5 text-faded-ink hover:text-ink transition-colors rounded-lg hover:bg-ink/5 focus:outline-none"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            }
                        />

                        <Input
                            label="Confirm new password"
                            id="confirm"
                            name="confirm"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            value={formik.values.confirm}
                            error={formik.errors.confirm}
                            touched={formik.touched.confirm}
                            rightElement={
                                formik.values.confirm && formik.values.confirm === formik.values.password ? (
                                    <SpinTick className="p-1.5 text-ember-600">
                                        <Check size={18} strokeWidth={3} aria-label="Passwords match" />
                                    </SpinTick>
                                ) : undefined
                            }
                        />

                        <FlowButton type="submit" isLoading={formik.isSubmitting} success={success} slotClassName="mt-2">
                            Update password
                        </FlowButton>
                    </form>
                    </Reveal>
                </motion.div>
            </main>
        </div>
    );
}
