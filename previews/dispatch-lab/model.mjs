// Entirely synthetic. A grid unit represents 100 m of straight-line distance.
// No coordinates, accounts, notifications or data from the live application.
export const services = {
  battery: { name: 'بطارية', tool: 'كيبل بطارية', icon: 'battery' },
  tire: { name: 'بنشر', tool: 'عدة تبديل', icon: 'wheel' },
  fuel: { name: 'وقود', tool: 'عبوة وقود', icon: 'fuel' },
};

export function createScenario(id = 'together') {
  const requests = [
    { id: 'r1', name: 'طلب البطارية', service: 'battery', x: 38, y: 55 },
    { id: 'r2', name: 'طلب البنشر', service: 'tire', x: 57, y: 48 },
    { id: 'r3', name: 'طلب الوقود', service: 'fuel', x: 70, y: 74 },
  ];
  const helpers = [
    { id: 'h1', name: 'سامر', x: 45, y: 40, skills: ['battery', 'tire'], available: true, cooldown: false },
    { id: 'h2', name: 'ليان', x: 25, y: 43, skills: ['battery'], available: true, cooldown: false },
    { id: 'h3', name: 'أمير', x: 77, y: 60, skills: ['fuel'], available: true, cooldown: false },
    { id: 'h4', name: 'نور', x: 17, y: 78, skills: ['battery'], available: false, cooldown: false },
    { id: 'h5', name: 'رامي', x: 90, y: 20, skills: ['tire'], available: true, cooldown: false },
    { id: 'h6', name: 'سلمى', x: 61, y: 19, skills: ['fuel', 'tire'], available: true, cooldown: true },
  ];
  if (id === 'empty') helpers.forEach(helper => { helper.available = false; });
  return { requests: id === 'single' ? requests.slice(0, 1) : requests, helpers };
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) / 10;
}

export function eligibility(request, helper, radius, declined = []) {
  if (!helper.available) return 'busy';
  if (declined.includes(`${request.id}:${helper.id}`)) return 'declined';
  if (helper.cooldown) return 'cooldown';
  if (!helper.skills.includes(request.service)) return 'equipment';
  if (distance(request, helper) > radius) return 'distance';
  return 'eligible';
}

function candidates(request, helpers, radius, declined) {
  return helpers.filter(helper => eligibility(request, helper, radius, declined) === 'eligible')
    .map(helper => ({ requestId: request.id, helperId: helper.id, km: distance(request, helper) }))
    .sort((a, b) => a.km - b.km || a.helperId.localeCompare(b.helperId));
}

function result(assignments, requests) {
  return {
    assignments,
    count: assignments.length,
    totalKm: assignments.reduce((sum, assignment) => sum + assignment.km, 0),
    unmatched: requests.filter(request => !assignments.some(a => a.requestId === request.id)).map(r => r.id),
  };
}

// Fair baseline: same eligibility and one request per helper. Processes requests
// in their displayed order, choosing the nearest remaining eligible helper.
export function nearestFirst(requests, helpers, radius, declined = []) {
  const used = new Set();
  const assignments = [];
  for (const request of requests) {
    const candidate = candidates(request, helpers, radius, declined).find(item => !used.has(item.helperId));
    if (candidate) { assignments.push(candidate); used.add(candidate.helperId); }
  }
  return result(assignments, requests);
}

// Exact bounded assignment search, not a prediction or production dispatcher.
// Lexicographic objective: maximize matched requests, then minimize total km.
// Stable ID ordering resolves ties. A helper can receive only one suggestion.
export function optimize(requests, helpers, radius, declined = []) {
  if (requests.length > 6 || helpers.length > 10) throw new RangeError('Local lab supports at most 6 requests and 10 helpers.');
  if (!Number.isFinite(radius) || radius < 0) throw new RangeError('Radius must be a non-negative finite number.');
  const ordered = [...requests].sort((a, b) => a.id.localeCompare(b.id));
  const options = ordered.map(request => candidates(request, helpers, radius, declined));
  let best = result([], requests);
  let bestKey = '';
  function visit(index, used, assignments, km) {
    if (assignments.length + ordered.length - index < best.count) return;
    if (index === ordered.length) {
      const key = assignments.map(a => `${a.requestId}:${a.helperId}`).join('|');
      const more = assignments.length > best.count;
      const equal = assignments.length === best.count;
      const shorter = km < best.totalKm - 1e-9;
      const tie = Math.abs(km - best.totalKm) < 1e-9 && key < bestKey;
      if (more || (equal && (shorter || tie))) {
        best = result([...assignments], requests); bestKey = key;
      }
      return;
    }
    for (const option of options[index]) {
      if (used.has(option.helperId)) continue;
      used.add(option.helperId); assignments.push(option);
      visit(index + 1, used, assignments, km + option.km);
      assignments.pop(); used.delete(option.helperId);
    }
    visit(index + 1, used, assignments, km);
  }
  visit(0, new Set(), [], 0);
  return best;
}
