import {Editor} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {afterEach, describe, expect, it} from 'vitest';
import {applyNameCorrection} from './nameCorrection';

let editor: Editor | null = null;
const open = (content: string) => {
  editor = new Editor({extensions: [StarterKit], content});
  return editor;
};
afterEach(() => editor?.destroy());

describe('applyNameCorrection', () => {
  it('corrects every whole-word use as one undoable change', () => {
    const before = '<p>Kaelan ran. <em>Kaelan’s</em> cloak tore.</p><p>“KAELAN!” Not Kaelandra.</p>';
    const scene = open(before);
    expect(applyNameCorrection(scene, {surface: 'Kaelan', replacement: 'Kaelen'})).toBe(3);
    expect(scene.getHTML()).toBe(
      '<p>Kaelen ran. <em>Kaelen’s</em> cloak tore.</p><p>“KAELEN!” Not Kaelandra.</p>'
    );
    scene.commands.undo();
    expect(scene.getHTML()).toBe(before);
  });

  it('keeps positions right when the length changes, and reports no match', () => {
    const scene = open('<p>Nightjarr met Nightjarr.</p>');
    expect(applyNameCorrection(scene, {surface: 'Nightjarr', replacement: 'Nightjar'})).toBe(2);
    expect(scene.getText()).toBe('Nightjar met Nightjar.');
    expect(applyNameCorrection(scene, {surface: 'Nightjarr', replacement: 'Nightjar'})).toBe(0);
  });
});
