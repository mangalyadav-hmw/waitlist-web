import { motion } from 'framer-motion';
import type { WaitlistJoinStatus } from '../types/waitlist';

interface Props {
  status: WaitlistJoinStatus;
  fullName: string;
}

export function RegistrationSuccess({ status, fullName }: Props) {
  const isDuplicate = status === 'ALREADY_REGISTERED';
  const title = isDuplicate ? "You're already on the list!" : "You're on the list!";
  const body = isDuplicate
    ? 'This number is already registered for the Whibe waitlist. We will be in touch at launch.'
    : `Welcome to Whibe, ${fullName.split(' ')[0] || 'friend'}. We'll notify you when it's time to find your people.`;

  return (
    <motion.div
      className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center shadow-2xl"
      initial={{ scale: 0.92, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      role="status"
    >
      <motion.div
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-whibe-mint)]/30 text-3xl"
        initial={{ rotate: -20 }}
        animate={{ rotate: 0 }}
      >
        {isDuplicate ? '✓' : '★'}
      </motion.div>
      <h3 className="text-2xl font-bold">{title}</h3>
      <p className="mt-3 text-base leading-relaxed text-white/85">{body}</p>
    </motion.div>
  );
}
