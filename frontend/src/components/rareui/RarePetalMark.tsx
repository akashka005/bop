import React from "react";

interface RarePetalMarkProps {
  size?: number;
  className?: string;
  color?: string;
}

/**
 * BOP bespoke geometric "b." monogram mark — bold rounded stem + bowl with
 * the signature #FC4C01 vermilion period dot.
 */
export const RarePetalMark: React.FC<RarePetalMarkProps> = ({
  size = 22,
  className = "",
  color = "#FC4C01",
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Geometric rounded lowercase "b" */}
      <path
        d="M20 14C20 10.6863 22.6863 8 26 8H33C36.3137 8 39 10.6863 39 14V40.5C43.2 35.8 49.3 33 56.2 33C70.5 33 81 44.2 81 59.5C81 74.8 70.5 86 56.2 86C48.8 86 42.6 82.8 38.4 77.6V80C38.4 83.3137 35.7137 86 32.4 86H26C22.6863 86 20 83.3137 20 80V14ZM52.5 48.5C45.3 48.5 39.8 53.3 39.8 59.5C39.8 65.7 45.3 70.5 52.5 70.5C59.7 70.5 64.5 65.7 64.5 59.5C64.5 53.3 59.7 48.5 52.5 48.5Z"
        fill="currentColor"
      />
      {/* Signature #FC4C01 period dot */}
      <circle cx="86" cy="77" r="9.5" fill={color} />
    </svg>
  );
};
