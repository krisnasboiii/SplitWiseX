interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function BrandLogo({ size = 'md', showWordmark = true }: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textClass =
    size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : size === 'lg'
        ? 'text-2xl font-bold tracking-tight'
        : 'text-lg font-bold tracking-tight';

  return (
    <div className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill="#22396F" />
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="9.25"
          stroke="#FCF1D0"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
        {/* Balanced split geometry */}
        <path
          d="M11 13.5C11 12.1193 12.1193 11 13.5 11H16.5V25H13.5C12.1193 25 11 23.8807 11 22.5V13.5Z"
          fill="#FCF1D0"
        />
        <path
          d="M19.5 11H22.5C23.8807 11 25 12.1193 25 13.5V17H19.5V11Z"
          fill="#34D399"
        />
        <path
          d="M19.5 19.5H25V22.5C25 23.8807 23.8807 25 22.5 25H19.5V19.5Z"
          fill="#FCF1D0"
          fillOpacity="0.45"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display text-[#FCF1D0] ${textClass}`}>
          SplitWise<span className="text-[#34D399]">X</span>
        </span>
      )}
    </div>
  );
}
