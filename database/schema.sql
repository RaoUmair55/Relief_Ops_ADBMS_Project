-- ============================================================
--  ReliefOps — Disaster Relief & Resource Coordination System
--  DATABASE SCHEMA  (PostgreSQL 18)
--  ADBMS Topics Covered:
--    * JSONB columns (NoSQL-in-SQL)        → DISASTER.metadata, RESOURCE.specs
--    * Custom ENUM types                   → disaster_type, severity_level, etc.
--    * Composite Primary Key               → INVENTORY(camp_id, resource_id)
--    * CHECK constraints                   → quantity ≥ 0, severity range
--    * Foreign Keys (referential integrity)→ all child tables
--    * B-tree Indexes                      → FK columns for join performance
--    * GIN Indexes                         → JSONB columns for JSON queries
-- ============================================================

-- Drop everything if re-running
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

-- ============================================================
--  ENUM TYPES
-- ============================================================
CREATE TYPE disaster_type AS ENUM (
    'flood', 'earthquake', 'cyclone', 'wildfire', 'landslide', 'drought', 'tsunami'
);

CREATE TYPE severity_level AS ENUM ('low', 'moderate', 'high', 'critical');

CREATE TYPE disaster_status AS ENUM ('active', 'monitoring', 'resolved');

CREATE TYPE team_status AS ENUM ('standby', 'deployed', 'returning', 'off_duty');

CREATE TYPE vehicle_type AS ENUM ('truck', 'helicopter', 'boat', 'ambulance', 'jeep');

CREATE TYPE vehicle_status AS ENUM ('available', 'dispatched', 'maintenance', 'retired');

CREATE TYPE resource_category AS ENUM (
    'food', 'water', 'medicine', 'shelter', 'clothing', 'equipment', 'fuel'
);

