import { cn } from '../../../lib/utils';

// SmoothUI — Animated Tabs primitive (MIT), lightweight CSS transition (zero framer-motion).
export interface TabItem<T extends string> {
  id: T;
  label: string;
}

interface AnimatedTabsProps<T extends string> {
  tabs: readonly TabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
  isNight?: boolean;
}

export function AnimatedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  className,
  isNight = false,
}: AnimatedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 rounded-xl border p-1',
        isNight ? 'border-[#C9D6F2]/18 bg-[#0C1426]/80' : 'border-[#C9D6F2] bg-[#F3F6FB]',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
              isActive
                ? 'bg-[#2447D8] text-white shadow-[0_4px_12px_rgba(36,71,216,0.28)]'
                : isNight
                  ? 'text-[#C9D6F2]/75 hover:text-white'
                  : 'text-[#14213D]/70 hover:text-[#14213D]'
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
