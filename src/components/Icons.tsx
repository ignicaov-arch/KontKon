import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <rect x="2" y="2" width="20" height="20" rx="6" fill="#005BB5" vectorEffect="non-scaling-stroke" />
    <path d="M8 6.5V17.5M8 12L15 6.5M10.5 10.5L15.5 17.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const DashboardIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <rect x="3" y="3" width="7" height="9" rx="2" vectorEffect="non-scaling-stroke" />
    <rect x="14" y="3" width="7" height="5" rx="2" vectorEffect="non-scaling-stroke" />
    <rect x="14" y="12" width="7" height="9" rx="2" vectorEffect="non-scaling-stroke" />
    <rect x="3" y="16" width="7" height="5" rx="2" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const TagIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.41 0l8.59-8.59a1 1 0 0 0 0-1.41L12 2Z" vectorEffect="non-scaling-stroke" />
    <circle cx="7.5" cy="7.5" r="1.5" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const ScaleIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 3v18M5 7h14M3 14l2-7 2 7a2.5 2.5 0 0 1-4 0ZM17 14l2-7 2 7a2.5 2.5 0 0 1-4 0ZM8 21h8" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const FileCheckIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" vectorEffect="non-scaling-stroke" />
    <path d="M14 2v6h6M9 15l2 2 4-4" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const ShieldIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" vectorEffect="non-scaling-stroke" />
    <path d="m9 12 2 2 4-4" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const BuildingIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" vectorEffect="non-scaling-stroke" />
    <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const MenuIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M4 6h16M4 12h16M4 18h16" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M18 6 6 18M6 6l12 12" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const PrinterIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" vectorEffect="non-scaling-stroke" />
    <rect x="6" y="14" width="12" height="8" rx="1" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 5v14M5 12h14" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <rect x="9" y="9" width="13" height="13" rx="2" vectorEffect="non-scaling-stroke" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const EyeIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" vectorEffect="non-scaling-stroke" />
    <circle cx="12" cy="12" r="3" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const EyeOffIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="m2 2 20 20M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 8 10 8a17.7 17.7 0 0 1-2.6 3.7M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3.1-.4 4.4-1" vectorEffect="non-scaling-stroke" />
  </svg>
);
