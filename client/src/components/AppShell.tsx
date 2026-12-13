import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "./Logo";
import { hasSeenWelcome, resetWelcome, WelcomeIntro } from "./WelcomeIntro";
import { CookieConsent } from "./CookieConsent";
import { Faq } from "./Faq";
import { GlobalSearch } from "./GlobalSearch";
import { ThemeToggle } from "./ThemeToggle";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `nav-link rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-[var(--lavender)] text-[var(--brand-contrast)]" : "text-[var(--muted)] hover:bg-[var(--lavender)] hover:text-[var(--brand-contrast)]"}`;

export function AppShell() {
  const { loading, user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const [welcomeDismissed, setWelcomeDismissed] = useState(hasSeenWelcome);
  const showWelcome =
    !loading &&
    !user &&
    !welcomeDismissed &&
    (location.pathname === "/" || location.pathname === "/events");
  useEffect(() => {
    if (!open) return;
    mobileNav.current?.querySelector<HTMLElement>("a, button")?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", close);
    document.body.classList.add("navigation-open");
    return () => {
      document.removeEventListener("keydown", close);
      document.body.classList.remove("navigation-open");
    };
  }, [open]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const maximum = document.documentElement.scrollHeight - innerHeight;
        setScrollProgress(maximum > 0 ? Math.min(scrollY / maximum, 1) : 0);
        frame = 0;
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => {
      removeEventListener("scroll", update);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  const links = (
    <>
      <NavLink className={navClass} to="/">
        Discover
      </NavLink>
      {user && (
        <NavLink className={navClass} to="/bookings">
          My Bookings
        </NavLink>
      )}
      {user && (
        <NavLink className={navClass} to="/dashboard">
          Dashboard
        </NavLink>
      )}
      {user?.role === "admin" && (
        <NavLink className={navClass} to="/admin">
          Admin
        </NavLink>
      )}
    </>
  );
  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--text)]">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div
        className="scroll-progress"
        aria-hidden="true"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />
      {showWelcome && (
        <WelcomeIntro onDismiss={() => setWelcomeDismissed(true)} />
      )}
      <header className="site-header sticky top-0 z-40">
        <div className="header-row">
          <Logo />
          <nav
            aria-label="Primary"
            className="header-navigation hidden items-center gap-1 lg:flex"
          >
            {links}
          </nav>
          <div className="header-actions">
            <GlobalSearch />
            <div className="hidden items-center gap-2 lg:flex">
              <ThemeToggle />
              {user ? (
                <button onClick={logout} className="header-text-action">
                  Log out
                </button>
              ) : (
                <>
                  <Link className="header-text-action" to="/login">
                    Sign in
                  </Link>
                  <Link className="header-cta" to="/register">
                    Get started
                  </Link>
                </>
              )}
            </div>
            <button
              ref={menuButton}
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="header-icon-button lg:hidden"
            >
              <span aria-hidden="true" className="menu-icon">
                {open ? "×" : "☰"}
              </span>
            </button>
          </div>
        </div>
        {open && (
          <nav
            ref={mobileNav}
            aria-label="Mobile"
            className="mobile-navigation grid gap-1 lg:hidden"
            onClick={() => setOpen(false)}
          >
            {links}
            {user ? (
              <button
                onClick={logout}
                className="mt-2 rounded-lg border border-[var(--border)] px-3 py-2 text-left"
              >
                Log out
              </button>
            ) : (
              <>
                <NavLink className={navClass} to="/login">
                  Sign in
                </NavLink>
                <NavLink className={navClass} to="/register">
                  Register
                </NavLink>
              </>
            )}
            <ThemeToggle />
          </nav>
        )}
      </header>
      <div id="main-content" tabIndex={-1}>
        <Outlet />
      </div>
      {(location.pathname === "/" || location.pathname === "/events") && (
        <Faq />
      )}
      <footer className="site-footer border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <Logo label="Tixora footer home" />
          <p>Discover and book memorable events.</p>
          <nav aria-label="Footer" className="flex gap-4">
            <Link to="/">Events</Link>
            {user && <Link to="/bookings">Bookings</Link>}
            <Link to={user ? "/dashboard" : "/login"}>
              {user ? "Account" : "Sign in"}
            </Link>
            {!user &&
              (location.pathname === "/" ||
                location.pathname === "/events") && (
                <button
                  type="button"
                  onClick={() => {
                    resetWelcome();
                    setWelcomeDismissed(false);
                  }}
                >
                  Replay welcome
                </button>
              )}
          </nav>
        </div>
      </footer>
      {scrollProgress > 0.2 && (
        <button
          type="button"
          className="back-to-top"
          onClick={() =>
            scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
            })
          }
        >
          Back to top
        </button>
      )}
      <CookieConsent />
    </div>
  );
}
