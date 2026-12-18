import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';
import { normalizePhone } from '../lib/otp';

async function bootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@lekhanistationery.in';
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Store Administrator';
  const rawPhone = process.env.ADMIN_PHONE?.trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : undefined;

  if (!password) {
    console.error('❌ Error: ADMIN_PASSWORD environment variable is not defined.');
    console.error('Please specify ADMIN_PASSWORD in backend/.env before running this bootstrap.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('❌ Error: ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  console.log(`🔐 Bootstrapping primary administrator account for ${email}...`);

  const existing = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  const passwordHash = await hashPassword(password);

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: 'ADMIN',
        name,
        passwordHash,
        ...(phone ? { phone } : {}),
        isActive: true,
      },
    });
    console.log(`✅ Admin account (${email}) updated successfully with ADMIN privileges.`);
  } else {
    const admin = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
        ...(phone ? { phone } : {}),
        role: 'ADMIN',
        isActive: true,
      },
    });
    console.log(`✅ First Admin account created successfully! User ID: ${admin.id}`);
  }

  await prisma.$disconnect();
}

bootstrapAdmin().catch((err) => {
  console.error('❌ Failed to bootstrap admin:', err);
  process.exit(1);
});
