import { Link } from 'react-router-dom';

interface BrandLogoProps {
  dark?: boolean;
  to?: string;
}

export function BrandLogo({ dark = false, to = '/' }: BrandLogoProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-royal-600 rounded-xl"
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm ring-1 ring-royal-500/30">
        <span className="text-base font-extrabold tracking-tight">A</span>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-sm font-extrabold tracking-tight sm:text-base ${
            dark ? 'text-white' : 'text-navy-900'
          }`}
        >
          ASHOKCORE
        </span>
        <span
          className={`text-[10px] font-bold tracking-[0.18em] uppercase ${
            dark ? 'text-emerald-400' : 'text-royal-600'
          }`}
        >
          JOB UPDATES
        </span>
      </span>
    </Link>
  );
}
