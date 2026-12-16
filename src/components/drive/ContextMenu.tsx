"use client";

import React, { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";

export interface ContextMenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  danger?: boolean;
  dividerBefore?: boolean;
}

interface ContextMenuProps {
  items: ContextMenuItem[];
  ariaLabel?: string;
  buttonClassName?: string;
}

export function ContextMenu({
  items,
  ariaLabel = "Действия",
  buttonClassName = "",
}: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`p-1.5 rounded-md text-graphite-500 hover:text-navy-950 hover:bg-graphite-100 transition-colors ${buttonClassName}`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 w-56 rounded-xl bg-white border border-graphite-200 shadow-lg py-1.5 z-50"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <React.Fragment key={item.label}>
                {item.dividerBefore && (
                  <div className="my-1 border-t border-graphite-100" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    item.onClick();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs font-medium transition-colors ${
                    item.danger
                      ? "text-red-600 hover:bg-red-50"
                      : "text-graphite-800 hover:bg-navy-50 hover:text-navy-950"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
