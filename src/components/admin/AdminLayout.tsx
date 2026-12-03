import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Clock,
  ExternalLink,
  FileEdit,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  MessagesSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Stethoscope,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useClinicSite } from '../../context/ClinicSiteContext';
import { useTheme } from '../../context/ThemeContext';
import { Ripple, tap, useInputMode } from '../../interactions';
import { MOTION_DURATION, MOTION_EASE } from '../../motion';
import { getAdminSession, logoutAdmin } from '../../services/storage';
import { LeafEmblem } from '../Leaf';
import { WhatsAppIcon } from '../SocialIcons';
import { useToast } from './ToastContext';

interface AdminNavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/appointments', label: 'Appointments', icon: CalendarCheck2 },
  { to: '/admin/doctors', label: 'Doctors', icon: UserRound },
  { to: '/admin/services', label: 'Services & Depts', icon: Stethoscope },
  { to: '/admin/gallery', label: 'Gallery', icon: Images },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessagesSquare },
  { to: '/admin/whatsapp', label: 'WhatsApp Enquiries', icon: WhatsAppIcon },
  { to: '/admin/timings', label: 'Clinic Timings', icon: Clock },
  { to: '/admin/content', label: 'Website Content', icon: FileEdit },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminUser, setAdminUser] = useState('admin');
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useClinicSite();
  const { theme, toggleTheme } = useTheme();
  const { showSuccess } = useToast();
  const prefersReducedMotion = useReducedMotion();
  const { isFine } = useInputMode();

  useEffect(() => {
    document.documentElement.classList.remove('has-custom-cursor');
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    void getAdminSession().then((session) => {
      if (active && session?.username) {
        setAdminUser(session.username);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const activeTitle = useMemo(() => {
    const exact = ADMIN_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    );
    return exact?.label ?? 'Admin Console';
  }, [location.pathname]);

  const handleLogout = async () => {
    await logoutAdmin();
    showSuccess('Signed out of the clinic admin portal.');
    navigate('/admin/login', { replace: true });
  };

  const navSpring = prefersReducedMotion
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 430, damping: 34 };

  const renderNavLinks = (isCollapsed: boolean, scope: 'desktop' | 'mobile') => (
    <nav
      aria-label="Admin navigation"
      onMouseLeave={() => setHoveredNav(null)}
      className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto"
    >
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isHovered = isFine && hoveredNav === item.to;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={isCollapsed ? item.label : undefined}
            onMouseEnter={() => {
              if (isFine) setHoveredNav(item.to);
            }}
            onClick={() => tap()}
            className={({ isActive }) =>
              `relative block rounded-2xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                isActive
                  ? 'text-cream dark:text-ink'
                  : 'text-ink/80 dark:text-cream/80 hover:text-green-deep dark:hover:text-tan'
              }`
            }
          >
            {({ isActive }) => (
              <Ripple className="rounded-2xl">
                <motion.span
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl ${
                    isCollapsed ? 'justify-center' : ''
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId={`admin-sidebar-active-${scope}`}
                      transition={navSpring}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-2xl bg-green-deep dark:bg-tan shadow-sm"
                    />
                  ) : isHovered ? (
                    <motion.span
                      layoutId={`admin-sidebar-hover-${scope}`}
                      transition={navSpring}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-2xl bg-brown/8 dark:bg-tan/12"
                    />
                  ) : null}

                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  {!isCollapsed ? <span className="relative z-10 truncate">{item.label}</span> : null}
                </motion.span>
              </Ripple>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-cream dark:bg-[#16120e] text-ink dark:text-cream">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-brown/12 dark:border-tan/15 bg-white/60 dark:bg-[#1b1611] transition-[width] duration-200 ${
          collapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div
          className={`h-16 px-4 border-b border-brown/10 dark:border-tan/12 flex items-center ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 text-green-deep dark:text-tan min-w-0"
          >
            <LeafEmblem className="w-6 h-6 shrink-0" />
            {!collapsed ? (
              <div className="min-w-0">
                <span className="block font-display text-base font-semibold truncate">
                  {settings.clinicName}
                </span>
                <span className="block text-[11px] text-ink/60 dark:text-cream/60">
                  Admin Console
                </span>
              </div>
            ) : null}
          </Link>
        </div>

        {renderNavLinks(collapsed, 'desktop')}

        <div className="p-3 border-t border-brown/10 dark:border-tan/12 space-y-2">
          <Link
            to="/"
            title={collapsed ? 'Public Website' : undefined}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold border border-brown/15 dark:border-tan/20 text-green-deep dark:text-tan hover:bg-tan/25 dark:hover:bg-tan/12 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!collapsed ? <span>View Public Site</span> : null}
          </Link>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-50 lg:hidden bg-ink/50 backdrop-blur-xs flex"
          >
            <motion.aside
              initial={{ x: prefersReducedMotion ? 0 : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: prefersReducedMotion ? 0 : '-100%' }}
              transition={{
                duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
                ease: MOTION_EASE,
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full flex flex-col bg-cream dark:bg-[#1b1611] border-r border-brown/15 dark:border-tan/20 shadow-earthy"
            >
              <div className="h-16 px-4 border-b border-brown/12 dark:border-tan/15 flex items-center justify-between">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 text-green-deep dark:text-tan"
                >
                  <LeafEmblem className="w-6 h-6 shrink-0" />
                  <span className="font-display text-base font-semibold">
                    {settings.clinicName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 flex items-center justify-center text-ink dark:text-cream"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNavLinks(false, 'mobile')}
              <div className="p-3 border-t border-brown/12 dark:border-tan/15 space-y-2">
                <Link
                  to="/"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold border border-brown/15 dark:border-tan/20 text-green-deep dark:text-tan hover:bg-tan/25"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>View Public Site</span>
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-brown/12 dark:border-tan/15 bg-cream/90 dark:bg-[#16120e]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => {
                tap();
                setMobileOpen(true);
              }}
              aria-label="Open admin menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25"
            >
              <Menu className="w-4 h-4" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => {
                tap();
                setCollapsed((prev) => !prev);
              }}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 dark:hover:bg-tan/12 transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </motion.button>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-ink dark:text-cream truncate">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-deep/10 dark:bg-tan/15 text-green-deep dark:text-tan">
              Signed in as {adminUser}
            </span>

            <motion.button
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => {
                tap();
                toggleTheme();
              }}
              aria-label="Toggle dark mode"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 dark:hover:bg-tan/15 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-tan" />
              ) : (
                <Moon className="w-4 h-4 text-green-deep" />
              )}
            </motion.button>

            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => {
                  tap();
                  void handleLogout();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-tan text-ink hover:bg-brown hover:text-cream transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </motion.button>
            </Ripple>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
