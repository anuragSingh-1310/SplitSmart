import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight, Plus, Search, Users } from 'lucide-react';
import { ApiError } from '../api/client';
import { groupApi } from '../api/groupApi';
import type { AppOutletContext } from '../components/app/AppLayout';
import { CreateGroupModal } from '../components/app/CreateGroupModal';
import type { BackendGroupCategory, GroupDto } from '../types/api';
import { GROUP_CATEGORY_LABELS } from '../utils/labels';

const CATEGORY_FILTERS: Array<'ALL' | BackendGroupCategory> = [
  'ALL',
  'TRIP',
  'WORK',
  'FOOD',
  'HOME',
  'OTHER',
];

export function GroupsPage() {
  const { refreshKey, triggerRefresh } = useOutletContext<AppOutletContext>();
  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | BackendGroupCategory>('ALL');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const loadGroups = useCallback(() => {
    setLoading(true);
    setError(null);
    groupApi
      .getMyGroups()
      .then((res) => setGroups(res))
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Unable to load groups.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups, refreshKey]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.filter((g) => {
      const matchesCat = selectedCategory === 'ALL' || g.category === selectedCategory;
      const matchesQuery =
        g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [groups, selectedCategory, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="font-mono-label text-[11px] uppercase text-black/45">
            Shared Contexts
          </p>
          <h1 className="text-3xl md:text-4xl font-light tracking-[-0.03em] mt-1">Groups</h1>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] text-[#F6F4EF] px-5 py-2.5 text-[13px] font-medium hover:bg-black/85 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Group
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13.5px] text-[#B83B2A]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] border transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'border-[#141312] bg-[#141312] text-[#F6F4EF] font-medium'
                  : 'border-black/12 bg-white text-black/65 hover:border-black/30'
              }`}
            >
              {cat === 'ALL' ? 'All' : GROUP_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-black/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search groups..."
            aria-label="Search groups"
            className="w-full rounded-full border border-black/15 bg-white pl-9 pr-4 py-1.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#141312]/15"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl border border-black/10 bg-white animate-pulse" />
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="p-12 rounded-2xl border border-black/10 bg-white text-center space-y-3">
          <p className="text-[16px] font-medium">No matching groups found</p>
          <p className="text-[13.5px] text-black/55">
            Create a group for your trip, work offsite, food outing, or shared home.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGroups.map((group) => (
            <Link
              key={group.id}
              to={`/app/groups/${group.id}`}
              className="p-6 rounded-2xl border border-black/10 bg-white hover:border-black/30 transition-all flex flex-col justify-between gap-6 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-[10.5px] uppercase px-2.5 py-1 rounded-full border border-black/12 text-black/65">
                    {GROUP_CATEGORY_LABELS[group.category]}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-black/30 group-hover:text-black transition-colors" />
                </div>

                <div>
                  <h2 className="text-lg font-medium tracking-[-0.01em]">{group.name}</h2>
                  <p className="text-[13px] text-black/55 mt-1 line-clamp-2">
                    {group.description || 'Shared expense group'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-black/10 flex items-center justify-between text-[12.5px] text-black/55">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Created by {group.createdByName}
                </span>
                <span className="font-mono-label text-[11px]">View ledger →</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateGroupModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          loadGroups();
          triggerRefresh();
        }}
      />
    </div>
  );
}
