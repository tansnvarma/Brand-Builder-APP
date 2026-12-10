import React from 'react';

export type NavSection = 'studio' | 'board' | 'mediums' | 'saved';

interface TopBarProps {
  activeSection: NavSection;
  savedCount: number;
  onNavigate: (section: NavSection) => void;
  onNewCampaign: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  savedCount,
  onNavigate,
  onNewCampaign,
}) => {
  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'board', label: 'Campaign Board' },
    { id: 'mediums', label: 'Mediums' },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#E2E2DE]">
      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="font-display text-lg font-bold tracking-tight text-[#111113] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          Brand Builder
        </button>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  isActive
                    ? 'text-[#111113] border-[#1D4ED8]'
                    : 'text-[#5C5C63] border-transparent hover:text-[#111113]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewCampaign}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            New Campaign
          </button>
        </div>
      </div>

      <div className="md:hidden border-t border-[#E2E2DE] px-6 py-2 flex items-center gap-5 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#1D4ED8]' : 'text-[#5C5C63]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
