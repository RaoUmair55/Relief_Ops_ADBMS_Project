-- ============================================================
--  ReliefOps — SEED DATA
--  Realistic disaster-relief scenario for demo & viva
-- ============================================================

-- ============================================================
--  DISASTERS (with JSONB metadata)
-- ============================================================
INSERT INTO disaster (name, type, severity, status, location, affected_people, started_at, metadata) VALUES
(
  'Indus River Mega Flood 2025',
  'flood', 'critical', 'active',
  'Sindh & Southern Punjab, Pakistan',
  2500000,
  '2025-07-15 06:00:00+05',
  '{
    "affected_area_km2": 4500,
    "coordinates": {"lat": 27.5, "lon": 68.7},
    "agencies": ["NDMA","UN-OCHA","WFP","UNICEF"],
    "weather": {"rainfall_mm": 340, "wind_speed_kmh": 45},
    "river_level_meters": 12.8,
    "breach_count": 7
  }'::JSONB
),
(
  'Balochistan Earthquake M6.8',
  'earthquake', 'high', 'active',
  'Quetta District, Balochistan',
  180000,
  '2025-08-02 03:45:00+05',
  '{
    "magnitude": 6.8,
    "depth_km": 12,
    "coordinates": {"lat": 30.18, "lon": 66.99},
    "agencies": ["NDMA","PDM","WHO"],
    "aftershocks": 23,
    "buildings_collapsed": 1400
  }'::JSONB
),
(
  'Karachi Cyclone Dana',
  'cyclone', 'high', 'monitoring',
  'Karachi Coastal Belt',
  95000,
  '2025-09-10 18:00:00+05',
  '{
    "wind_speed_kmh": 165,
    "eye_diameter_km": 40,
    "coordinates": {"lat": 24.86, "lon": 67.01},
    "agencies": ["PMD","NDMA","Navy"],
    "storm_surge_meters": 3.2,
    "evacuation_zones": ["DHA","Clifton","Kemari"]
  }'::JSONB
),
(
  'Northern Punjab Flash Floods',
  'flood', 'moderate', 'resolved',
  'Rawalpindi & Attock Districts',
  45000,
  '2025-06-20 12:00:00+05',
  '{
    "affected_area_km2": 320,
    "coordinates": {"lat": 33.6, "lon": 72.8},
    "agencies": ["PDMA","Rescue1122"],
    "weather": {"rainfall_mm": 180}
  }'::JSONB
);

-- ============================================================
--  CAMPS
-- ============================================================
INSERT INTO camp (disaster_id, name, location, capacity, current_occupancy, established_at, contact_number) VALUES
-- Sindh Flood camps
(1, 'Camp Alpha - Sukkur',        'Near Sukkur Barrage, Sindh',      5000, 4200, '2025-07-16 08:00+05', '+92-71-5600100'),
(1, 'Camp Bravo - Larkana',       'Larkana City Sports Complex',     3500, 3500, '2025-07-17 09:00+05', '+92-74-4050200'),
(1, 'Camp Charlie - Shahdadkot',  'Shahdadkot Government School',    2000, 1750, '2025-07-18 11:00+05', '+92-74-4600300'),
(1, 'Camp Delta - Dadu',          'Dadu District Stadium',           4000, 2800, '2025-07-19 07:30+05', '+92-25-4780400'),
-- Earthquake camps
(2, 'Camp Echo - Quetta Central', 'Quetta University Grounds',       2500, 2200, '2025-08-02 08:00+05', '+92-81-9202100'),
(2, 'Camp Foxtrot - Mastung',     'Mastung Tehsil Headquarters',     1500, 980,  '2025-08-03 10:00+05', '+92-81-9230200'),
-- Cyclone camps
(3, 'Camp Golf - Karachi North',  'Expo Centre Karachi',             6000, 3400, '2025-09-09 14:00+05', '+92-21-3560100');

