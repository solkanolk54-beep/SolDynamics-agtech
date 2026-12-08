import React from 'react';
import { LanguageCode, TranslationBundle } from '../i18n/translations';
import { AreaUnit, CurrencyCode } from '../utils/agtechCalculations';

interface UtilityBarProps {
  t: TranslationBundle;
  language: LanguageCode;
  currency: CurrencyCode;
  areaUnit: AreaUnit;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeCurrency: (curr: CurrencyCode) => void;
  onChangeAreaUnit: (unit: AreaUnit) => void;
}

export const UtilityBar: React.FC<UtilityBarProps> = ({
  t,
  language,
  currency,
  areaUnit,
  onChangeLanguage,
  onChangeCurrency,
  onChangeAreaUnit,
}) => {
  return (
    <div className="bg-[#ECF0E8] border-b border-[#D7DFD1]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <span className="text-[#4E5D53] font-medium leading-relaxed">
          {t.hero.regionNote}
        </span>

        <div className="flex flex-wrap items-center gap-4">
          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[#4E5D53] font-medium">{t.utility.language}:</span>
            <div
              role="group"
              aria-label={t.utility.language}
              className="inline-flex items-center bg-[#DDE4D6] p-0.5 rounded-md"
            >
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'fr', label: 'FR' },
                  { code: 'ar', label: 'العربية' },
                ] as const
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLanguage(item.code)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === item.code
                      ? 'bg-[#163C29] text-white'
                      : 'text-[#16211B] hover:text-[#163C29]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Currency Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[#4E5D53] font-medium">{t.utility.currency}:</span>
            <div
              role="group"
              aria-label={t.utility.currency}
              className="inline-flex items-center bg-[#DDE4D6] p-0.5 rounded-md"
            >
              {(['DZD', 'EUR', 'USD'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => onChangeCurrency(curr)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    currency === curr
                      ? 'bg-white text-[#163C29] shadow-xs'
                      : 'text-[#16211B] hover:text-[#163C29]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          {/* Area Unit Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[#4E5D53] font-medium">{t.utility.areaUnit}:</span>
            <div
              role="group"
              aria-label={t.utility.areaUnit}
              className="inline-flex items-center bg-[#DDE4D6] p-0.5 rounded-md"
            >
              {(
                [
                  { code: 'ha', label: t.utility.hectares },
                  { code: 'acres', label: t.utility.acres },
                ] as const
              ).map((u) => (
                <button
                  key={u.code}
                  type="button"
                  onClick={() => onChangeAreaUnit(u.code)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    areaUnit === u.code
                      ? 'bg-white text-[#163C29] shadow-xs'
                      : 'text-[#16211B] hover:text-[#163C29]'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
