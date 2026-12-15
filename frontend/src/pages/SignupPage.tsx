import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      next.password = 'Use 8+ chars with at least one uppercase letter and one number.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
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
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        defaultCurrency: 'INR',
      });
      navigate('/app', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to create account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      kicker="Get Started"
      title="Create your SplitSmart workspace."
      italicWord="SplitSmart"
      subtitle="Organize trips, shared apartments, work offsites, and personal cash flow in one place."
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-normal tracking-[-0.02em]">Create an account</h2>
        <p className="text-[14px] text-black/55">
          Already registered?{' '}
          <Link to="/login" className="text-[#141312] underline underline-offset-4">
            Sign in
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
          <label htmlFor="signup-name" className="block text-[13px] font-medium">
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Aarav Mehta"
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
              errors.fullName ? 'border-[#E05A47]' : 'border-black/15'
            }`}
          />
          {errors.fullName && <p className="text-[12px] text-[#E05A47]">{errors.fullName}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="block text-[13px] font-medium">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@company.com"
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
              errors.email ? 'border-[#E05A47]' : 'border-black/15'
            }`}
          />
          {errors.email && <p className="text-[12px] text-[#E05A47]">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-password" className="block text-[13px] font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ chars, 1 uppercase, 1 number"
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
          {errors.password && <p className="text-[12px] text-[#E05A47]">{errors.password}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-confirm" className="block text-[13px] font-medium">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="signup-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
                errors.confirmPassword ? 'border-[#E05A47]' : 'border-black/15'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-black/45 hover:text-black cursor-pointer"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-[12px] text-[#E05A47]">{errors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-[#141312] text-[#F6F4EF] py-3 text-[13.5px] font-medium hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  );
}
