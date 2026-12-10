import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import gslLogo from '../assets/logos/gsl-logo.svg';
import noaaLogo from '../assets/logos/noaa-logo.svg';
import { BrandMark } from './BrandMark';
import { Button } from './Button';
import { Icon } from './Icon';
import type { Theme } from '../components/ThemeProvider';
import './SiteHeader.css';

export interface NavItem {
  label: string;
  /** In-app route. */
  to?: string;
  /** External destination (e.g. the submission survey). */
  href?: string;
}

export interface SiteHeaderProps {
  siteName: string;
  links: NavItem[];
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  submitLabel: string;
  submitUrl: string;
}

/**
 * Primary site navigation: NOAA/GSL identity lockup, wordmark, nav links, theme
 * toggle and the "Submit a Finding" CTA. On the landing page the wordmark is left
 * out, since the hero shows the full one.
 *
 * Two things were added on top of the design system component, both required by the
 * brief (§9.2): a mobile disclosure menu — the source was a single flex row that
 * overflows below ~900px, and the site has to work on a phone at AMS — and an
 * `aria-current` active state instead of an `active` string prop, so the current
 * page is announced rather than only shown as an ember underline.
 */
export function SiteHeader({
  siteName,
  links,
  theme,
  onThemeChange,
  submitLabel,
  submitUrl,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  // The landing page's hero carries the full FireHouse wordmark, so the header leaves
  // its own smaller one out there, and the page has one FireHouse logo.
  const onLanding = pathname === '/';

  // Close the mobile menu whenever the route changes.
  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      // Focus inside the drawer would fall to <body> when it unmounts, so it goes back
      // to the button that opened it.
      if (document.getElementById(menuId)?.contains(document.activeElement)) menuButton.current?.focus();
      setMenuOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, menuId]);

  function navLinkFor(link: NavItem) {
    if (link.href) {
      return (
        <a
          key={link.label}
          className="fh-header__link"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {link.label}
          <span className="fh-visually-hidden"> (opens in a new tab)</span>
        </a>
      );
    }

    const to = link.to ?? '/';

    // Links to an anchor within a page ("/#top-needs") share that page's pathname,
    // so NavLink would mark them active whenever the page is open — three highlighted
    // nav items at once. They get a plain Link and no active state.
    if (to.includes('#')) {
      return (
        <Link key={link.label} className="fh-header__link" to={to}>
          {link.label}
        </Link>
      );
    }

    return (
      <NavLink
        key={link.label}
        to={to}
        end={to === '/'}
        className={({ isActive }) => `fh-header__link${isActive ? ' fh-header__link--active' : ''}`}
      >
        {link.label}
      </NavLink>
    );
  }

  return (
    <header className="fh-header">
      <div className="fh-header__bar fh-container">
        {/* aria-label rather than extra hidden text: the logos are decorative and,
            except on the landing page, the wordmark is visible, so a hidden span would
            just make the link announce its own name twice. On the landing page the
            link shows only the NOAA and GSL logos, and the label still names where it
            goes. */}
        <Link
          to="/"
          className="fh-header__lockup"
          aria-label={`${siteName}, NOAA Global Systems Laboratory — home`}
        >
          <img src={noaaLogo} alt="" className="fh-header__logo-noaa" />
          <img src={gslLogo} alt="" className="fh-header__logo-gsl" />
          {!onLanding && (
            <>
              <span className="fh-header__divider" aria-hidden="true" />
              <span className="fh-header__brand">
                <BrandMark height={32} />
                <span className="fh-header__wordmark">{siteName}</span>
              </span>
            </>
          )}
        </Link>

        <nav className="fh-header__nav" aria-label="Primary">
          {links.map((link) => navLinkFor(link))}
        </nav>

        <div className="fh-header__actions">
          <button
            type="button"
            className="fh-header__icon-btn"
            aria-pressed={theme === 'dark'}
            onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
            <span className="fh-visually-hidden">
              {theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            </span>
          </button>

          <span className="fh-header__cta">
            <Button variant="accent" size="sm" iconLeft="plus" href={submitUrl}>
              {submitLabel}
            </Button>
          </span>

          <button
            ref={menuButton}
            type="button"
            className="fh-header__icon-btn fh-header__menu-btn"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name={menuOpen ? 'x' : 'menu'} size={18} />
            <span className="fh-visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id={menuId} className="fh-header__drawer">
          <nav className="fh-container fh-header__drawer-nav" aria-label="Primary, mobile">
            {links.map((link) => navLinkFor(link))}
            <Button variant="accent" size="md" iconLeft="plus" href={submitUrl}>
              {submitLabel}
            </Button>
          </nav>
        </div>
      )}
    </header>
  );
}
