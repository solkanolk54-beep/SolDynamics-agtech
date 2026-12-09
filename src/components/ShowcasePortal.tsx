import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Check, FileSpreadsheet, Trash2 } from 'lucide-react';
import { LanguageCode, SeasonKey, TranslationBundle } from '../i18n/translations';
import {
  AreaUnit,
  calculateRoiSavings,
  ConnectivityProfile,
  convertFromEur,
  CropCategory,
  CurrencyCode,
  DiagnosisValidationErrors,
  FieldDiagnosisReport,
  formatArea,
  formatCurrency,
  generateFieldDiagnosis,
  HardwareModuleId,
  TerrainProfile,
  validateDiagnosisForm,
} from '../utils/agtechCalculations';
import { QuoteDiagnosisModal, QuotePrefillData } from './QuoteDiagnosisModal';

interface ShowcasePortalProps {
  t: TranslationBundle;
  language: LanguageCode;
  currency: CurrencyCode;
  areaUnit: AreaUnit;
  savedReports: FieldDiagnosisReport[];
  onSaveReport: (report: FieldDiagnosisReport) => void;
  onDeleteReport: (id: string) => void;
  onOpenCommand: () => void;
}

const PILLAR_IMAGES = [
  '/src/assets/images/hardware_rtk_unit_1796766901989.jpg',
  '/src/assets/images/satellite_ndvi_field_1796766901438.jpg',
  '/src/assets/images/soil_iot_probe_1796766902045.jpg',
];

const ALL_MODULES: HardwareModuleId[] = [
  'rtk-steering',
  'iot-soil-mesh',
  'vri-irrigation',
  'ndvi-satellite',
];

const SEASON_MULTIPLIERS: Record<SeasonKey, number> = {
  spring: 1.0,
  summer: 1.12,
  autumn: 0.94,
  winter: 0.88,
};

