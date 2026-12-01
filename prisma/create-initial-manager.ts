import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { PrismaService } from '../src/prisma/prisma.service.js';

const prisma = new PrismaService();
const emailSchema = z.email();
const passwordSchema = z.string().min(8);

async function askEmail() {
  const terminal = createInterface({ input: stdin, output: stdout });
  try {
    return await terminal.question('Correo de GERENCIA: ');
  } finally {
    terminal.close();
  }
}

async function askHiddenPassword() {
  if (!stdin.isTTY) throw new Error('La contraseña debe introducirse desde una terminal interactiva.');
  stdout.write('Contraseña de GERENCIA (mínimo 8 caracteres): ');
  stdin.setEncoding('utf8');
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise<string>((resolve, reject) => {
    let password = '';
    const finish = (error?: Error) => {
      stdin.removeListener('data', handleInput);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (error) reject(error);
      else resolve(password);
    };
    const handleInput = (data: string) => {
      for (const character of data) {
        if (character === '\u0003') return finish(new Error('Operación cancelada.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') password = password.slice(0, -1);
        else if (character >= ' ') password += character;
      }
    };
    stdin.on('data', handleInput);
  });
}

async function createInitialManager() {
  try {
    const managerExists = await prisma.user.findFirst({ where: { role: 'GERENCIA' }, select: { id: true } });
    if (managerExists) {
      console.log('Ya existe una cuenta GERENCIA. No se realizaron cambios.');
      return;
    }

    const email = (await askEmail()).trim().toLowerCase();
    if (!emailSchema.safeParse(email).success) throw new Error('El correo electrónico no tiene un formato válido.');
    const password = await askHiddenPassword();
    if (!passwordSchema.safeParse(password).success) throw new Error('La contraseña debe tener al menos 8 caracteres.');
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) throw new Error('Ya existe una cuenta con ese correo electrónico.');

    const user = await prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(password, 10), role: 'GERENCIA' },
      select: { id: true, email: true, role: true },
    });
    console.log('Cuenta GERENCIA creada correctamente.', user);
  } finally {
    await prisma.$disconnect();
  }
}

void createInitialManager().catch((error: unknown) => {
  console.error('No fue posible crear la cuenta GERENCIA:', error instanceof Error ? error.message : 'Error inesperado');
  process.exitCode = 1;
});
