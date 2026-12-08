import { motion } from 'motion/react';

const NODES = [
  { id: 'vault', label: 'Faculty Vault', x: 58, y: 34 },
  { id: 'directory', label: 'Student 360°', x: 262, y: 34 },
  { id: 'hub', label: 'Peer PDF Hub', x: 58, y: 126 },
  { id: 'analytics', label: '75% Analytics', x: 262, y: 126 },
];

const CENTER = { x: 160, y: 80 };

export function EcosystemTopology() {
  return (
    <div className="relative rounded-xl bg-[#0D0818]/90 border border-[#2D2045] p-3 overflow-hidden">
      <svg
        viewBox="0 0 320 160"
        className="w-full h-36 select-none"
        role="img"
        aria-label="CampusSync interconnected academic modules diagram"
      >
        <defs>
          <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={CENTER.x} cy={CENTER.y} r="66" fill="url(#core-glow)" />

        {NODES.map((node, idx) => {
          const midX = (node.x + CENTER.x) / 2;
          const pathD = `M ${node.x} ${node.y} Q ${midX} ${CENTER.y} ${CENTER.x} ${CENTER.y}`;
          const pulseColor = idx % 2 === 0 ? '#FB7185' : '#FBBF24';
          return (
            <g key={node.id}>
              <path
                d={pathD}
                fill="none"
                stroke="rgba(244, 63, 94, 0.25)"
                strokeWidth="1.2"
              />
              <motion.path
                d={pathD}
                fill="none"
                stroke={pulseColor}
                strokeWidth="1.7"
                strokeDasharray="10 56"
                initial={{ strokeDashoffset: 66 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{
                  duration: 2.3,
                  repeat: Infinity,
                  ease: 'linear',
                  delay: idx * 0.45,
                }}
              />
            </g>
          );
        })}

        {NODES.map((node, idx) => (
          <motion.g
            key={node.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
          >
            <rect
              x={node.x - 46}
              y={node.y - 13}
              width="92"
              height="26"
              rx="6"
              fill="#150E24"
              stroke="rgba(251, 113, 133, 0.28)"
              strokeWidth="1"
            />
            <text
              x={node.x}
              y={node.y + 3.5}
              textAnchor="middle"
              fill="#F1E8FA"
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {node.label}
            </text>
          </motion.g>
        ))}

        <motion.circle
          cx={CENTER.x}
          cy={CENTER.y}
          r="28"
          fill="none"
          stroke="rgba(251, 191, 36, 0.45)"
          strokeWidth="1"
          strokeDasharray="6 6"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}
        />

        <circle
          cx={CENTER.x}
          cy={CENTER.y}
          r="20"
          fill="#150D24"
          stroke="#F43F5E"
          strokeWidth="1.6"
        />
        <text
          x={CENTER.x}
          y={CENTER.y + 3.5}
          textAnchor="middle"
          fill="#FFF1F2"
          fontSize="10"
          fontWeight="700"
          fontFamily="Barlow Condensed, sans-serif"
          letterSpacing="0.8"
        >
          SYNC
        </text>
      </svg>
    </div>
  );
}
