import { useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, Lock, ShieldCheck, Eye, EyeOff, FolderLock } from 'lucide-react';

const VAULT_FOLDERS = [
  { id: 'all', label: 'All Vaults' },
  { id: 'work', label: 'Development' },
  { id: 'cloud', label: 'Cloud Keys' },
  { id: 'notes', label: 'Secure Notes' },
];

const VAULT_ITEMS = [
  {
    id: 'git',
    folder: 'work',
    name: 'Git Repository Key',
    account: 'ankan.dev',
    masked: '••••••••••••••••',
    sample: 'ssh-ed25519 ••k9X',
    icon: KeyRound,
  },
  {
    id: 'db',
    folder: 'cloud',
    name: 'Primary Database',
    account: 'vault_admin',
    masked: '••••••••••••••••',
    sample: 'pg_sec ••r8M2',
    icon: ShieldCheck,
  },
  {
    id: 'deploy',
    folder: 'cloud',
    name: 'Deploy Token',
    account: 'release_svc',
    masked: '••••••••••••••••',
    sample: 'tok_live ••p4L',
    icon: Lock,
  },
  {
    id: 'smtp',
    folder: 'notes',
    name: 'Mail Relay Secret',
    account: 'mail_sender',
    masked: '••••••••••••••••',
    sample: 'smtp_key ••q7V',
    icon: FolderLock,
  },
];

export function SecureVaultPreview({ floatingY = 0, interactive = true }) {
  const [activeFolder, setActiveFolder] = useState('all');
  const [revealedId, setRevealedId] = useState('git');

  const visibleItems =
    activeFolder === 'all'
      ? VAULT_ITEMS
      : VAULT_ITEMS.filter((item) => item.folder === activeFolder);

  return (
    <div className="mockup-stage mockup-stage--vault" aria-label="Secure Vault interface preview">
      {/* Subtle geometric encryption orbit lines behind the dark vault frame */}
      <svg
        className="mockup-vault__ornament"
        data-anim="vault-orbit"
        viewBox="0 0 420 420"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="210" cy="210" r="184" stroke="rgba(36, 27, 24, 0.09)" strokeDasharray="4 7" />
        <circle cx="210" cy="210" r="140" stroke="rgba(232, 117, 36, 0.19)" />
        <circle cx="210" cy="210" r="96" stroke="rgba(36, 27, 24, 0.08)" strokeDasharray="2 6" />
      </svg>

      {/* Main Dark Security Dashboard Browser */}
      <div className="mockup-browser mockup-browser--vault" data-anim="vault-browser">
        <div className="mockup-chrome mockup-chrome--dark" data-anim="vault-chrome">
          <div className="mockup-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="mockup-url mockup-url--dark">
            <Lock size={10} strokeWidth={2} aria-hidden="true" />
            <span>vault / credentials</span>
          </div>
          <div className="mockup-chrome__tag" data-anim="vault-indicator">
            AES-GCM
          </div>
        </div>

        <div className="mockup-vault__body">
          {/* Sidebar slides in independently */}
          <div className="mockup-vault__sidebar" data-anim="vault-sidebar">
            <div className="mockup-vault__brand">
              <span className="mockup-vault__shield" data-anim="vault-indicator">
                <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
              </span>
              <span>Secure Vault</span>
            </div>
            <div className="mockup-vault__nav" role="tablist" aria-label="Vault folders">
              {VAULT_FOLDERS.map((folder) => {
                const isActive = activeFolder === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    role="tab"
                    tabIndex={interactive ? 0 : -1}
                    aria-selected={isActive}
                    className={`mockup-vault__nav-btn ${isActive ? 'is-active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveFolder(folder.id);
                    }}
                  >
                    {folder.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Credential Panel */}
          <div className="mockup-vault__main">
            <div className="mockup-vault__header">
              <span>Stored Entries</span>
              <span className="mockup-vault__header-sub" data-anim="vault-indicator">
                Encrypted at rest
              </span>
            </div>

            <div className="mockup-vault__list">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isRevealed = revealedId === item.id;
                return (
                  <div
                    key={item.id}
                    data-anim="vault-row"
                    className={`mockup-vault__row ${isRevealed ? 'is-selected' : ''}`}
                  >
                    <div className="mockup-vault__row-icon" data-anim="vault-indicator">
                      <Icon size={13} strokeWidth={1.85} aria-hidden="true" />
                    </div>
                    <div className="mockup-vault__row-meta">
                      <span className="mockup-vault__row-name">{item.name}</span>
                      <span className="mockup-vault__row-user">{item.account}</span>
                    </div>
                    <div className="mockup-vault__row-secret">
                      <span>{isRevealed ? item.sample : item.masked}</span>
                    </div>
                    <button
                      type="button"
                      tabIndex={interactive ? 0 : -1}
                      className="mockup-vault__eye-btn"
                      aria-label={isRevealed ? `Mask ${item.name}` : `Preview masked ${item.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRevealedId(isRevealed ? null : item.id);
                      }}
                    >
                      {isRevealed ? (
                        <EyeOff size={12} strokeWidth={1.9} aria-hidden="true" />
                      ) : (
                        <Eye size={12} strokeWidth={1.9} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Layered Encryption Panel (Z-depth plane) */}
      <motion.div
        className="mockup-float mockup-float--vault"
        data-anim="vault-float"
        style={floatingY ? { y: floatingY } : undefined}
        aria-hidden="true"
      >
        <div className="mockup-float__head">
          <Lock size={11} strokeWidth={2.2} />
          <span>Cipher Envelope</span>
        </div>
        <div className="mockup-cipher-grid">
          <div className="mockup-cipher-cell">
            <span>Algorithm</span>
            <strong>AES-256-GCM</strong>
          </div>
          <div className="mockup-cipher-cell">
            <span>Nonce / IV</span>
            <code>9f3a ·· c12e</code>
          </div>
          <div className="mockup-cipher-cell">
            <span>Auth Tag</span>
            <code>4b81 ·· d07f</code>
          </div>
          <div className="mockup-cipher-cell">
            <span>Key Store</span>
            <strong>Prisma ORM</strong>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default SecureVaultPreview;
