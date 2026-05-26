import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import * as bcrypt from 'bcryptjs';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
  });

  if (existing) {
    console.log('Super admin already exists — skipping seed.');
    return;
  }

  const password = await bcrypt.hash('Admin@12345', 10);

  const user = await prisma.user.create({
    data: {
      name: 'Super Admin',
      email: 'admin@dpiloto.com',
      password,
      role: 'SUPER_ADMIN',
    },
  });

  console.log(`Super admin created: ${user.email}`);
  console.log('Default password: Admin@12345 — change immediately after first login.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
