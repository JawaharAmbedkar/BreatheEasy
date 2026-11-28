import type { NextFunction, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma.js'
import { credentials, registration } from '../validators/auth.js'

export function cookieOptions() {
  const sameSite = process.env.COOKIE_SAME_SITE === 'none' ? 'none' : process.env.COOKIE_SAME_SITE === 'strict' ? 'strict' : 'lax'
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true' || sameSite === 'none',
    sameSite: sameSite as 'lax' | 'strict' | 'none',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

export function issueSession(user: { id: string; name: string; email: string }, res: Response) {
  const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: user.id, expiresIn: '7d' })
  res.cookie('breathe_session', token, cookieOptions())
  return { id: user.id, name: user.name, email: user.email }
}

export async function registerController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = registration.parse(req.body)
    const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' })
    const passwordHash = await bcrypt.hash(input.password, 12)
    const user = await prisma.user.create({ data: { name: input.name, email: input.email, passwordHash } })
    return res.status(201).json({ user: issueSession(user, res) })
  } catch (error) { return next(error) }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = credentials.parse(req.body)
    const user = await prisma.user.findUnique({ where: { email: input.email } })
    if (!user?.passwordHash || !(await bcrypt.compare(input.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' })
    }
    return res.json({ user: issueSession(user, res) })
  } catch (error) { return next(error) }
}

export function logoutController(_req: Request, res: Response) {
  res.clearCookie('breathe_session', cookieOptions())
  return res.status(204).end()
}

export async function currentUserController(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: { id: true, name: true, email: true },
    })
    if (!user) return res.status(401).json({ error: 'Please sign in to continue.' })
    return res.json({ user })
  } catch (error) { return next(error) }
}
