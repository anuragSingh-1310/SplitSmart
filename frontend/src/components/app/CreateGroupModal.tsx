import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ApiError } from '../../api/client';
import { groupApi } from '../../api/groupApi';
import type { BackendGroupCategory, GroupDto } from '../../types/api';
import { GROUP_CATEGORY_LABELS } from '../../utils/labels';

interface CreateGroupModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (group: GroupDto) => void;
}

const GROUP_CATEGORIES: BackendGroupCategory[] = ['TRIP', 'WORK', 'FOOD', 'HOME', 'OTHER'];

export function CreateGroupModal({ open, onClose, onCreated }: CreateGroupModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BackendGroupCategory>('TRIP');
  const [memberEmails, setMemberEmails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter a group name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await groupApi.createGroup({
        name: name.trim(),
        description: description.trim() || undefined,
        category,
      });

      const emails = memberEmails
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      for (const email of emails) {
        await groupApi.addMember(created.id, { email, role: 'MEMBER' });
      }

      setName('');
      setDescription('');
      setMemberEmails('');
      onCreated?.(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to create group right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-title"
    >
      <div className="w-full max-w-lg bg-[#FAF9F6] text-[#141312] border border-black/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/10">
          <div>
            <p className="font-mono-label text-[10.5px] uppercase text-black/45">New Group</p>
            <h2 id="create-group-title" className="text-xl font-medium tracking-[-0.02em]">
              Create Shared Group
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-black/12 grid place-items-center hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-[#E05A47]/40 bg-[#E05A47]/10 text-[13px] text-[#B83B2A]"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="grp-name" className="block text-[12.5px] font-medium">
              Group name
            </label>
            <input
              id="grp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coorg Coffee Retreat"
              className="w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-[13.5px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="grp-cat" className="block text-[12.5px] font-medium">
              Category
            </label>
            <select
              id="grp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as BackendGroupCategory)}
              className="w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-[13.5px]"
            >
              {GROUP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {GROUP_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="grp-desc" className="block text-[12.5px] font-medium">
              Description
            </label>
            <textarea
              id="grp-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief purpose or trip dates"
              className="w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-[13.5px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="grp-members" className="block text-[12.5px] font-medium">
              Add registered members by email (optional, comma-separated)
            </label>
            <input
              id="grp-members"
              type="text"
              value={memberEmails}
              onChange={(e) => setMemberEmails(e.target.value)}
              placeholder="elena@splitsmart.in, marcus@splitsmart.in"
              className="w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-[13.5px]"
            />
            <p className="text-[11.5px] text-black/50">
              You are automatically added as group Owner. Additional members can also be added later.
            </p>
          </div>

          <div className="pt-3 border-t border-black/10 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-black/15 text-[13px] hover:bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-[#141312] text-[#F6F4EF] text-[13px] font-medium hover:bg-black/85 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Creating…' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
