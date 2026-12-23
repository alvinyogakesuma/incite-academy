import { describe, it, expect, vi } from 'vitest';
import countWords from '@/utils/countWords';
import {
    LabeledUnderline,
    QUICK_PICK_LETTERS,
    canApplyLabeledUnderline,
    normalizeUnderlinedLetter,
} from '../labeledUnderline';

const makeElement = (attrValue) => ({
    getAttribute: (name) =>
        name === 'data-underlined-letter' ? attrValue : null,
});

const makeCommandHarness = ({ empty, active }) => {
    const calls = [];
    const chainObj = {
        extendMarkRange: vi.fn((markName) => {
            calls.push(['extendMarkRange', markName]);
            return chainObj;
        }),
        setMark: vi.fn((markName, attrs) => {
            calls.push(['setMark', markName, attrs]);
            return chainObj;
        }),
        unsetMark: vi.fn((markName) => {
            calls.push(['unsetMark', markName]);
            return chainObj;
        }),
        run: vi.fn(() => {
            calls.push(['run']);
            return true;
        }),
    };

    const chain = vi.fn(() => chainObj);
    const editor = {
        state: { selection: { empty } },
        isActive: vi.fn((name) => name === 'labeledUnderline' && active),
    };

    return { calls, chain, chainObj, editor };
};

describe('normalizeUnderlinedLetter', () => {
    it('accepts single ASCII letters, trimming and uppercasing', () => {
        expect(normalizeUnderlinedLetter('a')).toBe('A');
        expect(normalizeUnderlinedLetter('Z')).toBe('Z');
        expect(normalizeUnderlinedLetter('  b ')).toBe('B');
    });

    it('rejects non-strings, empty strings, multi-character strings, and non-letters', () => {
        expect(normalizeUnderlinedLetter(null)).toBeNull();
        expect(normalizeUnderlinedLetter(undefined)).toBeNull();
        expect(normalizeUnderlinedLetter(1)).toBeNull();
        expect(normalizeUnderlinedLetter('')).toBeNull();
        expect(normalizeUnderlinedLetter('   ')).toBeNull();
        expect(normalizeUnderlinedLetter('AB')).toBeNull();
        expect(normalizeUnderlinedLetter('1')).toBeNull();
        expect(normalizeUnderlinedLetter('(A)')).toBeNull();
    });
});

describe('canApplyLabeledUnderline', () => {
    it('returns false when no editor is mounted', () => {
        expect(canApplyLabeledUnderline(null)).toBe(false);
        expect(canApplyLabeledUnderline(undefined)).toBe(false);
    });

    it('returns true when text is selected', () => {
        const { editor } = makeCommandHarness({ empty: false, active: false });
        expect(canApplyLabeledUnderline(editor)).toBe(true);
    });

    it('returns true when collapsed inside an existing labeled underline', () => {
        const { editor } = makeCommandHarness({ empty: true, active: true });
        expect(canApplyLabeledUnderline(editor)).toBe(true);
    });

    it('returns false when collapsed outside any labeled underline', () => {
        const { editor } = makeCommandHarness({ empty: true, active: false });
        expect(canApplyLabeledUnderline(editor)).toBe(false);
    });
});

