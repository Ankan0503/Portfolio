import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Shield, Users, BarChart3, Settings2 } from 'lucide-react';

const MEMBERS = [
  { initials: 'AG', name: 'Ankan Giri', role: 'Admin', tone: '#241B18', read: true, write: true, manage: true },
  { initials: 'SR', name: 'S. Roy', role: 'Lead', tone: '#E87524', read: true, write: true, manage: true },
  { initials: 'MK', name: 'M. Kapoor', role: 'Member', tone: '#70418C', read: true, write: true, manage: false },
  { initials: 'NP', name: 'N. Patel', role: 'Viewer', tone: '#8C817A', read: true, write: false, manage: false },
];

const ROLE_FILTERS = ['All', 'Admin', 'Lead', 'Member', 'Viewer'];

const STRUCTURE_BARS = [
  { label: 'Admin', height: 42, color: '#241B18' },
  { label: 'Lead', height: 64, color: '#E87524' },
  { label: 'Member', height: 92, color: '#70418C' },
  { label: 'Viewer', height: 54, color: '#D9B9B0' },
];

export function OrgPlatformPreview({ floatingY = 0, interactive = true }) {
  const [roleFilter, setRoleFilter] = useState('All');

  const filtered =
    roleFilter === 'All'
      ? MEMBERS
      : MEMBERS.filter((member) => member.role === roleFilter);

  return (
    <div
      className="mockup-stage mockup-stage--org"
      aria-label="Organizational Platform interface preview"
    >
      {/* Main Light Editorial Organizational Dashboard */}
      <div className="mockup-browser mockup-browser--org" data-anim="org-browser">
        <div className="mockup-chrome mockup-chrome--light" data-anim="org-chrome">
          <div className="mockup-dots mockup-dots--light" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="mockup-url mockup-url--light">
            <Shield size={10} strokeWidth={2} aria-hidden="true" />
            <span>workspace / access-control</span>
          </div>
          <div className="mockup-chrome__tag mockup-chrome__tag--light">RBAC</div>
        </div>

        <div className="mockup-org__body">
          {/* App Mini Icon Rail */}
          <div className="mockup-org__rail" data-anim="org-rail" aria-hidden="true">
            <span className="mockup-org__rail-dot" />
            <Users size={13} strokeWidth={1.85} className="is-active" />
            <Shield size={13} strokeWidth={1.85} />
            <BarChart3 size={13} strokeWidth={1.85} />
            <Settings2 size={13} strokeWidth={1.85} />
          </div>

          {/* Directory & Permissions Table */}
          <div className="mockup-org__content">
            <div className="mockup-org__top" data-anim="org-header">
              <div>
                <p className="mockup-org__eyebrow">Organization</p>
                <p className="mockup-org__title">Team &amp; Permissions</p>
              </div>
              <div className="mockup-org__filters" role="tablist" aria-label="Filter team roles">
                {ROLE_FILTERS.map((role) => (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    tabIndex={interactive ? 0 : -1}
                    aria-selected={roleFilter === role}
                    className={`mockup-org__filter-btn ${roleFilter === role ? 'is-active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setRoleFilter(role);
                    }}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="mockup-org__table">
              <div className="mockup-org__thead">
                <span>Member</span>
                <span>Role</span>
                <span>Read</span>
                <span>Write</span>
                <span>Manage</span>
              </div>

              {filtered.map((member) => (
                <div key={member.initials} className="mockup-org__tr" data-anim="org-row">
                  <div className="mockup-org__member">
                    <span
                      className="mockup-org__avatar"
                      style={{ backgroundColor: member.tone }}
                      aria-hidden="true"
                    >
                      {member.initials}
                    </span>
                    <span>{member.name}</span>
                  </div>
                  <span className="mockup-org__role" data-anim="org-role">
                    {member.role}
                  </span>
                  <span
                    className={`mockup-org__check ${member.read ? 'is-on' : ''}`}
                    data-anim="org-check"
                  >
                    {member.read ? <Check size={11} strokeWidth={2.5} aria-hidden="true" /> : '—'}
                  </span>
                  <span
                    className={`mockup-org__check ${member.write ? 'is-on' : ''}`}
                    data-anim="org-check"
                  >
                    {member.write ? <Check size={11} strokeWidth={2.5} aria-hidden="true" /> : '—'}
                  </span>
                  <span
                    className={`mockup-org__check ${member.manage ? 'is-on' : ''}`}
                    data-anim="org-check"
                  >
                    {member.manage ? <Check size={11} strokeWidth={2.5} aria-hidden="true" /> : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Analytics / Role Distribution Card */}
      <motion.div
        className="mockup-float mockup-float--org"
        data-anim="org-float"
        style={floatingY ? { y: floatingY } : undefined}
        aria-hidden="true"
      >
        <div className="mockup-float__head mockup-float__head--light">
          <BarChart3 size={11} strokeWidth={2.2} />
          <span>Role Distribution</span>
        </div>
        <div className="mockup-org__bars">
          {STRUCTURE_BARS.map((bar) => (
            <div key={bar.label} className="mockup-org__bar-col">
              <div className="mockup-org__bar-track">
                <span
                  data-anim="org-bar"
                  className="mockup-org__bar-fill"
                  style={{ height: `${bar.height}%`, backgroundColor: bar.color }}
                />
              </div>
              <span className="mockup-org__bar-label">{bar.label}</span>
            </div>
          ))}
        </div>
        <div className="mockup-org__hierarchy">
          <span>Spring Boot</span>
          <span aria-hidden="true">·</span>
          <span>MySQL</span>
          <span aria-hidden="true">·</span>
          <span>Auth</span>
        </div>
      </motion.div>
    </div>
  );
}

export default OrgPlatformPreview;
