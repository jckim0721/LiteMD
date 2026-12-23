// 표 넣기(v6) — [표] 버튼·Alt+Insert로 8×8 격자를 띄우고, 고른 크기의 마크다운 표를 커서 줄에 넣는다.
// 넣을 글과 자리는 tableInsert(순수)가 정한다. 코드 블록 안인지는 구문 트리로 본다(v5 codeEnter와 같은 판단).
import { syntaxTree } from '@codemirror/language';
import { tableInsert } from './logic.js';

const N = 8;
let box = null; // 격자 창(처음 열 때 만든다)
let size = [1, 2]; // [열, 행]
let target = null;

const inCode = (state, pos) => {
  for (let n = syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) {
    if (n.name === 'FencedCode' || n.name === 'CodeBlock') return true;
  }
  return false;
};

export function insertTable(view, cols, rows) {
  const pos = view.state.selection.main.head;
  const ed = tableInsert(view.state.doc.toString(), pos, cols, rows, inCode(view.state, pos));
  if (!ed) return false;
  view.dispatch({
    changes: { from: ed.from, to: ed.to, insert: ed.insert },
    selection: { anchor: ed.selStart, head: ed.selEnd },
    scrollIntoView: true,
    userEvent: 'input.table',
  });
  return true;
}

function paint() {
  const [c, r] = size;
  for (const cell of box.grid.children) cell.classList.toggle('on', cell.dataset.c <= c && cell.dataset.r <= r);
  box.label.textContent = `${c} × ${r}`;
}

function close() {
  if (!box || box.hidden) return;
  box.hidden = true;
  target.view.focus();
}

function pick() {
  close();
  insertTable(target.view, ...size);
}

function build() {
  box = document.createElement('div');
  box.id = 'tablepick';
  box.tabIndex = -1;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '표 크기 고르기');
  box.label = document.createElement('div');
  box.grid = document.createElement('div');
  box.grid.className = 'grid';
  for (let r = 1; r <= N; r++) {
    for (let c = 1; c <= N; c++) {
      const cell = document.createElement('span');
      cell.dataset.c = c;
      cell.dataset.r = r;
      box.grid.append(cell);
    }
  }
  const at = e => e.target.dataset && e.target.dataset.c && [Number(e.target.dataset.c), Math.max(2, Number(e.target.dataset.r))];
  box.grid.addEventListener('pointermove', e => {
    const s = at(e);
    if (s) (size = s), paint();
  });
  box.grid.addEventListener('click', e => {
    const s = at(e);
    if (s) (size = s), pick();
  });
  box.addEventListener('keydown', e => {
    const [c, r] = size;
    const move = { ArrowLeft: [c - 1, r], ArrowRight: [c + 1, r], ArrowUp: [c, r - 1], ArrowDown: [c, r + 1] }[e.key];
    if (move) size = [Math.min(N, Math.max(1, move[0])), Math.min(N, Math.max(2, move[1]))], paint();
    else if (e.key === 'Enter') pick();
    else if (e.key === 'Escape') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  box.addEventListener('focusout', e => {
    if (!box.contains(e.relatedTarget)) close();
  });
  box.append(box.label, box.grid);
  document.body.append(box);
}

// 격자 창 열기: 버튼 아래(버튼이 없으면 커서 아래)
export function openTablePicker(view, button) {
  if (!box) build();
  target = { view };
  size = [3, 3];
  paint();
  box.hidden = false;
  const r = button ? button.getBoundingClientRect() : view.coordsAtPos(view.state.selection.main.head) || { left: 16, bottom: 48 };
  box.style.left = `${Math.max(4, Math.min(r.left, innerWidth - box.offsetWidth - 4))}px`;
  box.style.top = `${r.bottom + 4}px`;
  box.focus();
  return true;
}
