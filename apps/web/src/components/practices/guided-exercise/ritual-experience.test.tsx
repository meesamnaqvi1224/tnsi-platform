// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseGuidedExercise } from '@tnsi/core';
import { RitualExperience } from './ritual-experience';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/lib/record-exercise-completion', () => ({ recordExerciseCompletion: vi.fn() }));

const exercises = ['rituals-v2.json', 'rituals-v3.json'].flatMap(
  (file) =>
    (
      JSON.parse(readFileSync(`../../content/exercises/${file}`, 'utf8')) as {
        exercises: { slug: string }[];
      }
    ).exercises,
);
let root: Root;
let box: HTMLElement;
/** Opens a ritual, and waits for what this browser has kept to be read. */
const open = async (slug: string) => {
  const exercise = parseGuidedExercise(exercises.find((e) => e.slug === slug))!;
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
  await act(async () => {
    root.render(<RitualExperience exercise={exercise} ritual={exercise.ritual!} memberId="m" />);
  });
  await act(async () => {
    await new Promise((done) => setTimeout(done, 5));
  });
};
const close = () => {
  act(() => root.unmount());
  box.remove();
};
const button = (name: string) =>
  [...box.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
const tap = (name: string) => {
  const found = button(name);
  if (!found) throw new Error(`No button "${name}" in: ${box.textContent}`);
  act(() => found.click());
};
const type = (input: HTMLInputElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
const heading = () => box.querySelector('h1')?.textContent;
const picture = () => box.querySelector('[role="img"]')!;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.localStorage.clear();
  window.scrollTo = vi.fn();
  Element.prototype.scrollTo = vi.fn();
});
afterEach(close);

describe('RitualExperience', () => {
  it('Mask Drop: goes through every screen, with the mask fading at each tap', async () => {
    await open('mask-drop-mirror-ritual');
    tap('Begin, 4 minutes');
    expect(heading()).toBe('A face you can choose');
    tap('Put the mask on');
    tap('Next');
    for (const h of ['The smile', 'The watching', 'The holding']) {
      expect(heading()).toBe(h);
      tap('Breathe out, then tap to let it go');
    }
    expect(heading()).toBe('No mask');
    expect(picture().getAttribute('aria-label')).toBe('The mask has gone.');
    for (let i = 0; i < 3; i++) tap('Next');
    tap('Finish');
    expect(heading()).toBe('How does your face feel now?');
  });

  it('I Have a Place Here: shows the choices once the circle is lit, with no look-back', async () => {
    await open('i-have-a-place-here');
    expect(button('Later that day')).toBeUndefined();
    tap('Begin, 6 minutes');
    tap('Make your circle');
    expect(button('At work')).toBeUndefined();
    tap('Light it for me');
    expect(button('Light it for me')).toBeUndefined();
    tap('At work');
    expect(box.textContent).toContain('You may have worked twice as hard to be there.');
    tap('Next');
    tap('Or breathe out, then tap here');
    expect(button('My smile')).toBeUndefined();
    expect(box.textContent).toContain('“I’ve worked so hard to be let in.”');
    tap('Next');
    tap('A person');
    tap('An animal');
    expect(box.querySelectorAll('[data-light="glow"]')).toHaveLength(2);
  });

  it('Today I Choose: their word is on the card, and still there when they open it again', async () => {
    await open('today-i-choose');
    tap('Begin, 6 minutes');
    tap('Catch the autopilot');
    tap('Next');
    tap('Next');
    const own = box.querySelector('input')!;
    expect(own.maxLength).toBe(24);
    tap('Patient');
    expect(picture().textContent).toContain('patient');
    type(own, 'curious');
    expect(picture().textContent).toContain('curious');
    close();
    await open('today-i-choose');
    tap('I’ve drifted');
    expect(picture().textContent).toContain('curious');
    tap('Bring it back for me');
    expect(box.textContent).toContain('“I can choose again.”');
  });

  it('Let the Water Hold You: "Real water" leads through its own two screens to the finish', async () => {
    await open('let-the-water-hold-you');
    expect(button('Later that day')).toBeUndefined();
    tap('Real water');
    expect(heading()).toBe('Keep it warm, not hot');
    tap('Read all six steps');
    expect(box.querySelectorAll('ol > li')).toHaveLength(6);
    tap('Back');
    expect(heading()).toBe('Keep it warm, not hot');
    tap('Read all six steps');
    tap('I’m back');
    expect(heading()).toBe('How do you feel?');
    // The website cannot send reminders, so it does not offer them.
    expect(button('Set my reminders')).toBeUndefined();
    tap('Done');
    tap('Real water');
    tap('Use the water on the screen');
    expect(heading()).toBe('What’s still not finished?');
  });

  it('Let the Water Hold You: Next always works, and is the main button once the picture is done', async () => {
    await open('let-the-water-hold-you');
    tap('Begin, 8 minutes');
    tap('Give yourself permission');
    expect(button('Work')).toBeDefined();
    const quiet = button('Next')!.className;
    tap('Or breathe out, then tap here');
    expect(button('Work')).toBeUndefined();
    expect(button('Next')!.className).not.toBe(quiet);
    expect(box.textContent).toContain('“It isn’t all finished. I can still rest.”');
    for (let i = 0; i < 6; i++) tap(button('Next') ? 'Next' : 'Finish');
    expect(heading()).toBe('How do you feel?');
  });

  it('Open Hands: several things can be chosen and taken away again', async () => {
    await open('open-hands');
    tap('Begin, 6 minutes');
    tap('See what’s in your hands');
    const pressed = () =>
      [...box.querySelectorAll('[aria-pressed="true"]')].map((b) => b.textContent);
    tap('Time');
    tap('Love');
    expect(pressed()).toEqual(['Time', 'Love']);
    tap('Time');
    expect(pressed()).toEqual(['Love']);
  });

  it('Open Hands: "Keep it all today" has a finish of its own', async () => {
    await open('open-hands');
    tap('Begin, 6 minutes');
    tap('See what’s in your hands');
    for (let i = 0; i < 3; i++) tap('Next');
    expect(heading()).toBe('Keep the light close.');
    expect(button('Keep it all today')).toBeUndefined();
    tap('Or breathe in and out, then tap here');
    tap('Keep it all today');
    expect(heading()).toBe('Keeping it all is allowed.');
    tap('Done');
    expect(heading()).toBe('Open Hands');
  });

  it('Circle Trace of Presence: remembers where they like to draw the circle', async () => {
    await open('circle-trace-of-presence');
    tap('Begin, 2 minutes');
    tap('Catch the spiral');
    tap('Next');
    tap('My thigh');
    tap('Next');
    expect(picture().getAttribute('aria-label')).toBe('A small gold circle');
    close();
    await open('circle-trace-of-presence');
    // "Why this helps" is only the first time.
    tap('Begin, 2 minutes');
    expect(heading()).toBe('You’ve been carried away.');
    tap('Next');
    expect(button('My thigh')!.getAttribute('aria-pressed')).toBe('true');
  });
});