-- ============================================================
--  TABLE: DISASTER
--  ADBMS: JSONB column `metadata` for flexible attributes
--         (affected_area_km2, weather, coordinates, agencies, etc.)
-- ============================================================
CREATE TABLE disaster (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(200)     NOT NULL,
    type            disaster_type    NOT NULL,
    severity        severity_level   NOT NULL,
    status          disaster_status  NOT NULL DEFAULT 'active',
    location        VARCHAR(300)     NOT NULL,
    started_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    affected_people INTEGER          CHECK (affected_people >= 0),
    -- JSONB: flexible metadata — weather data, coordinates, agency info
    metadata        JSONB            NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN disaster.metadata IS
  'JSONB payload. Example: {"affected_area_km2": 450, "coordinates": {"lat": 30.3, "lon": 71.5}, "agencies": ["NDMA","UN"], "weather": {"rainfall_mm": 120}}';

-- ============================================================
--  TABLE: CAMP
-- ============================================================
CREATE TABLE camp (
    id              SERIAL PRIMARY KEY,
    disaster_id     INTEGER          NOT NULL REFERENCES disaster(id) ON DELETE CASCADE,
    name            VARCHAR(200)     NOT NULL,
    location        VARCHAR(300)     NOT NULL,
    capacity        INTEGER          NOT NULL CHECK (capacity > 0),
    current_occupancy INTEGER        NOT NULL DEFAULT 0 CHECK (current_occupancy >= 0),
    is_active       BOOLEAN          NOT NULL DEFAULT TRUE,
    established_at  TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    contact_number  VARCHAR(20),
    CONSTRAINT chk_occupancy_capacity CHECK (current_occupancy <= capacity)
);

-- ============================================================
--  TABLE: RESCUE_TEAM
-- ============================================================
CREATE TABLE rescue_team (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(200)     NOT NULL UNIQUE,
    leader_name     VARCHAR(150)     NOT NULL,
    member_count    INTEGER          NOT NULL CHECK (member_count > 0),
    specialization  VARCHAR(100),
    status          team_status      NOT NULL DEFAULT 'standby',
    assigned_camp_id INTEGER         REFERENCES camp(id) ON DELETE SET NULL,
    contact_number  VARCHAR(20),
    deployed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ============================================================
--  TABLE: RESOURCE
--  ADBMS: JSONB column `specs` for item-specific attributes
--         (unit, expiry, weight_kg, manufacturer, etc.)
-- ============================================================
CREATE TABLE resource (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(200)     NOT NULL,
    category        resource_category NOT NULL,
    total_quantity  INTEGER          NOT NULL DEFAULT 0 CHECK (total_quantity >= 0),
    -- JSONB: flexible specs vary per resource type
    specs           JSONB            NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN resource.specs IS
  'JSONB payload. Example: {"unit": "kg", "weight_per_unit_kg": 1, "expiry_days": 365, "manufacturer": "WFP", "temperature_sensitive": false}';

-- ============================================================
--  TABLE: INVENTORY  (Composite Primary Key)
--  ADBMS: Demonstrates Composite PK + junction table (normalization)
-- ============================================================
CREATE TABLE inventory (
    camp_id         INTEGER          NOT NULL REFERENCES camp(id) ON DELETE CASCADE,
    resource_id     INTEGER          NOT NULL REFERENCES resource(id) ON DELETE CASCADE,
    quantity        INTEGER          NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    last_updated    TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    -- COMPOSITE PRIMARY KEY — ADBMS feature demo
    PRIMARY KEY (camp_id, resource_id)
);

-- ============================================================
--  TABLE: VEHICLE
-- ============================================================
CREATE TABLE vehicle (
    id              SERIAL PRIMARY KEY,
    registration    VARCHAR(50)      NOT NULL UNIQUE,
    type            vehicle_type     NOT NULL,
    capacity_kg     INTEGER          NOT NULL CHECK (capacity_kg > 0),
    status          vehicle_status   NOT NULL DEFAULT 'available',
    assigned_camp_id INTEGER         REFERENCES camp(id) ON DELETE SET NULL,
    driver_name     VARCHAR(150),
    last_dispatched TIMESTAMPTZ,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ============================================================
--  TABLE: AID_DISTRIBUTION
--  ADBMS: Transactions — distribution is always wrapped in BEGIN/COMMIT
--         Triggers — AFTER INSERT updates inventory & writes audit log
-- ============================================================
CREATE TABLE aid_distribution (
    id              SERIAL PRIMARY KEY,
    camp_id         INTEGER          NOT NULL REFERENCES camp(id) ON DELETE RESTRICT,
    resource_id     INTEGER          NOT NULL REFERENCES resource(id) ON DELETE RESTRICT,
    vehicle_id      INTEGER          REFERENCES vehicle(id) ON DELETE SET NULL,
    quantity        INTEGER          NOT NULL CHECK (quantity > 0),
    distributed_by  VARCHAR(150)     NOT NULL,
    distributed_at  TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    notes           TEXT
);

-- ============================================================
--  TABLE: AUDIT_LOG
--  ADBMS: Written automatically by triggers — proves trigger functionality
-- ============================================================
CREATE TABLE audit_log (
    id              SERIAL PRIMARY KEY,
    table_name      VARCHAR(100)     NOT NULL,
    operation       VARCHAR(10)      NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    record_id       INTEGER,
    old_values      JSONB,
    new_values      JSONB,
    changed_by      VARCHAR(100)     DEFAULT current_user,
    changed_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ============================================================
--  INDEXES
--  ADBMS: B-tree on FK columns + GIN on JSONB for performance
-- ============================================================

-- B-tree indexes on foreign keys (improve JOIN performance)
CREATE INDEX idx_camp_disaster      ON camp(disaster_id);
CREATE INDEX idx_team_camp          ON rescue_team(assigned_camp_id);
CREATE INDEX idx_inventory_camp     ON inventory(camp_id);
CREATE INDEX idx_inventory_resource ON inventory(resource_id);
CREATE INDEX idx_vehicle_camp       ON vehicle(assigned_camp_id);
CREATE INDEX idx_distribution_camp  ON aid_distribution(camp_id);
CREATE INDEX idx_distribution_res   ON aid_distribution(resource_id);
CREATE INDEX idx_distribution_time  ON aid_distribution(distributed_at DESC);
CREATE INDEX idx_audit_table        ON audit_log(table_name, changed_at DESC);

-- GIN indexes on JSONB columns (support @>, ?, jsonpath queries)
CREATE INDEX idx_disaster_meta_gin  ON disaster USING GIN (metadata);
CREATE INDEX idx_resource_specs_gin ON resource  USING GIN (specs);

-- Partial index: only active disasters
CREATE INDEX idx_disaster_active    ON disaster(status) WHERE status = 'active';

-- ============================================================
--  UPDATED_AT auto-update trigger function (utility)
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_disaster_updated_at
    BEFORE UPDATE ON disaster
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
