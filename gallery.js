const sheets = document.querySelector('.sheets');
const pages = [...sheets.querySelectorAll('figure')];
const strip = document.querySelector('.thumbnails');
const thumbnails = [...strip.querySelectorAll('.thumbnail')];
const intro = document.querySelector('#intro');
const toggle = document.querySelector('#toggle-intro');

intro.classList.add('collapsed');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const collapsed = intro.classList.toggle('collapsed');
  toggle.setAttribute('aria-expanded', String(!collapsed));
  toggle.textContent = collapsed ? '展开' : '收起';
});

// Keep only the thumbnail list in view when reading, without moving the artwork.
let selected = 0;
function select(index) {
  if (selected !== index) {
    thumbnails[selected].removeAttribute('aria-current');
    selected = index;
    thumbnails[index].setAttribute('aria-current', 'true');
  }
  const cell = thumbnails[index].getBoundingClientRect();
  const box = strip.getBoundingClientRect();
  if (cell.top < box.top) strip.scrollTop += cell.top - box.top;
  else if (cell.bottom > box.bottom) strip.scrollTop += cell.bottom - box.bottom;
  if (cell.left < box.left) strip.scrollLeft += cell.left - box.left;
  else if (cell.right > box.right) strip.scrollLeft += cell.right - box.right;
}
function followReading() {
  // Use the upper part of the pane so the next page becomes current as it enters.
  const marker = sheets.scrollTop + Math.min(sheets.clientHeight * 0.28, pages[0].offsetHeight * 0.5);
  let index = 0;
  while (index + 1 < pages.length && pages[index + 1].offsetTop <= marker) index++;
  select(index);
}
thumbnails.forEach((thumbnail, index) => {
  thumbnail.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    sheets.scrollTop = pages[index].offsetTop;
    select(index);
  });
});
let frame = 0;
function queueUpdate() {
  if (frame) return;
  frame = requestAnimationFrame(() => {frame = 0; followReading()});
}
sheets.addEventListener('scroll', queueUpdate, {passive: true});
new ResizeObserver(queueUpdate).observe(sheets);
