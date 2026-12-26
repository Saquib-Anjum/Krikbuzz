import { memo } from 'react'

// Scalable night ground for the score banner. Repeated symbols keep the crowd lightweight.
export const Stadium = memo(function Stadium() {
  const list = (n) => Array.from({ length: n }, (_, i) => i)
  return (
    <svg className="ground" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="night" x2="0" y2="1">
          <stop stopColor="#122564" />
          <stop offset=".43" stopColor="#4566c4" />
          <stop offset="1" stopColor="#7183c7" />
        </linearGradient>
        <linearGradient id="grass" x2="0" y2="1">
          <stop stopColor="#84b951" />
          <stop offset=".4" stopColor="#4e994c" />
          <stop offset="1" stopColor="#146259" />
        </linearGradient>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="#cee8ff" stopOpacity=".5" />
          <stop offset="1" stopColor="#c8e5ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#fff" />
          <stop offset=".2" stopColor="#c6eaff" stopOpacity=".9" />
          <stop offset=".45" stopColor="#7ac4ff" stopOpacity=".48" />
          <stop offset="1" stopColor="#aab9ff" stopOpacity="0" />
        </radialGradient>
        <pattern id="crowd" patternUnits="userSpaceOnUse" width="86" height="22">
          <rect width="86" height="22" fill="#182754" />
          {list(158).map((i) => (
            <circle
              key={i}
              cx={(i * 33.456) % 86}
              cy={(i * i * 1.23) % 22}
              r={0.36 + (i % 6) / 9}
              fill={['#6b93e8', '#4765ae', '#dfe7ff', '#424f85', '#95b4f3', '#e59083', '#e4a555'][i % 7]}
              opacity={0.34 + (i % 7) * 0.095}
            />
          ))}
          <path d="M14 0l5 22" stroke="#7991ce" strokeWidth="3" opacity=".42" />
        </pattern>
        <pattern id="boxes" patternUnits="userSpaceOnUse" width="27" height="8">
          <rect width="27" height="8" fill="#091533" />
          <path d="M1 2h11v4H1zM14 2h10v4H14z" fill="#617dbc" />
          <path d="M3 3h6m6 0h5" stroke="#ccdafa" />
        </pattern>
        <pattern id="lamps" patternUnits="userSpaceOnUse" width="7" height="7">
          <circle cx="3.5" cy="3.5" r="3" fill="white" />
        </pattern>
        <g id="tower">
          <path
            d="M-13 155L-4 3H4L13 155ZM-9 98l16-20-14-17 13-19-10-16 8-17M8 99L-8 79 6 60-5 42 5 24"
            stroke="#233c76"
            strokeWidth="2"
            fill="none"
          />
          <rect x="-39" y="-16" rx="3" width="78" height="32" fill="#96bdf0" />
          <path d="M-36 15L-162 181H153L35 15Z" fill="url(#beam)" opacity=".56" />
          <ellipse rx="133" ry="103" fill="url(#glow)" />
          <ellipse rx="91" ry="53" fill="url(#glow)" />
          <rect x="-35" y="-14" width="70" height="28" fill="url(#lamps)" />
        </g>
        <clipPath id="turf">
          <ellipse cx="460" cy="294" rx="480" ry="106" />
        </clipPath>
        <g id="player">
          <ellipse cx="3" cy="1" rx="5" ry="1.25" fill="#142947" opacity=".5" />
          <circle r="1.55" cy="-8.7" fill="#293556" />
          <path fill="currentColor" d="M-2-7h4L2 0H.7L0-3-.7 0H-2Z" />
        </g>
      </defs>
      <rect width="800" height="300" fill="url(#night)" />
      {list(64).map((i) => (
        <circle
          key={i}
          cx={(i * 113.75) % 800}
          cy={(i * i * 1.9) % 126}
          r={(i % 4) * 0.21 + 0.25}
          fill="white"
          opacity=".42"
        />
      ))}
      <path
        d="M0 124L192 93 289 110 438 86 480 95 578 81 699 111 800 99V204H0Z"
        fill="#263d83"
        opacity=".6"
      />
      {list(59).map((i) => (
        <g key={i} transform={`translate(${i * 14},${119 - ((i * i) % 32)})`}>
          <path d="M0 50V0h12v50" fill={i % 2 ? '#233b79' : '#304782'} />
          <path d="M2 6h2m3 0h3m-8 5h2m3 8h3" stroke="#bdcdff" opacity=".7" />
        </g>
      ))}
      <use href="#tower" transform="translate(177 77) rotate(10) scale(.64)" />
      <use href="#tower" transform="translate(347 46) rotate(8) scale(.88)" />
      <use href="#tower" transform="translate(668 39) rotate(-12) scale(1.07)" />
      <path d="M-72 74Q414 169 894 63L882 303H-72Z" fill="#102052" />
      <path d="M-72 86Q414 180 894 75L882 303H-72Z" fill="url(#crowd)" />
      <path d="M-72 67Q414 164 894 56" fill="none" stroke="#233765" strokeWidth="14" />
      <path
        d="M-72 67Q414 164 894 56"
        fill="none"
        stroke="#6088ce"
        strokeDasharray="1 7"
        strokeWidth="13"
      />
      <path
        d="M-72 61Q414 156 894 50M-72 77Q414 172 894 66"
        fill="none"
        stroke="#adc2ff"
        strokeWidth="2"
      />
      <path d="M-72 81Q414 177 894 69" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="6 2" />
      <path d="M-72 120Q414 184 894 111" fill="none" stroke="#0b1950" strokeWidth="17" />
      <path d="M-72 120Q414 184 894 111" fill="none" stroke="url(#boxes)" strokeWidth="10" />
      <path d="M-72 130Q414 194 894 121" fill="none" stroke="#537aff" strokeWidth="5" />
      <path
        d="M-72 130Q414 194 894 121"
        fill="none"
        stroke="#e7f1ff"
        strokeDasharray="16 14"
        strokeWidth="2"
      />
      <path d="M-72 164Q414 182 894 152" fill="none" stroke="#3c51b6" strokeWidth="3" />
      <path d="M-72 165Q414 184 894 154" fill="none" stroke="#92b8ff" strokeWidth="1.5" />
      <ellipse cx="460" cy="294" rx="483" ry="111" stroke="#5676ee" fill="#142e75" strokeWidth="6" />
      <ellipse
        cx="460"
        cy="294"
        rx="484"
        ry="111"
        stroke="#eef6ff"
        fill="none"
        strokeDasharray="17 12"
        strokeWidth="3"
      />
      <g clipPath="url(#turf)">
        <rect y="180" width="800" height="180" fill="url(#grass)" />
        {list(14).map((i) => (
          <path
            key={i}
            d={`M${i * 54 + 70} 181h27L${i * 95 - 221} 310h-48Z`}
            fill="#144c57"
            opacity=".21"
          />
        ))}
        <ellipse cx="460" cy="293" rx="462" ry="100" stroke="#ecfabd" strokeWidth="1.6" fill="none" />
        <ellipse cx="460" cy="265" rx="194" ry="43" stroke="#d5e3b6" strokeDasharray="4 3" fill="none" />
        <g transform="translate(490 256) skewX(-22)">
          <path d="M-17 -22H17L22 19H-21Z" fill="#d6b078" />
          <path
            d="M-18-17h35M-20 13h40M-10-22v10m20-10v10M-11 19V8m22 11V8"
            stroke="#fff"
            strokeWidth=".9"
          />
          <use href="#player" transform="translate(-6 -17)" color="#ffcc49" />
          <use href="#player" transform="translate(8 12)" color="#ffcc49" />
          <use href="#player" transform="translate(-3 23)" color="#f5f6ef" />
        </g>
        {[
          [370, 220],
          [520, 225],
          [574, 236],
          [298, 264],
          [436, 204],
          [740, 228],
          [659, 268],
          [560, 293],
          [223, 234],
          [454, 287],
          [310, 291],
        ].map(([x, y]) => (
          <use
            key={x}
            href="#player"
            transform={`translate(${x} ${y}) scale(${(y - 125) / 135})`}
            color="#253fc8"
          />
        ))}
      </g>
    </svg>
  )
})
