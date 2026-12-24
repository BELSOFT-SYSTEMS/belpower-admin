'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FaSearch, FaTimes } from 'react-icons/fa';
import type { NotificationPartnerOption } from '@/lib/adminNotifications';
import { getAvatarBackground, getInitialsFromDisplayName } from '@/utils/userAvatar';

type NotificationPartnerSearchProps = {
  partners: NotificationPartnerOption[];
  selectedPartners: NotificationPartnerOption[];
  multiple?: boolean;
  onSelect: (partner: NotificationPartnerOption) => void;
  onRemove: (partnerId: string) => void;
  onSearch: (query: string) => void;
  isSearching?: boolean;
};

export function NotificationPartnerSearch({
  partners,
  selectedPartners,
  multiple = false,
  onSelect,
  onRemove,
  onSearch,
  isSearching = false,
}: NotificationPartnerSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const selectedIds = useMemo(
    () => new Set(selectedPartners.map((partner) => partner.id)),
    [selectedPartners]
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
    const available = partners.filter((partner) => !selectedIds.has(partner.id));
    if (!query.trim()) return available.slice(0, 8);
    return available;
  }, [partners, query, selectedIds]);

  const showSearch = multiple || selectedPartners.length === 0;

  return (
    <div className="notif_user_search" ref={wrapRef}>
      {selectedPartners.length > 0 && (
        <div className="notif_partner_selected_list">
          {selectedPartners.map((partner) => (
            <div key={partner.id} className="notif_user_selected">
              <div
                className="notif_user_selected_avatar"
                style={{ background: getAvatarBackground(partner.email) }}
              >
                {getInitialsFromDisplayName(partner.display_name)}
              </div>
              <div className="notif_user_selected_copy">
                <strong>{partner.display_name}</strong>
                <span>{partner.email}</span>
                <span className="notif_user_selected_id">{partner.business_name}</span>
              </div>
              <button
                type="button"
                className="notif_user_clear"
                onClick={() => onRemove(partner.id)}
                aria-label={`Remove ${partner.display_name}`}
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
              id="notif-partner-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="Search by business, name, email, or ID"
              autoComplete="off"
            />
          </div>

          {open && (
            <ul className="notif_user_suggestions" role="listbox">
              {isSearching && (
                <li className="notif_user_suggestions_empty">Searching…</li>
              )}
              {!isSearching && suggestions.length === 0 && (
                <li className="notif_user_suggestions_empty">No active partners found</li>
              )}
              {!isSearching &&
                suggestions.map((partner) => (
                  <li key={partner.id}>
                    <button
                      type="button"
                      className="notif_user_suggestion_item"
                      onClick={() => {
                        onSelect(partner);
                        setQuery('');
                        setOpen(multiple);
                      }}
                    >
                      <div
                        className="notif_user_suggestion_avatar"
                        style={{ background: getAvatarBackground(partner.email) }}
                      >
                        {getInitialsFromDisplayName(partner.display_name)}
                      </div>
                      <div className="notif_user_suggestion_copy">
                        <strong>{partner.display_name}</strong>
                        <span>{partner.email}</span>
                        <span className="notif_user_suggestion_id">{partner.business_name}</span>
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
