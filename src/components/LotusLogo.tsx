import React from 'react';

interface LotusLogoProps {
  className?: string;
}

export const LotusLogo: React.FC<LotusLogoProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Base water/leaf arc */}
      <path
        d="M8 29.5C12.5 32.5 27.5 32.5 32 29.5"
        stroke="#143D34"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Left outer petal */}
      <path
        d="M20 27.5C14.5 27.5 8.5 24 7 17.5C11.5 17 16.5 19.5 20 27.5Z"
        fill="#E6EFEA"
        stroke="#143D34"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Right outer petal */}
      <path
        d="M20 27.5C25.5 27.5 31.5 24 33 17.5C28.5 17 23.5 19.5 20 27.5Z"
        fill="#E6EFEA"
        stroke="#143D34"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Left inner petal */}
      <path
        d="M20 27.5C15.5 24.5 12.5 18 14 11.5C17.5 13 19.5 18.5 20 27.5Z"
        fill="#FAF9F6"
        stroke="#143D34"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Right inner petal */}
      <path
        d="M20 27.5C24.5 24.5 27.5 18 26 11.5C22.5 13 20.5 18.5 20 27.5Z"
        fill="#FAF9F6"
        stroke="#143D34"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Center petal */}
      <path
        d="M20 27.5C16.8 21.5 16.8 13.5 20 7.5C23.2 13.5 23.2 21.5 20 27.5Z"
        fill="#D9822B"
        fillOpacity="0.18"
        stroke="#143D34"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
};
