import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { SeasonKey, TranslationBundle } from '../i18n/translations';
import { CropCategory } from '../utils/agtechCalculations';

export interface QuotePrefillData {
  areaHectares: number;
  crop: CropCategory;
  season: SeasonKey;
  estimatedSavingsFormatted?: string;
  waterSavedM3?: number;
  transferredFromRoi?: boolean;
}

interface QuoteDiagnosisModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationBundle;
  prefill: QuotePrefillData;
}

const CROP_TO_OPENAPI: Record<CropCategory, string> = {
  olives: 'olive',
  orchards: 'orchard',
  cereals: 'wheat',
  greenhouse: 'greenhouse',
};

export const QuoteDiagnosisModal: React.FC<QuoteDiagnosisModalProps> = ({
  isOpen,
  onClose,
  t,
  prefill,
}) => {
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [region, setRegion] = useState('');
  const [crop, setCrop] = useState<CropCategory>(prefill.crop);
  const [areaHectares, setAreaHectares] = useState<number>(prefill.areaHectares);
  const [season, setSeason] = useState<SeasonKey>(prefill.season);
  const [challenge, setChallenge] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    quoteId: string;
    status: string;
    farmSummary: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCrop(prefill.crop);
      setAreaHectares(prefill.areaHectares);
      setSeason(prefill.season);
      setErrorMsg(null);
    }
  }, [isOpen, prefill.crop, prefill.areaHectares, prefill.season]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      fullName.trim().length < 2 ||
      contact.trim().length < 3 ||
      region.trim().length < 2 ||
      challenge.trim().length < 5 ||
      !Number.isFinite(areaHectares) ||
      areaHectares < 0.1
    ) {
      setErrorMsg(t.quoteModal.validationError);
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/v1/public/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          contact: contact.trim(),
          region: region.trim(),
          crop_type: CROP_TO_OPENAPI[crop],
          area_hectares: Number(areaHectares),
          season,
          primary_challenge: challenge.trim(),
        }),
      });
      if (!response.ok) {
        const errData = (await response.json().catch(() => null)) as { message?: string } | null;
        setErrorMsg(errData?.message || t.quoteModal.validationError);
        return;
      }
      const data = (await response.json()) as { quote_id: string; status: string };
      setConfirmed({
        quoteId: data.quote_id,
        status: data.status,
        farmSummary: `${region.trim()} · ${areaHectares} ha · ${t.roi.crops[crop]}`,
      });
    } catch {
      setErrorMsg(t.quoteModal.validationError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetModal = () => {
    setConfirmed(null);
    setFullName('');
    setContact('');
    setRegion('');
    setChallenge('');
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      data-testid="quote-diagnosis-modal"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E2E8F0] bg-[#F7F9F8]">
          <div>
            <h2 id="quote-modal-title" className="text-lg font-display font-bold text-[#0F172A]">
              {t.quoteModal.title}
            </h2>
            <p className="mt-1 text-xs text-[#475569]">{t.quoteModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.quoteModal.closeBtn}
            className="p-2 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {confirmed ? (
            <div className="space-y-5" data-testid="quote-modal-confirmation">
              <div className="rounded-xl border border-[#1B7A4B]/30 bg-[#EEF3F0] p-5 flex items-start gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-[#1B7A4B] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-display font-bold text-[#0F3D2E]">
                    {t.quoteModal.confirmationTitle}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    {t.quoteModal.confirmationSubtitle}
                  </p>
                </div>
              </div>

              <dl className="rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] text-sm">
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#475569]">{t.quoteModal.referenceId}</dt>
                  <dd className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                    {confirmed.quoteId}
                  </dd>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#475569]">{t.quoteModal.statusLabel}</dt>
                  <dd className="font-mono text-xs font-semibold text-[#1B7A4B] uppercase">
                    {confirmed.status}
                  </dd>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#475569]">{t.quoteModal.regionLabel}</dt>
                  <dd className="text-xs font-medium text-[#0F172A] tabular-nums">
                    {confirmed.farmSummary}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetModal}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer min-h-[44px]"
                >
                  {t.quoteModal.newRequestBtn}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  {t.quoteModal.closeBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {prefill.transferredFromRoi && (
                <div className="rounded-lg border border-[#D9822B]/35 bg-[#D9822B]/10 px-3.5 py-2.5 text-xs text-[#0F172A] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{t.quoteModal.transferredHint}</span>
                  {prefill.estimatedSavingsFormatted && (
                    <span className="font-mono font-bold text-[#9A5B1A] tabular-nums">
                      {prefill.estimatedSavingsFormatted}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="qm-fullname" className="block text-xs font-semibold text-[#0F172A]">
                    {t.quoteModal.fullNameLabel}
                  </label>
                  <input
                    id="qm-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.quoteModal.fullNamePlaceholder}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                </div>
                <div>
                  <label htmlFor="qm-contact" className="block text-xs font-semibold text-[#0F172A]">
                    {t.quoteModal.contactLabel}
                  </label>
                  <input
                    id="qm-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t.quoteModal.contactPlaceholder}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label htmlFor="qm-region" className="block text-xs font-semibold text-[#0F172A]">
                    {t.quoteModal.regionLabel}
                  </label>
                  <input
                    id="qm-region"
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder={t.quoteModal.regionPlaceholder}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                </div>
                <div>
                  <label htmlFor="qm-crop" className="block text-xs font-semibold text-[#0F172A]">
                    {t.quoteModal.cropLabel}
                  </label>
                  <select
                    id="qm-crop"
                    value={crop}
                    onChange={(e) => setCrop(e.target.value as CropCategory)}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  >
                    {(['olives', 'orchards', 'cereals', 'greenhouse'] as CropCategory[]).map((c) => (
                      <option key={c} value={c}>
                        {t.roi.crops[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="qm-area" className="block text-xs font-semibold text-[#0F172A]">
                    {t.quoteModal.areaLabel}
                  </label>
                  <input
                    id="qm-area"
                    type="number"
                    min={0.5}
                    max={50000}
                    step={0.5}
                    value={areaHectares}
                    onChange={(e) => setAreaHectares(Number(e.target.value))}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="qm-season" className="block text-xs font-semibold text-[#0F172A]">
                  {t.quoteModal.seasonLabel}
                </label>
                <select
                  id="qm-season"
                  value={season}
                  onChange={(e) => setSeason(e.target.value as SeasonKey)}
                  className="mt-1.5 w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                >
                  {(['spring', 'summer', 'autumn', 'winter'] as SeasonKey[]).map((sk) => (
                    <option key={sk} value={sk}>
                      {t.seasons.tabs[sk]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qm-challenge" className="block text-xs font-semibold text-[#0F172A]">
                  {t.quoteModal.challengeLabel}
                </label>
                <textarea
                  id="qm-challenge"
                  rows={3}
                  value={challenge}
                  onChange={(e) => setChallenge(e.target.value)}
                  placeholder={t.quoteModal.challengePlaceholder}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F7F9F8] cursor-pointer min-h-[44px]"
                >
                  {t.quoteModal.closeBtn}
                </button>
                <button
                  type="submit"
                  data-testid="quote-modal-submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  {isSubmitting ? t.quoteModal.submittingBtn : t.quoteModal.submitBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
