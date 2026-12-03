import type { SVGProps } from 'react';

interface LeafProps extends SVGProps<SVGSVGElement> {
  className?: string;
}

export function LeafEmblem({ className = 'w-6 h-6', ...props }: LeafProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M32.5 7.5C20.5 7.5 11.5 14.5 9.5 26.5C18.5 26.5 29.5 20.5 32.5 7.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 32.5C13 26.5 19.5 20.5 27.5 13.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M17.5 22.5C17.5 19.5 18.2 17.2 19.8 15.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M14.5 25C16.8 24.5 19 24.2 21.5 23.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LeafSprig({ className = 'w-24 h-24', ...props }: LeafProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M22 98C42 74 66 48 96 24"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M96 24C81 24 68 33 65 48C79 48 91 39 96 24Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M61 55C45 50 32 58 30 72C45 75 58 68 61 55Z"
        fill="currentColor"
        fillOpacity="0.11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M68 53C74 67 86 73 99 69C96 55 83 49 68 53Z"
        fill="currentColor"
        fillOpacity="0.11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M42 76C29 73 19 79 18 91C30 93 40 87 42 76Z"
        fill="currentColor"
        fillOpacity="0.09"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LeafCorner({ className = 'w-32 h-32', ...props }: LeafProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M128 12C94 22 56 54 22 114"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <path
        d="M114 20C95 16 79 25 75 41C93 43 108 35 114 20Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.4"
      />
      <path
        d="M78 49C58 43 43 52 39 68C58 70 73 62 78 49Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.4"
      />
      <path
        d="M74 58C83 74 98 81 115 76C110 60 93 52 74 58Z"
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function LeafDivider({ className = 'w-44 h-6', ...props }: LeafProps) {
  return (
    <svg
      viewBox="0 0 180 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <line x1="8" y1="12" x2="72" y2="12" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
      <path
        d="M90 5C83 8 80 14 84 19C91 17 95 11 90 5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M90 5C97 8 100 14 96 19C89 17 85 11 90 5Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <line x1="108" y1="12" x2="172" y2="12" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
    </svg>
  );
}

export function LeafBroad({ className = 'w-28 h-28', ...props }: LeafProps) {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className} {...props}>
      <path
        d="M98 18C58 18 26 44 20 88C62 90 94 62 98 18Z"
        fill="currentColor"
        fillOpacity="0.88"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M16 104C38 78 62 52 92 24" stroke="#f6ecd9" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M52 64C48 50 51 39 58 31" stroke="#f6ecd9" strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M40 76C54 76 66 72 76 64" stroke="#f6ecd9" strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function LeafTapered({ className = 'w-24 h-36', ...props }: LeafProps) {
  return (
    <svg viewBox="0 0 100 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className} {...props}>
      <path
        d="M52 10C26 36 20 78 44 122C74 96 80 48 52 10Z"
        fill="currentColor"
        fillOpacity="0.92"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M45 132C47 94 49 54 52 18" stroke="#f6ecd9" strokeOpacity="0.45" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M48 64C39 54 34 46 33 38" stroke="#f6ecd9" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M49 84C59 74 65 65 67 56" stroke="#f6ecd9" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function LeafSplit({ className = 'w-32 h-32', ...props }: LeafProps) {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className} {...props}>
      <path
        d="M96 20C64 14 34 32 24 64C34 65 44 62 52 57C44 69 36 76 24 80C32 96 52 102 74 92C92 82 102 52 96 20Z"
        fill="currentColor"
        fillOpacity="0.88"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M22 98C46 72 68 48 92 24" stroke="#f6ecd9" strokeOpacity="0.45" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M62 56C68 65 77 70 86 71" stroke="#f6ecd9" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function LeafOval({ className = 'w-24 h-24', ...props }: LeafProps) {
  return (
    <svg viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className} {...props}>
      <path
        d="M84 18C48 22 24 48 26 84C62 86 88 60 84 18Z"
        fill="currentColor"
        fillOpacity="0.9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M20 92C40 70 60 48 80 24" stroke="#f6ecd9" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

