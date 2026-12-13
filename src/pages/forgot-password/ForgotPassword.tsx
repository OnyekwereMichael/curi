import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { ArrowLeft, Mail } from 'lucide-react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/superbase';
import { friendlyAuthError } from '../../lib/authErrors';

/** Requests a password reset email. Always lands on the same "check your email"
 * state on submit — Supabase doesn't error for an unknown address either, so
 * there's nothing safe to reveal either way. */
export function ForgotPasswordScreen() {
    const navigate = useNavigate();
    const [formError, setFormError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);

    const formik = useFormik({
        initialValues: { email: '' },
        validationSchema: Yup.object({
            email: Yup.string().email('Enter a valid email address').required('Email is required'),
        }),
        onSubmit: async (values, { setSubmitting }) => {
            setFormError(null);
            const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            setSubmitting(false);
            if (error) {
                setFormError(friendlyAuthError(error));
                return;
            }
            setSent(true);
        },
    });

    if (sent) {
        return (
            <div className="min-h-screen bg-paper flex flex-col font-ui text-ink-900">
                <header className="p-6 max-w-lg mx-auto w-full">
                    <button
                        onClick={() => navigate('/login')}
                        className="flex items-center gap-2 text-ink-500 hover:text-ink-900 transition-colors text-sm"
                    >
                        <ArrowLeft size={16} />
                        Back
                    </button>
                </header>
                <main className="flex-1 flex flex-col justify-center items-center px-6 pb-20 text-center">
                    <div className="w-full max-w-md">
                        <div className="w-14 h-14 rounded-full bg-ember-50 flex items-center justify-center mx-auto mb-6">
                            <Mail size={26} className="text-ember-600" />
                        </div>
                        <h1 className="font-display text-display font-bold text-ink-900 mb-3">Check your email</h1>
                        <p className="text-ink-500 text-sm leading-relaxed mb-1">
                            If an account exists for
                        </p>
                        <p className="text-ink-900 font-medium text-sm mb-8">{formik.values.email}</p>
                        <p className="text-ink-500 text-sm leading-relaxed mb-8">
                            we've sent a link to reset your password. It's good for a little while, so use it soon.
                        </p>
                        <Link to="/login" className="text-ember-600 font-medium hover:underline text-sm">
                            Back to log in
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-paper flex flex-col font-ui text-ink">
            <header className="p-6 flex items-center justify-between max-w-lg mx-auto w-full">
                <Link to="/" className="font-display font-semibold text-xl text-ink tracking-tight">
                    Curi
                </Link>
                <button
                    onClick={() => navigate('/login')}
                    className="p-2 text-faded-ink hover:text-ink transition-colors rounded-full hover:bg-ink/5"
                    aria-label="Back to log in"
                >
                    <ArrowLeft size={20} />
                </button>
            </header>

            <main className="flex-1 flex flex-col justify-center items-center px-6 pb-20">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <h1 className="font-display text-3xl font-bold text-ink mb-2">Reset your password</h1>
                        <p className="text-faded-ink text-sm">Enter your email and we'll send you a reset link.</p>
                    </div>

                    {formError && (
                        <div className="mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                            {formError}
                        </div>
                    )}

                    <form onSubmit={formik.handleSubmit} className="flex flex-col gap-5">
                        <Input
                            label="Email"
                            id="email"
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            value={formik.values.email}
                            error={formik.errors.email}
                            touched={formik.touched.email}
                        />

                        <Button type="submit" isLoading={formik.isSubmitting} className="mt-2 w-full">
                            Send reset link
                        </Button>
                    </form>

                    <div className="mt-8 text-center">
                        <p className="text-sm text-ink">
                            Remembered it? <Link to="/login" className="text-ember font-medium hover:underline">Log in</Link>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
