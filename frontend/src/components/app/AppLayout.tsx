import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Plus,
  ReceiptText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/labels';
import { BrandMark } from '../common/BrandMark';
import { AddExpenseModal } from './AddExpenseModal';

const NAV_LINKS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/groups', label: 'Groups', icon: FolderKanban, end: false },
  { to: '/app/expenses', label: 'Expenses', icon: ReceiptText, end: false },
  { to: '/app/settlements', label: 'Settlements', icon: ArrowLeftRight, end: false },
];

export interface AppOutletContext {
  openAddExpense: () => void;
  refreshKey: number;
  triggerRefresh: () => void;
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#141312] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-black/10 bg-[#FAF9F6] p-6 sticky top-0 h-screen">
        <div className="space-y-8">
          <BrandMark tone="dark" to="/" />

          <button
            type="button"
            onClick={() => setAddExpenseOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#141312] text-[#F6F4EF] py-2.5 px-4 text-[13px] font-medium hover:bg-black/85 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>

          <nav aria-label="Workspace navigation" className="space-y-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors ${
                      isActive
                        ? 'bg-[#141312] text-[#F6F4EF] font-medium'
                        : 'text-black/65 hover:bg-black/[0.05] hover:text-black'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 pt-6 border-t border-black/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#141312] text-[#F6F4EF] text-[11px] font-medium grid place-items-center shrink-0">
                {getInitials(user?.fullName ?? 'SS')}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-tight truncate">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-black/50 truncate">{user?.email}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-black/15 py-2 px-3 text-[12.5px] text-black/75 hover:bg-black/5 hover:text-black transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 bg-[#F6F4EF]/90 backdrop-blur-md border-b border-black/10 px-5 md:px-8 h-16 flex items-center justify-between">
          <div className="lg:hidden">
            <BrandMark tone="dark" to="/" />
          </div>
          <div className="hidden lg:flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#059669]" />
            <span className="font-mono-label text-[11px] uppercase text-black/55">
              Workspace · {user?.defaultCurrency ?? 'INR'} (₹)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-block text-[12.5px] text-black/60 hover:text-black px-2 py-1"
            >
              Editorial Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1 text-[12px] text-black/65 hover:text-black px-2 py-1 cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAddExpenseOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-4 py-1.5 text-[12.5px] font-medium hover:bg-black/85 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Expense
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-8 max-w-[1280px] w-full mx-auto">
          <Outlet
            context={
              {
                openAddExpense: () => setAddExpenseOpen(true),
                refreshKey,
                triggerRefresh,
              } satisfies AppOutletContext
            }
          />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-black/10 grid grid-cols-4 h-16"
      >
        {NAV_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] ${
                  isActive ? 'text-[#141312] font-medium' : 'text-black/50'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <AddExpenseModal
        open={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        onCreated={triggerRefresh}
      />
    </div>
  );
}
