-- SolDynbamics agtech — PostgreSQL + PostGIS Multi-Tenant Schema
-- Enforces Row-Level Security (RLS), 3D/Spatial GIST indexing, and Time-Series Partitioning

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Organizations, Users, and Farms
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    plan_tier VARCHAR(32) NOT NULL DEFAULT 'starter', -- starter | pro | enterprise
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    full_name VARCHAR(140) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'operator', -- owner | agronomist | operator | technician | auditor
    preferred_locale VARCHAR(8) NOT NULL DEFAULT 'ar', -- ar | fr | en
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Farms, Parcels (Polygons), and RTK AB Guidance Lines
CREATE TABLE farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    region_code VARCHAR(64),
    location GEOGRAPHY(Point, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    crop_type VARCHAR(80) NOT NULL, -- olive | wheat | potato | greenhouse | orchard
    area_hectares NUMERIC(12, 4) NOT NULL,
    boundary GEOMETRY(MultiPolygon, 4326) NOT NULL,
    soil_profile JSONB DEFAULT '{}'::jsonb, -- texture, ph, organic_matter
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_parcels_boundary_gix ON parcels USING GIST (boundary);

CREATE TABLE guidance_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    line_type VARCHAR(24) NOT NULL DEFAULT 'AB', -- AB | A_PLUS | CONTOUR | CURVE
    geometry GEOMETRY(LineStringZ, 4326) NOT NULL,
    swath_width_m NUMERIC(6, 2) NOT NULL,
    client_sync_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_guidance_geom_gix ON guidance_lines USING GIST (geometry);

-- 3. Hardware Devices & mTLS Identities
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
    device_serial VARCHAR(100) UNIQUE NOT NULL,
    device_type VARCHAR(40) NOT NULL, -- rtk_terminal | soil_node | valve_controller | weather_station | drone
    firmware_version VARCHAR(32) NOT NULL,
    cert_fingerprint VARCHAR(128) NOT NULL, -- SHA-256 mTLS client certificate fingerprint
    status VARCHAR(24) NOT NULL DEFAULT 'offline', -- online | offline | alert | maintenance
    last_seen_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. High-Frequency Telemetry Logs (Partitioned), Satellite NDVI, and Operations
CREATE TABLE telemetry_logs (
    id BIGSERIAL,
    organization_id UUID NOT NULL,
    device_id UUID NOT NULL,
    parcel_id UUID,
    recorded_at TIMESTAMPTZ NOT NULL,
    position GEOMETRY(PointZ, 4326),
    rtk_fix_status VARCHAR(20), -- FIXED | FLOAT | DGPS | SINGLE
    speed_kmh NUMERIC(6, 2),
    metrics JSONB NOT NULL DEFAULT '{}'::jsonb, -- soil_moisture, temp, ec, flow_rate, fuel_lph
    PRIMARY KEY (id, recorded_at)
) PARTITION BY RANGE (recorded_at);

CREATE TABLE satellite_observations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
    source_sensor VARCHAR(40) NOT NULL, -- SENTINEL-2 | LANDSAT-8/9 | UAV
    captured_at DATE NOT NULL,
    cloud_cover_pct NUMERIC(5, 2),
    ndvi_mean NUMERIC(5, 3),
    ndwi_mean NUMERIC(5, 3),
    stress_zones JSONB NULL, -- GeoJSON FeatureCollection payload
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE field_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
    operation_type VARCHAR(40) NOT NULL, -- tillage | planting | irrigation | spraying | fertilization | harvest
    season VARCHAR(16) NOT NULL, -- spring | summer | autumn | winter
    inputs_used JSONB NOT NULL DEFAULT '{}'::jsonb, -- water_m3, fertilizer_kg, seed_kg, fuel_l
    estimated_savings JSONB NOT NULL DEFAULT '{}'::jsonb,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Public Field Diagnosis & Quote Requests
CREATE TABLE quote_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(140) NOT NULL,
    phone_or_email VARCHAR(180) NOT NULL,
    region VARCHAR(120) NOT NULL,
    crop_type VARCHAR(80) NOT NULL,
    area_hectares NUMERIC(12, 2) NOT NULL,
    season VARCHAR(16),
    primary_challenge TEXT NOT NULL,
    estimated_roi_summary JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(24) NOT NULL DEFAULT 'new', -- new | reviewing | quoted | scheduled | closed
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Multi-Tenant Row-Level Security (RLS)
ALTER TABLE parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE guidance_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE satellite_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE field_operations ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_parcels ON parcels
    USING (organization_id = current_setting('app.current_org_id', true)::uuid);

CREATE POLICY tenant_isolation_guidance_lines ON guidance_lines
    USING (organization_id = current_setting('app.current_org_id', true)::uuid);

CREATE POLICY tenant_isolation_devices ON devices
    USING (organization_id = current_setting('app.current_org_id', true)::uuid);

CREATE POLICY tenant_isolation_satellite ON satellite_observations
    USING (organization_id = current_setting('app.current_org_id', true)::uuid);

CREATE POLICY tenant_isolation_operations ON field_operations
    USING (organization_id = current_setting('app.current_org_id', true)::uuid);
