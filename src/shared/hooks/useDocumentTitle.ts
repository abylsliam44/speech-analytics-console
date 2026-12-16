import { useEffect } from 'react';

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · Speech Analytics Console`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
