interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "w-6 h-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="24"
        height="24"
        rx="7"
        className="fill-[#2563EB]/12 stroke-[#2563EB] dark:fill-[#5B8DEF]/15 dark:stroke-[#5B8DEF]"
        strokeWidth="1.6"
      />
      <path
        d="M9.5 14C9.5 11.5147 11.5147 9.5 14 9.5C16.4853 9.5 18.5 11.5147 18.5 14C18.5 16.4853 16.4853 18.5 14 18.5"
        className="stroke-[#2563EB] dark:stroke-[#5B8DEF]"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle
        cx="14"
        cy="14"
        r="2"
        className="fill-[#2563EB] dark:fill-[#5B8DEF]"
      />
    </svg>
  );
}
