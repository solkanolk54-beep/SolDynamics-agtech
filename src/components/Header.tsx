import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';

export type AppView = 'showcase' | 'command';

interface HeaderProps {
  t: TranslationBundle;
  activeView: AppView;
  onSwitchView: (view: AppView) => void;
  onNavigateSection: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  activeView,
  onSwitchView,
  onNavigateSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (sectionId === 'command') {
      onSwitchView('command');
      return;
    }
    if (activeView !== 'showcase') {
      onSwitchView('showcase');
      setTimeout(() => {
        onNavigateSection(sectionId);
      }, 60);
    } else {
      onNavigateSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#D7DFD1]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            onSwitchView('showcase');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-base sm:text-xl font-display font-bold tracking-tight text-[#163C29] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E5B3C]"
        >
          {t.brand}
        </button>

        {/* Zone 2: 4–5 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4E5D53]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('architecture')}
            className="hover:text-[#163C29] hover:underline decoration-[#C28E27] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.platform}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('seasons')}
            className="hover:text-[#163C29] hover:underline decoration-[#C28E27] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.seasons}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('roi')}
            className="hover:text-[#163C29] hover:underline decoration-[#C28E27] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.roi}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('diagnosis')}
            className="hover:text-[#163C29] hover:underline decoration-[#C28E27] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.diagnosis}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('command')}
            className={`hover:text-[#163C29] hover:underline decoration-[#C28E27] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
              activeView === 'command' ? 'text-[#163C29] font-semibold underline' : ''
            }`}
          >
            {t.nav.command}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchView(activeView === 'showcase' ? 'command' : 'showcase')}
            className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#163C29] hover:bg-[#1E5B3C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {activeView === 'showcase' ? t.nav.ctaCommand : t.nav.ctaShowcase}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-[#16211B] hover:bg-[#ECF0E8] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#D7DFD1] bg-white px-4 py-3 flex flex-col gap-1"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('architecture')}
            className="text-start py-2.5 px-3 rounded-md text-sm font-medium text-[#16211B] hover:bg-[#F6F7F4]"
          >
            {t.nav.platform}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('seasons')}
            className="text-start py-2.5 px-3 rounded-md text-sm font-medium text-[#16211B] hover:bg-[#F6F7F4]"
          >
            {t.nav.seasons}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('roi')}
            className="text-start py-2.5 px-3 rounded-md text-sm font-medium text-[#16211B] hover:bg-[#F6F7F4]"
          >
            {t.nav.roi}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('diagnosis')}
            className="text-start py-2.5 px-3 rounded-md text-sm font-medium text-[#16211B] hover:bg-[#F6F7F4]"
          >
            {t.nav.diagnosis}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('command')}
            className="text-start py-2.5 px-3 rounded-md text-sm font-medium text-[#163C29] bg-[#ECF0E8]"
          >
            {t.nav.command}
          </button>
        </nav>
      )}
    </header>
  );
};
