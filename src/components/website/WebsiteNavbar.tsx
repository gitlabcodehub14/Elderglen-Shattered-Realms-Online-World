import React, { useState } from 'react';
import { Play, Menu, X } from 'lucide-react';
import { APP_NAME } from '../../version';

export type WebsiteTab = 'home' | 'downloads' | 'biomes' | 'realms';

interface WebsiteNavbarProps {
  activeTab: WebsiteTab;
  onSelectTab: (tab: WebsiteTab) => void;
  onPlayNow: () => void;
}

const NAV_ITEMS: Array<{ id: WebsiteTab; label: string }> = [
  { id: 'home', label: 'Overview' },
  { id: 'biomes', label: 'Biomes' },
  { id: 'realms', label: 'Realms' },
  { id: 'downloads', label: 'Downloads' },
];

export const WebsiteNavbar: React.FC<WebsiteNavbarProps> = ({
  activeTab,
  onSelectTab,
  onPlayNow,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (tab: WebsiteTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#070a0f]/90 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[68px] py-2.5 flex items-center justify-between gap-3 sm:gap-5 lg:gap-6">
        {/* Zone 1: Full Wrappable Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-left font-display font-bold text-xs sm:text-sm xl:text-base tracking-wide uppercase text-amber-400 hover:text-amber-300 transition-colors whitespace-normal break-words leading-snug max-w-[64%] sm:max-w-[380px] xl:max-w-none cursor-pointer"
        >
          {APP_NAME}
        </button>

        {/* Zone 2: Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-8 text-xs xl:text-sm font-semibold uppercase tracking-[0.14em]">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                activeTab === item.id
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Play CTA & Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onPlayNow}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-amber-500/15"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Play Now</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden min-h-[42px] min-w-[42px] p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="lg:hidden border-t border-white/[0.08] bg-[#090d14] px-4 sm:px-6 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
