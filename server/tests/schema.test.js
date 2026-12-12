import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { db } from '../src/db.js';
import { migrate } from '../src/migrate.js';
import { resetDb, insertMiniHospital } from './helpers.js';

const bed = async (id) => (await db.query('SELECT * FROM beds WHERE id = $1', [id])).rows[0];
const patient = async (id) => (await db.query('SELECT * FROM patients WHERE id = $1', [id])).rows[0];

describe('schema and bed functions', () => {
  beforeEach(async () => {
    await resetDb();
    await insertMiniHospital();
  });
  afterAll(() => db.end());

  it('migrate applies all files once', async () => {
    expect(await migrate(db.pool)).toEqual([]);
  });

  it('a patient cannot hold two beds', async () => {
    await db.query(`UPDATE beds SET patient_id = 'PX-0001', status = 'Occupied' WHERE id = 'BED-1'`);
    await expect(
      db.query(`UPDATE beds SET patient_id = 'PX-0001', status = 'Occupied' WHERE id = 'BED-2'`)
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('admit_patient occupies a free bed and moves the patient to Admitted', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    const b = await bed('BED-1');
    const p = await patient('PX-0001');
    expect(b.status).toBe('Occupied');
    expect(b.patient_id).toBe('PX-0001');
    expect(p.status).toBe('Admitted');
    expect(p.admitted_at).not.toBeNull();
    expect(p.seen_at).not.toBeNull();
  });

  it('admit_patient on an occupied bed raises BED_TAKEN', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    await expect(db.query(`SELECT admit_patient('PX-0002', 'BED-1')`)).rejects.toThrow('BED_TAKEN');
    expect((await patient('PX-0002')).status).toBe('Waiting');
  });

  it('admit_patient on a Maintenance bed raises BED_UNAVAILABLE', async () => {
    await expect(db.query(`SELECT admit_patient('PX-0001', 'BED-3')`)).rejects.toThrow('BED_UNAVAILABLE');
  });

  it('admit_patient for a patient who is not waiting raises PATIENT_NOT_WAITING', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    await expect(db.query(`SELECT admit_patient('PX-0001', 'BED-2')`)).rejects.toThrow('PATIENT_NOT_WAITING');
  });

  it('admit_patient with an unknown bed raises NOT_FOUND', async () => {
    await expect(db.query(`SELECT admit_patient('PX-0001', 'BED-999')`)).rejects.toThrow('NOT_FOUND');
  });

  it('discharge_patient frees the bed', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    await db.query(`SELECT discharge_patient('PX-0001')`);
    const b = await bed('BED-1');
    const p = await patient('PX-0001');
    expect(b.status).toBe('Available');
    expect(b.patient_id).toBeNull();
    expect(p.status).toBe('Discharged');
    expect(p.discharged_at).not.toBeNull();
  });

  it('discharge_patient for a patient without a bed raises PATIENT_NOT_ADMITTED', async () => {
    await expect(db.query(`SELECT discharge_patient('PX-0001')`)).rejects.toThrow('PATIENT_NOT_ADMITTED');
  });

  it('transfer_patient moves the patient and frees the old bed', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    await db.query(`SELECT transfer_patient('PX-0001', 'BED-2')`);
    expect((await bed('BED-1')).status).toBe('Available');
    expect((await bed('BED-1')).patient_id).toBeNull();
    expect((await bed('BED-2')).patient_id).toBe('PX-0001');
    expect((await patient('PX-0001')).status).toBe('Admitted');
  });

  it('transfer_patient to an occupied bed raises BED_TAKEN and leaves the patient where they were', async () => {
    await db.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
    await db.query(`SELECT admit_patient('PX-0002', 'BED-2')`);
    await expect(db.query(`SELECT transfer_patient('PX-0001', 'BED-2')`)).rejects.toThrow('BED_TAKEN');
    expect((await bed('BED-1')).patient_id).toBe('PX-0001');
  });

  it('withTransaction rolls back on error', async () => {
    await expect(
      db.withTransaction(async (client) => {
        await client.query(`SELECT admit_patient('PX-0001', 'BED-1')`);
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');
    expect((await bed('BED-1')).status).toBe('Available');
  });
});
