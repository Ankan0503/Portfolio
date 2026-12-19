import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, BookOpen, Compass, MessageSquare } from 'lucide-react';

const BOOKS = [
  {
    id: 'quiet-grid',
    title: 'The Quiet Grid',
    author: 'E. Holm',
    coverBg: 'linear-gradient(160deg, #2C211D 0%, #4A362E 100%)',
    ink: '#F7F1EB',
    accent: '#E87524',
    tag: 'Essays',
    note: 'A calm reflection on rhythm, print typography, and visual restraint.',
    progress: 68,
    tilt: -7,
  },
  {
    id: 'letters-clay',
    title: 'Letters in Clay',
    author: 'R. Sen',
    coverBg: 'linear-gradient(155deg, #D98E5F 0%, #B85920 100%)',
    ink: '#FFF8F2',
    accent: '#241B18',
    tag: 'Fiction',
    note: 'Warm epistolary storytelling set between coastal workshops.',
    progress: 42,
    tilt: 5,
  },
  {
    id: 'paper-shadow',
    title: 'Paper & Shadow',
    author: 'M. Lind',
    coverBg: 'linear-gradient(155deg, #6E4A7D 0%, #472C57 100%)',
    ink: '#F7F1EB',
    accent: '#F3C5A8',
    tag: 'Design',
    note: 'On tactile reading habits and how quiet margins invite focus.',
    progress: 81,
    tilt: -4,
  },
  {
    id: 'northbound',
    title: 'Northbound',
    author: 'T. Das',
    coverBg: 'linear-gradient(155deg, #EFE5DA 0%, #D9C4B4 100%)',
    ink: '#241B18',
    accent: '#E87524',
    tag: 'Memoir',
    note: 'Short travel essays written across late-autumn railway stops.',
    progress: 24,
    tilt: 6,
  },
];

export function PaperbackPreview({ floatingY = 0, interactive = true }) {
  const [selectedId, setSelectedId] = useState('quiet-grid');
  const activeBook = BOOKS.find((book) => book.id === selectedId) ?? BOOKS[0];

  return (
    <div
      className="mockup-stage mockup-stage--paperback"
      aria-label="PAPERBACK book discovery and reading community interface preview"
    >
      {/* Main Literary Editorial Browser */}
      <div className="mockup-browser mockup-browser--paperback" data-anim="paper-browser">
        <div className="mockup-chrome mockup-chrome--paper" data-anim="paper-chrome">
          <div className="mockup-dots mockup-dots--light" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="mockup-url mockup-url--paper">
            <BookOpen size={10} strokeWidth={2} aria-hidden="true" />
            <span>paperback / discover</span>
          </div>
          <div className="mockup-chrome__tag mockup-chrome__tag--paper">Shelf</div>
        </div>

        <div className="mockup-paper__body">
          <div className="mockup-paper__topbar" data-anim="paper-topbar">
            <span className="mockup-paper__wordmark">PAPERBACK</span>
            <div className="mockup-paper__tabs" aria-hidden="true">
              <span className="is-active">
                <Compass size={10} strokeWidth={2} />
                Discover
              </span>
              <span>Reading List</span>
              <span>Clubs</span>
            </div>
          </div>

          <div className="mockup-paper__shelf-label">
            <span>Selected Shelf</span>
            <span>Tap a spine to preview</span>
          </div>

          <div className="mockup-paper__grid" role="listbox" aria-label="Curated books">
            {BOOKS.map((book) => {
              const isSelected = book.id === selectedId;
              return (
                <button
                  key={book.id}
                  type="button"
                  role="option"
                  tabIndex={interactive ? 0 : -1}
                  aria-selected={isSelected}
                  data-anim="paper-book"
                  data-tilt={book.tilt}
                  className={`mockup-book ${isSelected ? 'is-selected' : ''}`}
                  style={{ background: book.coverBg, color: book.ink }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(book.id);
                  }}
                >
                  <span className="mockup-book__spine" aria-hidden="true" />
                  <span className="mockup-book__tag">{book.tag}</span>
                  <span className="mockup-book__title">{book.title}</span>
                  <span className="mockup-book__author">{book.author}</span>
                  {isSelected && (
                    <span
                      data-anim="paper-ribbon"
                      className="mockup-book__ribbon"
                      style={{ backgroundColor: book.accent }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Layered Reading List & Book Detail Card */}
      <motion.div
        className="mockup-float mockup-float--paperback"
        data-anim="paper-float"
        style={floatingY ? { y: floatingY } : undefined}
        aria-hidden="true"
      >
        <div className="mockup-float__head mockup-float__head--paper">
          <Bookmark size={11} strokeWidth={2.2} />
          <span>Reading List</span>
        </div>
        <div className="mockup-paper-card__title">{activeBook.title}</div>
        <div className="mockup-paper-card__author">{activeBook.author}</div>
        <div className="mockup-paper-card__progress">
          <span style={{ width: `${activeBook.progress}%` }} />
        </div>
        <div className="mockup-paper-card__quote">
          <MessageSquare size={10} strokeWidth={2} />
          <span>&ldquo;{activeBook.note}&rdquo;</span>
        </div>
      </motion.div>
    </div>
  );
}

export default PaperbackPreview;