describe('LabeledUnderline mark', () => {
    const context = {
        name: LabeledUnderline.name,
        options: LabeledUnderline.config.addOptions(),
    };

    it('exposes the expected mark metadata and quick-pick letters', () => {
        expect(QUICK_PICK_LETTERS).toEqual(['A', 'B', 'C', 'D']);
        expect(LabeledUnderline.name).toBe('labeledUnderline');
        expect(LabeledUnderline.config.inclusive).toBe(false);
        expect(LabeledUnderline.config.excludes).toBe('underline');
        expect(context.options).toEqual({ HTMLAttributes: {} });
    });

    it('parses and renders the letter attribute via data-underlined-letter', () => {
        const { letter } = LabeledUnderline.config.addAttributes.call(context);

        expect(letter.default).toBeNull();
        expect(letter.parseHTML(makeElement('a'))).toBe('A');
        expect(letter.parseHTML(makeElement('12'))).toBeNull();

        expect(letter.renderHTML({ letter: 'b' })).toEqual({
            'data-underlined-letter': 'B',
        });
        expect(letter.renderHTML({ letter: '' })).toEqual({});
        expect(letter.renderHTML({ letter: null })).toEqual({});
    });

    it('matches only span[data-underlined-letter] elements with a valid letter', () => {
        const [rule] = LabeledUnderline.config.parseHTML.call(context);

        expect(rule.tag).toBe('span[data-underlined-letter]');
        expect(rule.getAttrs(makeElement('C'))).toEqual({});
        expect(rule.getAttrs(makeElement('d'))).toEqual({});
        expect(rule.getAttrs(makeElement(''))).toBe(false);
        expect(rule.getAttrs(makeElement('9'))).toBe(false);
    });

    it('renders as a semantic span merging configured and mark attributes', () => {
        const rendered = LabeledUnderline.config.renderHTML.call(
            {
                ...context,
                options: { HTMLAttributes: { 'data-test': '1' } },
            },
            { HTMLAttributes: { 'data-underlined-letter': 'A' } },
        );

        expect(rendered).toEqual([
            'span',
            { 'data-test': '1', 'data-underlined-letter': 'A' },
            0,
        ]);
    });

    it('setLabeledUnderline rejects invalid letters and empty selections outside a mark', () => {
        const commands = LabeledUnderline.config.addCommands.call(context);

        const invalidHarness = makeCommandHarness({
            empty: false,
            active: false,
        });
        expect(commands.setLabeledUnderline('12')(invalidHarness)).toBe(false);
        expect(invalidHarness.chain).not.toHaveBeenCalled();

        const collapsedHarness = makeCommandHarness({
            empty: true,
            active: false,
        });
        expect(commands.setLabeledUnderline('a')(collapsedHarness)).toBe(false);
        expect(collapsedHarness.chain).not.toHaveBeenCalled();
    });

    it('setLabeledUnderline applies to selected text and extends when collapsed inside a mark', () => {
        const commands = LabeledUnderline.config.addCommands.call(context);

        const selectedHarness = makeCommandHarness({
            empty: false,
            active: false,
        });
        expect(commands.setLabeledUnderline('a')(selectedHarness)).toBe(true);
        expect(selectedHarness.calls).toEqual([
            ['setMark', 'labeledUnderline', { letter: 'A' }],
            ['run'],
        ]);

        const insideMarkHarness = makeCommandHarness({
            empty: true,
            active: true,
        });
        expect(commands.setLabeledUnderline('b')(insideMarkHarness)).toBe(true);
        expect(insideMarkHarness.calls).toEqual([
            ['extendMarkRange', 'labeledUnderline'],
            ['setMark', 'labeledUnderline', { letter: 'B' }],
            ['run'],
        ]);
    });

    it('unsetLabeledUnderline extends mark range when collapsed inside a mark and unsets directly otherwise', () => {
        const commands = LabeledUnderline.config.addCommands.call(context);

        const insideMarkHarness = makeCommandHarness({
            empty: true,
            active: true,
        });
        expect(commands.unsetLabeledUnderline()(insideMarkHarness)).toBe(true);
        expect(insideMarkHarness.calls).toEqual([
            ['extendMarkRange', 'labeledUnderline'],
            ['unsetMark', 'labeledUnderline'],
            ['run'],
        ]);

        const selectedHarness = makeCommandHarness({
            empty: false,
            active: true,
        });
        expect(commands.unsetLabeledUnderline()(selectedHarness)).toBe(true);
        expect(selectedHarness.calls).toEqual([
            ['unsetMark', 'labeledUnderline'],
            ['run'],
        ]);
    });

    it('does not inflate countWords because the letter lives in an HTML attribute', () => {
        expect(
            countWords(
                '<p>The <span data-underlined-letter="A">hello</span> world</p>',
            ),
        ).toBe(3);
    });
});
