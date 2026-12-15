import plansFeed from '../assets/features/plans-feed.png';
import planDetail from '../assets/features/plan-detail.png';
import dmPlans from '../assets/features/dm-plans.png';
import seenBy from '../assets/features/seen-by.png';
import discover from '../assets/features/discover.png';
import verification from '../assets/features/verification.png';

export interface WhibeFeature {
  id: string;
  title: string;
  description: string;
  highlights: string[];
  imageSrc: string;
  imageAlt: string;
}

export const WHIBE_FEATURES: WhibeFeature[] = [
  {
    id: 'plans-feed',
    title: 'Plans that stay organized',
    description:
      'Browse active and completed plans, filter by latest, duos, or groups, and jump into the full card in one tap.',
    highlights: ['Active / Completed tabs', 'Group & open plans', 'Join or leave in one tap'],
    imageSrc: plansFeed,
    imageAlt: 'Whibe Plans screen with plan cards and filters',
  },
  {
    id: 'plan-detail',
    title: 'Rich plan cards & polls',
    description:
      'See time, place, duration, courts, and what to bring — then vote In, Out, or “I’ll come to chill” with the group.',
    highlights: ['Date, time & venue', 'In / Out polls', '8/12 joined with avatars'],
    imageSrc: planDetail,
    imageAlt: 'Whibe plan detail with poll and join status',
  },
  {
    id: 'dm-plans',
    title: 'From chat to calendar',
    description:
      'When the group is talking pickleball, Whibe suggests creating a plan — confirm date, court, and who’s in without leaving the thread.',
    highlights: ['“Create plan?” in DMs', 'One-tap confirm', 'RSVP list in the bubble'],
    imageSrc: dmPlans,
    imageAlt: 'Whibe DM chat creating a pickleball plan',
  },
  {
    id: 'discover',
    title: 'Discover people & circles',
    description:
      'Match on interests, find circles nearby, and invite friends from contacts — built to meet people in real life.',
    highlights: ['Interest tags', 'Circles & mutuals', 'Invite from contacts'],
    imageSrc: discover,
    imageAlt: 'Whibe Discover people and circles screens',
  },
  {
    id: 'verification',
    title: 'Verified identity',
    description:
      'Optional identity verification keeps Whibe authentic: real names, less spam, and a community you can trust.',
    highlights: ['Secure verify flow', 'Limited retries & support', 'Verified badge'],
    imageSrc: verification,
    imageAlt: 'Whibe identity verification steps',
  },
  {
    id: 'seen-by',
    title: 'See who’s engaged',
    description:
      'Hosts know who’s viewed a plan and when — so nudges and follow-ups feel human, not noisy.',
    highlights: ['Seen-by timeline', 'Today & yesterday', 'Plan actions for hosts'],
    imageSrc: seenBy,
    imageAlt: 'Whibe seen by list on a plan',
  },
];

export const DISCOVER_INTEREST_TAGS = [
  'Cricket',
  'Yoga',
  'Hiking',
  'Cooking',
  'Clubbing',
  'Painting',
  'Pickleball',
  'Bike touring',
  'Chess',
  'Fortnite',
  'Walking',
  'Swimming',
] as const;