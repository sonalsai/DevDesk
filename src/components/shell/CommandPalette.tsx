import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { CheckSquare, Code2, FolderKanban, Plus, Search, Send, SunMoon } from 'lucide-react';
import { useWorkspace, useToast, useTranslation } from '@/hooks';
import { TOOLS_REGISTRY, getToolById } from '../../registry/toolsRegistry';
import { PAGES } from '../../registry/navigation';
import type { ToolDefinition } from '../../types/tools';

interface PaletteItem {
  id: string;
  group: 'Recent tools' | 'Actions' | 'Tools' | 'Pages' | 'Your saved items';
  title: string;
  subtitle?: string;
  /** Extra words that should find this item */
  keywords?: string;
  icon: LucideIcon;
  shortcut?: string;
  run: () => void;
}

/** Mounted only while open, so it always starts empty. */
const PaletteDialog: React.FC = () => {
  const {
    setIsCommandPaletteOpen,
    setActiveView,
    data,
    updateSettings,
    recordHistory,
    createNewTab,
    openRequestInTab,
  } = useWorkspace();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const close = () => setIsCommandPaletteOpen(false);

  const items = useMemo<PaletteItem[]>(() => {
    const toolItem = (tool: ToolDefinition, group: PaletteItem['group']): PaletteItem => ({
      id: `${group}-${tool.id}`,
      group,
      title: tool.name,
      subtitle: tool.description,
      keywords: tool.keywords.join(' '),
      icon: tool.icon,
      run: () => {
        recordHistory('tool', tool.id, tool.name, tool.description);
        setActiveView('tool', { toolId: tool.id });
      },
    });

    const actions: PaletteItem[] = [
      {
        id: 'new-task',
        group: 'Actions',
        title: 'New task',
        keywords: 'create add todo',
        icon: Plus,
        shortcut: 'N',
        run: () => {
          setActiveView('tasks');
          setTimeout(() => document.getElementById('quick-task-input')?.focus(), 100);
        },
      },
      {
        id: 'new-request',
        group: 'Actions',
        title: 'New API request',
        keywords: 'create http rest',
        icon: Send,
        run: () => {
          createNewTab();
          setActiveView('api-client');
        },
      },
      {
        id: 'theme',
        group: 'Actions',
        title: 'Switch between light and dark',
        keywords: 'theme color mode',
        icon: SunMoon,
        run: () =>
          updateSettings({ theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' }),
      },
    ];

    const pages = PAGES.map(
      ({ view, label, icon }): PaletteItem => ({
        id: `page-${view}`,
        group: 'Pages',
        title: t(label),
        icon,
        run: () => setActiveView(view),
      })
    );

    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      const recent = data.history
        .filter((h) => h.type === 'tool')
        .flatMap((h) => getToolById(h.targetId) ?? [])
        .slice(0, 4);
      return [...recent.map((tool) => toolItem(tool, 'Recent tools')), ...actions, ...pages];
    }

    const saved: PaletteItem[] = [
      ...data.apiRequests.map(
        (req): PaletteItem => ({
          id: `request-${req.id}`,
          group: 'Your saved items',
          title: `${req.method} ${req.name}`,
          subtitle: req.url,
          icon: Send,
          run: () => {
            openRequestInTab(req);
            setActiveView('api-client');
          },
        })
      ),
      ...data.snippets.map(
        (snippet): PaletteItem => ({
          id: `snippet-${snippet.id}`,
          group: 'Your saved items',
          title: snippet.title,
          subtitle: 'Copy this snippet',
          keywords: `snippet ${snippet.language} ${snippet.tags.join(' ')}`,
          icon: Code2,
          run: () => {
            navigator.clipboard.writeText(snippet.code);
            showToast(`Copied "${snippet.title}"`, 'success', 1500);
          },
        })
      ),
      ...data.projects.map(
        (project): PaletteItem => ({
          id: `project-${project.id}`,
          group: 'Your saved items',
          title: project.name,
          subtitle: project.description,
          keywords: 'project',
          icon: FolderKanban,
          run: () => setActiveView('project-detail', { projectId: project.id }),
        })
      ),
      ...data.tasks.map(
        (task): PaletteItem => ({
          id: `task-${task.id}`,
          group: 'Your saved items',
          title: task.title,
          subtitle: 'Task',
          icon: CheckSquare,
          run: () => setActiveView('tasks'),
        })
      ),
    ];

    return [...TOOLS_REGISTRY.map((tool) => toolItem(tool, 'Tools')), ...pages, ...actions, ...saved].filter((item) => {
      const text = `${item.title} ${item.subtitle ?? ''} ${item.keywords ?? ''}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [query, data, t, createNewTab, openRequestInTab, recordHistory, setActiveView, showToast, updateSettings]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, items]);

  const choose = (item: PaletteItem | undefined) => {
    if (!item) return;
    close();
    item.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const last = items.length - 1;
    if (e.key === 'ArrowDown') setSelectedIndex((i) => (i < last ? i + 1 : 0));
    else if (e.key === 'ArrowUp') setSelectedIndex((i) => (i > 0 ? i - 1 : Math.max(last, 0)));
    else if (e.key === 'Enter') choose(items[selectedIndex]);
    else if (e.key === 'Tab') close();
    else return;
    e.preventDefault();
  };

  return (
    <div className="palette-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="palette-modal" role="dialog" aria-modal="true" aria-label="Search">
        <div className="palette-search-box">
          <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            autoFocus
            className="palette-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={items[selectedIndex] ? `palette-${selectedIndex}` : undefined}
            aria-label="Search tools, pages and saved items"
            placeholder="Search tools, pages and saved items..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <span className="kbd-shortcut">Esc</span>
        </div>

        <div className="palette-results-list" id="palette-results" role="listbox" aria-label="Results" ref={listRef}>
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <React.Fragment key={item.id}>
                {item.group !== items[idx - 1]?.group && (
                  <div className="palette-group-title" role="presentation">
                    {item.group}
                  </div>
                )}
                <div
                  id={`palette-${idx}`}
                  role="option"
                  aria-selected={idx === selectedIndex}
                  className={`palette-item ${idx === selectedIndex ? 'selected' : ''}`}
                  onClick={() => choose(item)}
                  onMouseMove={() => setSelectedIndex(idx)}
                >
                  <div className="palette-item-left">
                    <Icon size={15} />
                    <span className="palette-item-title">{item.title}</span>
                    {item.subtitle && <span className="palette-item-subtitle">{item.subtitle}</span>}
                  </div>
                  {item.shortcut && <span className="kbd-shortcut">{item.shortcut}</span>}
                </div>
              </React.Fragment>
            );
          })}
          {items.length === 0 && (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Nothing found for &quot;{query}&quot;
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const CommandPalette: React.FC = () => (useWorkspace().isCommandPaletteOpen ? <PaletteDialog /> : null);
