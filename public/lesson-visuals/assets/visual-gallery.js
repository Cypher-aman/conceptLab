const lessons = {
  payment: 'payment-idempotency',
  http: 'http2-vs-http3',
  database: 'database-isolation',
  cache: 'cache-stampede',
};

const originals = [
  ['illustrations', 'receipt', 'Receipt as evidence', 'payment', '.heroviz', 'Open with a concrete symptom, such as two charges for one order.'],
  ['illustrations', 'browser-snapshot', 'Browser outcome snapshot', 'http', '.heroviz', 'Show what a user can see in each case at the same instant.'],
  ['illustrations', 'request-ledger', 'Two slips, two ledger entries', 'payment', '#s1 figure', 'Trace a request to its side effect before explaining the implementation.', '', true],
  ['illustrations', 'conveyor-belts', 'One conveyor belt versus two', 'http', '#s1 figure', 'Use an analogy when its parts map directly to the real mechanism. Here a missing crate stands for a gap in the byte stream.', '', true],
  ['illustrations', 'rota', 'Saved rota', 'database', '.iso-rota', 'Show a record that proves the failure, such as a shift that ends up with nobody on call.'],
  ['interactions', 'request-inspector', 'HTTP request field inspector', 'payment', '#s2 figure', 'Let the actual fields be the controls when one value explains what the server does.', 'initPacket', true],
  ['interactions', 'packet-inspector', 'Packet and frame inspector', 'http', '#s2 figure', 'Reveal who can read each field and which layer can act on it.', 'initPacket', true],
  ['interactions', 'timeout-worlds', 'One symptom, three possible causes', 'payment', '#s3 figure', 'Hold the client’s view still while the learner changes the server’s hidden state.', 'initWorlds', true],
  ['interactions', 'packet-loss', 'Clean link versus packet loss', 'http', '#s3 figure', 'Change one condition while comparing two implementations on the same workload.', 'initNet', true],
  ['interactions', 'refresh-outcome', 'Shared refresh, two outcomes', 'cache', '#shared-refresh', 'Show a result directly under one small choice when readers need to compare success with failure.', '', true],
  ['reading', 'term-cards', 'Three concepts side by side', 'payment', '.defs', 'Give related concepts distinct jobs and anchor each one to an example value.', 'initTerms', true],
  ['reading', 'margin-note', 'Margin note and glossary tap', 'payment', '#s2 .mnote', 'Define a useful term without breaking the flow. Tap the underlined term for its full definition.', 'initTerms'],
  ['reading', 'stored-record', 'Stored record', 'payment', '.rectable', 'List exact field names, sample values, and why the system stores each one.', '', true],
  ['reading', 'decision-matrix', 'Decision matrix', 'payment', '.matrix', 'Show all outcomes at once when two independent conditions decide what happens.', '', true],
  ['reading', 'takeaway-pair', 'Paired takeaways', 'http', '.axes', 'Contrast two ideas the learner should be able to explain separately.'],
  ['reading', 'pitfall', 'Implementation pitfall', 'payment', '.gotcha', 'Call out a mistake that looks correct in code review but still causes the bug.'],
  ['reading', 'repair-options', 'Repair options', 'payment', '.fixes', 'Group the primary fix, an extra safeguard, and an operational habit without giving them equal importance.', 'initTerms', true],
  ['reading', 'annotated-sql', 'Runnable SQL with annotations', 'database', '#database figure', 'Show a complete operation when syntax, ordering, and setup matter.', '', true],
  ['reading', 'setup-disclosure', 'Expandable setup', 'database', 'details', 'Tuck away runnable setup or extra examples that the reader may want later.'],
  ['reading', 'practice-doors', 'Playground and lab links', 'payment', '.doors', 'Offer a clear handoff to a separate place to experiment or diagnose a case.', '', true],
];

