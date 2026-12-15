import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setChecked(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setChecked(true);
  };

  return (
    <AuthLayout
      kicker="Account Recovery"
      title="Reset access cleanly."
      italicWord="cleanly"
      subtitle="Enter the email associated with your SplitSmart profile."
    >
      <div className="space-y-1">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-[13px] text-black/60 hover:text-black mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to sign in
        </Link>
        <h2 className="text-2xl font-normal tracking-[-0.02em]">Forgot password</h2>
        <p className="text-[14px] text-black/55">
          Automated password recovery requires an email delivery provider.
        </p>
      </div>

      {checked && (
        <div
          role="status"
          className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 text-[13.5px] flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[#141312] leading-relaxed">
            Email delivery infrastructure is not yet configured in this local environment, so no
            reset email was sent for <strong>{email}</strong>.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="reset-email" className="block text-[13px] font-medium">
            Email address
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@company.com"
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15 ${
              error ? 'border-[#E05A47]' : 'border-black/15'
            }`}
          />
          {error && <p className="text-[12px] text-[#E05A47]">{error}</p>}
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-[#141312] text-[#F6F4EF] py-3 text-[13.5px] font-medium hover:bg-black/85 transition-colors cursor-pointer"
        >
          Check Recovery Availability
        </button>
      </form>
    </AuthLayout>
  );
}
