import React from 'react';

interface GymLogoProps {
  size?: number;
  showText?: boolean;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const GymLogo: React.FC<GymLogoProps> = ({
  size = 36,
  compact = false,
  className = '',
  style = {},
}) => {
  return (
    <div
      className={`gym-logo-wrapper ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        userSelect: 'none',
        ...style,
      }}
    >
      <picture>
        <source type="image/webp" srcSet="/logo.webp" />
        <img
          src="/logo.png"
          alt="Gym Center"
          fetchPriority="high"
          loading="eager"
          decoding="async"
          style={{
            height: `${size}px`,
            width: 'auto',
            maxWidth: compact ? '140px' : `${Math.round(size * 2.2)}px`,
            objectFit: 'contain',
            display: 'block',
            transition: 'transform 0.2s ease',
          }}
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      </picture>
    </div>
  );
};
