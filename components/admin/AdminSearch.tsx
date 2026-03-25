"use client";

import { useState, useEffect, useMemo } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdminSearchProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function AdminSearch({
  placeholder = "Search...",
  value,
  onChange,
  className,
}: AdminSearchProps) {
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9 pr-9"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
          onClick={() => onChange("")}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

// Debounce hook for search
export function useDebouncedValue<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Sanitizes user input for safe interpolation into GROQ match patterns.
 * Uses an allowlist: alphanumeric, spaces, hyphens, underscores, dots, and @
 * (@ is included to support email address searching in order search).
 * Caps at 100 chars to prevent excessively large queries.
 */
function sanitizeGroqInput(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9 \-_.@]/g, "")
    .trim()
    .slice(0, 100);
}

// Hook to build GROQ filter for product search
export function useProductSearchFilter(searchQuery: string) {
  const debouncedQuery = useDebouncedValue(searchQuery, 300);

  const filter = useMemo(() => {
    const safe = sanitizeGroqInput(debouncedQuery);
    if (!safe) return undefined;
    // Search in name - GROQ match operator
    return `name match "*${safe}*"`;
  }, [debouncedQuery]);

  return { filter, isSearching: searchQuery !== debouncedQuery };
}

// Hook to build GROQ filter for order search
export function useOrderSearchFilter(searchQuery: string) {
  const debouncedQuery = useDebouncedValue(searchQuery, 300);

  const filter = useMemo(() => {
    const safe = sanitizeGroqInput(debouncedQuery);
    if (!safe) return undefined;
    // Search in orderNumber and email
    return `orderNumber match "*${safe}*" || email match "*${safe}*"`;
  }, [debouncedQuery]);

  return { filter, isSearching: searchQuery !== debouncedQuery };
}