-- ============================================================
--  RESCUE TEAMS
-- ============================================================
INSERT INTO rescue_team (name, leader_name, member_count, specialization, status, assigned_camp_id, contact_number, deployed_at) VALUES
('Alpha Rescue Unit',    'Capt. Tariq Hassan',   25, 'Water Rescue & Swift Boat', 'deployed',  1, '+92-300-1111001', '2025-07-16 10:00+05'),
('Bravo Medical Squad',  'Dr. Amina Siddiqui',   18, 'Emergency Medical Care',   'deployed',  2, '+92-300-1111002', '2025-07-17 09:30+05'),
('Charlie Search Team',  'Lt. Kamran Baig',      30, 'Search & Rescue (Urban)',  'deployed',  5, '+92-300-1111003', '2025-08-02 09:00+05'),
('Delta Engineering',    'Engr. Zara Malik',     12, 'Structural Assessment',    'deployed',  5, '+92-300-1111004', '2025-08-03 08:00+05'),
('Echo Supply Chain',    'Maj. Farrukh Mirza',   20, 'Logistics & Distribution', 'deployed',  1, '+92-300-1111005', '2025-07-16 12:00+05'),
('Foxtrot Comms Unit',   'Tech. Saad Raza',       8, 'Communications & IT',      'standby',  NULL,'92-300-1111006', NULL),
('Golf Evacuation Team', 'Sgt. Nadia Qadir',     35, 'Mass Evacuation',          'deployed',  7, '+92-300-1111007', '2025-09-09 15:00+05'),
('Hotel Drone Ops',      'Pilot Bilal Ahmed',     6, 'Drone Surveillance',       'standby',  NULL,'+92-300-1111008',NULL);

-- ============================================================
--  RESOURCES (with JSONB specs)
-- ============================================================
INSERT INTO resource (name, category, total_quantity, specs) VALUES
('Ready-to-Eat Rations (Pak Army)',  'food',      50000,
 '{"unit":"packet","weight_kg":0.8,"calories":2100,"meals":3,"shelf_life_days":730,"manufacturer":"Army Ordnance"}'::JSONB),
('Bottled Water 1.5L',               'water',    200000,
 '{"unit":"bottle","volume_liters":1.5,"expiry_months":24,"brand":"Nestlé Pure Life"}'::JSONB),
('Oral Rehydration Salts (ORS)',      'medicine',  30000,
 '{"unit":"sachet","weight_g":25,"temperature_sensitive":false,"who_approved":true,"manufacturer":"ICI Pakistan"}'::JSONB),
('First Aid Kit (Standard)',          'medicine',   5000,
 '{"unit":"kit","items":["bandages","antiseptic","gauze","gloves","scissors"],"manufacturer":"3M"}'::JSONB),
('Emergency Tent (Family)',           'shelter',   10000,
 '{"unit":"tent","capacity_persons":6,"weight_kg":12,"waterproof":true,"setup_minutes":20,"manufacturer":"UNHCR"}'::JSONB),
('Rescue Boat (Inflatable)',          'equipment',    80,
 '{"unit":"boat","capacity_persons":8,"engine_hp":40,"fuel":"petrol","weight_kg":150}'::JSONB),
('Generator (5KW)',                   'equipment',   200,
 '{"unit":"generator","power_kw":5,"fuel":"diesel","runtime_hours":12,"brand":"Honda"}'::JSONB),
('Winter Blanket',                   'clothing',  80000,
 '{"unit":"piece","material":"wool_fleece","weight_kg":1.2,"size":"180x130cm"}'::JSONB),
('Diesel Fuel',                      'fuel',     100000,
 '{"unit":"litre","grade":"Euro-5","storage":"drum_200L","flash_point_c":56}'::JSONB),
('Purification Tablets (Chlorine)',  'water',     500000,
 '{"unit":"tablet","treats_liters":1,"expiry_years":5,"manufacturer":"WFP"}'::JSONB);

