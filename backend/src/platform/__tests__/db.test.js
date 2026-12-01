import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestDb, startTestDb, stopTestDb } from '../../test-utils/db.js';
import { isConnected, ping, withTransaction } from '../db.js';

const DebitSchema = new mongoose.Schema({ label: String, amountCents: Number }, { versionKey: false });
const CreditSchema = new mongoose.Schema({ label: String, amountCents: Number }, { versionKey: false });

const Debit =
  mongoose.models.TxDebit ?? mongoose.model('TxDebit', DebitSchema, 'tx_debits');
const Credit =
  mongoose.models.TxCredit ?? mongoose.model('TxCredit', CreditSchema, 'tx_credits');

beforeAll(async () => {
  await startTestDb();
  await Promise.all([Debit.init(), Credit.init()]);
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('database kernel', () => {
  it('reports connectivity and answers ping', async () => {
    expect(isConnected()).toBe(true);
    expect(await ping()).toBe(true);
  });

  it('commits every write performed inside withTransaction', async () => {
    const result = await withTransaction(async (session) => {
      await Debit.create([{ label: 'cash', amountCents: 1_000_000 }], { session });
      await Credit.create([{ label: 'deposit', amountCents: 1_000_000 }], { session });
      return 'committed';
    });

    expect(result).toBe('committed');
    expect(await Debit.countDocuments()).toBe(1);
    expect(await Credit.countDocuments()).toBe(1);
  });

  it('rolls back every write when the transaction body throws', async () => {
    await expect(
      withTransaction(async (session) => {
        await Debit.create([{ label: 'cash', amountCents: 500 }], { session });
        await Credit.create([{ label: 'deposit', amountCents: 500 }], { session });
        throw new Error('rollback-me');
      }),
    ).rejects.toThrow('rollback-me');

    expect(await Debit.countDocuments()).toBe(0);
    expect(await Credit.countDocuments()).toBe(0);
  });
});