const demos = [
  ['illustrations', 'state-pair', 'Before-and-after state', 'Show the exact record that changes after one operation. Useful for mutations, commits, and cache writes.', `
    <p>After the database read completes, the app can serve a fresh Trail Bottle card.</p>
    <div class="state-demo"><div><b>Before read</b><p class="mono">cache: empty</p><p class="mono">inFlight: Promise #1</p></div>
    <div><b>After read</b><p class="mono">cache: fresh card</p><p class="mono">inFlight: removed</p></div></div>`],
  ['illustrations', 'waterfall', 'Network request waterfall', 'Show where elapsed time goes when the cause of a slow request is hard to spot.', `
    <p><b>GET /products</b> <span class="mono">200 · 600 ms</span></p>
    <div class="water-row"><span>DNS</span><span class="water-line" aria-hidden="true"><i style="width:3.33%;left:0"></i></span><b>20 ms</b></div>
    <div class="water-row"><span>Connect + TLS</span><span class="water-line" aria-hidden="true"><i style="width:13.33%;left:3.33%"></i></span><b>80 ms</b></div>
    <div class="water-row"><span>Wait for byte</span><span class="water-line" aria-hidden="true"><i style="width:70%;left:16.67%"></i></span><b>420 ms</b></div>
    <div class="water-row"><span>Download</span><span class="water-line" aria-hidden="true"><i style="width:13.33%;left:86.67%"></i></span><b>80 ms</b></div>
    <p>The longest phase is waiting for the first response byte.</p>`],
  ['interactions', 'handoff', 'Animated packet handoff', 'Show where an object travels and where it stops. Useful for routing, queues, and service boundaries.', `
    <p>A laptop sends one packet through a router to a server.</p>
    <div class="actor-line"><span>Laptop</span><span>Router</span><span>Server</span></div>
    <div class="packet-path" aria-hidden="true"><span></span></div>
    <button type="button" data-send>Send packet</button>
    <output>Ready at the laptop.</output>`],
  ['interactions', 'code-trace', 'Code linked to runtime state', 'Connect the line of code to the memory or output it changes. Useful for sorting, loops, and database writes.', `
    <p>Merge <code>[2, 5]</code> and <code>[3]</code>. Select a line to see the state after it runs.</p>
    <div class="code-buttons">
    <button type="button" aria-pressed="true" data-line="copy"><code>out.push(left[i]);</code></button>
    <button type="button" aria-pressed="false" data-line="advance"><code>i += 1;</code></button>
    <button type="button" aria-pressed="false" data-line="recompare"><code>left[i] &lt;= right[j]</code></button>
    </div>
    <output>Output [2] · Left next: 2 until the pointer advances · Right next: 3</output>`],
  ['interactions', 'stack-memory', 'Stack and heap view', 'Show what a variable refers to when two names share one object. Useful for aliasing and mutation.', `
    <p>Two local variables, <code>a</code> and <code>b</code>, refer to the same object.</p>
    <div class="memory-demo"><span><b>Local variables</b><br><code>a → Object #7</code><br><code>b → Object #7</code></span>
    <span><b>Heap</b><br><code>Object #7</code><br><code data-value>{ count: 0 }</code></span></div>
    <button type="button" data-mutate><code>a.count += 1</code></button>
    <output>Reading b.count returns 0.</output>`],
  ['interactions', 'byte-buffer', 'Byte buffer scrubber', 'Isolate a quantity that changes one unit at a time. Useful for byte ranges, buffer occupancy, and timing thresholds.', `
    <p>TCP already has bytes <b>0–3</b> and <b>8–11</b>. Explore how many missing bytes have arrived.</p>
    <label for="gap-slider">Recovered bytes from the gap <b data-recovered>0 of 4</b></label>
    <input type="range" id="gap-slider" min="0" max="4" step="1" value="0">
    <div class="byte-cells" aria-hidden="true">${Array.from({length:12}, (_, i) => '<span data-byte="'+i+'" data-state="'+(i<4?'readable':i<8?'missing':'held')+'">'+i+'</span>').join('')}</div>
    <output>Readable 0–3. Bytes 8–11 are still waiting behind the gap.</output>`],
  ['reading', 'code-diff', 'Small patch with an output', 'Show a precise change and its visible result when a full code listing would bury the repair.', `
    <p>Give retries the same identifier for one payment attempt.</p>
    <pre class="diff"><code><del>− key = newKey()   // inside retry</del><ins>+ key = attempt.key</ins></code></pre>
    <p><b>Result</b> Both requests send <code>pay-k7</code>. The second can reuse <code>CH-701</code>.</p>`],
  ['reading', 'command-output', 'Command and observed output', 'Show the exact command and highlight the output a learner needs to interpret.', `
    <p>Confirm which port a local web service is listening on.</p>
    <pre><code>$ ss -ltn '( sport = :8080 )'
State   Local Address:Port
LISTEN  127.0.0.1:8080</code></pre>
    <p><mark>127.0.0.1:8080</mark> means the service listens on port 8080 on the loopback interface.</p>`],
];

const names = {payment:'Qwen · Payment retries', http:'Qwen · HTTP/2 vs. HTTP/3',
  database:'Existing · Database isolation', cache:'Existing · Cache stampede'};
