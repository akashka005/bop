import React from "react";

interface RarePetalMarkProps {
  size?: number;
  className?: string;
  color?: string;
}

export const RarePetalMark: React.FC<RarePetalMarkProps> = ({
  size = 22,
  className = "",
  color = "#FC4C01",
}) => {
  const angles = [0, 72, 144, 216, 288];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {angles.map((angle) => (
        <ellipse
          key={angle}
          cx="50"
          cy="24"
          rx="15"
          ry="22"
          fill={color}
          transform={`rotate(${angle} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="11" fill={color} />
    </svg>
  );
};
