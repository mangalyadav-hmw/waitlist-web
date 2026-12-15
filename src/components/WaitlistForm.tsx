import { zodResolver } from '@hookform/resolvers/zod';
import { parsePhoneNumber } from 'libphonenumber-js';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import PhoneInput from 'react-phone-number-input';
import { joinWaitlist } from '../api/waitlist.api';
import { env } from '../config/env';
import { waitlistFormSchema, type WaitlistFormValues } from '../schemas/waitlist.schema';
import type { WaitlistJoinStatus } from '../types/waitlist';
import { ApiError } from '../api/http';

interface Props {
  disabled?: boolean;
  privacyPolicyUrl?: string;
  onSuccess: (payload: { status: WaitlistJoinStatus; fullName: string }) => void;
}

export function WaitlistForm({ disabled, privacyPolicyUrl, onSuccess }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const privacyUrl = privacyPolicyUrl ?? env.privacyPolicyUrl ?? '#privacy';

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistFormValues>({
    resolver: zodResolver(waitlistFormSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      marketingConsent: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const parsed = parsePhoneNumber(values.phone);
      if (!parsed) {
        setSubmitError('Enter a valid mobile number.');
        return;
      }
      const result = await joinWaitlist({
        fullName: values.fullName.trim(),
        mobileNumber: parsed.format('E.164'),
        countryCode: `+${parsed.countryCallingCode}`,
        marketingConsent: values.marketingConsent === true,
        source: 'WEBSITE',
      });
      onSuccess({ status: result.status, fullName: values.fullName.trim() });
    } catch (err: unknown) {
      setSubmitError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  });

  return (
    <form
      onSubmit={onSubmit}
      className="glass-panel mx-auto max-w-xl p-7 sm:p-9"
      noValidate
    >
      <h2 className="text-center text-2xl font-bold sm:text-3xl">Be Among the First.</h2>
      <p className="mt-2 text-center text-sm leading-relaxed text-white/80 sm:text-base">
        Join the Whibe waitlist and be among the first to experience a more meaningful way to connect.
      </p>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-white/90">
            Full name
          </label>
          <input
            id="fullName"
            autoComplete="name"
            className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white outline-none ring-[var(--color-whibe-mint)] placeholder:text-white/45 focus:ring-2"
            placeholder="Your full name"
            disabled={disabled || isSubmitting}
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="mt-1 text-sm text-red-200" role="alert">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-white/90">
            Mobile number
          </label>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <PhoneInput
                id="phone"
                international
                defaultCountry="IN"
                value={field.value}
                onChange={(value) => field.onChange(value ?? '')}
                disabled={disabled || isSubmitting}
                className="phone-field w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5"
              />
            )}
          />
          {errors.phone && (
            <p className="mt-1 text-sm text-red-200" role="alert">
              {errors.phone.message}
            </p>
          )}
        </div>

        <label className="flex items-start gap-3 text-sm text-white/80">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-white/30 accent-[var(--color-whibe-mint)]"
            disabled={disabled || isSubmitting}
            {...register('marketingConsent')}
          />
          <span>
            Send me occasional Whibe updates and launch announcements (optional).
          </span>
        </label>

        <p className="text-xs leading-relaxed text-white/65">
          By joining the waitlist you agree to our{' '}
          <a href={privacyUrl} className="underline underline-offset-2 hover:text-white">
            Privacy Policy
          </a>
          . We use your number only to notify you about Whibe.
        </p>

        {submitError && (
          <p className="text-sm text-red-200" role="alert">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={disabled || isSubmitting}
          className="w-full rounded-full bg-white px-6 py-3.5 text-base font-semibold text-[var(--color-whibe-ocean)] transition hover:bg-[var(--color-whibe-glow)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Joining…' : 'Join the Waitlist'}
        </button>
      </div>
    </form>
  );
}