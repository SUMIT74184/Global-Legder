// Share buttons (components/ShareButtons.astro): the phone's own share sheet, "Copy link", and
// closing the Share menu on an outside click or Escape. Without JS the links still work.

let abort: AbortController | undefined;

// The share sheet is for phones and tablets. Desktop browsers have it too, but there it offers
// few apps, so the menu of links is more useful.
const nativeShare = () => typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;

function dataOf(el: HTMLElement): ShareData {
  const box = el.closest<HTMLElement>('[data-share]')!;
  const title = box.dataset.shareTitle ?? document.title;
  return { title, text: title, url: box.dataset.shareUrl ?? location.href };
}

async function openSheet(el: HTMLElement) {
  try {
    await navigator.share(dataOf(el));
  } catch {
    // the reader closed the sheet, or the browser refused: nothing to do
  }
}

async function copy(btn: HTMLButtonElement) {
  const { url } = dataOf(btn);
  try {
    await navigator.clipboard.writeText(url!);
  } catch {
    // Older browsers, or no permission: copy through a hidden text box.
    const box = document.createElement('textarea');
    box.value = url!;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    document.execCommand('copy');
    box.remove();
  }
  const label = btn.querySelector<HTMLElement>('[data-share-copy-label]');
  if (!label) return;
  label.textContent = btn.dataset.copied ?? '';
  label.setAttribute('aria-live', 'polite');
  setTimeout(() => (label.textContent = btn.dataset.copy ?? ''), 2000);
}

export function initShare() {
  abort?.abort();
  const boxes = document.querySelectorAll<HTMLElement>('[data-share]');
  if (!boxes.length) return;
  abort = new AbortController();
  const { signal } = abort;
  const menus = [...document.querySelectorAll<HTMLDetailsElement>('details.share-menu')];

  document.querySelectorAll<HTMLElement>('[data-share-toggle]').forEach((summary) =>
    summary.addEventListener(
      'click',
      (e) => {
        if (!nativeShare()) return;
        e.preventDefault();
        void openSheet(summary);
      },
      { signal },
    ),
  );

  document.querySelectorAll<HTMLButtonElement>('[data-share-native]').forEach((btn) => {
    if (typeof navigator.share !== 'function') return;
    btn.hidden = false;
    btn.addEventListener('click', () => void openSheet(btn), { signal });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-share-copy]').forEach((btn) =>
    btn.addEventListener('click', () => void copy(btn), { signal }),
  );

  // Picking a network closes the menu.
  menus.forEach((menu) =>
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => (menu.open = false), { signal })),
  );
  document.addEventListener(
    'click',
    (e) => menus.forEach((menu) => menu.open && !menu.contains(e.target as Node) && (menu.open = false)),
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape') return;
      menus.forEach((menu) => {
        if (!menu.open) return;
        menu.open = false;
        menu.querySelector('summary')?.focus();
      });
    },
    { signal },
  );
}
