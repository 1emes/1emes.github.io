const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

$('#year').textContent = new Date().getFullYear();

// Filtro por área: esconde cartões e linhas que não casam e atualiza a contagem.
const chips = $$('.chip');
const items = $$('.card, .row');
const count = $('#count');
const empty = $('#empty');
const moreTitle = $('#more-title');
const rows = $('#rows');
const cards = $('#cards');

function applyFilter(area) {
  let shown = 0;
  items.forEach(el => {
    const match = area === 'all' || el.dataset.area === area;
    el.hidden = !match;
    if (match) shown++;
  });
  const anyRow = $$('.row').some(r => !r.hidden);
  const anyCard = $$('.card').some(c => !c.hidden);
  moreTitle.hidden = rows.hidden = !anyRow;
  cards.hidden = !anyCard;
  empty.hidden = shown > 0;
  count.textContent = shown + (shown === 1 ? ' projeto' : ' projetos');
  chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filter === area)));
}
chips.forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
applyFilter('all');

// Copiar e-mail, com aviso e plano B quando o navegador recusa a área de transferência.
const toast = $('#toast');
let toastTimer;
function say(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}
$('#copy').addEventListener('click', async () => {
  const email = 'matheuslemesam@gmail.com';
  try {
    await navigator.clipboard.writeText(email);
    say('E-mail copiado');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.email'));
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    say('Selecionei o e-mail, é só copiar');
  }
});
