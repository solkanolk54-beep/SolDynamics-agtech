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
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0]">
      <div className="max-w-[1240px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 lg:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            onSwitchView('showcase');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-[15px] sm:text-xl font-display font-bold tracking-tight text-[#0F3D2E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B7A4B]"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475569]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('architecture')}
            className="hover:text-[#0F3D2E] hover:underline decoration-[#D9822B] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.platform}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('seasons')}
            className="hover:text-[#0F3D2E] hover:underline decoration-[#D9822B] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.seasons}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('roi')}
            className="hover:text-[#0F3D2E] hover:underline decoration-[#D9822B] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.roi}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('diagnosis')}
            className="hover:text-[#0F3D2E] hover:underline decoration-[#D9822B] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
          >
            {t.nav.diagnosis}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('command')}
            className={`hover:text-[#0F3D2E] hover:underline decoration-[#D9822B] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
              activeView === 'command' ? 'text-[#0F3D2E] font-semibold underline' : ''
            }`}
          >
            {t.nav.command}
          </button>
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer toggle */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchView(activeView === 'showcase' ? 'command' : 'showcase')}
            className="px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#1B7A4B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            {activeView === 'showcase' ? t.nav.ctaCommand : t.nav.ctaShowcase}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 rounded-lg text-[#0F172A] hover:bg-[#EEF3F0] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Slide Drawer with 48px touch targets */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 flex flex-col gap-1.5 shadow-lg"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('architecture')}
            className="text-start px-3.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F7F9F8] min-h-[48px] flex items-center"
          >
            {t.nav.platform}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('seasons')}
            className="text-start px-3.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F7F9F8] min-h-[48px] flex items-center"
          >
            {t.nav.seasons}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('roi')}
            className="text-start px-3.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F7F9F8] min-h-[48px] flex items-center"
          >
            {t.nav.roi}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('diagnosis')}
            className="text-start px-3.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F7F9F8] min-h-[48px] flex items-center"
          >
            {t.nav.diagnosis}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('command')}
            className="text-start px-3.5 rounded-lg text-sm font-semibold text-[#0F3D2E] bg-[#EEF3F0] min-h-[48px] flex items-center"
          >
            {t.nav.command}
          </button>
        </nav>
      )}
    </header>
  );
};
