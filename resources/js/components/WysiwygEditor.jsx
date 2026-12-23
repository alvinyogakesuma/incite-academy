import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Popover, Toolbar } from 'radix-ui';
import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    Strikethrough,
    List,
    ListOrdered,
    Quote,
    Code,
    Undo2,
    Redo2,
    ChevronDown,
    X,
} from 'lucide-react';
import {
    LabeledUnderline,
    QUICK_PICK_LETTERS,
    canApplyLabeledUnderline,
    normalizeUnderlinedLetter,
} from './labeledUnderline';

const toolbarButtonClass =
    'hover:text-primary-700 data-[state=on]:text-primary-700 cursor-pointer rounded-lg p-1.5 text-neutral-600 transition-colors hover:bg-neutral-950/5 data-[state=on]:bg-neutral-950/5';

/**
 * Rich text editor — TipTap core with a Radix Toolbar. Controlled
 * contract: `value` syncs in from the form, `onChange` emits
 * `(html, wordCount)` on every edit. `onBlur` fires when the editor
 * surface (or a toolbar button) loses focus, letting wrapper
 * components commit inline-style saves. `variant` sizes the editor
 * ('full' for article bodies, 'compact' for question text).
 * Content typography lives in app.css under the `.tiptap` scope.
 */
export default function WysiwygEditor({
    value = '',
    onChange,
    onBlur,
    placeholder = 'Start typing the lesson content...',
    variant = 'full',
    className = '',
}) {
    const editor = useEditor({
        immediatelyRender: false,
        shouldRerenderOnTransaction: true,
        editorProps: {
            handleDOMEvents: {
                blur: () => {
                    onBlur?.();
                    return false;
                },
            },
            // The editable carries the surface padding so every
            // click lands inside the editor — the frame stays a
            // plain scroll container with no dead zone around the
            // content.
            attributes: {
                class: variant === 'compact' ? 'p-3' : 'p-5',
            },
        },
        extensions: [
            StarterKit.configure({ link: false }),
            LabeledUnderline,
            Placeholder.configure({
                placeholder,
                emptyEditorClass:
                    'before:text-neutral-500/50 before:content-[attr(data-placeholder)] before:float-left before:h-0 before:pointer-events-none',
            }),
        ],
        content: value || '',
        onUpdate: ({ editor: current }) => {
            const html = current.getHTML();
            const words = current
                .getText()
                .trim()
                .split(/\s+/)
                .filter((word) => word.length > 0).length;
            onChange?.(html, words);
        },
    });

    // Sync external value changes into the editor without emitting updates.
    useEffect(() => {
        if (editor && value !== undefined && editor.getHTML() !== value) {
            editor.commands.setContent(value || '', {
                emitUpdate: false,
            });
        }
    }, [editor, value]);

    const [letterMenuOpen, setLetterMenuOpen] = useState(false);
    const [customLetter, setCustomLetter] = useState('');

    // ── Toolbar helpers ──────────────────────────────────────────
    const run = (fn) => () => {
        if (editor) fn(editor.chain().focus());
    };

    const isLabeledUnderlineActive =
        editor?.isActive('labeledUnderline') ?? false;
    const activeUnderlinedLetter = isLabeledUnderlineActive
        ? (editor?.getAttributes('labeledUnderline')?.letter ?? null)
        : null;
    const canApplyLetter = canApplyLabeledUnderline(editor);
    const normalizedCustomLetter = normalizeUnderlinedLetter(customLetter);

    const handleLetterMenuOpenChange = (open) => {
        setLetterMenuOpen(open);
        if (open) {
            setCustomLetter(
                activeUnderlinedLetter &&
                    !QUICK_PICK_LETTERS.includes(activeUnderlinedLetter)
                    ? activeUnderlinedLetter
                    : '',
            );
        }
    };

    const handleQuickPickLetter = (letter) => {
        if (!editor || !canApplyLetter) return;

        if (activeUnderlinedLetter === letter) {
            editor.chain().focus().unsetLabeledUnderline().run();
        } else {
            editor.chain().focus().setLabeledUnderline(letter).run();
        }
        setLetterMenuOpen(false);
    };

    const handleApplyCustomLetter = () => {
        if (!editor || !canApplyLetter || !normalizedCustomLetter) return;

        editor
            .chain()
            .focus()
            .setLabeledUnderline(normalizedCustomLetter)
            .run();
        setCustomLetter('');
        setLetterMenuOpen(false);
    };

    const handleRemoveLabeledUnderline = () => {
        if (!editor) return;

        editor.chain().focus().unsetLabeledUnderline().run();
        setLetterMenuOpen(false);
    };

    return (
        <div className={`w-full ${className}`}>
            <div className="focus-within:border-primary-700 focus-within:ring-primary-700/10 flex flex-col overflow-hidden rounded-2xl border border-neutral-950/10 shadow-sm transition-all focus-within:ring-4">
                {/* TOOLBAR (Radix) */}
                <Toolbar.Root
                    className="flex shrink-0 flex-wrap items-center gap-1 border-b border-neutral-950/10 bg-neutral-50 p-2 select-none"
                    aria-label="Formatting toolbar"
                >
                    {/* Block style selector — native select so TipTap can
                        keep the text selection (preventDefault on mousedown). */}
                    <div className="relative mr-1">
                        <select
                            aria-label="Text style"
                            onChange={(e) => {
                                const style = e.target.value;
                                if (!editor) return;
                                if (style === 'p') {
                                    editor.chain().focus().setParagraph().run();
                                } else {
                                    editor
                                        .chain()
                                        .focus()
                                        .toggleHeading({
                                            level: parseInt(
                                                style.charAt(1),
                                                10,
                                            ),
                                        })
                                        .run();
                                }
                            }}
                            value={
                                editor?.isActive('heading', { level: 1 })
                                    ? 'h1'
                                    : editor?.isActive('heading', { level: 2 })
                                      ? 'h2'
                                      : editor?.isActive('heading', {
                                              level: 3,
                                          })
                                        ? 'h3'
                                        : 'p'
                            }
                            className="font-inter text-body-sm cursor-pointer rounded-lg border border-neutral-950/5 bg-white py-1.5 pr-7 pl-2.5 font-semibold text-neutral-800 outline-none hover:border-neutral-950/15"
                        >
                            <option value="p">Normal Text</option>
                            <option value="h1">Heading 1</option>
                            <option value="h2">Heading 2</option>
                            <option value="h3">Heading 3</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-neutral-500" />
                    </div>

                    <Toolbar.Separator className="mx-1 h-4 w-px bg-neutral-950/10" />

                    {/* Font formatters */}
                    <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="Text formatting"
                    >
                        <Toolbar.Button
                            onClick={run((chain) => chain.toggleBold().run())}
                            data-state={editor?.isActive('bold') ? 'on' : 'off'}
                            aria-pressed={editor?.isActive('bold') ?? false}
                            aria-label="Bold (Ctrl+B)"
                            title="Bold (Ctrl+B)"
                            className={toolbarButtonClass}
                        >
                            <Bold className="size-3.5" />
                        </Toolbar.Button>
                        <Toolbar.Button
                            onClick={run((chain) => chain.toggleItalic().run())}
                            data-state={
                                editor?.isActive('italic') ? 'on' : 'off'
                            }
                            aria-pressed={editor?.isActive('italic') ?? false}
                            aria-label="Italic (Ctrl+I)"
                            title="Italic (Ctrl+I)"
                            className={toolbarButtonClass}
                        >
                            <Italic className="size-3.5" />
                        </Toolbar.Button>
                        <Toolbar.Button
                            onClick={run((chain) =>
                                chain.toggleUnderline().run(),
                            )}
                            data-state={
                                editor?.isActive('underline') ? 'on' : 'off'
                            }
                            aria-pressed={
                                editor?.isActive('underline') ?? false
                            }
                            aria-label="Underline (Ctrl+U)"
                            title="Underline (Ctrl+U)"
                            className={toolbarButtonClass}
                        >
                            <UnderlineIcon className="size-3.5" />
                        </Toolbar.Button>
                        <Popover.Root
                            open={letterMenuOpen}
                            onOpenChange={handleLetterMenuOpenChange}
                        >
                            <Popover.Trigger asChild>
                                <Toolbar.Button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    data-state={
                                        isLabeledUnderlineActive ? 'on' : 'off'
                                    }
                                    aria-pressed={isLabeledUnderlineActive}
                                    aria-label={
                                        activeUnderlinedLetter
                                            ? `Underline with letter (${activeUnderlinedLetter})`
                                            : 'Underline with letter'
                                    }
                                    title={
                                        activeUnderlinedLetter
                                            ? `Underline with letter (${activeUnderlinedLetter})`
                                            : 'Underline with letter'
                                    }
                                    className={`${toolbarButtonClass} inline-flex items-center gap-0.5`}
                                >
                                    <UnderlineIcon className="size-3.5" />
                                    <span className="font-inter text-[10px] leading-none font-bold">
                                        {activeUnderlinedLetter ?? 'A'}
                                    </span>
                                </Toolbar.Button>
                            </Popover.Trigger>
                            <Popover.Portal>
                                <Popover.Content
                                    side="bottom"
                                    align="start"
                                    sideOffset={6}
                                    onOpenAutoFocus={(e) => e.preventDefault()}
                                    onCloseAutoFocus={(e) => e.preventDefault()}
                                    className="font-inter z-50 w-56 rounded-xl border border-neutral-950/10 bg-white p-3 shadow-lg outline-none"
                                >
                                    <div className="flex flex-col gap-2.5">
                                        <p className="text-body-sm font-semibold text-neutral-800">
                                            Underline with letter
                                        </p>

                                        {!canApplyLetter && (
                                            <p className="text-caption text-neutral-500">
                                                Select text first to underline
                                                with a letter.
                                            </p>
                                        )}

                                        <div
                                            className="grid grid-cols-4 gap-1.5"
                                            role="group"
                                            aria-label="Quick-pick letters"
                                        >
                                            {QUICK_PICK_LETTERS.map(
                                                (letter) => {
                                                    const isSelected =
                                                        activeUnderlinedLetter ===
                                                        letter;

                                                    return (
                                                        <button
                                                            key={letter}
                                                            type="button"
                                                            disabled={
                                                                !canApplyLetter
                                                            }
                                                            onMouseDown={(e) =>
                                                                e.preventDefault()
                                                            }
                                                            onClick={() =>
                                                                handleQuickPickLetter(
                                                                    letter,
                                                                )
                                                            }
                                                            aria-pressed={
                                                                isSelected
                                                            }
                                                            className={`text-body-sm cursor-pointer rounded-lg border py-1 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                                                isSelected
                                                                    ? 'border-primary-700 bg-primary-700 text-white'
                                                                    : 'hover:border-primary-700/40 hover:text-primary-700 border-neutral-950/10 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                                                            }`}
                                                        >
                                                            {letter}
                                                        </button>
                                                    );
                                                },
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <input
                                                type="text"
                                                maxLength={1}
                                                value={customLetter}
                                                disabled={!canApplyLetter}
                                                onChange={(e) =>
                                                    setCustomLetter(
                                                        e.target.value
                                                            .replace(
                                                                /[^a-zA-Z]/g,
                                                                '',
                                                            )
                                                            .toUpperCase()
                                                            .slice(0, 1),
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleApplyCustomLetter();
                                                    }
                                                }}
                                                placeholder="A–Z"
                                                aria-label="Custom letter"
                                                className="text-body-sm focus:border-primary-700 focus:ring-primary-700/20 w-full rounded-lg border border-neutral-950/15 bg-white px-2.5 py-1 text-center font-semibold text-neutral-800 uppercase outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:opacity-50"
                                            />
                                            <button
                                                type="button"
                                                disabled={
                                                    !canApplyLetter ||
                                                    !normalizedCustomLetter
                                                }
                                                onMouseDown={(e) =>
                                                    e.preventDefault()
                                                }
                                                onClick={
                                                    handleApplyCustomLetter
                                                }
                                                className="bg-primary-700 hover:bg-primary-800 text-body-sm shrink-0 cursor-pointer rounded-lg px-2.5 py-1 font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                Apply
                                            </button>
                                        </div>

                                        {isLabeledUnderlineActive && (
                                            <button
                                                type="button"
                                                onMouseDown={(e) =>
                                                    e.preventDefault()
                                                }
                                                onClick={
                                                    handleRemoveLabeledUnderline
                                                }
                                                className="text-body-sm text-error-600 hover:bg-error-50 flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-neutral-950/10 py-1 font-medium transition-colors"
                                            >
                                                <X className="size-3.5" />
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                </Popover.Content>
                            </Popover.Portal>
                        </Popover.Root>
                        <Toolbar.Button
                            onClick={run((chain) => chain.toggleStrike().run())}
                            data-state={
                                editor?.isActive('strike') ? 'on' : 'off'
                            }
                            aria-pressed={editor?.isActive('strike') ?? false}
                            aria-label="Strikethrough"
                            title="Strikethrough"
                            className={toolbarButtonClass}
                        >
                            <Strikethrough className="size-3.5" />
                        </Toolbar.Button>
                    </div>

                    <Toolbar.Separator className="mx-1 h-4 w-px bg-neutral-950/10" />

                    {/* Lists */}
                    <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="Lists"
                    >
                        <Toolbar.Button
                            onClick={run((chain) =>
                                chain.toggleBulletList().run(),
                            )}
                            data-state={
                                editor?.isActive('bulletList') ? 'on' : 'off'
                            }
                            aria-pressed={
                                editor?.isActive('bulletList') ?? false
                            }
                            aria-label="Bullet List"
                            title="Bullet List"
                            className={toolbarButtonClass}
                        >
                            <List className="size-3.5" />
                        </Toolbar.Button>
                        <Toolbar.Button
                            onClick={run((chain) =>
                                chain.toggleOrderedList().run(),
                            )}
                            data-state={
                                editor?.isActive('orderedList') ? 'on' : 'off'
                            }
                            aria-pressed={
                                editor?.isActive('orderedList') ?? false
                            }
                            aria-label="Numbered List"
                            title="Numbered List"
                            className={toolbarButtonClass}
                        >
                            <ListOrdered className="size-3.5" />
                        </Toolbar.Button>
                    </div>

                    <Toolbar.Separator className="mx-1 h-4 w-px bg-neutral-950/10" />

                    {/* Blockquote & code */}
                    <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="Block elements"
                    >
                        <Toolbar.Button
                            onClick={run((chain) =>
                                chain.toggleBlockquote().run(),
                            )}
                            data-state={
                                editor?.isActive('blockquote') ? 'on' : 'off'
                            }
                            aria-pressed={
                                editor?.isActive('blockquote') ?? false
                            }
                            aria-label="Blockquote"
                            title="Blockquote"
                            className={toolbarButtonClass}
                        >
                            <Quote className="size-3.5" />
                        </Toolbar.Button>
                        <Toolbar.Button
                            onClick={run((chain) =>
                                chain.toggleCodeBlock().run(),
                            )}
                            data-state={
                                editor?.isActive('codeBlock') ? 'on' : 'off'
                            }
                            aria-pressed={
                                editor?.isActive('codeBlock') ?? false
                            }
                            aria-label="Code Block"
                            title="Code Block"
                            className={toolbarButtonClass}
                        >
                            <Code className="size-3.5" />
                        </Toolbar.Button>
                    </div>

                    <Toolbar.Separator className="mx-1 h-4 w-px bg-neutral-950/10" />

                    {/* History */}
                    <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="History"
                    >
                        <Toolbar.Button
                            onClick={run((chain) => chain.undo().run())}
                            aria-label="Undo"
                            title="Undo"
                            className={toolbarButtonClass}
                        >
                            <Undo2 className="size-3.5" />
                        </Toolbar.Button>
                        <Toolbar.Button
                            onClick={run((chain) => chain.redo().run())}
                            aria-label="Redo"
                            title="Redo"
                            className={toolbarButtonClass}
                        >
                            <Redo2 className="size-3.5" />
                        </Toolbar.Button>
                    </div>
                </Toolbar.Root>

                {/* EDITABLE BODY */}
                <div
                    className={`font-inter flex flex-col overflow-y-auto bg-white text-neutral-800 ${
                        variant === 'compact'
                            ? 'max-h-[300px] min-h-[140px]'
                            : 'max-h-[500px] min-h-[360px]'
                    }`}
                >
                    {/* flex-1 stretches EditorContent to the frame,
                        and .tiptap's flex: 1 1 auto (app.css)
                        stretches the editable across the whole
                        surface — click anywhere focuses. */}
                    <EditorContent
                        editor={editor}
                        className="flex flex-1 flex-col"
                    />
                </div>
            </div>
        </div>
    );
}
