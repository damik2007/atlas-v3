// Zod schemas for input validation and NoSQL injection defense
import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(100).toLowerCase(),
  name: z.string().trim().min(1, 'Name is required').max(60, 'Name must be 60 characters or less'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const companySchema = z.object({
  name: z.string().trim().min(1).max(120),
  country: z.string().length(2),
  yearsInBusiness: z.number().int().min(0).default(0),
  turnoverUSD: z.record(z.string(), z.number()).optional().default({}),
  netWorthUSD: z.number().optional().default(0),
  bidCapacityUSD: z.number().optional().default(0),
  employees: z.number().int().optional().default(1),
  sectors: z.array(z.string()).optional().default([]),
  categories: z.array(z.string()).optional().default([]),
  certifications: z.array(z.string()).optional().default([]),
  isMSME: z.boolean().optional().default(false),
  localEntityIn: z.array(z.string()).optional().default([]),
  pastProjects: z.array(z.any()).optional().default([]),
  targetCountries: z.array(z.string()).optional().default([]),
});

export const companyPatchSchema = companySchema.partial();

export const noteSchema = z.object({
  tenderId: z.string().trim().min(1, 'tenderId is required'),
  text: z.string().trim().min(1, 'Note text cannot be empty').max(1000, 'Note text must be 1000 characters or less'),
});

export const noteUpdateSchema = z.object({
  text: z.string().trim().min(1, 'Note text cannot be empty').max(1000, 'Note text must be 1000 characters or less'),
});

export const savedSchema = z.object({
  tenderId: z.string().trim().min(1, 'tenderId is required'),
});

export const feedbackSchema = z.object({
  clientId: z.string().trim().min(10, 'Invalid client ID'),
  q1: z.number().int().min(1).max(5),
  q2: z.number().int().min(1).max(5),
  q3: z.number().int().min(1).max(5),
  q4: z.number().int().min(1).max(5),
  q5: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500, 'Comment must be 500 characters or less').optional().default(''),
  role: z.enum(['student', 'faculty', 'other']).optional().default('other'),
  website: z.string().optional(),
});
