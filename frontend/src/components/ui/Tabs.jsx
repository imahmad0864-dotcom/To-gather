import { useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Tabs — accessible tab list with roving tabindex.
 *
 * Contract: `tabs = [{ id, label, content }]`. ArrowLeft/ArrowRight/Home/End move and
 * activate; Tab moves out of the tab list into the active panel. Works controlled
 * (`value` + `onChange`) or uncontrolled (`defaultValue`).
 */
export function Tabs({ tabs = [], value, defaultValue, onChange, label = 'Sections', className }) {
  const baseId = useId();
  const [internalValue, setInternalValue] = useState(defaultValue ?? tabs[0]?.id);
  const activeValue = value !== undefined ? value : internalValue;
  const activeIndex = tabs.findIndex((tab) => tab.id === activeValue);
  const buttonRefs = useRef([]);

  const select = (nextId) => {
    if (value === undefined) setInternalValue(nextId);
    onChange?.(nextId);
  };

  const focusAndSelect = (index) => {
    const tab = tabs[index];
    if (!tab) return;
    select(tab.id);
    buttonRefs.current[index]?.focus();
  };

  const handleKeyDown = (event) => {
    const lastIndex = tabs.length - 1;
    const current = activeIndex === -1 ? 0 : activeIndex;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAndSelect(current === lastIndex ? 0 : current + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAndSelect(current === 0 ? lastIndex : current - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusAndSelect(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusAndSelect(lastIndex);
    }
  };

  const activeTab = tabs[activeIndex];

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        className="flex gap-1 overflow-x-auto border-b border-line"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeValue;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => select(tab.id)}
              className={cn(
                '-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish',
                isActive
                  ? 'border-bullish font-semibold text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {activeTab ? (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${activeTab.id}`}
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          tabIndex={0}
          className="pt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish"
        >
          {activeTab.content}
        </div>
      ) : null}
    </div>
  );
}

export default Tabs;
