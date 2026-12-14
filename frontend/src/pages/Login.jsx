import { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { editorialAssets } from '../assets/assets';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getSafeClientMessage } from '../config/siteConfig';

const Login = () => {
  const [currentState, setCurrentState] = useState('Login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const location = useLocation();
  const redirectPath = location.state?.from || '/';
  const { token, setToken, navigate, resolveBackendUrl } = useContext(ShopContext);

  useDocumentTitle(currentState === 'Login' ? 'Sign In' : 'Create Account');

  useEffect(() => {
    if (token) {
      navigate(redirectPath, { replace: true });
    }
  }, [token, navigate, redirectPath]);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const activeBackendUrl = await resolveBackendUrl();
      if (currentState === 'Sign Up') {
        const response = await axios.post(
          `${activeBackendUrl}/api/user/register`,
          { name, email, password },
          { timeout: 12000 }
        );
        if (response.data.success) {
          setToken(response.data.token);
          localStorage.setItem('token', response.data.token);
          toast.success('Account created successfully');
        } else {
          toast.error(response.data.message || 'Unable to create account right now.');
        }
      } else {
        const response = await axios.post(
          `${activeBackendUrl}/api/user/login`,
          { email, password },
          { timeout: 12000 }
        );
        if (response.data.success) {
          setToken(response.data.token);
          localStorage.setItem('token', response.data.token);
          toast.success('Signed in');
        } else {
          toast.error('Incorrect email or password. Please try again.');
        }
      }
    } catch (error) {
      if (currentState === 'Sign Up') {
        toast.error(
          getSafeClientMessage(error, 'Unable to create account right now. Please try again shortly.')
        );
      } else {
        const status = error?.response?.status;
        if (!error?.response || status >= 500) {
          toast.error('Unable to sign in right now. Please try again shortly.');
        } else if (status === 429) {
          toast.error('Too many sign-in attempts. Please wait a moment and try again.');
        } else {
          toast.error('Incorrect email or password. Please try again.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DED6CB] bg-white max-w-5xl mx-auto">
        <div className="hidden lg:block lg:col-span-6 bg-[#F1EDE5] overflow-hidden">
          <img
            src={editorialAssets.women}
            alt="X-SHOP Ready-to-Wear"
            width="747"
            height="1000"
            className="w-full h-full object-cover object-top max-h-[620px]"
          />
        </div>

        <div className="lg:col-span-6 p-7 sm:p-12 flex flex-col justify-center space-y-7">
          <div className="space-y-2">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#5B6472]">
              X-SHOP Account
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827]">
              {currentState === 'Login' ? 'Sign In' : 'Create Account'}
            </h1>
            <p className="text-xs text-[#5B6472] leading-relaxed">
              {redirectPath === '/place-order'
                ? 'Sign in to proceed with your checkout and delivery details.'
                : currentState === 'Login'
                ? 'Access your saved delivery addresses, wishlist, and order history.'
                : 'Register an account to manage addresses and track your orders.'}
            </p>
          </div>

          <form onSubmit={onSubmitHandler} className="space-y-4">
            {currentState === 'Sign Up' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#111827]"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full min-h-[44px] px-3.5 border border-[#DED6CB] focus:border-[#111827] outline-none text-sm text-[#111827]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#111827]"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[44px] px-3.5 border border-[#DED6CB] focus:border-[#111827] outline-none text-sm text-[#111827]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#111827]"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={currentState === 'Sign Up' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={currentState === 'Sign Up' ? 'Minimum 8 characters' : 'Enter your password'}
                className="w-full min-h-[44px] px-3.5 border border-[#DED6CB] focus:border-[#111827] outline-none text-sm text-[#111827]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] bg-[#111827] hover:bg-[#303744] text-white text-xs font-medium tracking-[0.16em] uppercase transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : currentState === 'Login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#DED6CB] flex items-center justify-between text-xs">
            <span className="text-[#5B6472]">
              {currentState === 'Login' ? 'New to X-SHOP?' : 'Already have an account?'}
            </span>
            <button
              type="button"
              onClick={() => setCurrentState(currentState === 'Login' ? 'Sign Up' : 'Login')}
              className="text-[#111827] font-medium underline underline-offset-4 cursor-pointer"
            >
              {currentState === 'Login' ? 'Create Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
