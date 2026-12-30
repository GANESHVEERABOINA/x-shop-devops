import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ADMIN_SUPPORT_EMAIL, ensureBackendUrl } from '../utils/config';
import { toast } from 'react-toastify';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = ({ setToken }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });

  const mountedRef = useRef(true);
  const abortRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    ensureBackendUrl();
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const validate = () => {
    const next = { email: '', password: '' };
    const cleanEmail = email.trim();
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Enter your password.';
    }
    setFieldErrors(next);
    return !next.email && !next.password;
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage('');

    if (!validate()) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setSubmitting(true);

    try {
      const activeBase = await ensureBackendUrl();
      if (!mountedRef.current || controller.signal.aborted) return;

      const response = await axios.post(
        `${activeBase}/api/user/admin`,
        { email: email.trim(), password },
        { timeout: 12000, signal: controller.signal }
      );

      if (!mountedRef.current || controller.signal.aborted) return;

      if (response.data?.success && response.data.token) {
        toast.success('Signed in to X-SHOP Admin');
        setToken(response.data.token);
      } else {
        // Unified message avoids exposing whether an email account exists
        setErrorMessage('Incorrect email or password. Please try again.');
      }
    } catch (error) {
      if (
        !mountedRef.current ||
        controller.signal.aborted ||
        error?.code === 'ERR_CANCELED' ||
        error?.name === 'CanceledError'
      ) {
        return;
      }

      const status = error?.response?.status;
      if (!error?.response || error?.code === 'ECONNABORTED') {
        setErrorMessage('Unable to connect. Please try again shortly.');
      } else if (status >= 500) {
        setErrorMessage('Sign-in is temporarily unavailable. Please try again later.');
      } else if (status === 429) {
        setErrorMessage('Too many sign-in attempts. Please wait a moment and try again.');
      } else {
        setErrorMessage('Incorrect email or password. Please try again.');
      }

      if (import.meta.env.DEV) {
        console.warn('[X-SHOP Admin Auth] Sign-in unsuccessful, status:', status || error?.code || 'network');
      }
    } finally {
      if (mountedRef.current && abortRef.current === controller) {
        abortRef.current = null;
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="admin-login min-h-screen w-full grid lg:grid-cols-2 bg-[var(--app-bg)]">
      <div className="admin-login-brand hidden lg:flex p-12 xl:p-20 flex-col justify-between text-white">
        <div className="flex items-center gap-3 font-bold tracking-[0.18em]"><span className="brand-tile">X</span> X-SHOP</div>
        <div className="max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200 mb-4">RETAIL OPERATIONS v2.0</p>
          <p className="text-4xl xl:text-6xl font-semibold tracking-tight leading-[1.08]">Command center for modern retail.</p>
          <p className="mt-5 text-base text-slate-300 leading-relaxed">Manage your catalog, fulfillment and operations in one workspace.</p>
        </div>
        <span className="text-xs text-slate-400">X-SHOP Administration</span>
      </div>
      <div className="flex items-center justify-center px-5 py-10 sm:p-12">
      <div className="w-full max-w-[440px] admin-card p-7 sm:p-9 space-y-6">
        <div className="space-y-3 border-b border-[var(--border)] pb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center font-semibold text-sm">
              X
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                X-SHOP Operations
              </p>
              <p className="text-xs text-[var(--text-secondary)]">Store Administration</p>
            </div>
          </div>
          <div className="pt-1">
            <span className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-wide bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" aria-hidden="true" />
              <span>CLUSTER STATUS: K3S PRODUCTION SYNCED</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Sign in to Admin Console
          </h1>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Authorized team members only. Sign in with your administrator credentials.
          </p>
        </div>

        <form onSubmit={onSubmitHandler} noValidate className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-[6px] border border-[#B91C1C]/35 dark:border-[#F87171]/40 bg-red-50/70 dark:bg-red-950/30 text-xs text-[var(--text-error)] leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-login-email"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              Email Address
            </label>
            <input
              id="admin-login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                if (errorMessage) setErrorMessage('');
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
              placeholder="admin@xshop.com"
              className={`w-full min-h-[42px] px-3.5 admin-input text-sm ${
                fieldErrors.email ? 'border-[#B91C1C] dark:border-[#F87171]' : ''
              }`}
            />
            {fieldErrors.email && (
              <p id="admin-email-error" className="text-[11px] text-[var(--text-error)]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-login-password"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                  if (errorMessage) setErrorMessage('');
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                placeholder="Enter password"
                className={`w-full min-h-[42px] pl-3.5 pr-12 admin-input text-sm ${
                  fieldErrors.password ? 'border-[#B91C1C] dark:border-[#F87171]' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-0.5 min-w-[42px] min-h-[40px] flex items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="admin-password-error" className="text-[11px] text-[var(--text-error)]">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] admin-btn-primary text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting && (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
                <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            )}
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="border-t border-[var(--border)] pt-4 text-[11px] text-[var(--text-secondary)] leading-relaxed">
          Forgot your password or locked out? Contact the Primary Admin or{' '}
          <a
            href={`mailto:${ADMIN_SUPPORT_EMAIL}`}
            className="text-[var(--text-accent)] underline underline-offset-2"
          >
            {ADMIN_SUPPORT_EMAIL}
          </a>
          .
        </div>
      </div>
      </div>
    </div>
  );
};

export default Login;
