'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FaSearch, FaTimes } from 'react-icons/fa';
import type { NotificationBusinessOption } from '@/lib/adminNotifications';
import { getAvatarBackground, getInitialsFromDisplayName } from '@/utils/userAvatar';

type NotificationBusinessSearchProps = {
  businesses: NotificationBusinessOption[];
  selectedBusinesses: NotificationBusinessOption[];
  multiple?: boolean;
  onSelect: (business: NotificationBusinessOption) => void;
  onRemove: (businessId: string) => void;
  onSearch: (query: string) => void;
  isSearching?: boolean;
};

export function NotificationBusinessSearch({
  businesses,
  selectedBusinesses,
  multiple = false,
  onSelect,
  onRemove,
  onSearch,
  isSearching = false,
}: NotificationBusinessSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const selectedIds = useMemo(
    () => new Set(selectedBusinesses.map((business) => business.id)),
    [selectedBusinesses]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => onSearch(query), 300);
    return () => window.clearTimeout(timer);
  }, [query, onSearch]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const available = businesses.filter((business) => !selectedIds.has(business.id));
    if (!query.trim()) return available.slice(0, 8);
    return available;
  }, [businesses, query, selectedIds]);

  const showSearch = multiple || selectedBusinesses.length === 0;

  return (
    <div className="notif_user_search" ref={wrapRef}>
      {selectedBusinesses.length > 0 && (
        <div className="notif_partner_selected_list">
          {selectedBusinesses.map((business) => (
            <div key={business.id} className="notif_user_selected">
              <div
                className="notif_user_selected_avatar"
                style={{ background: getAvatarBackground(business.email) }}
              >
                {getInitialsFromDisplayName(business.display_name)}
              </div>
              <div className="notif_user_selected_copy">
                <strong>{business.display_name}</strong>
                <span>{business.email}</span>
                <span className="notif_user_selected_id">{business.business_id}</span>
              </div>
              <button
                type="button"
                className="notif_user_clear"
                onClick={() => onRemove(business.id)}
                aria-label={`Remove ${business.display_name}`}
              >
                <FaTimes />
              </button>
            </div>
          ))}
        </div>
      )}

      {showSearch && (
        <>
          <div className="notif_user_search_input_wrap">
            <FaSearch className="notif_user_search_icon" />
            <input
              id="notif-business-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="Search by business name, email, or ID"
              autoComplete="off"
            />
          </div>

          {open && (
            <ul className="notif_user_suggestions" role="listbox">
              {isSearching && (
                <li className="notif_user_suggestions_empty">Searching…</li>
              )}
              {!isSearching && suggestions.length === 0 && (
                <li className="notif_user_suggestions_empty">No active businesses found</li>
              )}
              {!isSearching &&
                suggestions.map((business) => (
                  <li key={business.id}>
                    <button
                      type="button"
                      className="notif_user_suggestion_item"
                      onClick={() => {
                        onSelect(business);
                        setQuery('');
                        setOpen(multiple);
                      }}
                    >
                      <div
                        className="notif_user_suggestion_avatar"
                        style={{ background: getAvatarBackground(business.email) }}
                      >
                        {getInitialsFromDisplayName(business.display_name)}
                      </div>
                      <div className="notif_user_suggestion_copy">
                        <strong>{business.display_name}</strong>
                        <span>{business.email}</span>
                        <span className="notif_user_suggestion_id">{business.business_id}</span>
                      </div>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
