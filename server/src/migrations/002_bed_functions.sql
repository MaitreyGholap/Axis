-- Bed moves live in the database so the API (Node) and the simulator (Python) share one
-- implementation. Each function locks the bed row(s) it touches with SELECT ... FOR UPDATE:
-- if two people try to claim the same bed at the same moment, the second one waits for the
-- first to finish, then sees the bed is Occupied and gets BED_TAKEN.
-- Errors are raised with the error code as the message, e.g. RAISE EXCEPTION 'BED_TAKEN'.

CREATE FUNCTION lock_free_bed(p_bed text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM beds WHERE id = p_bed FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  ELSIF v_status = 'Occupied' THEN
    RAISE EXCEPTION 'BED_TAKEN';
  ELSIF v_status <> 'Available' THEN
    RAISE EXCEPTION 'BED_UNAVAILABLE';
  END IF;
END $$;

CREATE FUNCTION admit_patient(p_patient text, p_bed text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM patients WHERE id = p_patient FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  ELSIF v_status <> 'Waiting' THEN
    RAISE EXCEPTION 'PATIENT_NOT_WAITING';
  END IF;

  PERFORM lock_free_bed(p_bed);

  UPDATE beds SET status = 'Occupied', patient_id = p_patient WHERE id = p_bed;
  UPDATE patients
     SET status = 'Admitted',
         admitted_at = now(),
         seen_at = COALESCE(seen_at, now())
   WHERE id = p_patient;
END $$;

CREATE FUNCTION transfer_patient(p_patient text, p_bed text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_old_bed text;
BEGIN
  SELECT id INTO v_old_bed FROM beds WHERE patient_id = p_patient FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PATIENT_NOT_ADMITTED';
  END IF;

  PERFORM lock_free_bed(p_bed);

  UPDATE beds SET status = 'Available', patient_id = NULL WHERE id = v_old_bed;
  UPDATE beds SET status = 'Occupied', patient_id = p_patient WHERE id = p_bed;
END $$;

CREATE FUNCTION discharge_patient(p_patient text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_bed text;
BEGIN
  SELECT id INTO v_bed FROM beds WHERE patient_id = p_patient FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PATIENT_NOT_ADMITTED';
  END IF;

  UPDATE beds SET status = 'Available', patient_id = NULL WHERE id = v_bed;
  UPDATE patients SET status = 'Discharged', discharged_at = now() WHERE id = p_patient;
END $$;
