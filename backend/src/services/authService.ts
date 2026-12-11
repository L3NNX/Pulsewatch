import bcrypt from 'bcrypt';
import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const BCRYPT_SALT_ROUNDS = 12;
const JWT_EXPIRES_IN = '7d';
export const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Rotate the session version whenever the stored hash changes, without exposing the hash.
export function sessionVersion(passwordHash: string) {
  return createHmac('sha256', env.JWT_SECRET).update(passwordHash).digest('hex');
}

function issueToken(userId: string, passwordHash: string) {
  return jwt.sign({ userId, version: sessionVersion(passwordHash) }, env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function updateProfile(id: string, name: string) {
  return prisma.user.update({
    where: { id },
    data: { name },
    select: { id: true, name: true, email: true, createdAt: true },
  });
}

export async function changePassword(id: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError('Current password is incorrect.', 400, 'INCORRECT_PASSWORD');
  }
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    throw new AppError('Choose a different password.', 400, 'PASSWORD_REUSED');
  }
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  const result = await prisma.user.updateMany({
    where: { id, passwordHash: user.passwordHash },
    data: { passwordHash },
  });
  if (!result.count) {
    throw new AppError('Your password changed elsewhere. Sign in again.', 409, 'PASSWORD_CHANGED');
  }
  return issueToken(id, passwordHash);
}

export async function registerUser(email: string, password: string, name: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'DUPLICATE_EMAIL');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: name.trim(),
      passwordHash,
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });

  const token = issueToken(user.id, passwordHash);

  return { user, token };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = issueToken(user.id, user.passwordHash);

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    },
    token,
  };
}
