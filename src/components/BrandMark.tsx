import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#18211F" />
      <path
        data-brand-stroke="true"
        d="M9 10.5H19.5"
        stroke="#F7F5F0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        data-brand-stroke="true"
        d="M9 16H23"
        stroke="#F7F5F0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        data-brand-stroke="true"
        d="M9 21.5H15.5"
        stroke="#F7F5F0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="19" y="19.5" width="4" height="4" rx="1" fill="#F06435" />
    </svg>
  );
};
