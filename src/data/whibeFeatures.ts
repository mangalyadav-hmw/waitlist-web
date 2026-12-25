import discoverPeople from '../assets/features/screens/discover-people-final.webp';
import searchKnownPeople from '../assets/features/screens/search-known-people.webp';
import dmChat1 from '../assets/features/screens/dm-chat-1.webp';
import dmChat2 from '../assets/features/screens/dm-chat-2.webp';
import discoverCircles from '../assets/features/screens/discover-circles.webp';
import plans from '../assets/features/screens/plans.webp';
import planCard from '../assets/features/screens/plan-card.webp';

export interface WhibeFeature {
  id: string;
  /** Small label above the title, e.g. "Discover" */
  eyebrow?: string;
  title: string;
  description: string;
  highlights: string[];
  screens: FeatureScreen[];
}

/** One app screen (full-resolution export; width/height = file size, used to reserve space). */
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
      { src: discoverPeople, alt: 'Whibe Discover screen with common interests and people suggestions', width: 1206, height: 2622 },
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
      { src: searchKnownPeople, alt: 'Whibe search showing people from your contacts and connections', width: 1206, height: 2622 },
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
      { src: dmChat1, alt: 'Whibe chat with a circle', width: 1206, height: 2622 },
      { src: dmChat2, alt: 'Whibe group chat with members', width: 1206, height: 2622 },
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
      { src: discoverCircles, alt: 'Whibe Discover circles near you', width: 1206, height: 2622 },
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
      { src: plans, alt: 'Whibe Plans list with group and open plans', width: 1206, height: 2622 },
      { src: planCard, alt: 'Whibe plan card with time, place and who is joining', width: 1206, height: 2622 },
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