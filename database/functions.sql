-- ============================================================
--  ReliefOps — STORED PROCEDURES, TRIGGERS & VIEWS
--  ADBMS Topics Covered:
--    * Stored Procedures  → distribute_aid(), dispatch_vehicle(), camp_capacity_pct()
--    * Triggers           → trg_distribution_inventory, trg_audit_*
--    * Views              → camp_resource_summary, disaster_status_view, etc.
--    * Window Functions   → RANK(), SUM() OVER (PARTITION BY ...)
--    * Transactions       → distribute_aid() uses explicit BEGIN/EXCEPTION/COMMIT
-- ============================================================
/*
   Functions and procedures for ReliefOps database.
   This file defines stored procedures for aid distribution and vehicle
   dispatch, utility functions for camp capacity, triggers for auditing
   and inventory management, and several analytical views used by the
   dashboard. Each object includes comments describing its purpose,
   inputs, and behavior.
*/
-- ============================================================
--  STORED PROCEDURE: distribute_aid
--  ADBMS: Full ACID transaction — checks inventory, deducts,
--         inserts distribution record, rolls back on failure.
--  Usage: CALL distribute_aid(camp_id, resource_id, qty, 'officer_name');
-- ============================================================
/*
Procedure distribute_aid:
Distributes aid to a camp with transactional safety.
Parameters:
  p_camp_id INTEGER - Target camp ID
  p_resource_id INTEGER - Resource ID to distribute
  p_quantity INTEGER - Quantity to distribute
  p_distributed_by VARCHAR(150) - Officer responsible
  p_vehicle_id INTEGER (optional) - Vehicle used
  p_notes TEXT (optional) - Additional notes
*/
CREATE OR REPLACE PROCEDURE distribute_aid(
    p_camp_id       INTEGER,
    p_resource_id   INTEGER,
    p_quantity      INTEGER,
    p_distributed_by VARCHAR(150),
    p_vehicle_id    INTEGER DEFAULT NULL,
    p_notes         TEXT    DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_available INTEGER;
BEGIN
    -- Lock the inventory row to prevent concurrent over-distribution
    SELECT quantity INTO v_available
    FROM inventory
    WHERE camp_id = p_camp_id AND resource_id = p_resource_id
    FOR UPDATE;  -- ROW-LEVEL LOCK — key for concurrency demo

    IF v_available IS NULL THEN
        RAISE EXCEPTION 'No inventory record found for camp % and resource %',
            p_camp_id, p_resource_id;
    END IF;

    IF v_available < p_quantity THEN
        RAISE EXCEPTION 'Insufficient stock. Available: %, Requested: %',
            v_available, p_quantity;
    END IF;

    -- Insert distribution record (trigger will fire and deduct inventory)
    INSERT INTO aid_distribution (camp_id, resource_id, vehicle_id, quantity, distributed_by, notes)
    VALUES (p_camp_id, p_resource_id, p_vehicle_id, p_quantity, p_distributed_by, p_notes);

    RAISE NOTICE 'Aid distribution successful: % units of resource % to camp %',
        p_quantity, p_resource_id, p_camp_id;
END;
$$;

-- ============================================================
--  STORED PROCEDURE: dispatch_vehicle
--  Updates vehicle status + logs the dispatch
-- ============================================================
/*
Procedure dispatch_vehicle:
Updates vehicle status to dispatched and logs the assignment.
Parameters:
  p_vehicle_id INTEGER - Vehicle to dispatch
  p_camp_id INTEGER - Destination camp ID
  p_driver_name VARCHAR(150) (optional) - Driver name
*/
CREATE OR REPLACE PROCEDURE dispatch_vehicle(
    p_vehicle_id    INTEGER,
    p_camp_id       INTEGER,
    p_driver_name   VARCHAR(150) DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_status vehicle_status;
BEGIN
    SELECT status INTO v_status FROM vehicle WHERE id = p_vehicle_id FOR UPDATE;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Vehicle % not found', p_vehicle_id;
    END IF;

    IF v_status != 'available' THEN
        RAISE EXCEPTION 'Vehicle % is not available (current status: %)',
            p_vehicle_id, v_status;
    END IF;

    UPDATE vehicle
    SET status           = 'dispatched',
        assigned_camp_id = p_camp_id,
        driver_name      = COALESCE(p_driver_name, driver_name),
        last_dispatched  = NOW()
    WHERE id = p_vehicle_id;

    RAISE NOTICE 'Vehicle % dispatched to camp %', p_vehicle_id, p_camp_id;
END;
$$;

-- ============================================================
--  FUNCTION: get_camp_capacity_pct
--  Returns occupancy percentage for a camp
-- ============================================================
/*
Function get_camp_capacity_pct:
Returns the occupancy percentage of a camp.
Parameter:
  p_camp_id INTEGER - Camp ID
Returns:
  NUMERIC(5,2) - Percentage of capacity used
*/
CREATE OR REPLACE FUNCTION get_camp_capacity_pct(p_camp_id INTEGER)
RETURNS NUMERIC(5,2) LANGUAGE plpgsql AS $$
DECLARE
    v_capacity  INTEGER;
    v_occupancy INTEGER;
BEGIN
    SELECT capacity, current_occupancy
    INTO v_capacity, v_occupancy
    FROM camp WHERE id = p_camp_id;

    IF v_capacity IS NULL OR v_capacity = 0 THEN RETURN 0; END IF;
    RETURN ROUND((v_occupancy::NUMERIC / v_capacity) * 100, 2);
END;
$$;

-- ============================================================
--  TRIGGER: After INSERT on aid_distribution
--  → Deducts from inventory
--  → Writes to audit_log
--  ADBMS: Demonstrates triggers firing automatically on DML
-- ============================================================
/*
Trigger function trg_fn_distribution_after_insert:
Runs after an aid_distribution insert to deduct inventory and log the action.
*/
CREATE OR REPLACE FUNCTION trg_fn_distribution_after_insert()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    -- 1. Deduct inventory
    UPDATE inventory
    SET quantity     = quantity - NEW.quantity,
        last_updated = NOW()
    WHERE camp_id = NEW.camp_id AND resource_id = NEW.resource_id;

    -- 2. Write audit log
    INSERT INTO audit_log (table_name, operation, record_id, new_values)
    VALUES (
        'aid_distribution',
        'INSERT',
        NEW.id,
        jsonb_build_object(
            'camp_id',       NEW.camp_id,
            'resource_id',   NEW.resource_id,
            'quantity',      NEW.quantity,
            'distributed_by',NEW.distributed_by,
            'distributed_at',NEW.distributed_at
        )
    );

    RETURN NEW;
END;
$$;

/*
Trigger trg_distribution_after_insert:
Fires after INSERT on aid_distribution to invoke trg_fn_distribution_after_insert.
*/
CREATE TRIGGER trg_distribution_after_insert
    AFTER INSERT ON aid_distribution
    FOR EACH ROW EXECUTE FUNCTION trg_fn_distribution_after_insert();

-- ============================================================
--  TRIGGER: Generic audit trigger for rescue_team changes
-- ============================================================
/*
Trigger function trg_fn_rescue_team_audit:
Creates audit entries for updates or deletions on rescue_team.
*/
CREATE OR REPLACE FUNCTION trg_fn_rescue_team_audit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_log (table_name, operation, record_id, old_values, new_values)
        VALUES (
            'rescue_team', 'UPDATE', NEW.id,
            jsonb_build_object('status', OLD.status, 'assigned_camp_id', OLD.assigned_camp_id),
            jsonb_build_object('status', NEW.status, 'assigned_camp_id', NEW.assigned_camp_id)
        );
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (table_name, operation, record_id, old_values)
        VALUES ('rescue_team', 'DELETE', OLD.id,
            row_to_json(OLD)::JSONB);
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$;

/*
Trigger trg_rescue_team_audit:
Runs after UPDATE or DELETE on rescue_team to call trg_fn_rescue_team_audit.
*/
CREATE TRIGGER trg_rescue_team_audit
    AFTER UPDATE OR DELETE ON rescue_team
    FOR EACH ROW EXECUTE FUNCTION trg_fn_rescue_team_audit();

-- ============================================================
--  VIEW: camp_resource_summary
--  ADBMS: View + Window Function (RANK per camp by quantity)
-- ============================================================
/*
View camp_resource_summary:
Aggregates resource quantities per camp with ranking and total stock.
*/
CREATE OR REPLACE VIEW camp_resource_summary AS
SELECT
    c.id                                    AS camp_id,
    c.name                                  AS camp_name,
    d.name                                  AS disaster_name,
    d.severity,
    r.id                                    AS resource_id,
    r.name                                  AS resource_name,
    r.category                              AS resource_category,
    i.quantity,
    i.last_updated,
    get_camp_capacity_pct(c.id)             AS occupancy_pct,
    -- WINDOW FUNCTION: rank resources within each camp by quantity
    RANK() OVER (
        PARTITION BY c.id
        ORDER BY i.quantity DESC
    )                                       AS resource_rank,
    -- WINDOW FUNCTION: total resources per camp
    SUM(i.quantity) OVER (PARTITION BY c.id) AS camp_total_stock
FROM inventory i
JOIN camp     c ON c.id = i.camp_id
JOIN resource r ON r.id = i.resource_id
JOIN disaster d ON d.id = c.disaster_id;

-- ============================================================
--  VIEW: disaster_status_view
--  Aggregated stats per disaster — used for dashboard
-- ============================================================
/*
View disaster_status_view:
Provides aggregated statistics per disaster for dashboards.
*/
CREATE OR REPLACE VIEW disaster_status_view AS
SELECT
    d.id,
    d.name,
    d.type,
    d.severity,
    d.status,
    d.location,
    d.affected_people,
    d.started_at,
    d.metadata,
    COUNT(DISTINCT c.id)   AS camp_count,
    COUNT(DISTINCT rt.id)  AS team_count,
    SUM(c.current_occupancy) AS total_displaced,
    SUM(c.capacity)          AS total_capacity
FROM disaster d
LEFT JOIN camp c         ON c.disaster_id = d.id
LEFT JOIN rescue_team rt ON rt.assigned_camp_id = c.id
GROUP BY d.id, d.name, d.type, d.severity, d.status,
         d.location, d.affected_people, d.started_at, d.metadata;

-- ============================================================
--  VIEW: team_deployment_view
-- ============================================================
/*
View team_deployment_view:
Shows deployment details of rescue teams linked to camps and disasters.
*/
CREATE OR REPLACE VIEW team_deployment_view AS
SELECT
    rt.id,
    rt.name                 AS team_name,
    rt.leader_name,
    rt.member_count,
    rt.specialization,
    rt.status,
    rt.deployed_at,
    c.name                  AS camp_name,
    c.location              AS camp_location,
    d.name                  AS disaster_name,
    d.severity              AS disaster_severity
FROM rescue_team rt
LEFT JOIN camp     c ON c.id = rt.assigned_camp_id
LEFT JOIN disaster d ON d.id = c.disaster_id;

-- ============================================================
--  VIEW: distribution_summary
--  Shows distributions with window-function running total
-- ============================================================
/*
View distribution_summary:
Lists aid distributions with a running total per resource.
*/
CREATE OR REPLACE VIEW distribution_summary AS
SELECT
    ad.id,
    ad.distributed_at,
    c.name                  AS camp_name,
    r.name                  AS resource_name,
    r.category,
    ad.quantity,
    ad.distributed_by,
    ad.notes,
    -- WINDOW FUNCTION: running total of each resource distributed
    SUM(ad.quantity) OVER (
        PARTITION BY ad.resource_id
        ORDER BY ad.distributed_at
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    )                       AS running_total_distributed
FROM aid_distribution ad
JOIN camp     c ON c.id = ad.camp_id
JOIN resource r ON r.id = ad.resource_id
ORDER BY ad.distributed_at DESC;

-- ============================================================
--  VIEW: dashboard_summary
--  Single query for the React dashboard — returns key stats
-- ============================================================
/*
View dashboard_summary:
Compact summary for the React dashboard with key system metrics.
*/
CREATE OR REPLACE VIEW dashboard_summary AS
SELECT
    (SELECT COUNT(*) FROM disaster WHERE status = 'active')           AS active_disasters,
    (SELECT COUNT(*) FROM camp WHERE is_active = TRUE)                 AS active_camps,
    (SELECT COUNT(*) FROM rescue_team WHERE status = 'deployed')       AS deployed_teams,
    (SELECT COUNT(*) FROM vehicle WHERE status = 'available')          AS available_vehicles,
    (SELECT COALESCE(SUM(current_occupancy),0) FROM camp)              AS total_displaced,
    (SELECT COUNT(*) FROM aid_distribution
     WHERE distributed_at >= NOW() - INTERVAL '24 hours')             AS distributions_24h,
    (SELECT COUNT(*) FROM rescue_team)                                 AS total_teams,
    (SELECT COUNT(*) FROM vehicle)                                     AS total_vehicles;
