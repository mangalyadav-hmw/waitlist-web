import { motion } from 'framer-motion';

const avatars = [
  { top: '12%', left: '6%', color: '#f5c542', label: 'A' },
  { top: '58%', left: '10%', color: '#9b6dff', label: 'S' },
  { top: '28%', right: '8%', color: '#6aa8c9', label: 'M' },
];

export function ProfileAvatars() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
      {avatars.map((item, index) => (
        <motion.div
          key={item.label}
          className="absolute flex h-16 w-16 items-center justify-center rounded-full text-xl font-semibold text-[#1e2d3d] shadow-2xl ring-4 ring-white/30 lg:h-20 lg:w-20 lg:text-2xl"
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            background: item.color,
          }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
          transition={{ duration: 5 + index, repeat: Infinity, delay: index * 0.3 }}
        >
          {item.label}
        </motion.div>
      ))}
    </div>
  );
}