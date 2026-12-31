import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LogOutIcon, ShieldIcon } from './icons';
import type { IconComponent } from './icons';

export interface ZielNavItem {
  to: string;
  label: string;
  icon: IconComponent;
}

export interface ZielNavSection {
  label: string;
  items: ZielNavItem[];
}

function NavItem({ to, label, icon: Icon }: ZielNavItem) {
  return (
    <NavLink to={to} className={({ isActive }) => `pa-nav-link${isActive ? ' active' : ''}`}>
      <Icon />
      {label}
    </NavLink>
  );
}

/** Sidebar + sticky top bar used by both admin apps. Requires `<html class="pa">`. */
export function ZielShell({
  badge,
  home,
  sections,
  user,
  status,
  onLogout,
  children,
}: {
  badge: string;
  home: string;
  sections: ZielNavSection[];
  user: { title: string; subtitle: string };
  status: string;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const location = useLocation();
  const items = sections.flatMap((s) => s.items);
  const current = items.find((item) => location.pathname.startsWith(item.to));

  return (
    <div className="pa-shell">
      <aside className="pa-sidebar">
        <div className="pa-sidebar-brand">
          <NavLink to={home}>
            <img src="/brand/ziel-core-wordmark.png" alt="Ziel Core" />
          </NavLink>
          <span className="pa-chip">
            <ShieldIcon size={12} />
            {badge}
          </span>
        </div>
        <nav className="pa-nav">
          {sections.map((section) => (
            <div key={section.label} className="pa-nav-section">
              <div className="pa-nav-label">{section.label}</div>
              {section.items.map((item) => (
                <NavItem key={item.to} {...item} />
              ))}
            </div>
          ))}
        </nav>
        <div className="pa-user">
          <div className="pa-user-row">
            <span className="pa-initials">
              <ShieldIcon />
            </span>
            <div>
              <div className="pa-user-name">{user.title}</div>
              <div className="pa-user-sub">{user.subtitle}</div>
            </div>
          </div>
          <button type="button" className="pa-logout" onClick={onLogout}>
            <LogOutIcon />
            Log out
          </button>
        </div>
      </aside>

      <div className="pa-main-wrap">
        <header className="pa-topbar">
          <div className="pa-mobile-brand">
            <img src="/brand/ziel-core-wordmark.png" alt="Ziel Core" />
          </div>
          <div className="pa-crumbs">
            Ziel Core<span>/</span>
            <strong>{current?.label ?? 'Console'}</strong>
          </div>
          <span className="pa-live">
            <i />
            {status}
          </span>
          <nav className="pa-mobile-nav">
            {items.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </nav>
        </header>
        <div className="page">{children}</div>
      </div>
    </div>
  );
}
