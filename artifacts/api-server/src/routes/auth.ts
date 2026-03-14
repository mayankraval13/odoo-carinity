import { Router } from "express";
import { db, usersTable, otpTokensTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { hashPassword, comparePassword, signToken, requireAuth, AuthRequest } from "../lib/auth.js";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { sendOtpEmail } from "../lib/mailer.js";
import { z } from "zod";

const router = Router();

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

router.post("/register", async (req, res) => {
  try {
    const body = RegisterBody.parse(req.body);
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, body.email));
    if (existing.length > 0) {
      res.status(400).json({ error: "Email already in use" });
      return;
    }
    const passwordHash = await hashPassword(body.password);
    const [user] = await db.insert(usersTable).values({
      name: body.name,
      email: body.email,
      passwordHash,
    }).returning();
    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt.toISOString() },
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const body = LoginBody.parse(req.body);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, body.email));
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await comparePassword(body.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt.toISOString() },
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? "Login failed" });
  }
});

router.post("/send-otp", async (req, res) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (!user) {
      res.status(404).json({ error: "No account found with this email address" });
      return;
    }

    await db.delete(otpTokensTable).where(eq(otpTokensTable.email, email));

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(otpTokensTable).values({ email, code, expiresAt });

    await sendOtpEmail(email, code);

    const isDev = process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST;
    res.json({
      success: true,
      message: "OTP sent to your email",
      ...(isDev ? { devOtp: code } : {}),
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? "Failed to send OTP" });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { email, code } = z.object({
      email: z.string().email(),
      code: z.string().length(6),
    }).parse(req.body);

    const now = new Date();
    const [otp] = await db
      .select()
      .from(otpTokensTable)
      .where(
        and(
          eq(otpTokensTable.email, email),
          eq(otpTokensTable.code, code),
          gt(otpTokensTable.expiresAt, now),
        )
      );

    if (!otp) {
      res.status(401).json({ error: "Invalid or expired code. Please try again." });
      return;
    }

    await db.delete(otpTokensTable).where(eq(otpTokensTable.email, email));

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt.toISOString() },
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? "OTP verification failed" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    res.json({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt.toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
