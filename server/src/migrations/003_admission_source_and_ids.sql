-- Where an inpatient came from: the ER queue, or a planned admission (OPD referral / elective).
ALTER TABLE patients ADD COLUMN admission_source text NOT NULL DEFAULT 'ER'
  CHECK (admission_source IN ('ER', 'Planned'));

-- lpad() cuts longer strings down to the given length, so PX-10000 would become PX-1000 and clash.
-- Pad to at least 5 digits, never fewer than the number has.
CREATE FUNCTION padded_id(prefix text, n bigint) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT prefix || lpad(n::text, greatest(5, length(n::text)), '0')
$$;
ALTER TABLE patients     ALTER COLUMN id SET DEFAULT padded_id('PX-',  nextval('patient_seq'));
ALTER TABLE appointments ALTER COLUMN id SET DEFAULT padded_id('APT-', nextval('appointment_seq'));
ALTER TABLE alerts       ALTER COLUMN id SET DEFAULT padded_id('ALT-', nextval('alert_seq'));