-- ============================================================
--  INVENTORY (Initial stock at each camp)
-- ============================================================
INSERT INTO inventory (camp_id, resource_id, quantity) VALUES
-- Camp Alpha - Sukkur
(1, 1, 8000),   -- rations
(1, 2, 25000),  -- water
(1, 3, 3000),   -- ORS
(1, 4, 300),    -- first aid
(1, 5, 800),    -- tents
(1, 8, 6000),   -- blankets
-- Camp Bravo - Larkana
(2, 1, 6000),
(2, 2, 18000),
(2, 3, 2500),
(2, 5, 600),
(2, 8, 4000),
-- Camp Charlie - Shahdadkot
(3, 1, 3500),
(3, 2, 10000),
(3, 5, 350),
(3, 8, 2000),
-- Camp Delta - Dadu
(4, 1, 5000),
(4, 2, 15000),
(4, 3, 1500),
(4, 5, 500),
(4, 7, 20),     -- generators
-- Camp Echo - Quetta
(5, 1, 4000),
(5, 2, 12000),
(5, 4, 500),
(5, 5, 700),
(5, 8, 5000),
-- Camp Foxtrot - Mastung
(6, 1, 2000),
(6, 2, 6000),
(6, 4, 200),
(6, 5, 250),
-- Camp Golf - Karachi
(7, 1, 7000),
(7, 2, 20000),
(7, 3, 2000),
(7, 5, 900),
(7, 8, 7000);

-- ============================================================
--  VEHICLES
-- ============================================================
INSERT INTO vehicle (registration, type, capacity_kg, status, assigned_camp_id, driver_name) VALUES
('SND-2025-TRK-001', 'truck',       5000, 'dispatched',  1, 'Ali Hassan'),
('SND-2025-TRK-002', 'truck',       5000, 'available',   1, 'Raza Khan'),
('SND-2025-TRK-003', 'truck',       8000, 'available',   2, 'Imran Shah'),
('SND-2025-BOA-001', 'boat',        1200, 'dispatched',  1, 'Tariq Niazi'),
('SND-2025-BOA-002', 'boat',        1200, 'available',  NULL,NULL),
('SND-2025-HEL-001', 'helicopter',  2000, 'available',  NULL,'Pilot Arif Malik'),
('QTA-2025-TRK-001', 'truck',       5000, 'dispatched',  5, 'Sadiq Baloch'),
('QTA-2025-AMB-001', 'ambulance',    800, 'available',   5, 'Dr. Rehman'),
('QTA-2025-JEP-001', 'jeep',         600, 'available',   6, 'Nawaz Shah'),
('KHI-2025-TRK-001', 'truck',       5000, 'available',   7, 'Waleed Siddiqui'),
('KHI-2025-HEL-001', 'helicopter',  2000, 'available',  NULL,'Pilot Sana Mir'),
('KHI-2025-BOA-001', 'boat',        1500, 'dispatched',  7, 'Hamid Ali');

-- ============================================================
--  SAMPLE AID DISTRIBUTIONS (triggers will have updated inventory)
--  NOTE: We insert directly (bypassing trigger context for seed),
--  then manually sync inventory to expected state.
-- ============================================================
INSERT INTO aid_distribution (camp_id, resource_id, quantity, distributed_by, distributed_at, notes) VALUES
(1, 1, 500, 'Maj. Farrukh Mirza', '2025-07-17 08:00+05', 'Morning ration distribution — 500 families'),
(1, 2, 2000,'Maj. Farrukh Mirza', '2025-07-17 08:30+05', '2000 bottles — block A & B'),
(2, 1, 300, 'Dr. Amina Siddiqui', '2025-07-18 09:00+05', 'Day 2 rations'),
(2, 3, 200, 'Dr. Amina Siddiqui', '2025-07-18 09:15+05', 'ORS for diarrhoea cases'),
(5, 4, 50,  'Engr. Zara Malik',   '2025-08-03 10:00+05', 'First aid for rescue workers'),
(5, 1, 400, 'Capt. Tariq Hassan', '2025-08-04 07:30+05', 'Earthquake survivors rations'),
(7, 8, 600, 'Sgt. Nadia Qadir',   '2025-09-10 06:00+05', 'Blankets before cold front');
