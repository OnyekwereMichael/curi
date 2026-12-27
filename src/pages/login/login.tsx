import { isNativeApp } from '../../lib/native';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Eye, EyeOff } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/superbase';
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


export function LoginScreen() {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [loginError, setLoginError] = useState<string | null>(null);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const formik = useFormik({
        initialValues: {
            email: '',
            password: '',
        },
        validationSchema: Yup.object({
            email: Yup.string()
                .email('Enter a valid email address')
                .required('Email is required'),
            password: Yup.string()
                .required('Password is required'),
        }),
        onSubmit: async (values, { setSubmitting }) => {
            setLoginError(null);

            const { error } = await supabase.auth.signInWithPassword({
                email: values.email,
                password: values.password,
            });

            if (error) {
                setLoginError('Incorrect email or password');
                setSubmitting(false);
                return;
            }

            // TODO (Stage 10): check last_active_date on the users row and
            // increment/reset current_streak accordingly before landing on Home.

            setSuccess(true);
            await wait(SUCCESS_HOLD_MS);
            navigate('/install-nudge');
        },
    });

    async function handleGoogleLogin() {
        setLoginError(null);
        setGoogleLoading(true);

        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${window.location.origin}/install-nudge` },
        });

        if (error) {
            setLoginError(friendlyAuthError(error));
            setGoogleLoading(false);
        }
        // On success, the browser redirects away — no further action needed here.
    }

    return (
        <AuthShell label="Welcome back" onClose={() => navigate('/')}>
            <AuthMascot
                mood={loginError ? 'curious' : 'waving'}
                message={loginError ? "Hmm, that didn't match. Try again?" : 'Your words missed you!'}
            />
            <AuthHeadline
                before="Good to see you"
                accent="again"
                sub="Log in and pick up right where you left off."
            />

            {/* Banner Error */}
            <AnimatePresence>
                {loginError && <AuthAlert>{loginError}</AuthAlert>}
            </AnimatePresence>

            {/* Google Login */}
            {!isNativeApp && (
            <AuthButton
                variant="ghost"
                onClick={handleGoogleLogin}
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
                    placeholder="••••••••"
                    autoComplete="current-password"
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
                <Link to="/forgot-password" className="au-forgot">
                    Forgot password?
                </Link>

                {/* Submit Button */}
                <AuthButton type="submit" isLoading={formik.isSubmitting} success={success} arrow>
                    Log in
                </AuthButton>
            </form>

            {/* Footer Links */}
            <p className="au-foot">
                Don't have an account? <Link to="/signup" className="au-link">Sign up</Link>
            </p>
        </AuthShell>
    );
}
