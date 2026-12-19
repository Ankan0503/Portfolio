import { ArrowUpRight, Shield, Lock, Check, BookOpen, KeyRound, Users } from 'lucide-react';

function VaultMiniScreen() {
  const items = [
    { name: 'Production Database', user: 'admin@vault.local', val: '••••••••••••••', active: false },
    { name: 'JWT Signing Key', user: 'auth-service', val: 'a9f3c1…7c2e9b', active: true },
    { name: 'Deployment Token', user: 'ci-runner', val: '••••••••••••••', active: false },
    { name: 'API Master Secret', user: 'gateway-prod', val: '••••••••••••••', active: false },
  ];

  return (
    <div className="froll-mini froll-mini--vault" aria-hidden="true">
      <div className="froll-mini__bar">
        <span className="froll-mini__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="froll-mini__url">vault.local/credentials</span>
        <span className="froll-mini__badge">
          <Lock size={10} strokeWidth={2.2} />
          AES-256-GCM
        </span>
      </div>
      <div className="froll-mini__vault-layout">
        <div className="froll-mini__vault-side">
          <div className="froll-mini__vault-head">
            <Shield size={14} strokeWidth={2} className="froll-mini__orange" />
            <span>Secure Vault</span>
          </div>
          <span className="froll-mini__vnav is-active">All Items</span>
          <span className="froll-mini__vnav">API Keys</span>
          <span className="froll-mini__vnav">Databases</span>
          <span className="froll-mini__vnav">Tokens</span>
        </div>
        <div className="froll-mini__vault-body">
          <div className="froll-mini__vault-rows">
            {items.map((item) => (
              <div
                key={item.name}
                className={`froll-mini__vrow ${item.active ? 'is-accent' : ''}`}
              >
                <span className="froll-mini__vicon">
                  <KeyRound size={11} strokeWidth={2} />
                </span>
                <span className="froll-mini__vmeta">
                  <span className="froll-mini__vname">{item.name}</span>
                  <span className="froll-mini__vuser">{item.user}</span>
                </span>
                <code>{item.val}</code>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrgMiniScreen() {
  const rows = [
    { init: 'AR', name: 'A. Roy', role: 'Admin', bg: '#E87524', perms: [true, true, true] },
    { init: 'SM', name: 'S. Mitra', role: 'Team Lead', bg: '#70418C', perms: [true, true, false] },
    { init: 'DK', name: 'D. Kapoor', role: 'Member', bg: '#241B18', perms: [true, false, false] },
    { init: 'PN', name: 'P. Nair', role: 'Member', bg: '#8E6256', perms: [true, false, false] },
  ];

  return (
    <div className="froll-mini froll-mini--org" aria-hidden="true">
      <div className="froll-mini__bar is-light">
        <span className="froll-mini__dots is-light">
          <i />
          <i />
          <i />
        </span>
        <span className="froll-mini__url is-light">org.platform/access</span>
        <span className="froll-mini__badge is-violet">
          <Users size={10} strokeWidth={2.2} />
          RBAC
        </span>
      </div>
      <div className="froll-mini__org-body">
        <div className="froll-mini__ohead">
          <span>Member</span>
          <span>Role</span>
          <span>R</span>
          <span>W</span>
          <span>A</span>
        </div>
        {rows.map((r) => (
          <div key={r.init} className="froll-mini__orow">
            <span className="froll-mini__omember">
              <span className="froll-mini__avatar" style={{ backgroundColor: r.bg }}>
                {r.init}
              </span>
              <span className="froll-mini__oname">{r.name}</span>
            </span>
            <span className="froll-mini__orole">{r.role}</span>
            {r.perms.map((on, i) => (
              <span key={i} className={`froll-mini__chk ${on ? 'is-on' : ''}`}>
                {on ? <Check size={11} strokeWidth={3} /> : '–'}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PaperbackMiniScreen() {
  const books = [
    { bg: '#241B18', fg: '#F7F1EB', title: 'Invisible Cities', author: 'I. Calvino', ribbon: '#E87524' },
    { bg: '#E6D6C4', fg: '#241B18', title: 'The Alchemist', author: 'P. Coelho', ribbon: '#70418C' },
    { bg: '#C76128', fg: '#FFF6EE', title: 'Kafka on the Shore', author: 'H. Murakami', ribbon: '#241B18' },
    { bg: '#4E315E', fg: '#F7F1EB', title: 'Clean Code', author: 'R. Martin', ribbon: '#F3C5A8' },
  ];

  return (
    <div className="froll-mini froll-mini--paper" aria-hidden="true">
      <div className="froll-mini__bar is-paper">
        <span className="froll-mini__wordmark">PAPERBACK</span>
        <span className="froll-mini__badge is-paper">
          <BookOpen size={10} strokeWidth={2.1} />
          DISCOVERY SHELF
        </span>
      </div>
      <div className="froll-mini__shelf">
        {books.map((book) => (
          <div
            key={book.title}
            className="froll-mini__book"
            style={{ backgroundColor: book.bg, color: book.fg }}
          >
            <span className="froll-mini__spine" />
            <span className="froll-mini__ribbon" style={{ backgroundColor: book.ribbon }} />
            <span className="froll-mini__btitle">{book.title}</span>
            <span className="froll-mini__bauthor">{book.author}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniProjectScreen({ type }) {
  switch (type) {
    case 'secure-vault':
      return <VaultMiniScreen />;
    case 'org-platform':
      return <OrgMiniScreen />;
    case 'paperback':
      return <PaperbackMiniScreen />;
    default:
      return null;
  }
}

export function FilmRollFrameCard({
  project,
  index,
  isSelectable,
  isActive,
  onSelect,
  width,
  height,
}) {
  return (
    <button
      type="button"
      className={`froll-card froll-card--${project.previewType} ${isSelectable ? 'is-selectable' : 'is-masked'} ${isActive ? 'is-active' : ''}`}
      style={{ width: `${width}px`, height: `${height}px` }}
      onClick={(e) => {
        e.stopPropagation();
        if (isSelectable) {
          onSelect(project, index);
        }
      }}
      tabIndex={isSelectable ? 0 : -1}
      aria-label={
        isSelectable
          ? `Open ${project.title} project showcase`
          : `${project.title} is still wound on the roll`
      }
    >
      <div className="froll-card__top">
        <span className="froll-card__num">
          <i
            className="froll-card__dot"
            style={{
              backgroundColor:
                project.previewType === 'secure-vault'
                  ? '#FFB703'
                  : project.previewType === 'org-platform'
                    ? '#9D7CE8'
                    : '#FF6B8B',
            }}
            aria-hidden="true"
          />
          FRAME {project.number}A
        </span>
        <span className="froll-card__stock">{project.exposureTag}</span>
      </div>

      <div className="froll-card__screen">
        <MiniProjectScreen type={project.previewType} />
      </div>

      <div className="froll-card__foot">
        <div className="froll-card__meta">
          <span className="froll-card__title">{project.title}</span>
          <span className="froll-card__stack">{project.technologies.join(' · ')}</span>
        </div>
        <span className="froll-card__open">
          <span>Open</span>
          <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

export default FilmRollFrameCard;