export const ShowcasePortal: React.FC<ShowcasePortalProps> = ({
  t,
  language,
  currency,
  areaUnit,
  savedReports,
  onSaveReport,
  onDeleteReport,
  onOpenCommand,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [pillarImgFailed, setPillarImgFailed] = useState<Record<number, boolean>>({});

  // Seasonal workflow state
  const [activeSeason, setActiveSeason] = useState<SeasonKey>('spring');

  // ROI calculator state
  const [roiHectares, setRoiHectares] = useState<number>(120);
  const [roiCrop, setRoiCrop] = useState<CropCategory>('olives');
  const [roiSeason, setRoiSeason] = useState<SeasonKey>('spring');
  const [roiRtk, setRoiRtk] = useState<boolean>(true);
  const [roiVri, setRoiVri] = useState<boolean>(true);
  const [roiIot, setRoiIot] = useState<boolean>(true);

  // Smart Quote & Field Diagnosis Modal state
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefillData>({
    areaHectares: 120,
    crop: 'olives',
    season: 'spring',
    transferredFromRoi: false,
  });

  // Field Diagnosis Engine state
  const [farmName, setFarmName] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [diagHectares, setDiagHectares] = useState<number>(85);
  const [diagCrop, setDiagCrop] = useState<CropCategory>('olives');
  const [diagConnectivity, setDiagConnectivity] =
    useState<ConnectivityProfile>('offline-edge');
  const [diagTerrain, setDiagTerrain] = useState<TerrainProfile>('terraced');
  const [diagModules, setDiagModules] = useState<HardwareModuleId[]>([
    'rtk-steering',
    'iot-soil-mesh',
    'vri-irrigation',
  ]);
  const [formErrors, setFormErrors] = useState<DiagnosisValidationErrors>({});
  const [activeReport, setActiveReport] = useState<FieldDiagnosisReport | null>(
    () => savedReports[0] ?? null,
  );
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);

  const locale = language === 'fr' ? 'fr-FR' : language === 'ar' ? 'ar-DZ' : 'en-US';

  const baseRoiResult = useMemo(
    () =>
      calculateRoiSavings({
        hectares: roiHectares,
        crop: roiCrop,
        rtkEnabled: roiRtk,
        vriEnabled: roiVri,
        iotSoilEnabled: roiIot,
        currency,
      }),
    [roiHectares, roiCrop, roiRtk, roiVri, roiIot, currency],
  );

  const seasonalFactor = SEASON_MULTIPLIERS[roiSeason];
  const roiAnnualLow = Math.round(baseRoiResult.annualSavingsConverted * seasonalFactor * 0.95);
  const roiAnnualHigh = Math.round(baseRoiResult.annualSavingsConverted * seasonalFactor * 1.05);

  const handleOpenQuoteFromHero = () => {
    setQuotePrefill({
      areaHectares: roiHectares,
      crop: roiCrop,
      season: activeSeason,
      transferredFromRoi: false,
    });
    setQuoteModalOpen(true);
  };

  const handleTransferRoiToQuote = () => {
    const formattedRange = `${formatCurrency(roiAnnualLow, currency, locale)} – ${formatCurrency(
      roiAnnualHigh,
      currency,
      locale,
    )}`;
    setDiagHectares(roiHectares);
    setDiagCrop(roiCrop);
    setQuotePrefill({
      areaHectares: roiHectares,
      crop: roiCrop,
      season: roiSeason,
      estimatedSavingsFormatted: formattedRange,
      waterSavedM3: baseRoiResult.waterSavedM3,
      transferredFromRoi: true,
    });
    setQuoteModalOpen(true);
  };

  const toggleDiagModule = (modId: HardwareModuleId) => {
    setDiagModules((prev) =>
      prev.includes(modId) ? prev.filter((item) => item !== modId) : [...prev, modId],
    );
  };

  const handleDiagnosisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      farmName,
      contactEmail,
      hectares: diagHectares,
      crop: diagCrop,
      connectivity: diagConnectivity,
      terrain: diagTerrain,
      modules: diagModules,
      currency,
    };

    const validation = validateDiagnosisForm(input);
    setFormErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    setIsSubmittingQuote(true);
    try {
      const response = await fetch('/api/v1/public/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (response.ok) {
        const data = (await response.json()) as { quote?: FieldDiagnosisReport };
        if (data.quote) {
          setActiveReport(data.quote);
          onSaveReport(data.quote);
          return;
        }
      }
      const fallbackReport = generateFieldDiagnosis(input);
      setActiveReport(fallbackReport);
      onSaveReport(fallbackReport);
    } catch {
      const fallbackReport = generateFieldDiagnosis(input);
      setActiveReport(fallbackReport);
      onSaveReport(fallbackReport);
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  const handleResetDiagnosis = () => {
    setFarmName('');
    setContactEmail('');
    setDiagHectares(85);
    setDiagCrop('olives');
    setDiagConnectivity('offline-edge');
    setDiagTerrain('terraced');
    setDiagModules(['rtk-steering', 'iot-soil-mesh', 'vri-irrigation']);
    setFormErrors({});
  };

  const seasonDetail = t.seasons.details[activeSeason];

  return (
    <main className="bg-[#F7F9F8] pb-16 md:pb-0">
      {/* Hero Split Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.14] font-display font-bold tracking-tight text-[#0F172A] text-balance">
              {t.hero.headline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#475569] leading-relaxed max-w-[58ch]">
              {t.hero.subheadline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenCommand}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                data-testid="hero-request-quote-btn"
                onClick={handleOpenQuoteFromHero}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#1B7A4B] text-[#0F3D2E] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                <span>{t.hero.requestQuoteCta}</span>
              </button>
              <a
                href="#roi"
                className="text-sm font-semibold text-[#0F3D2E] hover:text-[#1B7A4B] hover:underline decoration-[#D9822B] underline-offset-4 py-2 px-1 whitespace-nowrap shrink-0"
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#0F3D2E] shadow-xs">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_precision_tractor_1796766900788.jpg"
                  alt="Autonomous precision tractor operating with GNSS RTK guidance in olive grove and cereal plain"
                  referrerPolicy="no-referrer"
                  decoding="async"
                  fetchPriority="high"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white bg-gradient-to-br from-[#0F3D2E] to-[#0F172A]">
                  <span className="font-display text-xl font-semibold">SolDynbamics agtech GNSS RTK</span>
                  <span className="text-sm text-[#E2E8F0] mt-1">1.8 cm Autonomous Field Guidance</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0F172A]/55 via-[#0F172A]/15 to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Proof Strip */}
        <div className="mt-10 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {t.hero.kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col">
              <span className="text-3xl font-display font-bold text-[#0F3D2E] tabular-nums">
                {kpi.value}
              </span>
              <span className="mt-1 text-sm font-semibold text-[#0F172A]">{kpi.label}</span>
              <span className="mt-1 text-xs text-[#475569] leading-relaxed">{kpi.context}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Hardware Pillars */}
      <section id="architecture" className="border-t border-[#E2E8F0] bg-white py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A5B1A]">
              {t.architecture.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] text-balance">
              {t.architecture.title}
            </h2>
            <p className="mt-3 text-base text-[#475569] leading-relaxed">
              {t.architecture.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.architecture.pillars.map((pillar, idx) => (
              <article
                key={pillar.index}
                className="ag-card-lift flex flex-col rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] hover:border-[#1B7A4B]/50 hover:shadow-sm overflow-hidden"
              >
                <div className="aspect-[4/3] w-full bg-[#0F172A] overflow-hidden">
                  {!pillarImgFailed[idx] ? (
                    <img
                      src={PILLAR_IMAGES[idx]}
                      alt={pillar.imageAlt}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={() => setPillarImgFailed((prev) => ({ ...prev, [idx]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-white bg-gradient-to-br from-[#0F3D2E] to-[#0F172A] text-sm font-medium text-center">
                      {pillar.title}
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs font-semibold text-[#1B7A4B]">{pillar.index}</p>
                  <h3 className="mt-2 text-lg font-display font-semibold text-[#0F172A]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed flex-1">
                    {pillar.summary}
                  </p>
                  <p className="mt-4 pt-4 border-t border-[#E2E8F0] text-xs font-mono text-[#475569]">
                    {pillar.spec}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Seasonal Workflow Selector */}
      <section id="seasons" className="border-t border-[#E2E8F0] bg-[#F7F9F8] py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A5B1A]">
              {t.seasons.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] text-balance">
              {t.seasons.title}
            </h2>
            <p className="mt-3 text-base text-[#475569] leading-relaxed">
              {t.seasons.subtitle}
            </p>
          </div>

          {/* Segmented Season Filter Tabs */}
          <div
            role="tablist"
            aria-label={t.seasons.title}
            className="mt-8 flex flex-wrap sm:inline-flex gap-1.5 p-1.5 rounded-xl bg-[#EEF3F0] border border-[#E2E8F0] max-w-full"
          >
            {(['spring', 'summer', 'autumn', 'winter'] as SeasonKey[]).map((seasonKey) => (
              <button
                key={seasonKey}
                role="tab"
                type="button"
                aria-selected={activeSeason === seasonKey}
                onClick={() => setActiveSeason(seasonKey)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] ${
                  activeSeason === seasonKey
                    ? 'bg-[#0F3D2E] text-white shadow-xs'
                    : 'text-[#0F172A] hover:bg-white'
                }`}
              >
                {t.seasons.tabs[seasonKey]}
              </button>
            ))}
          </div>

          {/* Season Protocol Panel */}
          <div
            role="tabpanel"
            className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-xs"
          >
            <div className="lg:col-span-6">
              <h3 className="text-xl font-display font-bold text-[#0F172A]">
                {seasonDetail.focusTitle}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
                {seasonDetail.description}
              </p>

              <dl className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <dt className="text-xs text-[#475569]">{t.seasons.labels.targetMoisture}</dt>
                  <dd className="mt-1 text-base font-mono font-semibold text-[#0F3D2E] tabular-nums">
                    {seasonDetail.targetMoisture}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">{t.seasons.labels.rtkTolerance}</dt>
                  <dd className="mt-1 text-base font-mono font-semibold text-[#0F3D2E] tabular-nums">
                    {seasonDetail.rtkTolerance}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">{t.seasons.labels.irrigationMode}</dt>
                  <dd className="mt-1 text-base font-semibold text-[#0F172A]">
                    {seasonDetail.irrigationMode}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 lg:border-s lg:border-[#E2E8F0] lg:ps-8">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                {t.seasons.labels.protocolChecklist}
              </h4>
              <ul className="mt-4 space-y-3">
                {seasonDetail.checklist.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-[#0F172A] leading-relaxed">
                    <span className="mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#EEF3F0] text-[#0F3D2E] font-mono text-xs font-semibold shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive ROI & Input Savings Calculator */}
      <section id="roi" className="border-t border-[#E2E8F0] bg-white py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A5B1A]">
              {t.roi.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] text-balance">
              {t.roi.title}
            </h2>
            <p className="mt-3 text-base text-[#475569] leading-relaxed">
              {t.roi.subtitle}
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Controls: Slider + Direct Numeric Input + Crop + Season + Modules */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="roi-hectares-range" className="text-sm font-semibold text-[#0F172A]">
                    {t.roi.farmArea}
                  </label>
                  <div className="flex items-center gap-2">
                    <label htmlFor="roi-hectares-input" className="sr-only">
                      {t.roi.exactHectaresInput}
                    </label>
                    <input
                      id="roi-hectares-input"
                      data-testid="roi-hectares-input"
                      type="number"
                      min={1}
                      max={50000}
                      value={roiHectares}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          setRoiHectares(Math.max(1, Math.min(50000, Math.round(val))));
                        }
                      }}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono font-bold text-[#0F3D2E] tabular-nums text-end focus:outline-2 focus:outline-[#1B7A4B]"
                    />
                    <span className="text-xs font-mono font-medium text-[#475569] tabular-nums">
                      ({formatArea(roiHectares, areaUnit)})
                    </span>
                  </div>
                </div>
                <input
                  id="roi-hectares-range"
                  type="range"
                  min={5}
                  max={1000}
                  step={5}
                  value={Math.min(1000, roiHectares)}
                  onChange={(e) => setRoiHectares(Number(e.target.value))}
                  className="mt-3 w-full accent-[#0F3D2E] cursor-pointer"
                />
                <div className="mt-2 flex items-center justify-between text-xs font-mono text-[#475569] tabular-nums">
                  <span>{formatArea(5, areaUnit)}</span>
                  <span>{formatArea(500, areaUnit)}</span>
                  <span>{formatArea(1000, areaUnit)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A]">{t.roi.cropType}</span>
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    {(['olives', 'orchards', 'cereals', 'greenhouse'] as CropCategory[]).map((crop) => (
                      <button
                        key={crop}
                        type="button"
                        onClick={() => setRoiCrop(crop)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium text-start border transition-colors cursor-pointer min-h-[40px] ${
                          roiCrop === crop
                            ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                            : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#1B7A4B]'
                        }`}
                      >
                        {t.roi.crops[crop]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="roi-season-select" className="block text-sm font-semibold text-[#0F172A]">
                    {t.roi.seasonType}
                  </label>
                  <select
                    id="roi-season-select"
                    value={roiSeason}
                    onChange={(e) => setRoiSeason(e.target.value as SeasonKey)}
                    className="mt-2 w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] min-h-[42px] focus:outline-2 focus:outline-[#1B7A4B]"
                  >
                    {(['spring', 'summer', 'autumn', 'winter'] as SeasonKey[]).map((sk) => (
                      <option key={sk} value={sk}>
                        {t.seasons.tabs[sk]}
                      </option>
                    ))}
                  </select>

                  <span className="mt-4 block text-sm font-semibold text-[#0F172A]">
                    {t.roi.modulesTitle}
                  </span>
                  <div className="mt-2 space-y-2">
                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={roiRtk}
                        onChange={(e) => setRoiRtk(e.target.checked)}
                        className="w-4 h-4 accent-[#0F3D2E]"
                      />
                      <span className="text-xs text-[#0F172A] font-medium">{t.roi.modules.rtk}</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={roiVri}
                        onChange={(e) => setRoiVri(e.target.checked)}
                        className="w-4 h-4 accent-[#0F3D2E]"
                      />
                      <span className="text-xs text-[#0F172A] font-medium">{t.roi.modules.vri}</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-[#E2E8F0] cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={roiIot}
                        onChange={(e) => setRoiIot(e.target.checked)}
                        className="w-4 h-4 accent-[#0F3D2E]"
                      />
                      <span className="text-xs text-[#0F172A] font-medium">{t.roi.modules.iot}</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Live ROI Results Card with Estimated Range & 1-Click Transfer to Quote Modal */}
            <div className="lg:col-span-6 rounded-2xl bg-[#0F3D2E] text-white p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#CBD5E1]">{t.roi.results.annualSavings}</p>
                  <p
                    data-testid="roi-annual-savings"
                    className="mt-1.5 text-3xl sm:text-4xl font-display font-bold text-[#F3C669] tabular-nums"
                  >
                    {formatCurrency(
                      Math.round(baseRoiResult.annualSavingsConverted * seasonalFactor),
                      currency,
                      locale,
                    )}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-[#F3C669] bg-white/10 border border-[#D9822B]/40 px-2.5 py-1 rounded-md">
                  {t.roi.results.estimatedRangeBadge}
                </span>
              </div>

              <p className="text-xs font-mono text-[#CBD5E1] tabular-nums">
                {formatCurrency(roiAnnualLow, currency, locale)} –{' '}
                {formatCurrency(roiAnnualHigh, currency, locale)}
              </p>

              <dl className="pt-5 border-t border-white/15 grid grid-cols-2 gap-5">
                <div>
                  <dt className="text-xs text-[#CBD5E1]">{t.roi.results.waterSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {Math.round(baseRoiResult.waterSavedM3 * seasonalFactor).toLocaleString(locale)} m³
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#CBD5E1]">{t.roi.results.fuelSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {baseRoiResult.fuelSavedLiters.toLocaleString(locale)} L
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#CBD5E1]">{t.roi.results.fertilizerSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {baseRoiResult.fertilizerSavedKg.toLocaleString(locale)} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#CBD5E1]">{t.roi.results.overlapReduced}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {baseRoiResult.overlapReductionPct}%
                  </dd>
                </div>
              </dl>

              <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-xs text-[#CBD5E1]">{t.roi.results.kitEstimate}</span>
                  <span className="text-base font-mono font-semibold tabular-nums">
                    {formatCurrency(baseRoiResult.kitInvestmentConverted, currency, locale)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#CBD5E1]">{t.roi.results.payback}</span>
                  <span className="text-base font-mono font-semibold text-[#F3C669] tabular-nums">
                    {baseRoiResult.paybackMonths > 0
                      ? `${baseRoiResult.paybackMonths} ${t.roi.results.monthsUnit}`
                      : '—'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                data-testid="roi-transfer-quote-btn"
                onClick={handleTransferRoiToQuote}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D9822B] hover:bg-[#c57221] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>{t.roi.results.transferToQuoteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Field Diagnosis & Quote Engine */}
      <section id="diagnosis" className="border-t border-[#E2E8F0] bg-[#F7F9F8] py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A5B1A]">
              {t.diagnosis.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0F172A] text-balance">
              {t.diagnosis.title}
            </h2>
            <p className="mt-3 text-base text-[#475569] leading-relaxed">
              {t.diagnosis.subtitle}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Validated Diagnosis Form */}
            <form
              onSubmit={handleDiagnosisSubmit}
              noValidate
              className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 shadow-xs"
            >
              <div>
                <label htmlFor="diag-farm-name" className="block text-sm font-semibold text-[#0F172A]">
                  {t.diagnosis.form.farmName}
                </label>
                <input
                  id="diag-farm-name"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder={t.diagnosis.form.farmNamePlaceholder}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                />
                {formErrors.farmName && (
                  <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                    {t.diagnosis.errors[formErrors.farmName as keyof typeof t.diagnosis.errors]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="diag-email" className="block text-sm font-semibold text-[#0F172A]">
                  {t.diagnosis.form.email}
                </label>
                <input
                  id="diag-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={t.diagnosis.form.emailPlaceholder}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                />
                {formErrors.contactEmail && (
                  <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                    {t.diagnosis.errors[formErrors.contactEmail as keyof typeof t.diagnosis.errors]}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="diag-hectares" className="block text-sm font-semibold text-[#0F172A]">
                    {t.diagnosis.form.hectares}
                  </label>
                  <input
                    id="diag-hectares"
                    type="number"
                    min={1}
                    max={50000}
                    value={diagHectares}
                    onChange={(e) => setDiagHectares(Number(e.target.value))}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  />
                  {formErrors.hectares && (
                    <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                      {t.diagnosis.errors[formErrors.hectares as keyof typeof t.diagnosis.errors]}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="diag-crop" className="block text-sm font-semibold text-[#0F172A]">
                    {t.diagnosis.form.crop}
                  </label>
                  <select
                    id="diag-crop"
                    value={diagCrop}
                    onChange={(e) => setDiagCrop(e.target.value as CropCategory)}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                  >
                    {(['olives', 'orchards', 'cereals', 'greenhouse'] as CropCategory[]).map(
                      (crop) => (
                        <option key={crop} value={crop}>
                          {t.roi.crops[crop]}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="diag-connectivity" className="block text-sm font-semibold text-[#0F172A]">
                  {t.diagnosis.form.connectivity}
                </label>
                <select
                  id="diag-connectivity"
                  value={diagConnectivity}
                  onChange={(e) => setDiagConnectivity(e.target.value as ConnectivityProfile)}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                >
                  {(['offline-edge', 'lte-4g', 'hybrid-sat'] as ConnectivityProfile[]).map(
                    (conn) => (
                      <option key={conn} value={conn}>
                        {t.diagnosis.connectivityOptions[conn]}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="diag-terrain" className="block text-sm font-semibold text-[#0F172A]">
                  {t.diagnosis.form.terrain}
                </label>
                <select
                  id="diag-terrain"
                  value={diagTerrain}
                  onChange={(e) => setDiagTerrain(e.target.value as TerrainProfile)}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white text-[#0F172A] focus:outline-2 focus:outline-[#1B7A4B]"
                >
                  {(['flat', 'terraced', 'sloped'] as TerrainProfile[]).map((terr) => (
                    <option key={terr} value={terr}>
                      {t.diagnosis.terrainOptions[terr]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#0F172A]">
                  {t.diagnosis.form.modules}
                </span>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_MODULES.map((modId) => {
                    const checked = diagModules.includes(modId);
                    return (
                      <button
                        key={modId}
                        type="button"
                        onClick={() => toggleDiagModule(modId)}
                        aria-pressed={checked}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium text-start cursor-pointer min-h-[42px] ${
                          checked
                            ? 'bg-[#EEF3F0] border-[#0F3D2E] text-[#0F3D2E]'
                            : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#1B7A4B]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#0F3D2E] text-white' : 'border border-[#CBD5E1]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span>{t.diagnosis.moduleOptions[modId]}</span>
                      </button>
                    );
                  })}
                </div>
                {formErrors.modules && (
                  <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                    {t.diagnosis.errors[formErrors.modules as keyof typeof t.diagnosis.errors]}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isSubmittingQuote}
                  className="px-5 py-2.5 rounded-lg bg-[#0F3D2E] hover:bg-[#1B7A4B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  {t.diagnosis.form.submitBtn}
                </button>
                <button
                  type="button"
                  onClick={handleResetDiagnosis}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F7F9F8] text-[#0F172A] text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
                >
                  {t.diagnosis.form.resetBtn}
                </button>
              </div>
            </form>

            {/* Engineering Diagnosis Report + Saved History */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                {!activeReport ? (
                  <div className="py-10 text-center max-w-md mx-auto">
                    <h3 className="text-lg font-display font-semibold text-[#0F172A]">
                      {t.diagnosis.report.emptyTitle}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                      {t.diagnosis.report.emptyBody}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                      <div>
                        <p className="text-xs font-mono text-[#475569]">
                          {t.diagnosis.report.reportHeader} · {activeReport.id}
                        </p>
                        <h3 className="mt-1 text-xl font-display font-bold text-[#0F172A]">
                          {activeReport.farmName}
                        </h3>
                        <p className="mt-1 text-xs text-[#475569]">
                          {activeReport.contactEmail} · {formatArea(activeReport.hectares, areaUnit)}{' '}
                          · {t.roi.crops[activeReport.crop]}
                        </p>
                      </div>
                      <div className="text-end">
                        <span className="block text-xs text-[#475569]">
                          {t.diagnosis.report.estimatedQuote}
                        </span>
                        <span className="text-2xl font-display font-bold text-[#0F3D2E] tabular-nums">
                          {formatCurrency(
                            convertFromEur(
                              activeReport.hardwareBom.reduce((s, b) => s + b.totalEur, 0),
                              currency,
                            ),
                            currency,
                            locale,
                          )}
                        </span>
                      </div>
                    </div>

                    <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <dt className="text-xs text-[#475569]">{t.diagnosis.report.topologyLabel}</dt>
                        <dd className="mt-1 text-sm font-medium text-[#0F172A]">
                          {t.diagnosis.report.topologies[activeReport.rtkTopology]}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#475569]">{t.diagnosis.report.syncLabel}</dt>
                        <dd className="mt-1 text-sm font-medium text-[#0F172A]">
                          {t.diagnosis.report.syncModes[activeReport.edgeSyncMode]}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6">
                      <h4 className="text-sm font-semibold text-[#0F172A]">
                        {t.diagnosis.report.bomTitle}
                      </h4>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-[#E2E8F0] text-xs text-[#475569] text-start">
                              <th className="py-2 pe-3 font-medium text-start">
                                {t.diagnosis.report.skuCol}
                              </th>
                              <th className="py-2 pe-3 font-medium text-start">
                                {t.diagnosis.report.itemCol}
                              </th>
                              <th className="py-2 pe-3 font-medium text-end">
                                {t.diagnosis.report.qtyCol}
                              </th>
                              <th className="py-2 font-medium text-end">
                                {t.diagnosis.report.subtotalCol}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0]/70">
                            {activeReport.hardwareBom.map((item) => (
                              <tr key={item.sku} className="h-10">
                                <td className="py-2 pe-3 font-mono text-xs text-[#475569] whitespace-nowrap">
                                  {item.sku}
                                </td>
                                <td className="py-2 pe-3 text-[#0F172A]">
                                  {t.diagnosis.report.bomNames[item.nameKey] ?? item.nameKey}
                                </td>
                                <td className="py-2 pe-3 text-end font-mono tabular-nums text-[#0F172A]">
                                  {item.quantity}
                                </td>
                                <td className="py-2 text-end font-mono tabular-nums font-medium text-[#0F172A] whitespace-nowrap">
                                  {formatCurrency(
                                    convertFromEur(item.totalEur, currency),
                                    currency,
                                    locale,
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Saved Diagnostics Persistence List */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-display font-semibold text-[#0F172A]">
                    {t.diagnosis.savedTitle}
                  </h3>
                  <span className="text-xs font-mono text-[#475569] tabular-nums">
                    {savedReports.length}
                  </span>
                </div>

                {savedReports.length === 0 ? (
                  <p className="mt-3 text-sm text-[#475569]">{t.diagnosis.savedEmpty}</p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#E2E8F0]" data-testid="saved-diagnostics-list">
                    {savedReports.map((rep) => (
                      <li
                        key={rep.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#0F172A]">{rep.farmName}</p>
                          <p className="text-xs text-[#475569] font-mono tabular-nums">
                            {rep.id} · {formatArea(rep.hectares, areaUnit)} ·{' '}
                            {t.roi.crops[rep.crop]}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveReport(rep)}
                            className="px-3 py-1.5 rounded-md border border-[#E2E8F0] hover:border-[#1B7A4B] text-xs font-medium text-[#0F3D2E] cursor-pointer min-h-[36px]"
                          >
                            {t.diagnosis.loadReport}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReport(rep.id);
                              if (activeReport?.id === rep.id) {
                                setActiveReport(null);
                              }
                            }}
                            aria-label={`${t.diagnosis.deleteReport} ${rep.farmName}`}
                            className="p-2 rounded-md text-[#475569] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Thumb-Friendly Sticky Mobile Action Bar (Calculator + Quote Request) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md px-4 py-2.5 flex items-center gap-2.5 shadow-lg">
        <a
          href="#roi"
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] min-h-[44px]"
        >
          <Calculator className="w-4 h-4 text-[#1B7A4B]" />
          <span>{t.nav.roi}</span>
        </a>
        <button
          type="button"
          onClick={handleOpenQuoteFromHero}
          className="flex-[1.5] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0F3D2E] text-white text-xs font-semibold min-h-[44px] cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{t.hero.requestQuoteCta}</span>
        </button>
      </div>

      <QuoteDiagnosisModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        t={t}
        prefill={quotePrefill}
      />
    </main>
  );
};
