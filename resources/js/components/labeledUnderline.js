import { Mark, mergeAttributes } from '@tiptap/react';

export const QUICK_PICK_LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Normalize a labeled-underline letter — trims whitespace,
 * uppercases, and accepts a single ASCII letter (A–Z). Anything
 * else resolves to null so invalid attributes never persist.
 */
export function normalizeUnderlinedLetter(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const trimmed = value.trim().toUpperCase();

    return /^[A-Z]$/.test(trimmed) ? trimmed : null;
}

/**
 * Resolve whether the editor currently has a usable target for
 * applying a labeled underline — either a non-empty text
 * selection or a collapsed cursor inside an existing mark.
 */
export function canApplyLabeledUnderline(editor) {
    if (!editor) {
        return false;
    }

    return !editor.state.selection.empty || editor.isActive('labeledUnderline');
}

/**
 * TipTap mark for an underlined word/phrase with a centered
 * letter label underneath (e.g. `<span data-underlined-letter="A">hello</span>`).
 *
 * `inclusive: false` keeps newly typed text after the marked word
 * from inheriting the underline, and `excludes: 'underline'`
 * prevents double underlines with TipTap's standard `<u>` mark.
 */
export const LabeledUnderline = Mark.create({
    name: 'labeledUnderline',

    inclusive: false,

    excludes: 'underline',

    addOptions() {
        return {
            HTMLAttributes: {},
        };
    },

    addAttributes() {
        return {
            letter: {
                default: null,
                parseHTML: (element) =>
                    normalizeUnderlinedLetter(
                        element.getAttribute('data-underlined-letter'),
                    ),
                renderHTML: (attributes) => {
                    const letter = normalizeUnderlinedLetter(attributes.letter);

                    if (!letter) {
                        return {};
                    }

                    return { 'data-underlined-letter': letter };
                },
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'span[data-underlined-letter]',
                getAttrs: (element) =>
                    normalizeUnderlinedLetter(
                        element.getAttribute('data-underlined-letter'),
                    )
                        ? {}
                        : false,
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return [
            'span',
            mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
            0,
        ];
    },

    addCommands() {
        return {
            setLabeledUnderline:
                (letter) =>
                ({ chain, editor }) => {
                    const normalized = normalizeUnderlinedLetter(letter);

                    if (!normalized) {
                        return false;
                    }

                    const isCollapsed = editor.state.selection.empty;

                    if (isCollapsed && editor.isActive(this.name)) {
                        return chain()
                            .extendMarkRange(this.name)
                            .setMark(this.name, { letter: normalized })
                            .run();
                    }

                    if (isCollapsed) {
                        return false;
                    }

                    return chain()
                        .setMark(this.name, { letter: normalized })
                        .run();
                },
            unsetLabeledUnderline:
                () =>
                ({ chain, editor }) => {
                    if (
                        editor.state.selection.empty &&
                        editor.isActive(this.name)
                    ) {
                        return chain()
                            .extendMarkRange(this.name)
                            .unsetMark(this.name)
                            .run();
                    }

                    return chain().unsetMark(this.name).run();
                },
        };
    },
});
