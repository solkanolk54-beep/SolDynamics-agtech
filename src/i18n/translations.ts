import {
  ConnectivityProfile,
  CropCategory,
  HardwareModuleId,
  TerrainProfile,
  UserRole,
} from '../utils/agtechCalculations';

export type LanguageCode = 'en' | 'fr' | 'ar';
export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';

export interface TranslationBundle {
  dir: 'ltr' | 'rtl';
  brand: string;
  nav: {
    platform: string;
    seasons: string;
    roi: string;
    diagnosis: string;
    command: string;
    ctaCommand: string;
    ctaShowcase: string;
  };
  utility: {
    language: string;
    currency: string;
    areaUnit: string;
    hectares: string;
    acres: string;
  };
  hero: {
    regionNote: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    requestQuoteCta: string;
    kpis: Array<{
      value: string;
      label: string;
      context: string;
    }>;
  };
  architecture: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: Array<{
      index: string;
      title: string;
      summary: string;
      spec: string;
      imageAlt: string;
    }>;
  };
  seasons: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabs: Record<SeasonKey, string>;
    details: Record<
      SeasonKey,
      {
        focusTitle: string;
        description: string;
        targetMoisture: string;
        rtkTolerance: string;
        irrigationMode: string;
        checklist: string[];
      }
    >;
    labels: {
      targetMoisture: string;
      rtkTolerance: string;
      irrigationMode: string;
      protocolChecklist: string;
    };
  };
  roi: {
    eyebrow: string;
    title: string;
    subtitle: string;
    farmArea: string;
    exactHectaresInput: string;
    cropType: string;
    seasonType: string;
    modulesTitle: string;
    modules: {
      rtk: string;
      vri: string;
      iot: string;
    };
    results: {
      annualSavings: string;
      estimatedRangeBadge: string;
      waterSaved: string;
      fuelSaved: string;
      fertilizerSaved: string;
      overlapReduced: string;
      kitEstimate: string;
      payback: string;
      monthsUnit: string;
      transferToQuoteBtn: string;
    };
    crops: Record<CropCategory, string>;
  };
  quoteModal: {
    title: string;
    subtitle: string;
    transferredHint: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    regionLabel: string;
    regionPlaceholder: string;
    cropLabel: string;
    areaLabel: string;
    seasonLabel: string;
    challengeLabel: string;
    challengePlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    closeBtn: string;
    confirmationTitle: string;
    confirmationSubtitle: string;
    referenceId: string;
    statusLabel: string;
    newRequestBtn: string;
    validationError: string;
  };
  diagnosis: {
    eyebrow: string;
    title: string;
    subtitle: string;
    form: {
      farmName: string;
      farmNamePlaceholder: string;
      email: string;
      emailPlaceholder: string;
      hectares: string;
      crop: string;
      connectivity: string;
      terrain: string;
      modules: string;
      submitBtn: string;
      resetBtn: string;
    };
    connectivityOptions: Record<ConnectivityProfile, string>;
    terrainOptions: Record<TerrainProfile, string>;
    moduleOptions: Record<HardwareModuleId, string>;
    errors: {
      required_farm_name: string;
      invalid_email: string;
      invalid_hectares: string;
      required_modules: string;
    };
    report: {
      emptyTitle: string;
      emptyBody: string;
      reportHeader: string;
      topologyLabel: string;
      syncLabel: string;
      estimatedQuote: string;
      projectedSavings: string;
      paybackLabel: string;
      bomTitle: string;
      skuCol: string;
      itemCol: string;
      qtyCol: string;
      subtotalCol: string;
      topologies: {
        'base-lora': string;
        'ntrip-4g': string;
        'hybrid-gnss': string;
      };
      syncModes: {
        'sqlite-crdt-queue': string;
        'realtime-mqtt': string;
      };
      bomNames: Record<string, string>;
    };
    savedTitle: string;
    savedEmpty: string;
    loadReport: string;
    deleteReport: string;
  };
  command: {
    title: string;
    subtitle: string;
    parcelLabel: string;
    connectivityLabel: string;
    onlineState: string;
    offlineState: string;
    roleLabel: string;
    roles: Record<UserRole, string>;
    layersTitle: string;
    layers: {
      ndvi: string;
      abLines: string;
      irrigation: string;
      iotProbes: string;
    };
    mapControls: {
      startPass: string;
      pausePass: string;
      zoomIn: string;
      zoomOut: string;
      resetView: string;
    };
    telemetry: {
      title: string;
      rtkFix: string;
      rtkValue: string;
      canBus: string;
      canValue: string;
      soilMoisture: string;
      ecSalinity: string;
      flowRate: string;
    };
    offlineSync: {
      title: string;
      subtitle: string;
      noteLabel: string;
      notePlaceholder: string;
      logBtn: string;
      syncNowBtn: string;
      pendingCount: string;
      syncedLabel: string;
      queuedLabel: string;
      emptyNoteError: string;
      auditorLocked: string;
    };
    guidanceManager: {
      title: string;
      subtitle: string;
      lineNameLabel: string;
      lineNamePlaceholder: string;
      lineTypeLabel: string;
      swathWidthLabel: string;
      headingLabel: string;
      addLineBtn: string;
      addingBtn: string;
      retryQueuedBtn: string;
      queuedBadge: string;
      syncedBadge: string;
      replayBadge: string;
      loadingState: string;
      emptyState: string;
      auditorLocked: string;
      validationError: string;
      colName: string;
      colType: string;
      colSwath: string;
      colHeading: string;
      colSyncId: string;
      colStatus: string;
      lineTypes: {
        AB: string;
        A_PLUS: string;
        CONTOUR: string;
        CURVE: string;
      };
    };
    security: {
      title: string;
      rlsPolicy: string;
      mtlsStatus: string;
      mtlsDetail: string;
      exportGeoJson: string;
      calibrateRtk: string;
      modifyThresholds: string;
      allowed: string;
      restricted: string;
      exportedMessage: string;
      calibratedMessage: string;
    };
    workspace: {
      tabLive: string;
      tabSpecs: string;
      mqttTitle: string;
      mqttSubtitle: string;
      restTitle: string;
      restMethodCol: string;
      restPathCol: string;
      restGuardCol: string;
      schemaTitle: string;
      schemaSubtitle: string;
      liveCheckTitle: string;
      liveCheckHint: string;
      liveCheckBtn: string;
      liveCheckLoading: string;
      syncBatchConfirmed: string;
      monorepoTitle: string;
      monorepoSubtitle: string;
      openApiTitle: string;
      openApiSubtitle: string;
      downloadOpenApiBtn: string;
      redTeamBtn: string;
      redTeamAudit: {
        title: string;
        subtitle: string;
        runAuditBtn: string;
        exportAuditBtn: string;
        statusPending: string;
        statusPassed: string;
        categories: {
          multi_tenancy: string;
          iot_mqtt_hw: string;
          gis_offline_sync: string;
        };
        items: Array<{
          id: string;
          category: 'multi_tenancy' | 'iot_mqtt_hw' | 'gis_offline_sync';
          title: string;
        }>;
      };
    };
  };
  footer: {
    copyright: string;
    standards: string;
    backToTop: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    dir: 'ltr',
    brand: 'SolDynamics Agtech',
    nav: {
      platform: 'Architecture',
      seasons: 'Seasons',
      roi: 'ROI',
      diagnosis: 'Diagnosis',
      command: 'Field Command',
      ctaCommand: 'Open Field Command',
      ctaShowcase: 'Back to Portal',
    },
    utility: {
      language: 'Language',
      currency: 'Currency',
      areaUnit: 'Unit',
      hectares: 'Hectares',
      acres: 'Acres',
    },
    hero: {
      regionNote: 'Mediterranean & North Africa Field Precision · PostGIS + GNSS RTK + Offline Edge-Sync',
      headline: 'Centimeter-accurate field operations from olive grove to grain plain.',
      subheadline:
        'SolDynamics Agtech unifies GNSS RTK auto-steering hardware, multispectral NDVI satellite mapping, and solar IoT soil telemetry into one offline-resilient platform built for rural 3G/4G dead zones.',
      primaryCta: 'Launch Field Command',
      secondaryCta: 'Calculate Input Savings',
      requestQuoteCta: 'Request Diagnosis / Quote',
      kpis: [
        {
          value: '1.8 cm',
          label: 'RTK Pass Accuracy',
          context: 'Dual-band L1/L2 GNSS + LoRa base station',
        },
        {
          value: '34%',
          label: 'Irrigation Water Saved',
          context: 'Variable-rate drip valves + 6-depth moisture probes',
        },
        {
          value: '72 hrs',
          label: 'Offline Field Autonomy',
          context: 'Local SQLite CRDT queue with automatic edge sync',
        },
        {
          value: '11.5%',
          label: 'Fuel & Overlap Reduction',
          context: 'Automated AB-line CAN-Bus steering across seasons',
        },
      ],
    },
    architecture: {
      eyebrow: 'End-to-End Hardware & Spatial Stack',
      title: 'Three field-proven layers engineered for zero-connectivity reliability',
      subtitle:
        'Every tractor pass, soil probe reading, and satellite vigor index synchronizes deterministically between physical hardware and multi-tenant cloud GIS.',
      pillars: [
        {
          index: '01. Embedded GNSS & CAN-Bus Hardware',
          title: 'RTK Auto-Steering & Valve Control',
          summary:
            'IP67 anodized aluminum rover and LoRa 900 MHz base station delivering sub-2 cm AB guidance and ISO 11783 ISOBUS rate control even with zero cellular signal.',
          spec: 'NTRIP / LoRa 900 MHz · mTLS X.509 Hardware Identity',
          imageAlt: 'Ruggedized GNSS RTK receiver and industrial tractor guidance tablet',
        },
        {
          index: '02. Spatial Intelligence & PostGIS',
          title: 'Multispectral NDVI & Prescription Zones',
          summary:
            'Automated Sentinel-2 and UAV orthomosaic ingestion indexed in PostGIS to generate variable-rate spraying and drip irrigation prescription polygons.',
          spec: 'OGC GeoJSON · 10 m Multispectral Cadence · AB-Line Export',
          imageAlt: 'Aerial multispectral orthomosaic of irrigated orchards and crop fields',
        },
        {
          index: '03. Solar IoT Mesh & Edge Sync',
          title: 'Multi-Depth Soil & Micro-Climate Telemetry',
          summary:
            'Solar-powered LoRaWAN probes capture root-zone moisture, EC salinity, and canopy humidity every 15 minutes with local ring-buffer persistence.',
          spec: 'MQTT over TLS 1.3 · Offline SQLite Replay · 30-Day Battery',
          imageAlt: 'Solar-powered IoT soil moisture telemetry station in an olive orchard',
        },
      ],
    },
    seasons: {
      eyebrow: 'Agronomic Calendar Integration',
      title: 'Seasonal operational workflows tuned to Mediterranean & arid cycles',
      subtitle:
        'Select a season to inspect target soil thresholds, RTK implement tolerances, and automated field schedules.',
      tabs: {
        spring: 'Spring · Prep & Sowing',
        summer: 'Summer · Peak Irrigation',
        autumn: 'Autumn · Harvest & Pruning',
        winter: 'Winter · Soil & Fleet Audit',
      },
      details: {
        spring: {
          focusTitle: 'Seedbed Preparation & Precision Planting',
          description:
            'Lock straight and curved AB guidance lines before first tillage so planters, sprayers, and cultivators share exact sub-2 cm wheel tracks all year.',
          targetMoisture: '24% – 30% VWC',
          rtkTolerance: '±1.8 cm (RTK Fixed)',
          irrigationMode: 'Pre-emergence Pulse',
          checklist: [
            'Import PostGIS parcel boundaries and headland turn zones to cab tablet',
            'Calibrate CAN-Bus steering valve deadband on primary tillage tractor',
            'Generate early-season NDVI vigor baseline for nitrogen split-application',
          ],
        },
        summer: {
          focusTitle: 'Deficit Irrigation & Heat-Stress Mitigation',
          description:
            'Pair 6-depth soil moisture probes with thermal evapotranspiration indices to trigger variable-rate drip zones during nocturnal low-evaporation windows.',
          targetMoisture: '18% – 24% VWC',
          rtkTolerance: '±2.5 cm (Spray Passes)',
          irrigationMode: 'Nocturnal VRI Drip',
          checklist: [
            'Enforce root-zone EC salinity ceiling (< 2.2 dS/m) via automated flush cycles',
            'Dispatch foliar spray prescription maps to boom controllers at dawn',
            'Buffer all field operator scouting notes offline during valley 3G outages',
          ],
        },
        autumn: {
          focusTitle: 'Yield Mapping & Selective Harvest Logistics',
          description:
            'Track harvester passes, bin weights, and orchard block maturity directly onto parcel geometries for clean traceability and post-harvest fertilization.',
          targetMoisture: '15% – 21% VWC',
          rtkTolerance: '±2.0 cm (Row Tracking)',
          irrigationMode: 'Post-Harvest Recovery',
          checklist: [
            'Record harvest yield per parcel polygon with automated operator check-ins',
            'Compare end-of-season NDVI biomass against spring baseline for soil replenishment',
            'Flush orchard drip manifolds prior to winter dormancy',
          ],
        },
        winter: {
          focusTitle: 'Hardware Calibration & Security Key Rotation',
          description:
            'Perform firmware integrity verification, battery health diagnostics across solar IoT nodes, and renew mTLS device certificates before spring.',
          targetMoisture: '26% – 34% VWC',
          rtkTolerance: 'Base Station Survey',
          irrigationMode: 'Rain-Fed Standby',
          checklist: [
            'Re-survey static RTK LoRa base station coordinates and check antenna SWR',
            'Rotate mTLS X.509 client certificates on tractor gateways and IoT bridges',
            'Audit multi-tenant RLS access logs and archive annual GeoJSON shapefiles',
          ],
        },
      },
      labels: {
        targetMoisture: 'Target Soil Moisture',
        rtkTolerance: 'Guidance Tolerance',
        irrigationMode: 'Irrigation Strategy',
        protocolChecklist: 'Field Execution Checklist',
      },
    },
    roi: {
      eyebrow: 'Input & Payback Modeling',
      title: 'Interactive ROI & Input Savings Calculator',
      subtitle:
        'Estimate annual water, diesel, and fertilizer savings from RTK pass accuracy and variable-rate irrigation.',
      farmArea: 'Cultivated Area',
      exactHectaresInput: 'Exact Hectares',
      cropType: 'Primary Crop Profile',
      seasonType: 'Target Season',
      modulesTitle: 'Active SolDynamics Agtech Modules',
      modules: {
        rtk: 'GNSS RTK Auto-Steering (1.8 cm)',
        vri: 'Variable-Rate Irrigation Valves',
        iot: 'Solar IoT Soil Probe Mesh',
      },
      results: {
        annualSavings: 'Projected Annual Savings',
        estimatedRangeBadge: 'Estimated range (±5% seasonal variance)',
        waterSaved: 'Water Conserved / Year',
        fuelSaved: 'Diesel Fuel Saved / Year',
        fertilizerSaved: 'Fertilizer & Inputs Saved',
        overlapReduced: 'Pass Overlap Eliminated',
        kitEstimate: 'Estimated Hardware Kit',
        payback: 'Estimated Payback Period',
        monthsUnit: 'months',
        transferToQuoteBtn: 'Request Diagnosis with These Figures',
      },
      crops: {
        olives: 'Olive Groves',
        orchards: 'Fruit Orchards',
        cereals: 'Cereal & Grain Plains',
        greenhouse: 'Protected Greenhouses',
      },
    },
    quoteModal: {
      title: 'Request Field Diagnosis & Quote',
      subtitle: 'Submit your farm details for an engineering topology plan and localized deployment quote.',
      transferredHint: 'Pre-filled with your active ROI calculator estimate.',
      fullNameLabel: 'Full Name or Cooperative',
      fullNamePlaceholder: 'e.g. Karim Benali',
      contactLabel: 'Phone or Email',
      contactPlaceholder: '+213 550 00 00 00 or ops@domain.dz',
      regionLabel: 'Wilaya / Agricultural Region',
      regionPlaceholder: 'e.g. Mila · Beni Haroun',
      cropLabel: 'Crop Profile',
      areaLabel: 'Area (Hectares)',
      seasonLabel: 'Target Season',
      challengeLabel: 'Primary Field Challenge',
      challengePlaceholder: 'e.g. Deficit irrigation control and AB-line guidance on terraced slopes',
      submitBtn: 'Submit Diagnosis Request',
      submittingBtn: 'Submitting...',
      closeBtn: 'Close',
      confirmationTitle: 'Diagnosis Request Confirmed',
      confirmationSubtitle: 'Your agricultural telemetry and ROI profile has been queued for our field engineering team.',
      referenceId: 'Reference ID',
      statusLabel: 'Queue Status',
      newRequestBtn: 'Submit Another Request',
      validationError: 'Please complete your name, contact, region, and challenge (at least 5 characters).',
    },
    diagnosis: {
      eyebrow: 'Architecture & BOM Generator',
      title: 'Dynamic Field Diagnosis & Quote Engine',
      subtitle:
        'Specify your farm geometry, terrain, and rural connectivity profile to generate a tailored hardware bill of materials and edge-sync architecture.',
      form: {
        farmName: 'Farm or Cooperative Name',
        farmNamePlaceholder: 'e.g. Atlas Olive Estate',
        email: 'Operations Email',
        emailPlaceholder: 'agronomy@estate.dz',
        hectares: 'Total Area (Hectares)',
        crop: 'Crop Type',
        connectivity: 'Field Connectivity Profile',
        terrain: 'Terrain Topography',
        modules: 'Required Hardware & Intelligence Modules',
        submitBtn: 'Generate Field Diagnosis',
        resetBtn: 'Reset Form',
      },
      connectivityOptions: {
        'offline-edge': 'Low / Dead-Zone 3G (Offline-First Edge Sync)',
        'lte-4g': 'Reliable 4G/LTE Coverage (NTRIP + MQTT)',
        'hybrid-sat': 'Remote Basin (Hybrid LoRa + Satellite Backhaul)',
      },
      terrainOptions: {
        flat: 'Flat Alluvial Plain',
        terraced: 'Terraced Hillsides & Groves',
        sloped: 'Steep Slopes (> 8% Grade)',
      },
      moduleOptions: {
        'rtk-steering': 'RTK Auto-Steering Kit',
        'iot-soil-mesh': 'IoT Soil Probe Mesh',
        'vri-irrigation': 'Variable-Rate Irrigation',
        'ndvi-satellite': 'Satellite NDVI Analytics',
      },
      errors: {
        required_farm_name: 'Enter a farm or cooperative name (at least 2 characters).',
        invalid_email: 'Enter a valid operations email address.',
        invalid_hectares: 'Area must be between 1 and 50,000 hectares.',
        required_modules: 'Select at least one hardware or intelligence module.',
      },
      report: {
        emptyTitle: 'Ready for Field Diagnosis',
        emptyBody:
          'Complete the farm profile on the left to generate a hardware BOM, RTK network topology, and localized investment quote.',
        reportHeader: 'Engineering Diagnosis Report',
        topologyLabel: 'Recommended RTK Topology',
        syncLabel: 'Edge Sync Protocol',
        estimatedQuote: 'Estimated Turnkey Kit',
        projectedSavings: 'Projected Annual Savings',
        paybackLabel: 'Payback Window',
        bomTitle: 'Hardware & Software Bill of Materials',
        skuCol: 'SKU',
        itemCol: 'Component',
        qtyCol: 'Qty',
        subtotalCol: 'Subtotal',
        topologies: {
          'base-lora': 'Dedicated LoRa 900 MHz RTK Base Station (No Cellular Needed)',
          'ntrip-4g': 'Cloud NTRIP Caster over 4G/LTE Cellular',
          'hybrid-gnss': 'Dual LoRa Local Base + Satellite Telemetry Backhaul',
        },
        syncModes: {
          'sqlite-crdt-queue': 'Offline SQLite CRDT Queue + Reconnect Batch Sync',
          'realtime-mqtt': 'Real-Time mTLS MQTT Stream + Local Ring Buffer',
        },
        bomNames: {
          bom_rtk_rover: 'SolDynamics Agtech RTK Rover & CAN-Bus Auto-Steer Kit',
          bom_rtk_base: 'IP67 Static RTK Base Station (LoRa 900 MHz, 12 km radius)',
          bom_soil_probe: 'Solar 6-Depth Soil Moisture & EC Telemetry Probe',
          bom_vri_controller: 'ISOBUS / Solenoid Variable-Rate Valve Controller',
          bom_ndvi_analytics: 'Annual Sentinel-2 NDVI & PostGIS Prescription License',
        },
      },
      savedTitle: 'Saved Field Diagnostics',
      savedEmpty: 'No saved diagnostics yet. Generated field diagnoses are stored locally for offline review.',
      loadReport: 'Inspect',
      deleteReport: 'Delete diagnostic',
    },
    command: {
      title: 'Farm Command & Spatial Intelligence',
      subtitle:
        'Live PostGIS parcel geometry, 2.5 cm AB guidance passes, offline edge-sync buffer, and multi-tenant RLS enforcement.',
      parcelLabel: 'Active Parcel',
      connectivityLabel: 'Field Link',
      onlineState: 'Online · 4G/LTE',
      offlineState: 'Offline · Edge Buffer',
      roleLabel: 'RBAC Role',
      roles: {
        owner: 'Farm Owner',
        agronomist: 'Lead Agronomist',
        operator: 'Tractor Operator',
        auditor: 'Ministry / CDC Auditor',
      },
      layersTitle: 'GIS Map Layers',
      layers: {
        ndvi: 'NDVI Multispectral',
        abLines: 'AB Guidance Lines',
        irrigation: 'VRI Zones',
        iotProbes: 'Soil Probes',
      },
      mapControls: {
        startPass: 'Start RTK Pass',
        pausePass: 'Pause RTK Pass',
        zoomIn: 'Zoom In',
        zoomOut: 'Zoom Out',
        resetView: 'Reset Extent',
      },
      telemetry: {
        title: 'Live Hardware & Soil Telemetry',
        rtkFix: 'GNSS Fix Status',
        rtkValue: 'RTK Fixed · 1.8 cm',
        canBus: 'CAN-Bus Steer Valve',
        canValue: 'Engaged · 0.3° Drift',
        soilMoisture: 'Root-Zone Moisture',
        ecSalinity: 'Soil EC Salinity',
        flowRate: 'VRI Manifold Flow',
      },
      offlineSync: {
        title: 'Offline-First Edge Sync Queue',
        subtitle:
          'Toggle Field Link offline to simulate dead-zone operation. Observations queue locally with SHA-256 checksums and sync on reconnect.',
        noteLabel: 'Scouting Observation Note',
        notePlaceholder: 'e.g. Verified drip pressure & frost check on Sector B',
        logBtn: 'Log Observation',
        syncNowBtn: 'Sync Edge Queue',
        pendingCount: 'Pending Sync',
        syncedLabel: 'Synced',
        queuedLabel: 'Queued Offline',
        emptyNoteError: 'Enter an observation note before logging.',
        auditorLocked: 'Read-only auditor role cannot create field scouting logs.',
      },
      guidanceManager: {
        title: 'Parcel & AB Guidance Manager',
        subtitle:
          'Inspect PostGIS LineStringZ tracks and register sub-2 cm AB lines with deterministic client_sync_id offline replay.',
        lineNameLabel: 'Guidance Track Name',
        lineNamePlaceholder: 'e.g. North Ridge Olive Row AB-02',
        lineTypeLabel: 'Track Geometry',
        swathWidthLabel: 'Swath Width (m)',
        headingLabel: 'Bearing (°)',
        addLineBtn: 'Register AB Line',
        addingBtn: 'Saving Track...',
        retryQueuedBtn: 'Sync Queued Tracks',
        queuedBadge: 'Queued Offline',
        syncedBadge: 'PostGIS Synced',
        replayBadge: 'Idempotent Replay',
        loadingState: 'Loading parcel guidance lines...',
        emptyState: 'No AB guidance lines recorded for this parcel yet.',
        auditorLocked: 'Auditor role is read-only; AB guidance modifications are restricted.',
        validationError: 'Enter a track name (2+ chars), swath width (0.2–60 m), and bearing (0–360°).',
        colName: 'Track Name',
        colType: 'Mode',
        colSwath: 'Swath',
        colHeading: 'Bearing',
        colSyncId: 'Sync Key',
        colStatus: 'State',
        lineTypes: {
          AB: 'Straight AB',
          A_PLUS: 'A+ Heading',
          CONTOUR: 'Contour',
          CURVE: 'Adaptive Curve',
        },
      },
      security: {
        title: 'Multi-Tenant RLS & Hardware mTLS',
        rlsPolicy: 'Active PostgreSQL RLS Scope',
        mtlsStatus: 'Gateway mTLS Identity',
        mtlsDetail: 'X.509 Verified · TLS 1.3 · Ed25519 Signed Firmware',
        exportGeoJson: 'Export Parcel GeoJSON',
        calibrateRtk: 'Calibrate RTK Offset',
        modifyThresholds: 'Update VRI Threshold',
        allowed: 'Permitted',
        restricted: 'Role Restricted',
        exportedMessage: 'GeoJSON boundary & NDVI layers exported for active parcel.',
        calibratedMessage: 'RTK antenna lever-arm offset calibrated (±0.2 cm).',
      },
      workspace: {
        tabLive: 'Live GIS & Telemetry',
        tabSpecs: 'API, MQTT & PostGIS Spec',
        mqttTitle: 'MQTT Broker Topic Taxonomy (TLS 1.3 + mTLS)',
        mqttSubtitle: 'Deterministic telemetry, command fail-safe bridges, and Last-Will status topics scoped by organization_id.',
        restTitle: 'REST API v1 Contract & Tenant RLS',
        restMethodCol: 'Method',
        restPathCol: 'Endpoint',
        restGuardCol: 'Guard / Policy',
        schemaTitle: 'PostgreSQL + PostGIS Multi-Tenant Schema',
        schemaSubtitle: 'GIST spatial indexing, time-partitioned telemetry, and row-level tenant isolation (db/schema.sql).',
        liveCheckTitle: 'Live Backend Endpoint Probe',
        liveCheckHint: 'Queries /api/v1/parcels and /api/v1/parcels/parcel-mila/ndvi from the running Express backend.',
        liveCheckBtn: 'Run Live API Check',
        liveCheckLoading: 'Querying /api/v1/*',
        syncBatchConfirmed: 'Offline batch committed to /api/v1/sync/batch',
        monorepoTitle: 'Monorepo Workspace Structure (soldynamics-agtech/)',
        monorepoSubtitle: 'Modular separation across client apps, core/GIS/MQTT microservices, firmware, shared packages, and Red Team harnesses.',
        openApiTitle: 'OpenAPI 3.1 Specification & Red Team Contract Probe',
        openApiSubtitle: 'Canonical openapi.yaml for TypeScript codegen plus live validation checks for GeoJSON limits, max_duration_sec, and idempotency_key replay.',
        downloadOpenApiBtn: 'Download openapi.yaml',
        redTeamBtn: 'Run Security & Contract Probe',
        redTeamAudit: {
          title: 'Red Team Penetration & Hardening Checklist (10 Controls)',
          subtitle: 'Live verification matrix covering tenant isolation, MQTT/mTLS hardware defense, and GeoJSON/edge-sync resilience.',
          runAuditBtn: 'Run 10-Point Red Team Audit',
          exportAuditBtn: 'Export Audit Report',
          statusPending: 'Ready to Verify',
          statusPassed: 'Verified',
          categories: {
            multi_tenancy: '1. Multi-Tenancy & Auth',
            iot_mqtt_hw: '2. IoT, MQTT & Hardware',
            gis_offline_sync: '3. GIS & Offline Sync',
          },
          items: [
            { id: 'idor_bola', category: 'multi_tenancy', title: 'IDOR / BOLA prevention on organization_id, parcel_id & device_id across REST/WS' },
            { id: 'rls_tables', category: 'multi_tenancy', title: 'PostgreSQL Row-Level Security (RLS) enforced on parcels, guidance_lines, operations & satellite' },
            { id: 'rbac_escalation', category: 'multi_tenancy', title: 'RBAC isolation blocking operator escalation to security settings, users & schedules' },
            { id: 'mtls_x509', category: 'iot_mqtt_hw', title: 'Strict X.509 mTLS handshake blocking anonymous, expired, or CRL-revoked devices' },
            { id: 'mqtt_acl', category: 'iot_mqtt_hw', title: 'MQTT broker ACL isolating org topics and blocking device-side cmd/valve publishes' },
            { id: 'valve_failsafe_replay', category: 'iot_mqtt_hw', title: 'Command replay nonce protection & mandatory max_duration_sec (1..14400) failsafe' },
            { id: 'ota_jtag_hardening', category: 'iot_mqtt_hw', title: 'Production JTAG/SWD lock, Ed25519 signed OTA updates & anti-downgrade guard' },
            { id: 'geojson_dos', category: 'gis_offline_sync', title: 'GeoJSON DoS resilience capping malformed or oversized (>2,000 vertex) polygons' },
            { id: 'offline_sync_tamper', category: 'gis_offline_sync', title: 'Offline SQLite payload checksum validation & per-op idempotency_key deduplication' },
            { id: 'public_rate_spam', category: 'gis_offline_sync', title: 'Public calculator & quote rate limiting, honeypot spam trap & injection filtering' },
          ],
        },
      },
    },
    footer: {
      copyright: '© 2026 SolDynamics Agtech. Precision hardware, GIS intelligence, and sovereign field data.',
      standards: 'OGC GeoJSON · ISO 11783 ISOBUS · MQTT TLS 1.3 · PostgreSQL PostGIS RLS',
      backToTop: 'Top',
    },
  },
  fr: {
    dir: 'ltr',
    brand: 'SolDynamics Agtech',
    nav: {
      platform: 'Architecture',
      seasons: 'Saisons',
      roi: 'ROI',
      diagnosis: 'Diagnostic',
      command: 'Poste Terrain',
      ctaCommand: 'Ouvrir Poste Terrain',
      ctaShowcase: 'Retour Portail',
    },
    utility: {
      language: 'Langue',
      currency: 'Devise',
      areaUnit: 'Unité',
      hectares: 'Hectares',
      acres: 'Acres',
    },
    hero: {
      regionNote: 'Précision Agricole Méditerranée & Afrique du Nord · PostGIS + GNSS RTK + Edge-Sync',
      headline: 'Opérations agricoles au centimètre près, de l’oliveraie aux grandes plaines.',
      subheadline:
        'SolDynamics Agtech unifie le guidage automatique GNSS RTK, la cartographie multispectrale NDVI et la télémétrie IoT solaire dans une plateforme résiliente hors ligne conçue pour les zones rurales.',
      primaryCta: 'Ouvrir le Poste Terrain',
      secondaryCta: 'Calculer les Économies',
      requestQuoteCta: 'Demander un Diagnostic / Devis',
      kpis: [
        {
          value: '1,8 cm',
          label: 'Précision RTK',
          context: 'GNSS bi-bande L1/L2 + station de base LoRa',
        },
        {
          value: '34%',
          label: 'Eau Économisée',
          context: 'Vannes à débit variable + sondes sur 6 profondeurs',
        },
        {
          value: '72 h',
          label: 'Autonomie Hors Ligne',
          context: 'File locale SQLite CRDT avec synchronisation auto',
        },
        {
          value: '11,5%',
          label: 'Réduction Carburant',
          context: 'Autoguidage CAN-Bus sur lignes AB toute l’année',
        },
      ],
    },
    architecture: {
      eyebrow: 'Matériel & Intelligence Spatiale',
      title: 'Trois couches éprouvées pour une fiabilité totale sans réseau',
      subtitle:
        'Chaque passage tracteur, mesure de sonde et indice NDVI se synchronise de manière déterministe entre le matériel embarqué et le SIG multi-locataire.',
      pillars: [
        {
          index: '01. Matériel Embarqué GNSS & CAN-Bus',
          title: 'Autoguidage RTK & Régulation de Débit',
          summary:
            'Récepteur IP67 en aluminium anodisé et station de base LoRa 900 MHz offrant un guidage AB sous les 2 cm et un contrôle ISOBUS même sans couverture mobile.',
          spec: 'NTRIP / LoRa 900 MHz · Identité Matérielle mTLS X.509',
          imageAlt: 'Récepteur GNSS RTK durci et tablette industrielle de guidage agricole',
        },
        {
          index: '02. Intelligence Spatiale & PostGIS',
          title: 'NDVI Multispectral & Cartes de Préconisation',
          summary:
            'Ingestion automatisée Sentinel-2 et orthomosaïques indexées sous PostGIS pour générer des zones de modulation d’irrigation et de pulvérisation.',
          spec: 'OGC GeoJSON · Fréquence 10 m · Export Lignes AB',
          imageAlt: 'Orthomosaïque aérienne multispectrale de parcelles irriguées',
        },
        {
          index: '03. Maillage IoT Solaire & Edge Sync',
          title: 'Télémétrie Sol Multi-Profondeur & Microclimat',
          summary:
            'Sondes solaires LoRaWAN mesurant l’humidité racinaire, la salinité EC et l’hygrométrie toutes les 15 minutes avec tampon local.',
          spec: 'MQTT sur TLS 1.3 · Reprise SQLite Hors Ligne · Batterie 30 j',
          imageAlt: 'Station de télémétrie solaire IoT installée dans une oliveraie',
        },
      ],
    },
    seasons: {
      eyebrow: 'Calendrier Agronomique',
      title: 'Protocoles saisonniers adaptés aux cycles méditerranéens et arides',
      subtitle:
        'Sélectionnez une saison pour consulter les seuils hydriques cibles, les tolérances RTK et la liste de contrôle terrain.',
      tabs: {
        spring: 'Printemps · Préparation',
        summer: 'Été · Irrigation Critique',
        autumn: 'Automne · Récolte',
        winter: 'Hiver · Maintenance',
      },
      details: {
        spring: {
          focusTitle: 'Préparation du Lit de Semence & Semis de Précision',
          description:
            'Verrouillez les lignes AB droites et courbes dès le premier labour afin de partager exactement les mêmes passages toute la saison.',
          targetMoisture: '24% – 30% VWC',
          rtkTolerance: '±1,8 cm (RTK Fixe)',
          irrigationMode: 'Impulsion Pré-Levée',
          checklist: [
            'Importer les polygones PostGIS et fourrières sur la tablette cabine',
            'Calibrer la bande morte de la vanne CAN-Bus sur le tracteur principal',
            'Générer la carte de vigueur NDVI initiale pour le fractionnement azoté',
          ],
        },
        summer: {
          focusTitle: 'Irrigation Déficitaire & Gestion du Stress Thermique',
          description:
            'Couplez les sondes 6 profondeurs à l’évapotranspiration pour piloter le goutte-à-goutte à débit variable durant les fenêtres nocturnes.',
          targetMoisture: '18% – 24% VWC',
          rtkTolerance: '±2,5 cm (Traitement)',
          irrigationMode: 'Goutte-à-Goutte VRI Nocturne',
          checklist: [
            'Maintenir la salinité EC sous 2,2 dS/m via des cycles de rinçage auto',
            'Envoyer les cartes de pulvérisation modulée aux rampes dès l’aube',
            'Mettre en file hors ligne les observations terrain lors des coupures 3G',
          ],
        },
        autumn: {
          focusTitle: 'Cartographie des Rendements & Récolte Sélective',
          description:
            'Enregistrez les passages de récolte et la maturité par bloc parcellaire pour la traçabilité et la fertilisation de fond.',
          targetMoisture: '15% – 21% VWC',
          rtkTolerance: '±2,0 cm (Suivi de Rang)',
          irrigationMode: 'Récupération Post-Récolte',
          checklist: [
            'Consigner les rendements par polygone avec pointage opérateur',
            'Comparer la biomasse NDVI finale avec la référence printanière',
            'Purger les collecteurs d’irrigation avant la dormance hivernale',
          ],
        },
        winter: {
          focusTitle: 'Calibration Matérielle & Rotation des Clés',
          description:
            'Vérifiez l’intégrité des micrologiciels, l’état des batteries solaires et renouvelez les certificats mTLS avant le printemps.',
          targetMoisture: '26% – 34% VWC',
          rtkTolerance: 'Relevé Station Base',
          irrigationMode: 'Veille Pluviale',
          checklist: [
            'Contrôler les coordonnées fixes de la station RTK LoRa et le ROS antenne',
            'Renouveler les certificats mTLS X.509 des passerelles tracteurs et IoT',
            'Auditer les journaux RLS multi-locataires et archiver les GeoJSON',
          ],
        },
      },
      labels: {
        targetMoisture: 'Humidité Sol Cible',
        rtkTolerance: 'Tolérance Guidage',
        irrigationMode: 'Stratégie Hydrique',
        protocolChecklist: 'Liste d’Exécution Terrain',
      },
    },
    roi: {
      eyebrow: 'Modélisation Économique',
      title: 'Calculateur Interactif de ROI & Économies d’Intrants',
      subtitle:
        'Estimez vos économies annuelles d’eau, de gasoil et d’engrais grâce au guidage RTK et à l’irrigation modulée.',
      farmArea: 'Surface Cultivée',
      exactHectaresInput: 'Surface exacte (ha)',
      cropType: 'Culture Principale',
      seasonType: 'Saison Cible',
      modulesTitle: 'Modules SolDynamics Agtech Actifs',
      modules: {
        rtk: 'Autoguidage GNSS RTK (1,8 cm)',
        vri: 'Vannes Irrigation Débit Variable',
        iot: 'Réseau Sondes Sol IoT Solaires',
      },
      results: {
        annualSavings: 'Économies Annuelles Estimées',
        estimatedRangeBadge: 'Plage estimée (±5 % selon saison)',
        waterSaved: 'Eau Économisée / An',
        fuelSaved: 'Carburant Économisé / An',
        fertilizerSaved: 'Engrais & Intrants Économisés',
        overlapReduced: 'Chevauchement Éliminé',
        kitEstimate: 'Investissement Kit Estimé',
        payback: 'Retour sur Investissement',
        monthsUnit: 'mois',
        transferToQuoteBtn: 'Demander un Devis avec ces Chiffres',
      },
      crops: {
        olives: 'Oliveraies',
        orchards: 'Vergers Arboricoles',
        cereals: 'Plaines Céréalières',
        greenhouse: 'Serres Maraîchères',
      },
    },
    quoteModal: {
      title: 'Demande de Diagnostic Terrain & Devis',
      subtitle: 'Transmettez votre configuration pour recevoir une architecture matérielle et un devis détaillé.',
      transferredHint: 'Pré-rempli avec votre simulation d’économies ROI.',
      fullNameLabel: 'Nom Complet ou Coopérative',
      fullNamePlaceholder: 'ex. Karim Benali',
      contactLabel: 'Téléphone ou Email',
      contactPlaceholder: '+213 550 00 00 00 ou ops@domaine.dz',
      regionLabel: 'Wilaya / Bassin Agricole',
      regionPlaceholder: 'ex. Mila · Beni Haroun',
      cropLabel: 'Type de Culture',
      areaLabel: 'Surface (Hectares)',
      seasonLabel: 'Saison Cible',
      challengeLabel: 'Défi Principal sur le Terrain',
      challengePlaceholder: 'ex. Régulation goutte-à-goutte et guidage RTK sur parcelles en pente',
      submitBtn: 'Envoyer la Demande',
      submittingBtn: 'Envoi en cours...',
      closeBtn: 'Fermer',
      confirmationTitle: 'Demande de Diagnostic Enregistrée',
      confirmationSubtitle: 'Votre profil agronomique et votre simulation ROI ont été transmis à notre équipe d’ingénierie.',
      referenceId: 'Référence',
      statusLabel: 'Statut',
      newRequestBtn: 'Nouvelle Demande',
      validationError: 'Renseignez votre nom, contact, région et défi principal (5 caractères min.).',
    },
    diagnosis: {
      eyebrow: 'Générateur Architecture & Devis',
      title: 'Moteur de Diagnostic Terrain & Devis Dynamique',
      subtitle:
        'Indiquez la géométrie de votre exploitation, le relief et la connectivité rurale pour obtenir la nomenclature matérielle et l’architecture Edge-Sync.',
      form: {
        farmName: 'Nom de l’Exploitation ou Coopérative',
        farmNamePlaceholder: 'ex. Domaine Oléicole Atlas',
        email: 'Email Opérations',
        emailPlaceholder: 'agronomie@domaine.dz',
        hectares: 'Surface Totale (Hectares)',
        crop: 'Type de Culture',
        connectivity: 'Profil de Connectivité Terrain',
        terrain: 'Topographie du Relief',
        modules: 'Modules Matériels & Intelligence Requis',
        submitBtn: 'Générer le Diagnostic Terrain',
        resetBtn: 'Réinitialiser',
      },
      connectivityOptions: {
        'offline-edge': 'Zone Blanche / 3G Faible (Edge-Sync Hors Ligne)',
        'lte-4g': 'Couverture 4G/LTE Fiable (NTRIP + MQTT)',
        'hybrid-sat': 'Bassin Isolé (LoRa Local + Backhaul Satellite)',
      },
      terrainOptions: {
        flat: 'Plaine Alluviale Plate',
        terraced: 'Coteaux & Vergers en Terrasses',
        sloped: 'Pentes Fortes (> 8%)',
      },
      moduleOptions: {
        'rtk-steering': 'Kit Autoguidage RTK',
        'iot-soil-mesh': 'Maillage Sondes Sol IoT',
        'vri-irrigation': 'Irrigation Débit Variable',
        'ndvi-satellite': 'Analytique Satellite NDVI',
      },
      errors: {
        required_farm_name: 'Saisissez un nom d’exploitation (au moins 2 caractères).',
        invalid_email: 'Saisissez une adresse email professionnelle valide.',
        invalid_hectares: 'La surface doit être comprise entre 1 et 50 000 hectares.',
        required_modules: 'Sélectionnez au moins un module matériel ou logiciel.',
      },
      report: {
        emptyTitle: 'Prêt pour le Diagnostic Terrain',
        emptyBody:
          'Complétez le profil à gauche pour générer la nomenclature matérielle, la topologie RTK et le devis estimatif.',
        reportHeader: 'Rapport Technique de Diagnostic',
        topologyLabel: 'Topologie RTK Recommandée',
        syncLabel: 'Protocole Edge Sync',
        estimatedQuote: 'Coût Estimé du Kit',
        projectedSavings: 'Économies Annuelles Projetées',
        paybackLabel: 'Amortissement',
        bomTitle: 'Nomenclature Matérielle & Logicielle (BOM)',
        skuCol: 'Réf.',
        itemCol: 'Équipement',
        qtyCol: 'Qté',
        subtotalCol: 'Sous-total',
        topologies: {
          'base-lora': 'Station de Base RTK LoRa 900 MHz Dédiée (Sans Réseau Mobile)',
          'ntrip-4g': 'Caster NTRIP Cloud sur Réseau 4G/LTE',
          'hybrid-gnss': 'Base LoRa Locale + Liaison Satellite',
        },
        syncModes: {
          'sqlite-crdt-queue': 'File SQLite CRDT Hors Ligne + Synchro Différée',
          'realtime-mqtt': 'Flux MQTT mTLS Temps Réel + Tampon Local',
        },
        bomNames: {
          bom_rtk_rover: 'Rover RTK SolDynamics Agtech & Kit Autoguidage CAN-Bus',
          bom_rtk_base: 'Station de Base RTK IP67 (LoRa 900 MHz, portée 12 km)',
          bom_soil_probe: 'Sonde Solaire Humidité & Salinité EC (6 profondeurs)',
          bom_vri_controller: 'Contrôleur de Vanne Débit Variable ISOBUS',
          bom_ndvi_analytics: 'Licence Annuelle NDVI Sentinel-2 & PostGIS',
        },
      },
      savedTitle: 'Diagnostics Enregistrés',
      savedEmpty: 'Aucun diagnostic enregistré. Vos rapports sont stockés localement pour consultation hors ligne.',
      loadReport: 'Consulter',
      deleteReport: 'Supprimer le diagnostic',
    },
    command: {
      title: 'Poste de Commandement & SIG Agricole',
      subtitle:
        'Géométries PostGIS en direct, guidage AB 2,5 cm, file de synchronisation hors ligne et isolation RLS multi-locataire.',
      parcelLabel: 'Parcelle Active',
      connectivityLabel: 'Liaison Terrain',
      onlineState: 'En ligne · 4G/LTE',
      offlineState: 'Hors ligne · Tampon Edge',
      roleLabel: 'Rôle RBAC',
      roles: {
        owner: 'Propriétaire',
        agronomist: 'Agronome Chef',
        operator: 'Conducteur Engin',
        auditor: 'Auditeur Ministère / CDC',
      },
      layersTitle: 'Couches SIG',
      layers: {
        ndvi: 'NDVI Multispectral',
        abLines: 'Lignes AB RTK',
        irrigation: 'Zones VRI',
        iotProbes: 'Sondes Sol',
      },
      mapControls: {
        startPass: 'Démarrer Passage RTK',
        pausePass: 'Pause Passage',
        zoomIn: 'Zoom +',
        zoomOut: 'Zoom -',
        resetView: 'Recentrer',
      },
      telemetry: {
        title: 'Télémétrie Matérielle & Sol en Direct',
        rtkFix: 'Statut GNSS',
        rtkValue: 'RTK Fixe · 1,8 cm',
        canBus: 'Vanne Direction CAN-Bus',
        canValue: 'Engagée · Écart 0,3°',
        soilMoisture: 'Humidité Racinaire',
        ecSalinity: 'Salinité EC Sol',
        flowRate: 'Débit Collecteur VRI',
      },
      offlineSync: {
        title: 'File de Synchronisation Edge Hors Ligne',
        subtitle:
          'Passez la liaison hors ligne pour simuler une zone blanche. Les relevés sont mis en file avec empreinte SHA-256.',
        noteLabel: 'Observation Terrain',
        notePlaceholder: 'ex. Pression goutte-à-goutte vérifiée sur Secteur B',
        logBtn: 'Enregistrer Relevé',
        syncNowBtn: 'Synchroniser la File',
        pendingCount: 'En Attente',
        syncedLabel: 'Synchronisé',
        queuedLabel: 'En File Hors Ligne',
        emptyNoteError: 'Saisissez une note d’observation avant d’enregistrer.',
        auditorLocked: 'Le rôle auditeur en lecture seule ne peut pas créer de relevé terrain.',
      },
      guidanceManager: {
        title: 'Gestionnaire Parcelles & Lignes AB',
        subtitle:
          'Consultez les tracés PostGIS LineStringZ et enregistrez de nouvelles lignes AB (1,8 cm) avec idempotence client_sync_id.',
        lineNameLabel: 'Nom de la Ligne AB',
        lineNamePlaceholder: 'ex. Crête Nord Olivier AB-02',
        lineTypeLabel: 'Géométrie',
        swathWidthLabel: 'Largeur Travail (m)',
        headingLabel: 'Cap (°)',
        addLineBtn: 'Ajouter Ligne AB',
        addingBtn: 'Enregistrement...',
        retryQueuedBtn: 'Synchroniser Lignes',
        queuedBadge: 'En File Hors Ligne',
        syncedBadge: 'Synchronisé PostGIS',
        replayBadge: 'Rejeu Idempotent',
        loadingState: 'Chargement des lignes de guidage...',
        emptyState: 'Aucune ligne de guidage AB enregistrée sur cette parcelle.',
        auditorLocked: 'Le rôle auditeur est en lecture seule pour les lignes de guidage.',
        validationError: 'Renseignez un nom (2+ car.), une largeur (0,2–60 m) et un cap (0–360°).',
        colName: 'Ligne',
        colType: 'Mode',
        colSwath: 'Largeur',
        colHeading: 'Cap',
        colSyncId: 'Clé Synchro',
        colStatus: 'État',
        lineTypes: {
          AB: 'AB Droite',
          A_PLUS: 'Cap A+',
          CONTOUR: 'Courbe Niveau',
          CURVE: 'Courbe Adaptative',
        },
      },
      security: {
        title: 'Isolation RLS Multi-Locataire & mTLS',
        rlsPolicy: 'Portée PostgreSQL RLS Active',
        mtlsStatus: 'Identité Passerelle mTLS',
        mtlsDetail: 'X.509 Vérifié · TLS 1.3 · Firmware Signé Ed25519',
        exportGeoJson: 'Exporter GeoJSON',
        calibrateRtk: 'Calibrer Déport RTK',
        modifyThresholds: 'Modifier Seuil VRI',
        allowed: 'Autorisé',
        restricted: 'Restreint au Rôle',
        exportedMessage: 'Limites GeoJSON et couches NDVI exportées pour la parcelle active.',
        calibratedMessage: 'Bras de levier d’antenne RTK calibré (±0,2 cm).',
      },
      workspace: {
        tabLive: 'SIG & Télémétrie',
        tabSpecs: 'Spécification API, MQTT & PostGIS',
        mqttTitle: 'Taxonomie des Topics MQTT (TLS 1.3 + mTLS)',
        mqttSubtitle: 'Flux de télémétrie, commandes sécurisées avec timeout et statut LWT isolés par organization_id.',
        restTitle: 'Contrat REST API v1 & Isolation RLS',
        restMethodCol: 'Méthode',
        restPathCol: 'Point d’accès',
        restGuardCol: 'Sécurité / RLS',
        schemaTitle: 'Schéma PostgreSQL + PostGIS Multi-Locataire',
        schemaSubtitle: 'Indexation spatiale GIST, partitions temporelles et politiques RLS (db/schema.sql).',
        liveCheckTitle: 'Vérification API en Direct',
        liveCheckHint: 'Interroge /api/v1/parcels et /api/v1/parcels/parcel-mila/ndvi sur le serveur Express actif.',
        liveCheckBtn: 'Tester l’API en Direct',
        liveCheckLoading: 'Requête /api/v1/*',
        syncBatchConfirmed: 'Lot hors ligne synchronisé via /api/v1/sync/batch',
        monorepoTitle: 'Structure Monorepo Unifiée (soldynamics-agtech/)',
        monorepoSubtitle: 'Séparation modulaire entre applications, microservices SIG/MQTT, firmware embarqué, contrats partagés et tests Red Team.',
        openApiTitle: 'Spécification OpenAPI 3.1 & Test Red Team',
        openApiSubtitle: 'Contrat openapi.yaml pour génération TypeScript et vérification en direct des limites GeoJSON, max_duration_sec et idempotency_key.',
        downloadOpenApiBtn: 'Télécharger openapi.yaml',
        redTeamBtn: 'Lancer Vérification Contrat & Sécurité',
        redTeamAudit: {
          title: 'Liste de Contrôle Red Team & Sécurité (10 Points)',
          subtitle: 'Matrice de vérification en direct couvrant isolation multi-locataire, MQTT/mTLS matériel et résilience SIG/hors ligne.',
          runAuditBtn: 'Exécuter Audit Red Team (10 Points)',
          exportAuditBtn: 'Exporter Rapport JSON',
          statusPending: 'Prêt',
          statusPassed: 'Vérifié',
          categories: {
            multi_tenancy: '1. Isolation & Authentification',
            iot_mqtt_hw: '2. IoT, MQTT & Matériel',
            gis_offline_sync: '3. SIG & Synchro Hors Ligne',
          },
          items: [
            { id: 'idor_bola', category: 'multi_tenancy', title: 'Protection IDOR / BOLA sur organization_id, parcel_id et device_id (REST/WS)' },
            { id: 'rls_tables', category: 'multi_tenancy', title: 'Isolation Row-Level Security (RLS) active sur parcelles, lignes AB, opérations et satellite' },
            { id: 'rbac_escalation', category: 'multi_tenancy', title: 'Matrice RBAC bloquant l’accès opérateur aux paramètres sécurité et gestion utilisateurs' },
            { id: 'mtls_x509', category: 'iot_mqtt_hw', title: 'Authentification mTLS X.509 bloquant connexions anonymes, expirées ou révoquées' },
            { id: 'mqtt_acl', category: 'iot_mqtt_hw', title: 'Règles ACL MQTT isolant les topics par organisation et bloquant la publication cmd/*' },
            { id: 'valve_failsafe_replay', category: 'iot_mqtt_hw', title: 'Protection anti-rejeu (nonce) sur cmd/valve et délai failsafe obligatoire (1..14400 s)' },
            { id: 'ota_jtag_hardening', category: 'iot_mqtt_hw', title: 'Verrouillage JTAG/SWD en production, signature OTA Ed25519 et anti-retour version' },
            { id: 'geojson_dos', category: 'gis_offline_sync', title: 'Résilience DoS GeoJSON rejetant les géométries malformées ou > 2 000 sommets' },
            { id: 'offline_sync_tamper', category: 'gis_offline_sync', title: 'Contrôle d’intégrité SHA-256 SQLite et déduplication via idempotency_key par opération' },
            { id: 'public_rate_spam', category: 'gis_offline_sync', title: 'Limitation de débit publique (60 req/min), piège anti-bot et filtrage d’injection' },
          ],
        },
      },
    },
    footer: {
      copyright: '© 2026 SolDynamics Agtech. Matériel de précision, SIG et souveraineté des données agricoles.',
      standards: 'OGC GeoJSON · ISO 11783 ISOBUS · MQTT TLS 1.3 · PostgreSQL PostGIS RLS',
      backToTop: 'Haut',
    },
  },
  ar: {
    dir: 'rtl',
    brand: 'SolDynamics Agtech',
    nav: {
      platform: 'البنية التقنية',
      seasons: 'المواسم',
      roi: 'العائد',
      diagnosis: 'التشخيص',
      command: 'غرفة العمليات',
      ctaCommand: 'فتح غرفة العمليات',
      ctaShowcase: 'العودة للبوابة',
    },
    utility: {
      language: 'اللغة',
      currency: 'العملة',
      areaUnit: 'الوحدة',
      hectares: 'هكتار',
      acres: 'فدان/أكر',
    },
    hero: {
      regionNote: 'الزراعة الدقيقة في شمال أفريقيا والمتوسط · PostGIS + GNSS RTK + مزامنة طرفية دون إنترنت',
      headline: 'عمليات زراعية بدقة السنتيمتر، من بساتين الزيتون إلى سهول الحبوب.',
      subheadline:
        'تجمع منصة SolDynamics Agtech بين أجهزة التوجيه الآلي GNSS RTK، وخرائط الأقمار الصناعية متعددة الأطياف NDVI، ومجسات التربة الشمسية ضمن نظام يعمل بسلاسة حتى في المناطق الريفية المنقطعة عن الشبكة.',
      primaryCta: 'تشغيل غرفة العمليات',
      secondaryCta: 'حساب توفير المدخلات',
      requestQuoteCta: 'طلب تشخيص وعرض سعر',
      kpis: [
        {
          value: '1.8 سم',
          label: 'دقة التوجيه RTK',
          context: 'استقبال ثنائي التردد L1/L2 مع محطة قاعدة LoRa',
        },
        {
          value: '34%',
          label: 'توفير مياه الري',
          context: 'صمامات متغيرة التدفق مع مجسات رطوبة لـ 6 أعماق',
        },
        {
          value: '72 ساعة',
          label: 'استقلالية دون إنترنت',
          context: 'تخزين محلي SQLite CRDT ومزامنة تلقائية عند الاتصال',
        },
        {
          value: '11.5%',
          label: 'خفض الوقود والتداخل',
          context: 'توجيه آلي عبر ناقل CAN-Bus على خطوط AB طوال الموسم',
        },
      ],
    },
    architecture: {
      eyebrow: 'العتاد الميداني والذكاء المكاني',
      title: 'ثلاث طبقات هندسية متكاملة للعمل في البيئات منعدمة التغطية',
      subtitle:
        'تتزامن كل مسارات الجرار، وقراءات مجسات التربة، ومؤشرات الغطاء النباتي بشكل موثوق بين العتاد المدمج ونظام المعلومات الجغرافية السحابي.',
      pillars: [
        {
          index: '01. عتاد التوجيه GNSS وناقل CAN-Bus',
          title: 'التوجيه الآلي RTK والتحكم بالصمامات',
          summary:
            'وحدة استقبال IP67 من الألومنيوم ومحطة قاعدة LoRa 900 MHz توفر توجيه خطوط AB بدقة تحت 2 سم وتحكم ISOBUS دون الحاجة لتغطية خلوية.',
          spec: 'NTRIP / LoRa 900 MHz · هوية عتادية mTLS X.509',
          imageAlt: 'جهاز استقبال GNSS RTK ولوحة تحكم صناعية للجرار الزراعي',
        },
        {
          index: '02. الذكاء المكاني وقاعدة PostGIS',
          title: 'خرائط NDVI ووصفات الري والتسميد',
          summary:
            'معالجة آلية لصور Sentinel-2 والطائرات المسيرة داخل PostGIS لتوليد خرائط وصفية للتسميد والرش والري بالتنقيط متغير المعدل.',
          spec: 'OGC GeoJSON · دقة 10 م · تصدير خطوط AB',
          imageAlt: 'صورة جوية متعددة الأطياف لحقول وبساتين مروية',
        },
        {
          index: '03. شبكة مجسات IoT الشمسية',
          title: 'تتبع رطوبة التربة والملوحة والمناخ المجهري',
          summary:
            'مجسات شمسية عبر LoRaWAN تقيس رطوبة الجذور والملوحة EC والرطوبة كل 15 دقيقة مع ذاكرة تخزين محلية طويلة الأمد.',
          spec: 'MQTT TLS 1.3 · استعادة SQLite محلياً · بطارية 30 يوماً',
          imageAlt: 'محطة مجسات تربة شمسية بجانب أشجار الزيتون عند الشروق',
        },
      ],
    },
    seasons: {
      eyebrow: 'التقويم الزراعي التفاعلي',
      title: 'بروتوكولات تشغيل موسمية مضبوطة للمناخ المتوسطي وشبه الجاف',
      subtitle:
        'اختر الفصل الزراعي لاستعراض عتبات الرطوبة المستهدفة، ودقة التوجيه، وقائمة التحقق الميدانية.',
      tabs: {
        spring: 'الربيع · التهيئة والبذر',
        summer: 'الصيف · ذروة الري',
        autumn: 'الخريف · الحصاد والجني',
        winter: 'الشتاء · الصيانة والمعايرة',
      },
      details: {
        spring: {
          focusTitle: 'تهيئة مرقد البذور والزراعة الدقيقة',
          description:
            'تثبيت خطوط AB المستقيمة والمنحنية منذ الحرث الأول لضمان سير جميع آلات البذر والرش على نفس المسار بدقة تحت 2 سم طوال العام.',
          targetMoisture: '24% – 30% VWC',
          rtkTolerance: '±1.8 سم (RTK Fixed)',
          irrigationMode: 'نبضات ما قبل الإنبات',
          checklist: [
            'استيراد حدود القطع الأرضية من PostGIS ومناطق الالتفاف للوحة الجرار',
            'معايرة استجابة صمام التوجيه CAN-Bus على جرار الحرث الرئيسي',
            'توليد خريطة أساس NDVI المبكرة لتوزيع التسميد الآزوتي المتغير',
          ],
        },
        summer: {
          focusTitle: 'إدارة الإجهاد الحراري والري المقنن',
          description:
            'ربط مجسات الأعماق الستة بمؤشرات البخر-نتح لتشغيل صمامات التنقيط المتغيرة ليلاً لتقليل الفاقد بالتبخر.',
          targetMoisture: '18% – 24% VWC',
          rtkTolerance: '±2.5 سم (الرش الوقائي)',
          irrigationMode: 'تنقيط متغير ليلي VRI',
          checklist: [
            'ضبط سقف الملوحة EC تحت 2.2 dS/m عبر دورات غسيل أوتوماتيكية',
            'إرسال خرائط الرش الورقي لوحدات التحكم عند الفجر',
            'حفظ ملاحظات المراقبين محلياً في قائمة الانتظار عند انقطاع 3G',
          ],
        },
        autumn: {
          focusTitle: 'توثيق الإنتاجية ولوجستيات الحصاد',
          description:
            'تسجيل مسارات الحصاد وأوزان الصناديق ونضج كل قطاع مباشرة على مضلعات القطعة لضمان التتبع الكامل.',
          targetMoisture: '15% – 21% VWC',
          rtkTolerance: '±2.0 سم (تتبع الصفوف)',
          irrigationMode: 'ري الاستشفاء بعد الجني',
          checklist: [
            'تسجيل كميات المحصول لكل قطاع مع توثيق مشغلي الآلات',
            'مقارنة الكتلة الحيوية NDVI نهاية الموسم بخريطة الربيع',
            'تنظيف شبكات التنقيط الرئيسية قبل فترة السكون الشتوي',
          ],
        },
        winter: {
          focusTitle: 'معايرة العتاد وتجديد مفاتيح الأمان',
          description:
            'فحص سلامة البرمجيات المدمجة، وكفاءة البطاريات الشمسية، وتدوير شهادات التشفير mTLS قبل انطلاق الموسم الجديد.',
          targetMoisture: '26% – 34% VWC',
          rtkTolerance: 'مسح محطة القاعدة',
          irrigationMode: 'توقف مطري',
          checklist: [
            'إعادة التحقق من إحداثيات محطة القاعدة LoRa RTK وفحص الهوائي',
            'تدوير شهادات mTLS X.509 على بوابات الجرارات وعقد الاستشعار',
            'تدقيق سجلات عزل البيانات RLS وتصدير أرشيف GeoJSON السنوي',
          ],
        },
      },
      labels: {
        targetMoisture: 'الرطوبة المستهدفة',
        rtkTolerance: 'دقة التوجيه',
        irrigationMode: 'استراتيجية الري',
        protocolChecklist: 'قائمة التنفيذ الميداني',
      },
    },
    roi: {
      eyebrow: 'النمذجة الاقتصادية',
      title: 'حاسبة العائد على الاستثمار وتوفير المدخلات',
      subtitle:
        'احسب التوفير السنوي المتوقع في المياه والوقود والأسمدة عند اعتماد التوجيه الدقيق والري متغير المعدل.',
      farmArea: 'المساحة المزروعة',
      exactHectaresInput: 'المساحة الدقيقة (هكتار)',
      cropType: 'نوع المحصول الرئيسي',
      seasonType: 'الموسم المستهدف',
      modulesTitle: 'الوحدات المفعّلة',
      modules: {
        rtk: 'التوجيه الآلي GNSS RTK (1.8 سم)',
        vri: 'صمامات الري متغير المعدل',
        iot: 'شبكة مجسات التربة الشمسية',
      },
      results: {
        annualSavings: 'التوفير السنوي المتوقع',
        estimatedRangeBadge: 'نطاق تقديري (±5% حسب الموسم)',
        waterSaved: 'المياه الموفّرة سنوياً',
        fuelSaved: 'الوقود الموفّر سنوياً',
        fertilizerSaved: 'الأسمدة والمدخلات الموفّرة',
        overlapReduced: 'نسبة التداخل الملغاة',
        kitEstimate: 'تكلفة التجهيز التقديرية',
        payback: 'فترة استرداد التكلفة',
        monthsUnit: 'شهراً',
        transferToQuoteBtn: 'طلب تشخيص وعرض سعر بهذه الأرقام',
      },
      crops: {
        olives: 'بساتين الزيتون',
        orchards: 'الأشجار المثمرة',
        cereals: 'سهول الحبوب والقمح',
        greenhouse: 'البيوت المحمية',
      },
    },
    quoteModal: {
      title: 'طلب تشخيص ميداني وعرض سعر',
      subtitle: 'أدخل بيانات المزرعة لإعداد خطة العتاد والتوجيه المخصصة وعرض السعر المبدئي.',
      transferredHint: 'تمت تعبئة الأرقام تلقائياً من حاسبة التوفير.',
      fullNameLabel: 'الاسم الكامل أو التعاونية',
      fullNamePlaceholder: 'مثال: كريم بن علي',
      contactLabel: 'رقم الهاتف أو البريد الإلكتروني',
      contactPlaceholder: '+213 550 00 00 00 أو ops@domain.dz',
      regionLabel: 'الولاية / المنطقة الفلاحية',
      regionPlaceholder: 'مثال: ميلة · بني هارون',
      cropLabel: 'نوع المحصول',
      areaLabel: 'المساحة (هكتار)',
      seasonLabel: 'الموسم المستهدف',
      challengeLabel: 'التحدي الميداني الأساسي',
      challengePlaceholder: 'مثال: ترشيد مياه الري بالتنقيط وتنظيم مسارات الجرار في المنحدرات',
      submitBtn: 'إرسال طلب التشخيص',
      submittingBtn: 'جاري الإرسال...',
      closeBtn: 'إغلاق',
      confirmationTitle: 'تم استلام طلب التشخيص بنجاح',
      confirmationSubtitle: 'تم تسجيل بيانات المزرعة ونتائج الحاسبة وإحالتها إلى فريق الهندسة الميدانية.',
      referenceId: 'رقم المرجع',
      statusLabel: 'الحالة',
      newRequestBtn: 'تقديم طلب آخر',
      validationError: 'يرجى إكمال الاسم، وسيلة الاتصال، الولاية، ووصف التحدي (5 أحرف على الأقل).',
    },
    diagnosis: {
      eyebrow: 'مولّد البنية وعرض السعر',
      title: 'محرك التشخيص الميداني وعرض السعر الديناميكي',
      subtitle:
        'أدخل مساحة المزرعة، طبيعة التضاريس، وحالة الاتصال الريفية للحصول على قائمة العتاد وبنية المزامنة الطرفية.',
      form: {
        farmName: 'اسم المزرعة أو التعاونية',
        farmNamePlaceholder: 'مثال: مزرعة الأطلس للزيتون',
        email: 'البريد الإلكتروني للعمليات',
        emailPlaceholder: 'ops@atlasolive.dz',
        hectares: 'المساحة الإجمالية (هكتار)',
        crop: 'نوع المحصول',
        connectivity: 'حالة الاتصال في الموقع',
        terrain: 'طبيعة التضاريس',
        modules: 'وحدات العتاد والذكاء المطلوبة',
        submitBtn: 'إنشاء التشخيص الميداني',
        resetBtn: 'إعادة ضبط',
      },
      connectivityOptions: {
        'offline-edge': 'تغطية منعدمة أو ضعيفة 3G (مزامنة طرفية دون إنترنت)',
        'lte-4g': 'تغطية 4G/LTE مستقرة (NTRIP + MQTT)',
        'hybrid-sat': 'أحواض نائية (شبكة LoRa + ربط فضائي هجين)',
      },
      terrainOptions: {
        flat: 'سهل منبسط',
        terraced: 'مدرجات وهضاب',
        sloped: 'منحدرات حادة (> 8%)',
      },
      moduleOptions: {
        'rtk-steering': 'طقم التوجيه الآلي RTK',
        'iot-soil-mesh': 'شبكة مجسات التربة IoT',
        'vri-irrigation': 'الري متغير المعدل',
        'ndvi-satellite': 'تحليلات الأقمار NDVI',
      },
      errors: {
        required_farm_name: 'يرجى إدخال اسم المزرعة أو التعاونية (حرفان على الأقل).',
        invalid_email: 'يرجى إدخال بريد إلكتروني صحيح.',
        invalid_hectares: 'يجب أن تكون المساحة بين 1 و 50,000 هكتار.',
        required_modules: 'يرجى اختيار وحدة عتاد أو تحليل واحدة على الأقل.',
      },
      report: {
        emptyTitle: 'جاهز لإصدار التشخيص الهندسي',
        emptyBody:
          'أكمل بيانات المزرعة لتوليد قائمة المعدات (BOM)، وبنية شبكة RTK، والتكلفة التقديرية بالعملة المختارة.',
        reportHeader: 'تقرير التشخيص الهندسي',
        topologyLabel: 'بنية شبكة RTK الموصى بها',
        syncLabel: 'بروتوكول المزامنة الطرفية',
        estimatedQuote: 'التكلفة التقديرية للطقم',
        projectedSavings: 'التوفير السنوي المتوقع',
        paybackLabel: 'فترة الاسترداد',
        bomTitle: 'قائمة العتاد والبرمجيات (BOM)',
        skuCol: 'الرمز',
        itemCol: 'المكوّن',
        qtyCol: 'الكمية',
        subtotalCol: 'المجموع',
        topologies: {
          'base-lora': 'محطة قاعدة LoRa 900 MHz مستقلة (دون حاجة لتغطية خلوية)',
          'ntrip-4g': 'بث NTRIP السحابي عبر شبكة 4G/LTE',
          'hybrid-gnss': 'محطة LoRa محلية + ربط فضائي احتياطي',
        },
        syncModes: {
          'sqlite-crdt-queue': 'طابور SQLite CRDT محلي + مزامنة دفعات عند الاتصال',
          'realtime-mqtt': 'بث MQTT مشفر لحظي + ذاكرة تخزين محلية',
        },
        bomNames: {
          bom_rtk_rover: 'وحدة استقبال RTK وطقم التوجيه الآلي CAN-Bus',
          bom_rtk_base: 'محطة قاعدة RTK IP67 (نطاق LoRa حتى 12 كم)',
          bom_soil_probe: 'مجس شمسي لرطوبة التربة والملوحة (6 أعماق)',
          bom_vri_controller: 'وحدة تحكم صمامات الري متغير المعدل ISOBUS',
          bom_ndvi_analytics: 'اشتراك سنوي لتحليلات Sentinel-2 NDVI و PostGIS',
        },
      },
      savedTitle: 'التشخيصات المحفوظة',
      savedEmpty: 'لا توجد تشخيصات محفوظة بعد. تُحفظ التقارير محلياً للمراجعة دون إنترنت.',
      loadReport: 'معاينة',
      deleteReport: 'حذف التشخيص',
    },
    command: {
      title: 'غرفة العمليات الميدانية والذكاء المكاني',
      subtitle:
        'عرض حدود PostGIS الحية، مسارات التوجيه 2.5 سم، طابور المزامنة دون إنترنت، وعزل صلاحيات المستأجرين RLS.',
      parcelLabel: 'القطعة الأرضية',
      connectivityLabel: 'اتصال الميدان',
      onlineState: 'متصل · 4G/LTE',
      offlineState: 'دون إنترنت · تخزين محلي',
      roleLabel: 'دور الصلاحية RBAC',
      roles: {
        owner: 'مالك المزرعة',
        agronomist: 'مهندس زراعي',
        operator: 'سائق الجرار',
        auditor: 'مدقق وزارة / CDC',
      },
      layersTitle: 'طبقات الخريطة GIS',
      layers: {
        ndvi: 'مؤشر NDVI',
        abLines: 'خطوط التوجيه AB',
        irrigation: 'مناطق الري VRI',
        iotProbes: 'مجسات التربة',
      },
      mapControls: {
        startPass: 'بدء مسار RTK',
        pausePass: 'إيقاف مؤقت',
        zoomIn: 'تكبير',
        zoomOut: 'تصغير',
        resetView: 'إعادة التوسيط',
      },
      telemetry: {
        title: 'بيانات العتاد والتربة المباشرة',
        rtkFix: 'حالة إشارة GNSS',
        rtkValue: 'RTK Fixed · 1.8 سم',
        canBus: 'صمام التوجيه CAN-Bus',
        canValue: 'مفعّل · انحراف 0.3°',
        soilMoisture: 'رطوبة منطقة الجذور',
        ecSalinity: 'ملوحة التربة EC',
        flowRate: 'تدفق شبكة الري VRI',
      },
      offlineSync: {
        title: 'طابور المزامنة الطرفية دون إنترنت',
        subtitle:
          'بدّل حالة الاتصال إلى وضع دون إنترنت لمحاكاة انقطاع الشبكة. تُحفظ الملاحظات ببصمة SHA-256 وتُرفع فور عودة الاتصال.',
        noteLabel: 'ملاحظة المراقبة الميدانية',
        notePlaceholder: 'مثال: فحص ضغط التنقيط والصقيع في القطاع B',
        logBtn: 'تسجيل الملاحظة',
        syncNowBtn: 'مزامنة الطابور الآن',
        pendingCount: 'قيد الانتظار',
        syncedLabel: 'متزامن',
        queuedLabel: 'مخزّن محلياً',
        emptyNoteError: 'يرجى كتابة ملاحظة ميدانية قبل التسجيل.',
        auditorLocked: 'دور المدقق للقراءة فقط ولا يسمح بإنشاء ملاحظات ميدانية.',
      },
      guidanceManager: {
        title: 'إدارة القطع وخطوط التوجيه AB',
        subtitle:
          'استعراض مسارات PostGIS LineStringZ وإضافة خطوط توجيه RTK بدقة 1.8 سم مع دعم الحفظ دون إنترنت ومفتاح عدم التكرار client_sync_id.',
        lineNameLabel: 'اسم خط التوجيه',
        lineNamePlaceholder: 'مثال: مسار قطاع الزيتون الشمالي AB-02',
        lineTypeLabel: 'نوع المسار',
        swathWidthLabel: 'عرض العمل (م)',
        headingLabel: 'زاوية السمت (°)',
        addLineBtn: 'تسجيل خط AB',
        addingBtn: 'جاري الحفظ...',
        retryQueuedBtn: 'مزامنة الخطوط المعلّقة',
        queuedBadge: 'مخزّن دون إنترنت',
        syncedBadge: 'متزامن PostGIS',
        replayBadge: 'تكرار محمي',
        loadingState: 'جاري تحميل خطوط التوجيه للقطعة...',
        emptyState: 'لا توجد خطوط توجيه AB مسجلة لهذه القطعة بعد.',
        auditorLocked: 'دور المدقق للقراءة فقط ولا يسمح بتعديل خطوط التوجيه.',
        validationError: 'يرجى إدخال اسم المسار (حرفان+)، وعرض العمل (0.2–60 م)، والزاوية (0–360°).',
        colName: 'اسم الخط',
        colType: 'النمط',
        colSwath: 'العرض',
        colHeading: 'الاتجاه',
        colSyncId: 'معرّف المزامنة',
        colStatus: 'الحالة',
        lineTypes: {
          AB: 'خط AB مستقيم',
          A_PLUS: 'اتجاه A+',
          CONTOUR: 'كنتور التضاريس',
          CURVE: 'منحنى مرن',
        },
      },
      security: {
        title: 'عزل البيانات RLS وهوية العتاد mTLS',
        rlsPolicy: 'سياسة PostgreSQL RLS النشطة',
        mtlsStatus: 'هوية البوابة mTLS',
        mtlsDetail: 'شهادة X.509 موثقة · TLS 1.3 · برمجيات موقعة Ed25519',
        exportGeoJson: 'تصدير ملف GeoJSON',
        calibrateRtk: 'معايرة إزاحة RTK',
        modifyThresholds: 'تعديل عتبة الري VRI',
        allowed: 'مسموح',
        restricted: 'مقيد حسب الدور',
        exportedMessage: 'تم تصدير حدود القطعة وطبقات NDVI بصيغة GeoJSON.',
        calibratedMessage: 'تمت معايرة إزاحة هوائي RTK بدقة (±0.2 سم).',
      },
      workspace: {
        tabLive: 'الخريطة والقياس المباشر',
        tabSpecs: 'بروتوكولات API و MQTT و PostGIS',
        mqttTitle: 'هيكل قنوات MQTT Broker (TLS 1.3 + mTLS)',
        mqttSubtitle: 'تدفق بيانات الحساسات، أوامر التحكم الآمنة، وحالة الاتصال الأخيرة معزولة حسب organization_id.',
        restTitle: 'واجهة REST API v1 وسياسات عزل البيانات RLS',
        restMethodCol: 'الطلب',
        restPathCol: 'المسار',
        restGuardCol: 'الحماية / السياسة',
        schemaTitle: 'مخطط قاعدة البيانات PostgreSQL + PostGIS',
        schemaSubtitle: 'فهرسة مكانية GIST، تقسيم الجداول الزمنية، وعزل المستأجرين RLS من ملف db/schema.sql.',
        liveCheckTitle: 'فحص مباشر لنقاط النهاية الخلفية',
        liveCheckHint: 'يستعلم مباشرة من /api/v1/parcels و /api/v1/parcels/parcel-mila/ndvi على خادم Express.',
        liveCheckBtn: 'تشغيل فحص API المباشر',
        liveCheckLoading: 'جاري الاستعلام...',
        syncBatchConfirmed: 'تمت مزامنة الدفعة بنجاح عبر /api/v1/sync/batch',
        monorepoTitle: 'بنية المستودع الموحد (soldynamics-agtech/)',
        monorepoSubtitle: 'فصل معياري بين تطبيقات الويب والميدان، خدمات GIS و MQTT، البرمجيات المدمجة، العقود المشتركة، واختبارات الاختراق.',
        openApiTitle: 'مواصفات OpenAPI 3.1 وفحص الأمان والتعاقد',
        openApiSubtitle: 'ملف openapi.yaml المرجعي لتوليد أنواع TypeScript مع فحص مباشر لحدود GeoJSON ومهلة max_duration_sec ومنع التكرار.',
        downloadOpenApiBtn: 'تنزيل openapi.yaml',
        redTeamBtn: 'تشغيل فحص الأمان والعقود',
        redTeamAudit: {
          title: 'قائمة الفحص الأمني لفريق الاختبار الأمني (Red Team Checklist)',
          subtitle: 'مصفوفة تحقق مباشرة تشمل عزل المستأجرين، أمان MQTT/mTLS والعتاد، ومقاومة البيانات الجغرافية والمزامنة.',
          runAuditBtn: 'تشغيل الفحص الأمني الشامل (10 ضوابط)',
          exportAuditBtn: 'تصدير تقرير التدقيق',
          statusPending: 'جاهز للفحص',
          statusPassed: 'ناجح',
          categories: {
            multi_tenancy: '1. عزل المستأجرين والصلاحيات',
            iot_mqtt_hw: '2. أمن إنترنت الأشياء و MQTT والعتاد',
            gis_offline_sync: '3. البيانات الجغرافية والمزامنة دون اتصال',
          },
          items: [
            { id: 'idor_bola', category: 'multi_tenancy', title: 'اختبار تجاوز الصلاحيات (IDOR / BOLA) على organization_id و parcel_id و device_id' },
            { id: 'rls_tables', category: 'multi_tenancy', title: 'تفعيل Row-Level Security (RLS) على جداول parcels و guidance_lines و operations و satellite' },
            { id: 'rbac_escalation', category: 'multi_tenancy', title: 'مراجعة أدوار RBAC ومنع المشغّل من تعديل إعدادات الأمان أو إدارة المستخدمين' },
            { id: 'mtls_x509', category: 'iot_mqtt_hw', title: 'فرض شهادات mTLS X.509 ومنع الاتصال المجهول أو الشهادات المنتهية والملغاة' },
            { id: 'mqtt_acl', category: 'iot_mqtt_hw', title: 'قواعد ACL في وسيط MQTT لمنع التداخل بين المؤسسات وحظر النشر على cmd/*' },
            { id: 'valve_failsafe_replay', category: 'iot_mqtt_hw', title: 'منع هجمات إعادة الإرسال على cmd/valve وفرض المهلة الزمنية max_duration_sec' },
            { id: 'ota_jtag_hardening', category: 'iot_mqtt_hw', title: 'إغلاق منافذ JTAG/SWD في الإنتاج، توقيع تحديثات OTA (Ed25519) ومنع التراجع' },
            { id: 'geojson_dos', category: 'gis_offline_sync', title: 'مقاومة ملفات GeoJSON المشوّهة أو الضخمة (> 2000 نقطة) لمنع استنزاف الموارد (DoS)' },
            { id: 'offline_sync_tamper', category: 'gis_offline_sync', title: 'التحقق من سلامة بيانات SQLite المحلية ومنع التكرار والتلاعب عبر /sync/batch' },
            { id: 'public_rate_spam', category: 'gis_offline_sync', title: 'حماية /public/calculator/estimate و /public/quotes ضد الحشو الآلي والحقن وتحديد الطلبات' },
          ],
        },
      },
    },
    footer: {
      copyright: '© 2026 SolDynamics Agtech. عتاد الزراعة الدقيقة، الذكاء الجغرافي، وسيادة البيانات الزراعية.',
      standards: 'OGC GeoJSON · ISO 11783 ISOBUS · MQTT TLS 1.3 · PostgreSQL PostGIS RLS',
      backToTop: 'الأعلى',
    },
  },
};
