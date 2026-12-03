import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldAlert, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { LeafEmblem } from '../../components/Leaf';
import { useToast } from '../../components/admin/ToastContext';
import { ADMIN_CREDENTIALS } from '../../config';
import { useClinicSite } from '../../context/ClinicSiteContext';
import { useTheme } from '../../context/ThemeContext';
import { tap } from '../../interactions';
import { getAdminSession, loginAdmin } from '../../services/storage';
import { useDocumentTitle } from '../../utils/useDocumentTitle';

export function AdminLoginPage() {
  useDocumentTitle('Admin Login');
  const navigate = useNavigate();
  const location = useLocation();
  const { settings } = useClinicSite();
  const { theme, toggleTheme } = useTheme();
  const { showSuccess } = useToast();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    document.documentElement.classList.remove('has-custom-cursor');
  }, []);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTarget =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';

  useEffect(() => {
    let active = true;
    void getAdminSession().then((session) => {
      if (active && session?.authenticated) {
        navigate('/admin', { replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (
        trimmedUser !== ADMIN_CREDENTIALS.username ||
        password !== ADMIN_CREDENTIALS.password
      ) {
        setError('Invalid username or password. Check the demo credentials below.');
        return;
      }

      await loginAdmin(trimmedUser);
      showSuccess('Welcome to the clinic admin console.');
      navigate(redirectTarget.startsWith('/admin') ? redirectTarget : '/admin', {
        replace: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream dark:bg-[#16120e] text-ink dark:text-cream px-4 py-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {settings.clinicName}</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-brown/15 dark:border-tan/20 text-ink dark:text-cream hover:bg-tan/25 dark:hover:bg-tan/15 transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-tan" />
          ) : (
            <Moon className="w-4 h-4 text-green-deep" />
          )}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md space-y-5">
          {/* Required Demo Notice Banner */}
          <div
            role="note"
            className="rounded-2xl border border-brown/30 dark:border-tan/35 bg-tan/45 dark:bg-brown-dark/60 px-4 py-3 flex items-start gap-3 text-sm text-brown-dark dark:text-tan"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">
                Demo login: replace with real authentication before launch.
              </p>
              <p className="text-xs opacity-85">
                Demo credentials: <span className="font-semibold">{ADMIN_CREDENTIALS.username}</span> /{' '}
                <span className="font-semibold">{ADMIN_CREDENTIALS.password}</span>
              </p>
            </div>
          </div>

          <section className="glass-panel rounded-3xl p-7 sm:p-9 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-green-deep/12 dark:bg-tan/18 text-green-deep dark:text-tan flex items-center justify-center mx-auto">
                <LeafEmblem className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
                Clinic Admin Login
              </h1>
              <p className="text-sm text-ink/75 dark:text-cream/75">
                Sign in to manage appointments, doctors, services, and website content.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-brown/35 dark:border-tan/35 bg-brown/10 dark:bg-tan/15 px-4 py-3 text-sm font-medium text-brown-dark dark:text-tan"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full px-4 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-ink/80 dark:text-cream/80 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-4 pr-11 py-2.5 rounded-2xl text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/55 dark:text-cream/55 hover:text-ink dark:hover:text-cream"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={submitting}
                whileTap={submitting || prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => tap()}
                className="w-full tan-pill-btn text-sm py-3 mt-2 disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              </motion.button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
