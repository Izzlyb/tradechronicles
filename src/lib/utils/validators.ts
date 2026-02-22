import { z } from "zod";

export const emailSchema = z.string().email("Invalid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const symbolSchema = z
  .string()
  .min(1, "Symbol is required")
  .max(10, "Symbol must be at most 10 characters")
  .regex(/^[A-Z0-9.^-]+$/i, "Invalid symbol format")
  .transform((s) => s.toUpperCase());

export const priceSchema = z.coerce
  .number()
  .positive("Price must be positive")
  .finite("Price must be a finite number");

export const sizeSchema = z.coerce
  .number()
  .positive("Size must be positive")
  .finite("Size must be a finite number");

export const dateSchema = z
  .string()
  .refine((d) => !isNaN(Date.parse(d)), "Invalid date");
