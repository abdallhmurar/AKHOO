import { createScenario, services, distance, eligibility, optimize, nearestFirst } from './model.mjs';

const icons = {
  battery: '<rect x="3" y="7" width="17" height="10" rx="2"/><path d="M20 10h2v4h-2M6 12h4m-2-2v4m6-2h3"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="m6 6 4 4m4 4 4 4M6 18l4-4m4-4 4-4"/>',
  fuel: '<path d="M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M2 21h15M5 10h9m3-5 4 4v9a2 2 0 0 1-4 0v-4h-2M19 7v4h2"/>',
  route: '<circle cx="5" cy="6" r="3"/><circle cx="19" cy="18" r="3"/><path d="M8 6h8a4 4 0 0 1 0 8H8a4 4 0 0 0 0 8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 3v7h7"/>',
  flask: '<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2L14 9V3M8 14h8"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.info}</svg>`;
document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
const $ = id => document.getElementById(id);
let state = createScenario();
let selected = 'r1';
let declined = [];
let plan;
let baseline;
let replayTimer;
const radius = () => Number($('radius').value);
const km = value => `${value.toFixed(1)} كم`;
const helperName = id => state.helpers.find(h => h.id === id)?.name;
const reasons = { busy: 'مشغول حاليًا', declined: 'اعتذر عن هالطلب', cooldown: 'وصله تنبيه قبل شوي', equipment: 'ما معه العدة المطلوبة', distance: 'أبعد من مسافة البحث', eligible: 'مؤهّل لهالطلب' };

function helperControls() {
  $('helper-controls').innerHTML = state.helpers.map(h => `<div class="helper-control"><span class="avatar" aria-hidden="true">${h.name[0]}</span><div class="who"><strong>${h.name}</strong><small>${h.skills.map(s => services[s].name).join(' · ')}</small></div><button class="toggle" role="switch" aria-checked="${h.available}" aria-label="توفّر ${h.name}" data-helper="${h.id}"></button></div>`).join('');
}

function calculate() {
  plan = optimize(state.requests, state.helpers, radius(), declined);
  baseline = nearestFirst(state.requests, state.helpers, radius(), declined);
  $('radius-value').textContent = `${radius()} كم`;
  $('radius').setAttribute('aria-valuetext', `${radius()} كيلومتر`);
  $('smart-count').textContent = `${plan.count} من ${state.requests.length}`;
  $('baseline-count').textContent = `${baseline.count} من ${state.requests.length}`;
  if (!plan.count) {
    $('insight').textContent = 'حاليًا ما في مساعد مؤهّل ضمن هالمسافة. بنوضّح لصاحب الطلب إنه لسه ما لقينا حدا؛ ما بنوعده بوصول مساعدة.';
  } else if (plan.count > baseline.count) {
    $('insight').textContent = `بهالمثال لقينا اقتراحات لـ ${plan.count} طلبات بدل ${baseline.count}، لأننا وزّعنا المساعدين على الطلبات مع بعض. الترشيح لسه بحاجة موافقة المساعد.`;
  } else {
    $('insight').textContent = `الطريقتين غطّوا نفس العدد بهالظروف. مجموع مسافات التوزيع: ${km(plan.totalKm)}، وللأقرب بالترتيب: ${km(baseline.totalKm)}. هاي مسافات توضيحية فقط.`;
  }
  renderSelection();
}

function renderSelection() {
  $('request-tabs').innerHTML = state.requests.map(r => `<button data-request="${r.id}" aria-pressed="${r.id === selected}">${icon(services[r.service].icon)}${services[r.service].name}</button>`).join('');
  $('markers').innerHTML = state.requests.map(r => `<button class="pin request ${r.id === selected ? 'active' : ''}" data-request="${r.id}" style="left:${r.x}%;top:${r.y}%" aria-label="تفاصيل ${r.name}" aria-pressed="${r.id === selected}"><span class="dot">${icon(services[r.service].icon)}</span><small>${services[r.service].name}</small></button>`).join('') + state.helpers.map(h => `<div class="pin helper ${!h.available || h.cooldown ? 'unavailable' : ''}" style="left:${h.x}%;top:${h.y}%" aria-hidden="true"><span class="dot">${h.name[0]}</span><small>${h.name}</small></div>`).join('');
  $('connections').innerHTML = plan.assignments.map(a => {
    const r = state.requests.find(item => item.id === a.requestId);
    const h = state.helpers.find(item => item.id === a.helperId);
    return `<path class="route ${a.requestId === selected ? 'selected' : ''}" pathLength="100" d="M${r.x} ${r.y} Q${r.x} ${h.y} ${h.x} ${h.y}"/>`;
  }).join('');
  const request = state.requests.find(r => r.id === selected);
  const assignment = plan.assignments.find(a => a.requestId === selected);
  const helper = assignment && state.helpers.find(h => h.id === assignment.helperId);
  const old = baseline.assignments.find(a => a.requestId === selected);
  let explanation = '';
  if (assignment && old && assignment.helperId !== old.helperId) {
    explanation = `الأقرب بالترتيب اختار ${helperName(old.helperId)}. التوزيع مع بعض اختار ${helper.name} بعد ما حسب احتياجات باقي الطلبات.`;
  } else if (assignment && !old) {
    explanation = 'هالطلب ما ضلّ له مساعد بطريقة الأقرب بالترتيب. حساب الطلبات مع بعض وفّر له هالترشيح.';
  } else if (assignment) {
    explanation = 'الطريقتين اختاروا نفس المساعد لهالطلب. متاح، معه العدة، وضمن المسافة.';
  }
  const card = helper ? `<div class="suggestion"><span class="avatar" aria-hidden="true">${helper.name[0]}</span><div class="suggestion-text"><strong>بنرشّح ${helper.name} للفزعة</strong><small>العدة: ${services[request.service].tool} · على بُعد ${km(assignment.km)}</small></div><span class="pill">اقتراح فقط</span></div><p class="explanation">${explanation}</p><div class="detail-actions"><button class="secondary" id="decline">جرّب: اعتذار ${helper.name}</button><button class="secondary" id="expand" ${radius() >= 8 ? 'disabled' : ''}>وسّع البحث +1 كم</button></div>` : `<div class="suggestion empty"><span class="avatar">${icon('info')}</span><div><strong>لسه ما لقينا حدا لهالطلب</strong><p>ممكن توسّع البحث أو تغيّر توفّر المساعدين.</p></div></div><div class="detail-actions"><button class="secondary" id="expand" ${radius() >= 8 ? 'disabled' : ''}>وسّع البحث +1 كم</button></div>`;
  const candidates = [...state.helpers].sort((a, b) => distance(request, a) - distance(request, b)).map(h => {
    const status = eligibility(request, h, radius(), declined);
    const chosen = h.id === helper?.id;
    const otherAssignment = plan.assignments.find(a => a.helperId === h.id && a.requestId !== selected);
    const reason = chosen ? 'متاح ومعه العدة — المرشّح المقترح' : status === 'eligible' && otherAssignment ? 'مقترح لطلب ثاني' : reasons[status];
    return `<div class="candidate ${chosen ? 'chosen' : ''}"><span class="status-dot" aria-hidden="true"></span><b>${h.name}</b><span class="reason">${reason}</span><span class="distance">${km(distance(request, h))}</span></div>`;
  }).join('');
  $('request-detail').innerHTML = card + `<div class="candidates" aria-label="ليش اخترنا أو استبعدنا كل مساعد">${candidates}</div>`;
}

function replay() {
  clearTimeout(replayTimer);
  $('map').classList.remove('replay');
  calculate();
  requestAnimationFrame(() => {
    $('map').classList.add('replay');
    replayTimer = setTimeout(() => $('map').classList.remove('replay'), 1250);
  });
}

$('helper-controls').addEventListener('click', event => {
  const button = event.target.closest('[data-helper]');
  if (!button) return;
  const helper = state.helpers.find(h => h.id === button.dataset.helper);
  helper.available = !helper.available;
  button.setAttribute('aria-checked', String(helper.available));
  calculate();
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-request]');
  if (!button) return;
  selected = button.dataset.request;
  const fromMap = button.classList.contains('pin');
  renderSelection();
  // The selected button was replaced; keep keyboard focus on the new button.
  document.querySelector(`${fromMap ? '#markers' : '#request-tabs'} [data-request="${selected}"]`).focus({ preventScroll: true });
});
$('request-detail').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.id === 'decline') {
    const assignment = plan.assignments.find(a => a.requestId === selected);
    if (assignment) declined.push(`${selected}:${assignment.helperId}`);
    replay();
    $('request-tabs').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  } else if (button?.id === 'expand') {
    $('radius').value = Math.min(8, radius() + 1);
    replay();
    $('radius').focus({ preventScroll: true });
  }
});
$('radius').addEventListener('input', calculate);
$('scenario').addEventListener('change', () => {
  state = createScenario($('scenario').value); selected = 'r1'; declined = [];
  helperControls(); replay();
});
$('run').addEventListener('click', () => {
  replay();
  if (window.innerWidth <= 700) {
    $('map-title').closest('section').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }
});
$('reset').addEventListener('click', () => {
  $('scenario').value = 'together'; $('radius').value = 3;
  state = createScenario(); selected = 'r1'; declined = [];
  helperControls(); replay();
});
helperControls(); calculate();
