import { createContext, useContext, useRef, useState } from 'react';
import { NavLink, Route, Routes, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  UserPlus,
  CheckSquare,
  TrendingUp,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useDialogFocus } from './lib/useDialogFocus';
import AppToaster from './components/AppToaster';
import ProtectedRoute from './components/ProtectedRoute';
import LoginDrawer from './components/LoginDrawer';
import SignupPage from './pages/SignupPage';
import HomePage from './pages/HomePage';
import AdminDashboard from './pages/AdminDashboard';
import CreatorDashboard from './pages/CreatorDashboard';
import ReviewerDashboard from './pages/ReviewerDashboard';
import InviteMemberPage from './pages/InviteMemberPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import KnowledgeBasePage from './pages/KnowledgeBasePage';
import DraftsListPage from './pages/DraftsListPage';
import DraftEditorPage from './pages/DraftEditorPage';
import AnalyticsPage from './pages/AnalyticsPage';

const cn = (...inputs) => twMerge(clsx(inputs));

export const LoginDrawerContext = createContext({
  openLoginDrawer: () => {},
  closeLoginDrawer: () => {},
});

export const useLoginDrawer = () => useContext(LoginDrawerContext);

function Header({ isSidebarOpen, onToggleSidebar }) {
  const { user, currentWorkspace, logout } = useAuth();
  const { openLoginDrawer } = useLoginDrawer();
  // The landing story is dark and long, so its header matches and stays in reach.
  const isLanding = useLocation().pathname === '/';

  return (
    <header
      className={cn(
        'flex h-[74px] items-center justify-between border-b px-4 sm:px-6 lg:px-12',
        isLanding
          ? 'sticky top-0 z-40 border-white/10 bg-brand-obsidian text-white'
          : 'border-brand-line bg-brand-surface text-brand-obsidianCard'
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Hide navigation sidebar' : 'Show navigation sidebar'}
          aria-expanded={isSidebarOpen}
          title={isSidebarOpen ? 'Hide navigation' : 'Show navigation'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-white text-brand-obsidianCard shadow-xs transition hover:bg-brand-sageLight active:scale-95"
        >
          <PanelLeft
            size={18}
            className={cn('transition-transform duration-300', !isSidebarOpen && 'rotate-180')}
          />
        </button>

        <NavLink to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-lime text-brand-obsidian shadow-xs">
            <Check size={16} strokeWidth={2.5} />
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            BrandCheck
          </span>
          <span className="hidden sm:inline-block rounded-full border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-brand-forest">
            Polished before Published
          </span>
        </NavLink>
      </div>

      <div className={cn('flex items-center', user ? 'gap-2 sm:gap-4 lg:gap-6' : 'gap-6')}>
        {user ? (
          <>
            <NavLink
              to="/dashboard"
              className="hidden items-center gap-1.5 rounded-xl border border-brand-lime/40 bg-brand-obsidian px-3.5 py-1.5 text-xs font-bold text-brand-lime shadow-xs transition hover:bg-brand-charcoal md:inline-flex"
            >
              <LayoutDashboard size={14} />
              <span>Dashboard</span>
            </NavLink>
            {currentWorkspace && (
              <span className="hidden rounded-lg border border-brand-sage bg-brand-sageLight px-3 py-1 text-xs font-semibold text-brand-forest sm:inline-block">
                {currentWorkspace.name}
              </span>
            )}
            <span
              className={`rounded-full px-2 py-1 text-[10px] font-bold sm:px-3 sm:text-xs ${
                (currentWorkspace?.role || user.role) === 'ADMIN'
                  ? 'border border-brand-lime/40 bg-brand-obsidian text-brand-lime'
                  : (currentWorkspace?.role || user.role) === 'REVIEWER'
                  ? 'border border-brand-coral/30 bg-brand-coralWash text-brand-coralInk'
                  : 'border border-brand-sage bg-brand-sageLight text-brand-forest'
              }`}
            >
              {currentWorkspace?.role || user.role}
            </span>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-obsidian text-sm font-bold text-brand-lime">
                {user.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden text-sm font-semibold md:inline-block">
                {user.name}
              </span>
            </div>
            <button
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="flex items-center gap-1.5 rounded-xl border border-brand-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-obsidian transition hover:bg-brand-sageLight"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-6">
            <nav className="hidden items-center gap-6 text-sm font-medium lg:flex">
              <a href="#demo-studio" className="focus-ring rounded underline-offset-4 transition hover:underline">
                Explore demo
              </a>
              <a href="#workflow" className="focus-ring rounded underline-offset-4 transition hover:underline">
                Workflow
              </a>
              <a href="#approach" className="focus-ring rounded underline-offset-4 transition hover:underline">
                Our approach
              </a>
            </nav>
            <div className="flex items-center gap-1 sm:gap-3">
              <button
                type="button"
                onClick={openLoginDrawer}
                className={cn(
                  'focus-ring whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition sm:px-4',
                  isLanding ? 'hover:bg-white/10' : 'hover:bg-brand-sageLight'
                )}
              >
                Log in
              </button>
              <NavLink
                to="/signup"
                className="focus-ring whitespace-nowrap rounded-full bg-brand-lime px-4 py-2 text-sm font-bold text-brand-obsidianCard shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98]"
              >
                Sign up
              </NavLink>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function Sidebar({ isOpen, onClose }) {
  const { user, currentWorkspace } = useAuth();
  const { openLoginDrawer } = useLoginDrawer();
  const effectiveRole = currentWorkspace?.role || user?.role;

  const panelRef = useRef(null);
  useDialogFocus(panelRef, isOpen, onClose);

  const publicLinks = [
    { to: '/', label: 'Home', icon: Home },
    { onClick: openLoginDrawer, label: 'Log in', icon: FileText },
    { to: '/signup', label: 'Sign up', icon: BookOpen },
  ];

  const adminLinks = [
    { to: '/dashboard/admin', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/drafts', label: 'Drafts & Studio', icon: FileText },
    { to: '/analytics', label: 'Insights & Analytics', icon: TrendingUp },
    { to: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
    { to: '/invite', label: 'Invite Member', icon: UserPlus },
  ];

  const creatorLinks = [
    { to: '/dashboard/creator', label: 'Creator Dashboard', icon: LayoutDashboard },
    { to: '/drafts', label: 'My Drafts', icon: FileText },
    { to: '/analytics', label: 'Insights & Analytics', icon: TrendingUp },
    { to: '/knowledge-base', label: 'Brand Guidelines', icon: BookOpen },
  ];

  const reviewerLinks = [
    { to: '/dashboard/reviewer', label: 'Reviewer Dashboard', icon: CheckSquare },
    { to: '/drafts', label: 'Review Queue', icon: FileText },
    { to: '/analytics', label: 'Insights & Analytics', icon: TrendingUp },
    { to: '/knowledge-base', label: 'Brand Guidelines', icon: BookOpen },
  ];

  let authLinks = [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }];
  if (effectiveRole === 'ADMIN') {
    authLinks = adminLinks;
  } else if (effectiveRole === 'CREATOR') {
    authLinks = creatorLinks;
  } else if (effectiveRole === 'REVIEWER') {
    authLinks = reviewerLinks;
  }

  const links = user ? authLinks : publicLinks;

  return (
    <>
      {/* Backdrop overlay (matches LoginDrawer) */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-brand-obsidian/60 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Slide-over Left Navigation Drawer (mirrors LoginDrawer from the left) */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        data-lenis-prevent
        aria-label="Navigation drawer"
        // React 18 passes `inert` through as a plain attribute, so it needs a string.
        inert={isOpen ? undefined : ''}
        className={`fixed inset-y-0 left-0 z-50 flex w-full max-w-xs flex-col border-r border-brand-line bg-brand-paper p-6 shadow-2xl outline-none transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full'
        }`}
      >
        {/* Drawer Header with Close Button */}
        <div className="flex items-center justify-between border-b border-brand-line pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-lime text-brand-obsidian shadow-xs">
              <Check size={18} strokeWidth={2.5} />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-brand-obsidian">
                BrandCheck
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                {user ? currentWorkspace?.name || 'Workspace' : 'Navigation'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close navigation drawer"
            aria-label="Close navigation drawer"
            className="rounded-xl border border-brand-line bg-white p-2 text-brand-muted transition hover:bg-brand-sageLight hover:text-brand-obsidian active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Drawer Navigation */}
        <div className="flex-1 overflow-y-auto overscroll-contain py-5 pr-1">
          <nav className="space-y-1.5" aria-label="Main navigation">
            {links.map((link) => {
              const Icon = link.icon;
              if (link.onClick) {
                return (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      onClose();
                      link.onClick();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition duration-150 hover:bg-brand-sageLight hover:text-brand-obsidian"
                  >
                    <Icon size={18} />
                    {link.label}
                  </button>
                );
              }
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition duration-150',
                      isActive
                        ? 'bg-brand-obsidian text-white shadow-xs'
                        : 'text-slate-600 hover:bg-brand-sageLight hover:text-brand-obsidian'
                    )
                  }
                >
                  <Icon size={18} />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-8 rounded-2xl border border-brand-charcoal bg-brand-obsidian p-4 text-white shadow-md">
            <p className="text-sm font-bold text-white">Polished before Published</p>
            <p className="mt-1 text-xs leading-5 text-slate-300">
              AI suggestions support your review. Your team makes the final call.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function DashboardRedirect() {
  const { user, currentWorkspace } = useAuth();
  const effectiveRole = currentWorkspace?.role || user?.role || 'CREATOR';

  if (effectiveRole === 'ADMIN') {
    return <Navigate to="/dashboard/admin" replace />;
  } else if (effectiveRole === 'REVIEWER') {
    return <Navigate to="/dashboard/reviewer" replace />;
  }
  return <Navigate to="/dashboard/creator" replace />;
}

function AppContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLoginOpen = drawerOpen || searchParams.get('login') === 'true';

  const openLoginDrawer = () => {
    setDrawerOpen(true);
  };

  const closeLoginDrawer = () => {
    setDrawerOpen(false);
    if (searchParams.get('login')) {
      searchParams.delete('login');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  return (
    <LoginDrawerContext.Provider value={{ openLoginDrawer, closeLoginDrawer }}>
      <div className="min-h-screen bg-brand-surface text-brand-obsidian">
        <Header isSidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />
        <main className="min-h-[calc(100vh-74px)] min-w-0 px-4 pt-1.5 pb-8 sm:px-8 sm:pt-2 sm:pb-12 lg:px-12">
          <Routes>
              {/* Public Routes - /login now redirects to /?login=true */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Navigate to="/?login=true" replace />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/accept-invitation" element={<AcceptInvitePage />} />
              <Route path="/invite/accept" element={<AcceptInvitePage />} />
              <Route path="/accept-invite" element={<AcceptInvitePage />} />

              {/* Protected Dashboard Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<DashboardRedirect />} />
                <Route
                  path="/dashboard/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/creator"
                  element={
                    <ProtectedRoute allowedRoles={['CREATOR', 'ADMIN']}>
                      <CreatorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/reviewer"
                  element={
                    <ProtectedRoute allowedRoles={['REVIEWER', 'ADMIN']}>
                      <ReviewerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/invite"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <InviteMemberPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
                <Route path="/drafts" element={<DraftsListPage />} />
                <Route path="/drafts/new" element={<DraftEditorPage />} />
                <Route path="/drafts/:id" element={<DraftEditorPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
              </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Global Slide-Over Left Navigation Drawer (Toggles from the Left) */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Global Slide-Over Login Drawer (Toggles from the Right) */}
        <LoginDrawer isOpen={isLoginOpen} onClose={closeLoginDrawer} />
      </div>
    </LoginDrawerContext.Provider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppToaster />
      <AppContent />
    </AuthProvider>
  );
}
