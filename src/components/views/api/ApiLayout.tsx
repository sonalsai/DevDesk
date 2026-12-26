import React, { useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { useWorkspace, useTranslation } from '@/hooks';
import { API_PAGES } from '@/registry/navigation';

/** Every API page: saved requests and the other API pages on the left, the page itself on the right. */
export const ApiLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data, activeView, setActiveView, activeTab, openRequestInTab, createNewTab } = useWorkspace();
  const { t } = useTranslation();

  // In a small window the links are one row, which can be wider than the screen
  const linksRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    linksRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [activeView]);

  const title = API_PAGES.find((page) => page.view === activeView)?.label ?? 'nav.apiClient';
  const groups = data.apiCollections
    .map((collection) => ({
      ...collection,
      requests: data.apiRequests.filter((request) => request.collectionId === collection.id),
    }))
    .filter((group) => group.requests.length > 0);

  return (
    <div className="api-layout">
      <h1 className="sr-only">{t(title)}</h1>
      <nav className="api-nav" aria-label="API">
        <div className="api-nav-requests">
          <div className="block-header">
            <h2 className="block-title">Requests</h2>
            <button
              className="btn-icon"
              onClick={() => {
                createNewTab();
                setActiveView('api-client');
              }}
              title="New request"
              aria-label="New request"
            >
              <Plus size={18} />
            </button>
          </div>
          {groups.map((group) => (
            <section key={group.id}>
              <h3 className="api-nav-group">{group.name}</h3>
              {group.requests.map((request) => (
                <button
                  key={request.id}
                  className="api-nav-item"
                  aria-current={activeView === 'api-client' && activeTab?.requestId === request.id ? 'true' : undefined}
                  title={request.name}
                  onClick={() => {
                    openRequestInTab(request);
                    setActiveView('api-client');
                  }}
                >
                  <span className={`method method-${request.method}`}>
                    {request.method === 'DELETE' ? 'DEL' : request.method}
                  </span>
                  <span>{request.name}</span>
                </button>
              ))}
            </section>
          ))}
          {groups.length === 0 && <p className="api-nav-group">Requests you save are listed here.</p>}
        </div>

        <div className="api-nav-links" ref={linksRef}>
          <h2 className="block-title">API tools</h2>
          {API_PAGES.map(({ view, label, icon: Icon }) => (
            <button
              key={view}
              className="api-nav-item"
              aria-current={activeView === view ? 'page' : undefined}
              onClick={() => setActiveView(view)}
            >
              <Icon size={18} />
              <span>{t(label)}</span>
            </button>
          ))}
        </div>
      </nav>
      <div className="api-page">{children}</div>
    </div>
  );
};
