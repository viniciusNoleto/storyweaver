import { describe, expect, it } from 'vitest';
import { getMasterSessionToken, setMasterSessionCookie } from '@/libs/session';
import { getCurrentMaster, hashMasterKey } from '@/libs/tableAuth';
import { cookieJar } from '../../support/cookie-jar';
import { createTableFixture } from '../../support/api';

describe('libs/session', () => {
  it('grava e lê o cookie sw_master_{code} (httpOnly, lax, 30 dias)', async () => {
    expect(await getMasterSessionToken('ABC')).toBeNull();

    await setMasterSessionCookie('ABC', 'segredo');

    expect(await getMasterSessionToken('ABC')).toBe('segredo');
    expect(await getMasterSessionToken('OUTRA')).toBeNull();
    expect(cookieJar.values.get('sw_master_ABC')?.options).toEqual({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 2592000 });
  });
});

describe('libs/tableAuth', () => {
  it('hashMasterKey é sha256 hex determinístico', () => {
    expect(hashMasterKey('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(hashMasterKey('abc')).toBe(hashMasterKey('abc'));
    expect(hashMasterKey('abd')).not.toBe(hashMasterKey('abc'));
  });

  it('getCurrentMaster: verdadeiro só com o cookie da chave certa', async () => {
    const table = await createTableFixture();

    expect(await getCurrentMaster(table.code, table.id)).toBe(true);

    await setMasterSessionCookie(table.code, 'chave-errada');

    expect(await getCurrentMaster(table.code, table.id)).toBe(false);

    cookieJar.clear();

    expect(await getCurrentMaster(table.code, table.id)).toBe(false);
  });

  it('getCurrentMaster: falso se a mesa não existe', async () => {
    await setMasterSessionCookie('NOPE00', 'x');

    expect(await getCurrentMaster('NOPE00', 999999)).toBe(false);
  });
});
