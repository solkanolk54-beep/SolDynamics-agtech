import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Trash2 } from 'lucide-react';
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
  const [roiRtk, setRoiRtk] = useState<boolean>(true);
  const [roiVri, setRoiVri] = useState<boolean>(true);
  const [roiIot, setRoiIot] = useState<boolean>(true);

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

  const locale = language === 'fr' ? 'fr-FR' : language === 'ar' ? 'ar-DZ' : 'en-US';

  const roiResult = useMemo(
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

  const toggleDiagModule = (modId: HardwareModuleId) => {
    setDiagModules((prev) =>
      prev.includes(modId) ? prev.filter((item) => item !== modId) : [...prev, modId],
    );
  };

  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);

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
    <main className="bg-[#F6F7F4]">
      {/* Hero Split Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="text-[clamp(2.1rem,3.8vw,3.5rem)] leading-[1.12] font-display font-bold tracking-tight text-[#16211B] text-balance">
              {t.hero.headline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#4E5D53] leading-relaxed max-w-[60ch]">
              {t.hero.subheadline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onOpenCommand}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#163C29] hover:bg-[#1E5B3C] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <a
                href="#roi"
                className="text-sm font-semibold text-[#163C29] hover:text-[#1E5B3C] hover:underline decoration-[#C28E27] underline-offset-4 py-2 whitespace-nowrap shrink-0"
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-[#D7DFD1] bg-[#163C29]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_precision_tractor_1796766900788.jpg"
                  alt="Autonomous precision tractor operating with GNSS RTK guidance in olive grove and cereal plain"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white bg-gradient-to-br from-[#163C29] to-[#121D17]">
                  <span className="font-display text-xl font-semibold">SolDynbamics agtech GNSS RTK</span>
                  <span className="text-sm text-[#D7DFD1] mt-1">1.8 cm Autonomous Field Guidance</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Proof Strip */}
        <div className="mt-10 pt-8 border-t border-[#D7DFD1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {t.hero.kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col">
              <span className="text-3xl font-display font-bold text-[#163C29] tabular-nums">
                {kpi.value}
              </span>
              <span className="mt-1 text-sm font-semibold text-[#16211B]">{kpi.label}</span>
              <span className="mt-1 text-xs text-[#4E5D53] leading-relaxed">{kpi.context}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Hardware Pillars */}
      <section id="architecture" className="border-t border-[#D7DFD1] bg-white py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A6F1B]">
              {t.architecture.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#16211B] text-balance">
              {t.architecture.title}
            </h2>
            <p className="mt-3 text-base text-[#4E5D53] leading-relaxed">
              {t.architecture.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.architecture.pillars.map((pillar, idx) => (
              <article
                key={pillar.index}
                className="flex flex-col rounded-xl border border-[#D7DFD1] bg-[#F6F7F4] overflow-hidden"
              >
                <div className="aspect-[4/3] w-full bg-[#121D17] overflow-hidden">
                  {!pillarImgFailed[idx] ? (
                    <img
                      src={PILLAR_IMAGES[idx]}
                      alt={pillar.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setPillarImgFailed((prev) => ({ ...prev, [idx]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-white bg-gradient-to-br from-[#163C29] to-[#121D17] text-sm font-medium text-center">
                      {pillar.title}
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs font-semibold text-[#1E5B3C]">{pillar.index}</p>
                  <h3 className="mt-2 text-lg font-display font-semibold text-[#16211B]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#4E5D53] leading-relaxed flex-1">
                    {pillar.summary}
                  </p>
                  <p className="mt-4 pt-4 border-t border-[#D7DFD1] text-xs font-mono text-[#4E5D53]">
                    {pillar.spec}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Seasonal Workflow Selector */}
      <section id="seasons" className="border-t border-[#D7DFD1] bg-[#F6F7F4] py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A6F1B]">
              {t.seasons.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#16211B] text-balance">
              {t.seasons.title}
            </h2>
            <p className="mt-3 text-base text-[#4E5D53] leading-relaxed">
              {t.seasons.subtitle}
            </p>
          </div>

          {/* Segmented Season Filter Tabs */}
          <div
            role="tablist"
            aria-label={t.seasons.title}
            className="mt-8 flex flex-wrap sm:inline-flex gap-1.5 p-1.5 rounded-xl bg-[#E4E9DF] max-w-full"
          >
            {(['spring', 'summer', 'autumn', 'winter'] as SeasonKey[]).map((seasonKey) => (
              <button
                key={seasonKey}
                role="tab"
                type="button"
                aria-selected={activeSeason === seasonKey}
                onClick={() => setActiveSeason(seasonKey)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  activeSeason === seasonKey
                    ? 'bg-[#163C29] text-white shadow-xs'
                    : 'text-[#16211B] hover:bg-white/70'
                }`}
              >
                {t.seasons.tabs[seasonKey]}
              </button>
            ))}
          </div>

          {/* Season Protocol Panel (1-level flat elevation) */}
          <div
            role="tabpanel"
            className="mt-6 rounded-xl border border-[#D7DFD1] bg-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            <div className="lg:col-span-6">
              <h3 className="text-xl font-display font-bold text-[#16211B]">
                {seasonDetail.focusTitle}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-[#4E5D53] leading-relaxed">
                {seasonDetail.description}
              </p>

              <dl className="mt-6 pt-6 border-t border-[#D7DFD1] grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <dt className="text-xs text-[#4E5D53]">{t.seasons.labels.targetMoisture}</dt>
                  <dd className="mt-1 text-base font-mono font-semibold text-[#163C29] tabular-nums">
                    {seasonDetail.targetMoisture}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E5D53]">{t.seasons.labels.rtkTolerance}</dt>
                  <dd className="mt-1 text-base font-mono font-semibold text-[#163C29] tabular-nums">
                    {seasonDetail.rtkTolerance}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E5D53]">{t.seasons.labels.irrigationMode}</dt>
                  <dd className="mt-1 text-base font-semibold text-[#16211B]">
                    {seasonDetail.irrigationMode}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 lg:border-s lg:border-[#D7DFD1] lg:ps-8">
              <h4 className="text-sm font-semibold text-[#16211B]">
                {t.seasons.labels.protocolChecklist}
              </h4>
              <ul className="mt-4 space-y-3">
                {seasonDetail.checklist.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-[#16211B] leading-relaxed">
                    <span className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#ECF0E8] text-[#163C29] font-mono text-xs font-semibold shrink-0">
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
      <section id="roi" className="border-t border-[#D7DFD1] bg-white py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A6F1B]">
              {t.roi.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#16211B] text-balance">
              {t.roi.title}
            </h2>
            <p className="mt-3 text-base text-[#4E5D53] leading-relaxed">
              {t.roi.subtitle}
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-[#D7DFD1] bg-[#F6F7F4] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Controls */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="roi-hectares-range" className="text-sm font-semibold text-[#16211B]">
                    {t.roi.farmArea}
                  </label>
                  <span className="text-base font-mono font-bold text-[#163C29] tabular-nums">
                    {formatArea(roiHectares, areaUnit)}
                  </span>
                </div>
                <input
                  id="roi-hectares-range"
                  type="range"
                  min={5}
                  max={1000}
                  step={5}
                  value={roiHectares}
                  onChange={(e) => setRoiHectares(Number(e.target.value))}
                  className="mt-3 w-full accent-[#163C29] cursor-pointer"
                />
                <div className="mt-2 flex items-center justify-between text-xs font-mono text-[#4E5D53] tabular-nums">
                  <span>{formatArea(5, areaUnit)}</span>
                  <span>{formatArea(500, areaUnit)}</span>
                  <span>{formatArea(1000, areaUnit)}</span>
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#16211B]">{t.roi.cropType}</span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['olives', 'orchards', 'cereals', 'greenhouse'] as CropCategory[]).map((crop) => (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => setRoiCrop(crop)}
                      className={`px-3 py-2.5 rounded-lg text-sm font-medium text-start border transition-colors cursor-pointer min-h-[42px] ${
                        roiCrop === crop
                          ? 'bg-[#163C29] text-white border-[#163C29]'
                          : 'bg-white text-[#16211B] border-[#D7DFD1] hover:border-[#9EB09B]'
                      }`}
                    >
                      {t.roi.crops[crop]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#16211B]">
                  {t.roi.modulesTitle}
                </span>
                <div className="mt-2 space-y-2">
                  <label className="flex items-center gap-3 p-3 rounded-lg bg-white border border-[#D7DFD1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roiRtk}
                      onChange={(e) => setRoiRtk(e.target.checked)}
                      className="w-4 h-4 accent-[#163C29]"
                    />
                    <span className="text-sm text-[#16211B] font-medium">{t.roi.modules.rtk}</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg bg-white border border-[#D7DFD1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roiVri}
                      onChange={(e) => setRoiVri(e.target.checked)}
                      className="w-4 h-4 accent-[#163C29]"
                    />
                    <span className="text-sm text-[#16211B] font-medium">{t.roi.modules.vri}</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg bg-white border border-[#D7DFD1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roiIot}
                      onChange={(e) => setRoiIot(e.target.checked)}
                      className="w-4 h-4 accent-[#163C29]"
                    />
                    <span className="text-sm text-[#16211B] font-medium">{t.roi.modules.iot}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Live ROI Results */}
            <div className="lg:col-span-6 rounded-xl bg-[#163C29] text-white p-6 sm:p-8">
              <p className="text-xs font-medium text-[#D7DFD1]">{t.roi.results.annualSavings}</p>
              <p
                data-testid="roi-annual-savings"
                className="mt-2 text-3xl sm:text-4xl font-display font-bold text-[#F3C669] tabular-nums"
              >
                {formatCurrency(roiResult.annualSavingsConverted, currency, locale)}
              </p>

              <dl className="mt-6 pt-6 border-t border-white/15 grid grid-cols-2 gap-5">
                <div>
                  <dt className="text-xs text-[#D7DFD1]">{t.roi.results.waterSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {roiResult.waterSavedM3.toLocaleString(locale)} m³
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#D7DFD1]">{t.roi.results.fuelSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {roiResult.fuelSavedLiters.toLocaleString(locale)} L
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#D7DFD1]">{t.roi.results.fertilizerSaved}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {roiResult.fertilizerSavedKg.toLocaleString(locale)} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#D7DFD1]">{t.roi.results.overlapReduced}</dt>
                  <dd className="mt-1 text-lg font-mono font-semibold tabular-nums">
                    {roiResult.overlapReductionPct}%
                  </dd>
                </div>
              </dl>

              <div className="mt-6 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-xs text-[#D7DFD1]">{t.roi.results.kitEstimate}</span>
                  <span className="text-base font-mono font-semibold tabular-nums">
                    {formatCurrency(roiResult.kitInvestmentConverted, currency, locale)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#D7DFD1]">{t.roi.results.payback}</span>
                  <span className="text-base font-mono font-semibold text-[#F3C669] tabular-nums">
                    {roiResult.paybackMonths > 0
                      ? `${roiResult.paybackMonths} ${t.roi.results.monthsUnit}`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Field Diagnosis & Quote Engine */}
      <section id="diagnosis" className="border-t border-[#D7DFD1] bg-[#F6F7F4] py-14 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9A6F1B]">
              {t.diagnosis.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#16211B] text-balance">
              {t.diagnosis.title}
            </h2>
            <p className="mt-3 text-base text-[#4E5D53] leading-relaxed">
              {t.diagnosis.subtitle}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Validated Diagnosis Form */}
            <form
              onSubmit={handleDiagnosisSubmit}
              noValidate
              className="lg:col-span-5 rounded-xl border border-[#D7DFD1] bg-white p-6 space-y-5"
            >
              <div>
                <label htmlFor="diag-farm-name" className="block text-sm font-semibold text-[#16211B]">
                  {t.diagnosis.form.farmName}
                </label>
                <input
                  id="diag-farm-name"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder={t.diagnosis.form.farmNamePlaceholder}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
                />
                {formErrors.farmName && (
                  <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                    {t.diagnosis.errors[formErrors.farmName as keyof typeof t.diagnosis.errors]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="diag-email" className="block text-sm font-semibold text-[#16211B]">
                  {t.diagnosis.form.email}
                </label>
                <input
                  id="diag-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={t.diagnosis.form.emailPlaceholder}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
                />
                {formErrors.contactEmail && (
                  <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                    {t.diagnosis.errors[formErrors.contactEmail as keyof typeof t.diagnosis.errors]}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="diag-hectares" className="block text-sm font-semibold text-[#16211B]">
                    {t.diagnosis.form.hectares}
                  </label>
                  <input
                    id="diag-hectares"
                    type="number"
                    min={1}
                    max={50000}
                    value={diagHectares}
                    onChange={(e) => setDiagHectares(Number(e.target.value))}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm font-mono tabular-nums text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
                  />
                  {formErrors.hectares && (
                    <p role="alert" className="mt-1 text-xs text-red-700 font-medium">
                      {t.diagnosis.errors[formErrors.hectares as keyof typeof t.diagnosis.errors]}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="diag-crop" className="block text-sm font-semibold text-[#16211B]">
                    {t.diagnosis.form.crop}
                  </label>
                  <select
                    id="diag-crop"
                    value={diagCrop}
                    onChange={(e) => setDiagCrop(e.target.value as CropCategory)}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm bg-white text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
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
                <label htmlFor="diag-connectivity" className="block text-sm font-semibold text-[#16211B]">
                  {t.diagnosis.form.connectivity}
                </label>
                <select
                  id="diag-connectivity"
                  value={diagConnectivity}
                  onChange={(e) => setDiagConnectivity(e.target.value as ConnectivityProfile)}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm bg-white text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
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
                <label htmlFor="diag-terrain" className="block text-sm font-semibold text-[#16211B]">
                  {t.diagnosis.form.terrain}
                </label>
                <select
                  id="diag-terrain"
                  value={diagTerrain}
                  onChange={(e) => setDiagTerrain(e.target.value as TerrainProfile)}
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#C7D2C0] text-sm bg-white text-[#16211B] focus:outline-2 focus:outline-[#1E5B3C]"
                >
                  {(['flat', 'terraced', 'sloped'] as TerrainProfile[]).map((terr) => (
                    <option key={terr} value={terr}>
                      {t.diagnosis.terrainOptions[terr]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#16211B]">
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
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium text-start cursor-pointer min-h-[40px] ${
                          checked
                            ? 'bg-[#ECF0E8] border-[#163C29] text-[#163C29]'
                            : 'bg-white border-[#D7DFD1] text-[#16211B] hover:border-[#9EB09B]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#163C29] text-white' : 'border border-[#C7D2C0]'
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
                  className="px-5 py-2.5 rounded-lg bg-[#163C29] hover:bg-[#1E5B3C] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  {t.diagnosis.form.submitBtn}
                </button>
                <button
                  type="button"
                  onClick={handleResetDiagnosis}
                  className="px-4 py-2.5 rounded-lg border border-[#C7D2C0] bg-white hover:bg-[#F6F7F4] text-[#16211B] text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
                >
                  {t.diagnosis.form.resetBtn}
                </button>
              </div>
            </form>

            {/* Engineering Diagnosis Report + Saved History */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-[#D7DFD1] bg-white p-6">
                {!activeReport ? (
                  <div className="py-10 text-center max-w-md mx-auto">
                    <h3 className="text-lg font-display font-semibold text-[#16211B]">
                      {t.diagnosis.report.emptyTitle}
                    </h3>
                    <p className="mt-2 text-sm text-[#4E5D53] leading-relaxed">
                      {t.diagnosis.report.emptyBody}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#D7DFD1]">
                      <div>
                        <p className="text-xs font-mono text-[#4E5D53]">
                          {t.diagnosis.report.reportHeader} · {activeReport.id}
                        </p>
                        <h3 className="mt-1 text-xl font-display font-bold text-[#16211B]">
                          {activeReport.farmName}
                        </h3>
                        <p className="mt-1 text-xs text-[#4E5D53]">
                          {activeReport.contactEmail} · {formatArea(activeReport.hectares, areaUnit)}{' '}
                          · {t.roi.crops[activeReport.crop]}
                        </p>
                      </div>
                      <div className="text-end">
                        <span className="block text-xs text-[#4E5D53]">
                          {t.diagnosis.report.estimatedQuote}
                        </span>
                        <span className="text-2xl font-display font-bold text-[#163C29] tabular-nums">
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
                        <dt className="text-xs text-[#4E5D53]">{t.diagnosis.report.topologyLabel}</dt>
                        <dd className="mt-1 text-sm font-medium text-[#16211B]">
                          {t.diagnosis.report.topologies[activeReport.rtkTopology]}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#4E5D53]">{t.diagnosis.report.syncLabel}</dt>
                        <dd className="mt-1 text-sm font-medium text-[#16211B]">
                          {t.diagnosis.report.syncModes[activeReport.edgeSyncMode]}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6">
                      <h4 className="text-sm font-semibold text-[#16211B]">
                        {t.diagnosis.report.bomTitle}
                      </h4>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-[#D7DFD1] text-xs text-[#4E5D53] text-start">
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
                          <tbody className="divide-y divide-[#ECEFE8]">
                            {activeReport.hardwareBom.map((item) => (
                              <tr key={item.sku} className="h-10">
                                <td className="py-2 pe-3 font-mono text-xs text-[#4E5D53] whitespace-nowrap">
                                  {item.sku}
                                </td>
                                <td className="py-2 pe-3 text-[#16211B]">
                                  {t.diagnosis.report.bomNames[item.nameKey] ?? item.nameKey}
                                </td>
                                <td className="py-2 pe-3 text-end font-mono tabular-nums text-[#16211B]">
                                  {item.quantity}
                                </td>
                                <td className="py-2 text-end font-mono tabular-nums font-medium text-[#16211B] whitespace-nowrap">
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
              <div className="rounded-xl border border-[#D7DFD1] bg-white p-6">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-display font-semibold text-[#16211B]">
                    {t.diagnosis.savedTitle}
                  </h3>
                  <span className="text-xs font-mono text-[#4E5D53] tabular-nums">
                    {savedReports.length}
                  </span>
                </div>

                {savedReports.length === 0 ? (
                  <p className="mt-3 text-sm text-[#4E5D53]">{t.diagnosis.savedEmpty}</p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#ECEFE8]" data-testid="saved-diagnostics-list">
                    {savedReports.map((rep) => (
                      <li
                        key={rep.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#16211B]">{rep.farmName}</p>
                          <p className="text-xs text-[#4E5D53] font-mono tabular-nums">
                            {rep.id} · {formatArea(rep.hectares, areaUnit)} ·{' '}
                            {t.roi.crops[rep.crop]}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveReport(rep)}
                            className="px-3 py-1.5 rounded-md border border-[#D7DFD1] hover:border-[#9EB09B] text-xs font-medium text-[#163C29] cursor-pointer"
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
                            className="p-1.5 rounded-md text-[#4E5D53] hover:text-red-700 hover:bg-red-50 cursor-pointer"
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
    </main>
  );
};
