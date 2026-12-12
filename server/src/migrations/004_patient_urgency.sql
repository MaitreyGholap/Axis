-- ER triage urgency from the dataset's four levels. Priority (High/Medium/Low) is what staff see;
-- urgency is kept so the simulator can use the dataset's wait, admission and LWBS rates per level.
-- Planned admissions have no urgency.
ALTER TABLE patients ADD COLUMN urgency text CHECK (urgency IN ('Critical', 'High', 'Medium', 'Low'));
