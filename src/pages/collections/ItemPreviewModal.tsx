import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { WordCard } from '../../components/WordCard';
import { FactCard } from '../../components/FactCard';
import type { Word, Fact } from '../home/hooks';

export type PreviewItem = { type: 'word'; word: Word } | { type: 'fact'; fact: Fact };

function stamp(date: string | undefined): string | undefined {
    if (!date) return undefined;
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date);
    return Number.isNaN(d.getTime()) ? undefined : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Opens one saved word or fact as the same full card the home screen shows for today's word and fact. */
export function ItemPreviewModal({ item, onClose, onSavedChange }: { item: PreviewItem | null; onClose: () => void; onSavedChange?: () => void }) {
    useEffect(() => {
        if (!item) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [item, onClose]);

    return createPortal(
        <AnimatePresence>
        {item && (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center overflow-y-auto bg-ink-900/40 px-4 py-6 backdrop-blur-sm"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={item.type === 'word' ? 'Word details' : 'Fact details'}
                className="relative w-full max-w-lg"
                initial={{ scale: 0.6, rotate: -6, y: 60 }}
                animate={{ scale: 1, rotate: 0, y: 0 }}
                exit={{ scale: 0.7, rotate: 5, y: 40 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute -top-2 -right-2 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-900 shadow-card hover:bg-ink-900/5 cursor-pointer"
                >
                    <X size={18} />
                </button>
                {item.type === 'word' ? (
                    <WordCard
                        id={item.word.id}
                        word={item.word.word}
                        definition={item.word.definition}
                        exampleSentence={item.word.example_sentence}
                        audioUrl={item.word.pronunciation_audio_url}
                        variant="old"
                        label="Saved word"
                        stampDate={stamp(item.word.publish_date)}
                        onSavedChange={onSavedChange}
                    />
                ) : (
                    <FactCard
                        id={item.fact.id}
                        imageUrl={item.fact.image_url}
                        hookLine={item.fact.hook_line}
                        contextLine={item.fact.context_line}
                        bullets={[item.fact.bullet_1, item.fact.bullet_2, item.fact.bullet_3, item.fact.bullet_4]}
                        variant="old"
                        label="Saved fact"
                        stampDate={stamp(item.fact.publish_date)}
                        onSavedChange={onSavedChange}
                    />
                )}
            </motion.div>
        </motion.div>
        )}
        </AnimatePresence>,
        document.body
    );
}