// Aman’s gallery review shortlist, in gallery order within each category.
const approved = new Set([
  'request-ledger', 'conveyor-belts', 'rota', 'waterfall',
  'request-inspector', 'packet-inspector', 'timeout-worlds', 'packet-loss',
  'refresh-outcome', 'code-trace', 'byte-buffer',
  'term-cards', 'margin-note', 'stored-record', 'repair-options',
  'annotated-sql', 'setup-disclosure', 'code-diff', 'command-output',
]);
const approvedView = new URLSearchParams(location.search).get('view') !== 'all';
const sourceCache = new Map();
const cards = [];
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem('stackunfold-visual-shortlist') ?? '[]')); } catch {}

function lessonSource(lesson) {
  if (!sourceCache.has(lesson)) {
    sourceCache.set(lesson, fetch(new URL('../examples/' + lessons[lesson] + '.html', import.meta.url)).then(async response => {
      if (!response.ok) throw Error('Could not load source lesson');
      return new DOMParser().parseFromString(await response.text(), 'text/html');
    }));
  }
  return sourceCache.get(lesson);
}

async function mountOriginal(preview, title, reference, selector, init) {
  try {
    const original = await lessonSource(reference);
    const selected = original.querySelector(selector);
    if (!selected) throw Error('Source figure missing');
    const sourceUrl = new URL('../examples/' + lessons[reference] + '.html', import.meta.url);
    const sample = selected.cloneNode(true);
    sample.removeAttribute('data-rv');
    sample.querySelectorAll('[data-rv]').forEach(node => node.removeAttribute('data-rv'));
    sample.querySelectorAll('a[href]').forEach(anchor => {
      anchor.href = new URL(anchor.getAttribute('href'), sourceUrl).href;
      anchor.target = '_top';
    });
    const styles = Array.from(original.head.querySelectorAll('style, link[rel="stylesheet"]'), node => {
      const copy = node.cloneNode(true);
      if (copy.hasAttribute('href')) copy.href = new URL(copy.getAttribute('href'), sourceUrl).href;
      return copy.outerHTML;
    }).join('');
    const script = init ? original.querySelector('script:not([src])').textContent.replace('document.body.appendChild(d);', 'document.querySelector("#specimen-root").appendChild(d);').split('\nwindow.addEventListener(\'error\'')[0] : '';
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.addEventListener('load', () => {
      const root = frame.contentDocument.querySelector('#specimen-root');
      if (!root) return;
      const fit = () => { frame.style.height = Math.ceil(root.getBoundingClientRect().height) + 'px'; };
      new ResizeObserver(fit).observe(root);
      fit();
    });
    frame.srcdoc = '<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' + styles +
      '<style>html,body{margin:0!important;background:transparent!important;overflow:hidden}#specimen-root{display:flow-root;padding:5px 4px 8px}#specimen-root>*{margin-block:0!important}#specimen-root .mnote{position:static!important;width:auto!important}#specimen-root .mote{z-index:1}#specimen-root:has(>table){overflow-x:auto}#specimen-root .termpop{position:static!important;margin:.35rem 0 0!important;max-width:100%}#specimen-root .scene{min-width:530px}#specimen-root figure:has(.scene) .figbody{overflow-x:auto}#specimen-root .heroviz{padding:9px 8px 21px}.term:focus-visible,g[role=button]:focus-visible,button:focus-visible{outline:2px solid #a44126;outline-offset:2px}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}</style></head><body>' +
      '<div id="specimen-root">' + sample.outerHTML + '</div>' +
      (init ? '<script>' + script + '\n' + init + '();<\/script>' : '') + '</body></html>';
    preview.append(frame);
    preview.querySelector('p')?.remove();
  } catch {
    const notice = preview.querySelector('p');
    notice.textContent = 'This example could not load. ';
    const link = document.createElement('a');
    link.href = new URL('../examples/' + lessons[reference] + '.html', import.meta.url).href;
    link.textContent = 'Open the source lesson';
    notice.append(link);
  }
}

function makeCard(group, id, title, source, use, wide) {
  const card = document.createElement('article');
  card.className = 'specimen';
  card.id = id;
  if (approvedView && !approved.has(id)) card.hidden = true;
  if (wide) card.setAttribute('data-wide', '');
  card.innerHTML = `<div class="specimen-head"><div><div class="source">${source}</div><h3>${title}</h3></div>
    <label class="pick"><input type="checkbox" aria-label="Shortlist ${title}"> Shortlist</label></div>
    <div class="preview"></div><p class="use"><b>Use when</b>${use}</p>`;
  const pick = card.querySelector('input');
  pick.checked = saved.has(id);
  pick.addEventListener('change', () => {
    if (pick.checked) saved.add(id);
    else saved.delete(id);
    try { localStorage.setItem('stackunfold-visual-shortlist', JSON.stringify([...saved])); } catch {}
    updateShortlist();
  });
  document.querySelector('#' + group + ' .specimens').append(card);
  cards.push(card);
  return card.querySelector('.preview');
}

