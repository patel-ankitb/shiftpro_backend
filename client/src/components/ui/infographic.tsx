export default function InfoGraphic() {
  return (
    <div className="relative w-full h-full flex items-center justify-center ">
      <svg
        viewBox="0 0 600 600"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="infoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#0050B3', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#0099FF', stopOpacity: 1 }} />
          </linearGradient>
        </defs>

        {/* Central hub */}
        <circle cx="300" cy="300" r="80" fill="url(#infoGrad)" opacity="0.9">
          <animate attributeName="r" values="80;85;80" dur="3s" repeatCount="indefinite" />
        </circle>
        <text x="300" y="305" textAnchor="middle" fill="white" fontSize="20" fontWeight="bold">ShiftPro</text>

        {/* Feature nodes */}
        {[
          { angle: 0, label: 'Schedule', icon: 'M' },
          { angle: 60, label: 'Time Track', icon: 'T' },
          { angle: 120, label: 'Payroll', icon: 'P' },
          { angle: 180, label: 'Reports', icon: 'R' },
          { angle: 240, label: 'Employees', icon: 'E' },
          { angle: 300, label: 'Compliance', icon: 'C' }
        ].map((item, index) => {
          const radian = (item.angle * Math.PI) / 180;
          const x = 300 + Math.cos(radian) * 180;
          const y = 300 + Math.sin(radian) * 180;

          return (
            <g key={index}>
              {/* Connection line */}
              <line
                x1="300"
                y1="300"
                x2={x}
                y2={y}
                stroke="url(#infoGrad)"
                strokeWidth="2"
                opacity="0.1"
              >
                <animate
                  attributeName="opacity"
                  values="0.3;0.6;0.3"
                  dur={`${3 + index * 0.2}s`}
                  repeatCount="indefinite"
                />
              </line>

              {/* Feature circle */}
              <circle
                cx={x}
                cy={y}
                r="50"
                fill="white"
                stroke="url(#infoGrad)"
                strokeWidth="3"
              >
                <animate
                  attributeName="r"
                  values="50;55;50"
                  dur={`${2 + index * 0.3}s`}
                  repeatCount="indefinite"
                />
              </circle>

              {/* Icon */}
              <text
                x={x}
                y={y - 5}
                textAnchor="middle"
                fill="url(#infoGrad)"
                fontSize="28"
                fontWeight="bold"
              >
                {item.icon}
              </text>

              {/* Label */}
              <text
                x={x}
                y={y + 15}
                textAnchor="middle"
                fill="#666"
                fontSize="12"
                fontWeight="600"
              >
                {item.label}
              </text>

              {/* Animated dots around nodes */}
              <circle
                cx={x}
                cy={y}
                r="60"
                fill="none"
                stroke="url(#infoGrad)"
                strokeWidth="1"
                opacity="0.3"
              >
                <animate
                  attributeName="r"
                  values="60;70;60"
                  dur={`${4 + index * 0.2}s`}
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.3;0;0.3"
                  dur={`${4 + index * 0.2}s`}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          );
        })}

        {/* Orbiting particles */}
        {[0, 1, 2, 3].map((i) => (
          <circle key={`particle-${i}`} cx="300" cy="300" r="5" fill="url(#infoGrad)" opacity="0.6">
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`${i * 90} 300 300`}
              to={`${i * 90 + 360} 300 300`}
              dur={`${8 + i}s`}
              repeatCount="indefinite"
            />
            <animateMotion
              path="M 0,0 m -150,0 a 150,150 0 1,1 300,0 a 150,150 0 1,1 -300,0"
              dur={`${8 + i}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>
    </div> 
  );
}
