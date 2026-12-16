import type { ReactNode } from 'react';

export default function ArticleTitleRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [overflow-wrap:anywhere] [&>*]:min-w-0 [&>*]:max-w-full [&_svg]:shrink-0">
      {children}
    </div>
  );
}
