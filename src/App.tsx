/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CommandDashboard } from './components/CommandDashboard';
import { AppView, Header } from './components/Header';
import { ShowcasePortal } from './components/ShowcasePortal';
import { UtilityBar } from './components/UtilityBar';
import { INITIAL_FIELD_PACKETS } from './data/farmData';
import { LanguageCode, TRANSLATIONS } from './i18n/translations';
import {
  AreaUnit,
  CurrencyCode,
  FieldDiagnosisReport,
  FieldObservationPacket,
} from './utils/agtechCalculations';

const DIAGNOSTICS_STORAGE_KEY = 'soldsynamics_saved_diagnostics_v1';
const PACKETS_STORAGE_KEY = 'soldsynamics_field_packets_v1';
const PREFS_STORAGE_KEY = 'soldsynamics_prefs_v1';

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'showcase';
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'command' || params.get('autostart') === '1') {
    return 'command';
  }
  return 'showcase';
}

function readStoredDiagnostics(): FieldDiagnosisReport[] {
  try {
    const raw = window.localStorage.getItem(DIAGNOSTICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredPackets(): FieldObservationPacket[] {
  try {
    const raw = window.localStorage.getItem(PACKETS_STORAGE_KEY);
    if (!raw) return INITIAL_FIELD_PACKETS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_FIELD_PACKETS;
  } catch {
    return INITIAL_FIELD_PACKETS;
  }
}

function readStoredPrefs(): { language: LanguageCode; currency: CurrencyCode; areaUnit: AreaUnit } {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { language: 'en', currency: 'DZD', areaUnit: 'ha' };
    const parsed = JSON.parse(raw);
    return {
      language: parsed.language === 'fr' || parsed.language === 'ar' ? parsed.language : 'en',
      currency: parsed.currency === 'EUR' || parsed.currency === 'USD' ? parsed.currency : 'DZD',
      areaUnit: parsed.areaUnit === 'acres' ? 'acres' : 'ha',
    };
  } catch {
    return { language: 'en', currency: 'DZD', areaUnit: 'ha' };
  }
}

export default function App() {
  const initialPrefs = readStoredPrefs();
  const [language, setLanguage] = useState<LanguageCode>(initialPrefs.language);
  const [currency, setCurrency] = useState<CurrencyCode>(initialPrefs.currency);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(initialPrefs.areaUnit);
  const [activeView, setActiveView] = useState<AppView>(readInitialView);
  const [savedReports, setSavedReports] = useState<FieldDiagnosisReport[]>(readStoredDiagnostics);
  const [packets, setPackets] = useState<FieldObservationPacket[]>(readStoredPackets);

  const t = TRANSLATIONS[language];

  // Sync HTML dir & lang for native RTL / LTR layout
  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = language;
  }, [t.dir, language]);

  // Persist user preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ language, currency, areaUnit }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [language, currency, areaUnit]);

  // Persist saved field diagnostics
  useEffect(() => {
    try {
      window.localStorage.setItem(DIAGNOSTICS_STORAGE_KEY, JSON.stringify(savedReports));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedReports]);

  // Persist offline/synced field observation packets
  useEffect(() => {
    try {
      window.localStorage.setItem(PACKETS_STORAGE_KEY, JSON.stringify(packets));
    } catch {
      // Ignore storage quota errors
    }
  }, [packets]);

  const handleSaveReport = (report: FieldDiagnosisReport) => {
    setSavedReports((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
  };

  const handleDeleteReport = (id: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== id));
    fetch(`/api/v1/public/quotes/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {
      // Ignore network errors for locally cached diagnostics
    });
  };

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#0F172A]">
      <Header
        t={t}
        activeView={activeView}
        onSwitchView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateSection={handleNavigateSection}
      />

      <UtilityBar
        t={t}
        language={language}
        currency={currency}
        areaUnit={areaUnit}
        onChangeLanguage={setLanguage}
        onChangeCurrency={setCurrency}
        onChangeAreaUnit={setAreaUnit}
      />

      <div className="flex-1">
        {activeView === 'showcase' ? (
          <ShowcasePortal
            t={t}
            language={language}
            currency={currency}
            areaUnit={areaUnit}
            savedReports={savedReports}
            onSaveReport={handleSaveReport}
            onDeleteReport={handleDeleteReport}
            onOpenCommand={() => {
              setActiveView('command');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <CommandDashboard
            t={t}
            language={language}
            areaUnit={areaUnit}
            packets={packets}
            onUpdatePackets={setPackets}
          />
        )}
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#475569]">
          <div className="space-y-1">
            <p className="font-medium text-[#0F172A]">{t.footer.copyright}</p>
            <p className="font-mono text-[11px]">{t.footer.standards}</p>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[#475569] hover:text-[#0F3D2E] font-medium cursor-pointer"
          >
            {t.footer.backToTop}
          </button>
        </div>
      </footer>
    </div>
  );
}
