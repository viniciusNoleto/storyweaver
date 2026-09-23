import { randomBytes } from 'crypto';
import { db } from '@/libs/db';
import { tables, tablePublicColumns, tableZones } from '@/db/schema';
import { hashMasterKey } from '@/libs/tableAuth';
import { setMasterSessionCookie } from '@/libs/session';
import { ETableStatus } from '@/resources/table/enums/TableStatus';
import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const rows = await db.select(tablePublicColumns).from(tables).orderBy(desc(tables.created_at));

    return NextResponse.json({
      success: true,
      message: { 'pt-br': 'Operação realizada com sucesso.', 'es-mx': 'Operación realizada con éxito.', 'en-us': 'Operation completed successfully.' },
      data: rows,
    });
  } catch (e) {
    console.error(e);

    return NextResponse.json({ success: false, message: { 'pt-br': 'Erro ao listar as mesas.', 'es-mx': 'Error al listar las mesas.', 'en-us': 'Error listing tables.' }, data: null }, { status: 500 });
  }
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

function generateTableCode(): string {
  let code = '';

  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];

  return code;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = typeof body?.name === 'string' ? body.name.trim() : '';

    let code = generateTableCode();

    for (let attempts = 0; attempts < 5; attempts++) {
      const existing = await db.select({ id: tables.id }).from(tables).where(eq(tables.code, code));

      if (existing.length === 0) break;

      code = generateTableCode();
    }

    const masterKey = randomBytes(16).toString('hex');
    const masterKeyHash = hashMasterKey(masterKey);
    const now = new Date();

    const [table] = await db.insert(tables).values({
      code,
      master_key_hash: masterKeyHash,
      name: name || null,
      status: ETableStatus.ACTIVE,
      created_at: now,
    }).returning({ id: tables.id });

    await db.insert(tableZones).values({
      table_id: table.id,
      position: 0,
      created_at: now,
    });

    await setMasterSessionCookie(code, masterKey);

    return NextResponse.json({
      success: true,
      message: { 'pt-br': 'Mesa criada com sucesso.', 'es-mx': 'Mesa creada con éxito.', 'en-us': 'Table created successfully.' },
      data: { code, master_key: masterKey },
    }, { status: 201 });
  } catch (e) {
    console.error(e);

    return NextResponse.json({ success: false, message: { 'pt-br': 'Erro ao criar a mesa.', 'es-mx': 'Error al crear la mesa.', 'en-us': 'Error creating table.' }, data: null }, { status: 500 });
  }
}