function setupDemos() {
  const handoff = document.querySelector('#handoff');
  const send = handoff.querySelector('[data-send]');
  const dot = handoff.querySelector('.packet-path span');
  const status = handoff.querySelector('output');
  send.addEventListener('click', async () => {
    send.disabled = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dot.style.left = '100%';
      status.textContent = 'The router forwarded the packet. It arrived at the server.';
    } else {
      dot.style.left = '0%';
      status.textContent = 'The laptop sends the packet to its router.';
      await dot.animate([{left:'0%'},{left:'50%'}], {duration:480, easing:'ease-out'}).finished;
      dot.style.left = '50%';
      status.textContent = 'The router forwards it toward the server.';
      await dot.animate([{left:'50%'},{left:'50%',offset:.35},{left:'100%'}], {duration:800, easing:'ease-in-out'}).finished;
      dot.style.left = '100%';
      status.textContent = 'The packet arrived at the server.';
    }
    send.disabled = false;
  });
  const code = document.querySelector('#code-trace');
  const trace = {
    copy:'Output [2] · Left next: 2 until the pointer advances · Right next: 3',
    advance:'Output [2] · Left next: 5 · Right next: 3',
    recompare:'5 ≤ 3 is false. The next iteration copies 3 from the right half.',
  };
  code.querySelector('.code-buttons').addEventListener('click', event => {
    const line = event.target.closest('[data-line]');
    if (!line) return;
    code.querySelectorAll('[data-line]').forEach(button => button.setAttribute('aria-pressed', String(button === line)));
    code.querySelector('output').textContent = trace[line.dataset.line];
  });
  const memory = document.querySelector('#stack-memory');
  let count = 0;
  memory.querySelector('[data-mutate]').addEventListener('click', () => {
    count += 1;
    memory.querySelector('[data-value]').textContent = '{ count: ' + count + ' }';
    memory.querySelector('output').textContent = 'Reading b.count returns ' + count + '. Both variables refer to Object #7.';
  });
  const gap = document.querySelector('#byte-buffer');
  gap.querySelector('input[type=range]').addEventListener('input', ({target}) => {
    const recovered = Number(target.value);
    gap.querySelector('[data-recovered]').textContent = recovered + ' of 4';
    gap.querySelectorAll('[data-byte]').forEach(cell => {
      const index = Number(cell.dataset.byte);
      cell.dataset.state = recovered === 4 || index < 4 + recovered ? 'readable' : index < 8 ? 'missing' : 'held';
    });
    gap.querySelector('output').textContent = recovered === 4
      ? 'Readable 0–11. The gap is filled, so the waiting bytes can be read.'
      : 'Readable 0–' + (3 + recovered) + '. Bytes 8–11 are still waiting behind the gap.';
  });
}

const onlySaved = document.querySelector('#only-saved');
function updateShortlist() {
  const count = cards.filter(card => saved.has(card.id) && (!approvedView || approved.has(card.id))).length;
  document.querySelector('#shortlist-count').textContent = count + ' shortlisted';
  document.querySelector('#empty-list').hidden = !onlySaved.checked || count > 0;
  cards.forEach(card => {
    card.hidden = (approvedView && !approved.has(card.id)) || (onlySaved.checked && !saved.has(card.id));
  });
  document.querySelectorAll('main section').forEach(section => {
    section.hidden = !section.querySelector('.specimen:not([hidden])');
  });
}
for (const [group,id,title,source,selector,use,init,wide] of originals) {
  const preview = makeCard(group,id,title,names[source],use,wide);
  preview.innerHTML = '<p>Loading example…</p>';
  if (!approvedView || approved.has(id)) mountOriginal(preview,title,source,selector,init);
}
for (const [group,id,title,use,html] of demos) {
  makeCard(group,id,title,'New proposal',use,false).innerHTML = '<div class="demo">' + html + '</div>';
}
if (approvedView) {
  document.querySelector('#all-view').removeAttribute('aria-current');
  document.querySelector('#approved-view').setAttribute('aria-current', 'page');
  document.querySelector('.hero h1').innerHTML = 'Approved lesson <em>visuals</em>';
  document.querySelector('.hero p:not(.eyebrow)').textContent =
    approved.size + ' patterns to choose from when a lesson needs a diagram, interaction, or worked example.';
}
onlySaved.addEventListener('change', updateShortlist);
setupDemos();
updateShortlist();
