import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, X } from 'lucide-react';
import { Otter, type OtterMood } from '../Otter';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import { Reveal, SpinTick } from '../flow/Reveal';
import { MorphFace } from '../flow/MorphFace';
import { useMorph } from '../flow/useMorph';
import { draw, spinIn, stagger } from '../flow/variants';
import './auth.css';

/* Shared building blocks for the login and sign-up screens. Styles live in
   auth.css, scoped under .auth-page, so nothing here leaks into the app. */

/* ── Floating decorative shapes ─────────────────────────────── */

function Shape({
  className,
  children,
  duration,
  delay = 0,
  rotate = 8,
  lift = 12,
}: {
  className: string;
  children: React.ReactNode;
  duration: number;
  delay?: number;
  rotate?: number;
  lift?: number;
}) {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <div className={`au-shape ${className}`} aria-hidden="true">
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, -lift, 0], rotate: [0, rotate, 0] }}
        transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function FloatingShapes() {
  return (
    <>
      <Shape className="au-s-ring" duration={7} lift={10} rotate={0}>
        <svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" stroke="#C96F53" strokeWidth="6" /></svg>
      </Shape>
      <Shape className="au-s-sun" duration={6} delay={0.8} rotate={0}>
        <svg width="42" height="42" viewBox="0 0 42 42"><circle cx="21" cy="21" r="21" fill="#F2D24F" /></svg>
      </Shape>
      <Shape className="au-s-blush" duration={8} delay={1.4} rotate={0} lift={8}>
        <svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="23" fill="#F3D5CA" /></svg>
      </Shape>
      <Shape className="au-s-star" duration={9} delay={0.3} rotate={14}>
        <svg width="56" height="56" viewBox="0 0 40 40">
          <path d="M20 0C22 12 28 18 40 20C28 22 22 28 20 40C18 28 12 22 0 20C12 18 18 12 20 0Z" fill="#B5C4A5" />
        </svg>
      </Shape>
      <Shape className="au-s-squig" duration={7.5} delay={1.1} rotate={4} lift={7}>
        <svg width="108" height="26" viewBox="0 0 84 20" fill="none">
          <path d="M3 10 Q 12.5 0 22 10 T 41 10 T 60 10 T 79 10" stroke="#C96F53" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      </Shape>
      <Shape className="au-s-plus" duration={6.5} delay={0.5} rotate={20} lift={6}>
        <svg width="30" height="30" viewBox="0 0 30 30" stroke="#17241F" strokeWidth="4" strokeLinecap="round">
          <path d="M15 3V27M3 15H27" />
        </svg>
      </Shape>
      <Shape className="au-s-dot" duration={7} delay={0.2} rotate={0} lift={9}>
        <svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="11" fill="#B5C4A5" /></svg>
      </Shape>
    </>
  );
}

/** Gives each block of a screen its own entrance, including blocks grouped in fragments. */
function revealEach(children: React.ReactNode, prefix = ''): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child): React.ReactNode[] => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return [child];
    const key = prefix + child.key;
    if (child.type === React.Fragment) return revealEach(child.props.children, key);
    return [<Reveal key={key}>{child}</Reveal>];
  });
}

/** Column that staggers its blocks in. */
export function AuthCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={`au-card ${className}`} variants={stagger}>
      {revealEach(children)}
    </motion.div>
  );
}

/* ── Page shell ─────────────────────────────────────────────── */

export function AuthShell({
  label,
  onClose,
  children,
}: {
  /** Small monospace caption in the top-left, e.g. "Welcome back". */
  label: string;
  /** Shows the round close button when given; leave out on one-way screens. */
  onClose?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-page">
      <FloatingShapes />
      <header className="au-top">
        <span className="au-mono">{label}</span>
        {onClose ? (
          <button type="button" onClick={onClose} className="au-close" aria-label="Go back">
            <X size={20} strokeWidth={2.6} />
          </button>
        ) : (
          <span className="h-10" aria-hidden="true" />
        )}
      </header>
      <main className="au-main">
        <AuthCard>{children}</AuthCard>
      </main>
    </div>
  );
}

