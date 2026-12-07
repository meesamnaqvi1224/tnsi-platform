import { splitBold } from '@/content/app-sales-page';

/** Text with `**bold**` runs rendered as <b>, never as injected HTML. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {splitBold(text).map((run, index) =>
        run.bold ? <b key={index}>{run.text}</b> : <span key={index}>{run.text}</span>,
      )}
    </>
  );
}
