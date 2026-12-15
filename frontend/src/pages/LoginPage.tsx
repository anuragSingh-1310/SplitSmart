import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }

    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      kicker="Account Access"
      title="Return to your shared ledger."
      italicWord="ledger"
      subtitle="Sign in to track trips, team reimbursements, roommate balances, and personal cash flow."
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-normal tracking-[-0.02em]">Sign in to SplitSmart</h2>
        <p className="text-[14px] text-black/55">
          New here?{' '}
          <Link to="/signup" className="text-[#141312] underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>

      {apiError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13px] text-[#B83B2A]"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-[13px] font-medium text-[#141312]">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@company.com"
            aria-invalid={Boolean(errors.email)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
              errors.email ? 'border-[#E05A47]' : 'border-black/15'
            }`}
          />
          {errors.email && (
            <p className="text-[12px] text-[#E05A47]" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-[13px] font-medium text-[#141312]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-[12.5px] text-black/55 hover:text-[#141312] underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              aria-invalid={Boolean(errors.password)}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
                errors.password ? 'border-[#E05A47]' : 'border-black/15'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-black/45 hover:text-black cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-[12px] text-[#E05A47]" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-[#141312] text-[#F6F4EF] py-3 text-[13.5px] font-medium hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </AuthLayout>
  );
}