/* ── Mascot with speech bubble ──────────────────────────────── */

export function AuthMascot({ mood, message, size = 76 }: { mood: OtterMood; message: string; size?: number }) {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <div className="au-mascot">
      <motion.div className="shrink-0" variants={spinIn}>
        <Otter mood={mood} size={size} blink={!reduceMotion} />
      </motion.div>
      <AnimatePresence mode="wait">
        <motion.div
          key={message}
          role="status"
          className="au-bubble"
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.85, x: reduceMotion ? 0 : -6 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {message}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ── Headline with one highlighted, underlined word ─────────── */

export function AuthHeadline({
  before,
  accent,
  after,
  sub,
}: {
  before: string;
  accent: string;
  after?: string;
  sub: React.ReactNode;
}) {
  return (
    <>
      <h1 className="au-h1">
        {before}{' '}
        <span className="au-accent">
          {accent}
          <svg className="au-underline" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
            <motion.path
              variants={draw}
              d="M3 9 Q 19 1 35 8 T 67 8 T 99 8 T 131 8 T 163 8 T 197 7"
              fill="none" stroke="#F2D24F" strokeWidth="5" strokeLinecap="round"
            />
          </svg>
        </span>
        {after}
      </h1>
      <p className="au-sub">{sub}</p>
    </>
  );
}

/* ── Form field ─────────────────────────────────────────────── */

interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  touched?: boolean;
  rightElement?: React.ReactNode;
  /** Show a tick once the typed value passes validation. */
  showValid?: boolean;
}

export function AuthField({ label, error, touched, rightElement, showValid, id, name, ...props }: AuthFieldProps) {
  const inputId = id || name;
  const invalid = !!touched && !!error;
  const valid = !!showValid && !error && !!props.value;
  return (
    <div className="au-field">
      <label htmlFor={inputId} className="au-label au-mono">{label}</label>
      <div className="au-input-wrap">
        <input
          id={inputId}
          name={name}
          className={`au-input${rightElement || showValid ? ' has-right' : ''}${invalid ? ' is-invalid' : ''}`}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${inputId}-error` : undefined}
          {...props}
        />
        {(rightElement || valid) && (
          <div className="au-right">
            {valid && (
              <SpinTick className="au-valid">
                <Check size={18} strokeWidth={3.4} aria-hidden="true" />
              </SpinTick>
            )}
            {rightElement}
          </div>
        )}
      </div>
      <AnimatePresence>
        {invalid && (
          <motion.div
            id={`${inputId}-error`}
            className="au-error"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <AlertCircle size={15} />
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Buttons ────────────────────────────────────────────────── */

interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  isLoading?: boolean;
  /** Turns the loader into a tick, just before moving on. */
  success?: boolean;
  arrow?: boolean;
}

export function AuthButton({ variant = 'primary', isLoading, success, arrow, children, disabled, className = '', ...props }: AuthButtonProps) {
  const busy = !!isLoading || !!success;
  const { slotRef, buttonRef } = useMorph(busy);
  return (
    <div ref={slotRef} className="flow-slot">
      <button
        ref={buttonRef}
        className={`au-btn flow-morph ${variant}${busy ? ' is-busy' : ''}${success ? ' is-done' : ''} ${className}`}
        disabled={disabled || busy}
        {...props}
      >
        <MorphFace busy={busy} done={success}>
          {children}
          {arrow && <ArrowRight size={20} strokeWidth={3} />}
        </MorphFace>
      </button>
    </div>
  );
}

export function AuthAlert({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      role="alert"
      className="au-alert"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0, x: [0, -10, 8, -5, 3, 0] }}
      exit={{ opacity: 0, y: -8 }}
    >
      <AlertCircle size={20} />
      {children}
    </motion.div>
  );
}

export function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}
