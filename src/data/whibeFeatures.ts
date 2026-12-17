import plansFeed from '../assets/features/screens/plans-feed.png';
import discoverPeople from '../assets/features/screens/discover-people.svg';
import planDetail1 from '../assets/features/screens/plan-detail-1.png';
import planDetail2 from '../assets/features/screens/plan-detail-2.png';
import dmPlans1 from '../assets/features/screens/dm-plans-1.png';
import dmPlans2 from '../assets/features/screens/dm-plans-2.png';
import discover1 from '../assets/features/screens/discover-1.png';
import discover2 from '../assets/features/screens/discover-2.png';
import verification1 from '../assets/features/screens/verification-1.png';
import verification2 from '../assets/features/screens/verification-2.png';
import seenBy from '../assets/features/screens/seen-by.png';

export interface WhibeFeature {
  id: string;
  /** Small label above the title, e.g. "Discover" */
  eyebrow?: string;
  title: string;
  description: string;
  highlights: string[];
  screens: FeatureScreen[];
}

/** One app screen, cropped out of the Figma export (width/height = file size, used to reserve space). */
export interface FeatureScreen {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export const WHIBE_FEATURES: WhibeFeature[] = [
  {
    id: 'plans-feed',
    eyebrow: 'Discover',
    title: 'Find your people.',
    description:
      'Friendships last when lives line up. Set your interests and your vibes, and Whibe introduces you to people near you who fit your real-world social life, including mutuals. Or just start with what you love, from squash to chess to your own profession.',
    highlights: [
      'Friends of friends, and friends to be.',
      'Your vibe, your call. Choose how you socialise and Whibe finds people who fit.',
      '500+ interests, from squash to your profession',
    ],
    screens: [
      { src: discoverPeople, alt: 'Whibe Discover screen with common interests and people suggestions', width: 402, height: 874 },
    ],
  },
  {
    id: 'plan-detail',
    eyebrow: 'Privacy',
    title: 'You decide who comes in.',
    description:
      'No strangers at the door. No unknown texts. No one to impress. Only the people you let in can reach you, and you can be exactly who you are.',
    highlights: [
      'Only the people you let in can message you',
      'Verify your identity if you want to. A verified tag helps others find and trust you.',
      'No ads. No data selling. No nonsense.',
    ],
    screens: [
      { src: planDetail1, alt: 'Whibe plan card opened from the Plans list', width: 199, height: 438 },
      { src: planDetail2, alt: 'Whibe plan detail with In / Out poll and join status', width: 199, height: 438 },
    ],
  },
  {
    id: 'dm-plans',
    eyebrow: 'Chats',
    title: 'Conversations that stay yours.',
    description:
      'Talk one on one or with your whole circle, in a space with no ads, no noise and no strangers. And when the chat turns into “let’s do something”, Whibe is one tap away from making it a plan.',
    highlights: [
      'One-on-one and group chats with your people',
      'No ads, no noise, no unknown texts',
      'When the chat says “let’s play”, a plan is one tap away',
    ],
    screens: [
      { src: dmPlans1, alt: 'Whibe group chat suggesting a pickleball plan', width: 106, height: 235 },
      { src: dmPlans2, alt: 'Whibe plan form filled in from the chat', width: 102, height: 235 },
    ],
  },
  {
    id: 'discover',
    eyebrow: 'Circles',
    title: 'Circles worth joining.',
    description:
      'Public circles run by verified people, for people who actually show up. Bike rides, tournaments, hobbies and more, all in your city. Find one to join, or start your own.',
    highlights: [
      'A dedicated place to discover circles in your city',
      'Open to find, verified to join',
      'Free to join',
    ],
    screens: [
      { src: discover1, alt: 'Whibe Discover circles near you', width: 199, height: 435 },
      { src: discover2, alt: 'Whibe Discover people from contacts and connections', width: 199, height: 437 },
    ],
  },
  {
    id: 'verification',
    eyebrow: 'Plans',
    title: 'Any plan. Sorted.',
    description:
      'Pickleball tonight? Movie night? Invite your people, or open it to your connections. Whibe keeps it organised and sends the reminders, so you don’t have to.',
    highlights: [
      'Invite who you want, or open it to your connections',
      'Everything in one place, with reminders sent for you',
      'Duos, groups or open plans. Any size, any time.',
    ],
    screens: [
      { src: verification1, alt: 'Whibe identity verification OTP step', width: 129, height: 284 },
      { src: verification2, alt: 'Whibe identity verified confirmation', width: 129, height: 284 },
    ],
  },
  {
    id: 'seen-by',
    title: 'See who’s engaged',
    description:
      'Hosts know who’s viewed a plan and when — so nudges and follow-ups feel human, not noisy.',
    highlights: ['Seen-by timeline', 'Today & yesterday', 'Plan actions for hosts'],
    screens: [
      { src: seenBy, alt: 'Whibe seen-by list on a plan', width: 199, height: 432 },
    ],
  },
];

/** Chips shown above the feature rows: what Whibe is built around. */
export const DISCOVER_INTEREST_TAGS = [
  'Mutuals',
  'Vibes',
  'Interests',
  'Circles',
  'Nearby',
  'Chats',
  'Plans',
  'Privacy',
  'Your people only',
  'No ads',
  'No data selling',
  'No nonsense',
] as const;