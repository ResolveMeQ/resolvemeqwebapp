import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CornerDownLeft, Plus, Search } from 'lucide-react';
import { OPEN_COMMAND_PALETTE_EVENT, commandEntries, shortcutTarget } from '../utils/navigation';
import { cn } from '../utils/cn';

const isTypingTarget = (el) =>
  !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/**
 * ⌘K command palette (Linear / Raycast pattern) plus "G then <key>" navigation.
 * Mounted once in Layout; anything can open it by dispatching OPEN_COMMAND_PALETTE_EVENT.
 */
const CommandPalette = ({ staff = false }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const entries = useMemo(
    () => [
      { id: 'action:new-request', group: 'Actions', label: 'New request', icon: Plus, run: () => navigate('/tickets', { state: { openCreateForm: true } }) },
      { id: 'action:awaiting', group: 'Actions', label: 'Review fixes awaiting confirmation', run: () => navigate('/tickets?view=awaiting') },
      { id: 'action:needs-you', group: 'Actions', label: 'Open requests that need a person', run: () => navigate('/tickets?view=needs-you') },
      ...commandEntries({ staff }).map((e) => ({ ...e, run: () => navigate(e.href) })),
    ],
    [navigate, staff]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    const words = q.split(/\s+/);
    return entries.filter((e) => {
      const hay = `${e.label} ${e.hint || ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [entries, query]);

  useEffect(() => setActive(0), [query, open]);

  useEffect(() => {
    let pendingG = false;
    let gTimer = null;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (open || isTypingTarget(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (pendingG) {
        pendingG = false;
        clearTimeout(gTimer);
        const href = shortcutTarget(e.key, { staff });
        if (href) {
          e.preventDefault();
          navigate(href);
        }
        return;
      }
      if (e.key === 'g' || e.key === 'G') {
        pendingG = true;
        gTimer = setTimeout(() => (pendingG = false), 900);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
      clearTimeout(gTimer);
    };
  }, [open, navigate, staff]);

  useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (entry) => {
    if (!entry) return;
    setOpen(false);
    entry.run();
  };

  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  let lastGroup = null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[10070] flex items-start justify-center px-4 pt-[12vh]" role="presentation">
          <motion.div
            className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKey}
                placeholder="Search pages and actions…"
                className="h-12 w-full bg-transparent text-[15px] text-ink placeholder:text-muted/70 focus:outline-none"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-list"
                aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
              />
              <kbd className="kbd">Esc</kbd>
            </div>

            <ul id="command-palette-list" ref={listRef} role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{query}”.</li>
              )}
              {results.map((entry, i) => {
                const showGroup = entry.group !== lastGroup;
                lastGroup = entry.group;
                const Icon = entry.icon || ArrowRight;
                return (
                  <React.Fragment key={entry.id}>
                    {showGroup && <li className="type-eyebrow px-3 pb-1 pt-3 text-[10.5px]">{entry.group}</li>}
                    <li
                      id={`cmd-${entry.id}`}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => choose(entry)}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm',
                        i === active ? 'bg-ink/[0.05] text-ink' : 'text-ink/80'
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', i === active ? 'text-cobalt dark:text-cobalt-soft' : 'text-muted')} />
                      <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                      {entry.shortcut && (
                        <span className="flex items-center gap-1">
                          <kbd className="kbd">G</kbd>
                          <kbd className="kbd">{entry.shortcut}</kbd>
                        </span>
                      )}
                      {i === active && !entry.shortcut && <CornerDownLeft className="h-3.5 w-3.5 text-muted" />}
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>

            <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[11px] text-muted">
              <span className="flex items-center gap-1.5"><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> move</span>
              <span className="flex items-center gap-1.5"><kbd className="kbd">↵</kbd> open</span>
              <span className="ml-auto flex items-center gap-1.5"><kbd className="kbd">G</kbd> then a letter jumps anywhere</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CommandPalette;
