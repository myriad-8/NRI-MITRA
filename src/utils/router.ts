import { useEffect, useState, useCallback } from 'react';

export interface RouteLocation {
  pathname: string;
  search: string;
  params: URLSearchParams;
}

function readLocation(): RouteLocation {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = window.location.search;
  return {
    pathname,
    search,
    params: new URLSearchParams(search),
  };
}

export function navigate(to: string, options?: { replace?: boolean }) {
  const current = window.location.pathname + window.location.search;
  if (current === to) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (options?.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useRouter() {
  const [location, setLocation] = useState<RouteLocation>(() => readLocation());

  useEffect(() => {
    const handlePop = () => setLocation(readLocation());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const go = useCallback((to: string, options?: { replace?: boolean }) => {
    navigate(to, options);
  }, []);

  return { location, navigate: go };
}

export function usePageSeo(meta: { title: string; description: string; pathname: string }) {
  useEffect(() => {
    document.title = meta.title;

    const setMeta = (selector: string, content: string, attrName: 'name' | 'property', attrVal: string) => {
      let tag = document.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrVal);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', meta.description, 'name', 'description');
    setMeta('meta[property="og:title"]', meta.title, 'property', 'og:title');
    setMeta('meta[property="og:description"]', meta.description, 'property', 'og:description');
    setMeta('meta[name="twitter:title"]', meta.title, 'name', 'twitter:title');
    setMeta('meta[name="twitter:description"]', meta.description, 'name', 'twitter:description');

    const fullUrl = `${window.location.origin}${meta.pathname}`;
    setMeta('meta[property="og:url"]', fullUrl, 'property', 'og:url');

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullUrl);
  }, [meta.title, meta.description, meta.pathname]);
}
