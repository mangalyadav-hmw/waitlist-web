import { isValidPhoneNumber } from 'libphonenumber-js';
import { z } from 'zod';

export const waitlistFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name')
    .max(120, 'Name is too long')
    .refine((v) => v.trim().length > 0, 'Name cannot be blank'),
  phone: z
    .string()
    .min(1, 'Mobile number is required')
    .refine((value) => isValidPhoneNumber(value), 'Enter a valid mobile number'),
  marketingConsent: z.boolean().optional(),
});

export type WaitlistFormValues = z.infer<typeof waitlistFormSchema>;