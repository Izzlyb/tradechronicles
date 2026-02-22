import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { eq } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import { env } from "@/env";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid email" }, { status: 400 });
  }

  const { email } = parsed.data;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Always return 200 to prevent email enumeration
  if (!result[0]) {
    return NextResponse.json({ message: "If that email exists, a reset link was sent." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db
    .update(users)
    .set({ passwordResetToken: token, passwordResetExpires: expires })
    .where(eq(users.id, result[0].id));

  // In production, send email with reset link
  // For now, log the token (replace with nodemailer in production)
  const resetUrl = `${env.AUTH_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;
  console.log("[forgot-password] Reset URL:", resetUrl);

  return NextResponse.json({ message: "If that email exists, a reset link was sent." });
}
