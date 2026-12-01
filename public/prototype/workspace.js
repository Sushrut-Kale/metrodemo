'use strict';

const byId = (id) => document.getElementById(id);
const API = '/api/prototype';
const statusLabels = {
  submitted: 'Pending review', reviewed: 'Reviewed', rejected: 'Rejected', confirmed: 'Community-confirmed',
  assigned: 'Assigned to civic officer', action_recorded: 'Action recorded', resolved: 'Independently resolved',
  reopened: 'Reopened', expired: 'Expired',
};
const categories = {
  broken_footpath: 'Broken footpath', broken_streetlight: 'Broken streetlight', access_barrier: 'Accessibility barrier',
  transit: 'Transit access', other: 'Other', unknown: 'Unknown',
};
const locations = {
  station_approach: 'Metro station approach', market_lane: 'Market lane', riverside_link: 'Riverside link',
};
const reportActions = {
  review: 'Approve observation', reject: 'Reject report', confirm: 'Confirm observation', assign: 'Assign case',
  record_action: 'Record corrective action', verify_closure: 'Verify closure', reopen: 'Reopen report',
};
const journeyActions = {
  heartbeat: 'Record heartbeat', check_in: 'Check in', yellow: 'Yellow Ping', red: 'Red SOS',
  expected_shutdown: 'Expected offline window', simulate_timeout: 'Simulate missed check-in',
  simulate_expiry: 'Simulate session expiry', reconnect: 'Reconnect', revoke_location: 'Revoke location permission',
  revoke_friend: 'Revoke trusted friend', end: 'End journey', acknowledge: 'Acknowledge latest alert',
};
const actorHelp = {
  resident: 'Create a report, track its progress or delete it.',
  neighbour: 'Confirm an observation after a reviewer approves it.',
  officer: 'Assign cases in the West ward and record the corrective action.',
  reviewer: 'Approve reports and independently verify or reopen closed cases.',
  outsider: 'East ward officers can view reviewed observations. West ward case actions are restricted.',
  friend: 'See current simulated friend alerts. Revoking access removes this view.',
  parent: 'See simulated Red SOS alerts only when the commuter opted in.',
};
const samples = {
  en: { description: 'A cracked footpath slab is uneven near the metro station entrance.', label: 'Describe the barrier' },
  mr: { description: 'मेट्रो स्थानकाच्या प्रवेशद्वाराजवळ पदपथाची फरशी फुटली आहे आणि पृष्ठभाग असमान आहे.', label: 'अडथळ्याचे वर्णन करा' },
  hi: { description: 'मेट्रो स्टेशन के प्रवेश द्वार के पास फुटपाथ की पटिया टूटी है और सतह ऊबड़-खाबड़ है।', label: 'बाधा का वर्णन करें' },
};

let state;
let useSample = false;
let inFlight = false;
let reportRequestId;

const time = (value) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(value);

function node(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function feedback(message, tone = '', target = 'feedback') {
  const status = byId(target);
  status.textContent = message;
  status.dataset.tone = tone;
  status.hidden = false;
}

function statusTag(text, stateName) {
  const tag = node('span', text, 'tag');
  if (stateName) tag.dataset.state = stateName;
  return tag;
}

function confirmAction(title, description, action) {
  const dialog = byId('confirmation');
  if (dialog.open) return Promise.resolve(false);
  byId('confirmation-title').textContent = title;
  byId('confirmation-description').textContent = description;
  byId('confirmation-action').textContent = action;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
  });
}

async function call(path, method = 'GET', body) {
  const response = await fetch(API + path, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The workspace request failed.');
  return result;
}

function actionButton(title, action) {
  const button = node('button', title, 'button quiet');
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

async function mutate(path, body, message, method = 'POST', target = 'feedback') {
  if (inFlight) return false;
  inFlight = true;
  byId('role').disabled = true;
  try {
    state = await call(path, method, body);
    render();
    if (message) feedback(message, '', target);
    return true;
  } catch (error) {
    feedback(navigator.onLine ? error.message : 'Offline. Reconnect and submit again.', 'error', target);
    if (state) byId('role').value = state.actor;
    return false;
  } finally {
    inFlight = false;
    byId('role').disabled = false;
  }
}

function reportCard(report) {
  const card = node('article', '', 'case');
  const header = node('div', '', 'case-header');
  const title = node('h3', report.summary);
  title.lang = report.locale;
  header.append(title, statusTag(statusLabels[report.status], report.status));
  card.append(header, node('p', categories[report.category] + ' · ' + locations[report.segment], 'muted'));
  if (report.observation) {
    const observation = node('p', report.observation);
    observation.lang = report.locale;
    card.append(observation);
  }
  if (report.unknowns.length) {
    const unknowns = node('p', 'Uncertain details: ');
    const details = node('span', report.unknowns.join(' · '));
    details.lang = report.locale;
    unknowns.append(details);
    card.append(unknowns);
  }
  const timeline = node('details');
  timeline.append(node('summary', 'Case history'));
  const history = node('ol');
  for (const entry of report.caseTimeline ?? report.timeline) {
    const detail = node('li');
    detail.append(node('span', statusLabels[entry.status] + ' · ' + time(entry.at)));
    if (entry.note) detail.append(node('p', entry.note));
    history.append(detail);
  }
  timeline.append(history);
  card.append(timeline);
  for (const transition of report.actions) {
    const form = node('form');
    let note;
    if (transition.noteRequired) {
      const label = node('label', reportActions[transition.action] + ' — evidence or reason');
      note = node('input');
      note.minLength = 8;
      note.maxLength = 300;
      note.required = true;
      label.append(note);
      form.append(label);
    }
    const button = node('button', reportActions[transition.action], 'button quiet');
    button.type = 'submit';
    form.append(button);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const ok = await mutate('/reports/' + report.id + '/action', {
        action: transition.action, note: note?.value.trim(),
      }, 'Report status updated.', 'POST', 'queue-feedback');
      if (ok) byId('cases-title').focus({ preventScroll: true });
    });
    card.append(form);
  }
  if (report.canDelete) {
    card.append(actionButton('Delete report', async () => {
      if (await confirmAction('Delete this report?', 'Its report and case history will be removed from this workspace.', 'Delete report')) {
        const ok = await mutate('/reports/' + report.id, undefined, 'Report deleted.', 'DELETE', 'queue-feedback');
        if (ok) byId('cases-title').focus({ preventScroll: true });
      }
    }));
  }
  return card;
}

function renderReports() {
  if (!state) return;
  const filter = byId('report-filter').value;
  const term = byId('report-search').value.trim().normalize().toLowerCase();
  const counts = { all: state.reports.length, actionable: 0, resolved: 0 };
  const filtered = state.reports.filter(report => {
    if (report.actions.length) counts.actionable++;
    if (report.status === 'resolved') counts.resolved++;
    if (filter === 'actionable' && !report.actions.length) return false;
    if (filter === 'open' && ['resolved', 'rejected', 'expired'].includes(report.status)) return false;
    if (['resolved', 'expired'].includes(filter) && report.status !== filter) return false;
    return !term || [report.summary, locations[report.segment], categories[report.category]]
      .some(value => value.normalize().toLowerCase().includes(term));
  });
  byId('total-count').textContent = counts.all;
  byId('action-count').textContent = counts.actionable;
  byId('resolved-count').textContent = counts.resolved;
  for (const button of document.querySelectorAll('[data-report-filter]')) {
    button.setAttribute('aria-pressed', String(filter === button.dataset.reportFilter));
  }
  const count = byId('report-count');
  count.hidden = !counts.all;
  count.textContent = filtered.length + ' of ' + counts.all + ' reports';
  const list = byId('reports');
  if (filtered.length) {
    list.replaceChildren(...filtered.slice().reverse().map(reportCard));
    return;
  }

  const empty = node('div', '', 'empty-state');
  if (term || filter !== 'all') {
    empty.append(node('p', 'No reports match these filters.', 'empty'));
    empty.append(actionButton('Clear filters', () => {
      byId('report-search').value = '';
      byId('report-filter').value = 'all';
      renderReports();
      byId('report-search').focus();
    }));
  } else {
    empty.append(node('p', 'No reports are visible to this account.', 'empty'));
    if (state.actor === 'resident') empty.append(actionButton('Create your first report', openReport));
  }
  list.replaceChildren(empty);
}

function renderRoutes() {
  if (!state) return;
  const preference = byId('preference').value;
  const relevant = {
    all: Object.keys(categories),
    access: ['broken_footpath', 'access_barrier', 'transit'],
    lighting: ['broken_streetlight'],
  }[preference];
  const confirmed = new Set(['confirmed', 'assigned', 'action_recorded', 'resolved', 'reopened']);
  const segments = Object.entries(locations);
  let observed = 0;
  const cards = segments.map(([segment, label]) => {
    const reports = state.reports.filter(report => report.segment === segment && relevant.includes(report.category)
      && confirmed.has(report.status)).reverse();
    const latest = reports.find(report => report.status !== 'resolved') ?? reports[0];
    const card = node('article');
    card.append(node('h3', label), statusTag(latest ? statusLabels[latest.status] : 'Unknown · no current verified observation', latest?.status));
    if (latest) {
      observed++;
      const description = node('p', latest.summary, 'muted');
      description.lang = latest.locale;
      card.append(description, node('p', 'Updated ' + time(latest.timeline.at(-1).at), 'muted'));
    }
    return card;
  });
  byId('route-coverage').textContent = observed + ' of ' + segments.length + ' segments with current observations';
  byId('routes').replaceChildren(...cards);
}

function renderJourney() {
  const view = state.journey;
  const container = byId('journey');
  byId('journey-form').hidden = state.actor !== 'resident' || view?.status === 'active';
  container.replaceChildren();
  if (!view) {
    container.append(node('p', 'No simulated journey is visible to this account.', 'empty'));
    return;
  }
  container.append(node('p', 'Journey ' + view.status + (view.connectionLost ? ' · connection lost' : ''), 'tag'));
  if (view.lastLocationAt) container.append(node('p', 'Last-known location timestamp: ' + time(view.lastLocationAt), 'muted'));
  if (view.expectedOfflineUntil) container.append(node('p', 'Expected offline until ' + time(view.expectedOfflineUntil), 'muted'));
  if (view.checkInDueAt) container.append(node('p', 'Check-in due ' + time(view.checkInDueAt), 'muted'));
  if (view.alerts.length) {
    const list = node('ul');
    for (const alert of view.alerts) {
      const title = alert.level === 'yellow' ? 'Yellow Ping' : 'Red SOS';
      list.append(node('li', title + ' · ' + state.actors[alert.recipient] + ' · ' + (alert.acknowledged ? 'Acknowledged' : 'Simulated pending acknowledgement')));
    }
    container.append(list);
  }
  const choices = state.actor === 'resident' && view.status === 'active'
    ? Object.keys(journeyActions).filter(action => action !== 'acknowledge')
    : view.alerts.some(alert => !alert.acknowledged) && state.actor !== 'resident' ? ['acknowledge'] : [];
  if (choices.length) {
    const buttons = node('div', '', 'actions');
    for (const action of choices) {
      buttons.append(actionButton(journeyActions[action], () => {
        void mutate('/journey/action', { action, requestId: crypto.randomUUID() }, 'Simulated journey updated.', 'POST', 'journey-feedback');
      }));
    }
    container.append(buttons);
  }
}

function render() {
  if (byId('role').options.length === 1) {
    byId('role').replaceChildren(...Object.entries(state.actors).map(([value, label]) => {
      const option = node('option', label);
      option.value = value;
      return option;
    }));
  }
  byId('role').disabled = false;
  byId('reset').disabled = false;
  byId('role').value = state.actor;
  byId('new-report').hidden = state.actor !== 'resident';
  byId('new-report').disabled = false;
  byId('note-link').hidden = state.actor !== 'resident';
  byId('expire-reports').hidden = state.actor !== 'resident' || state.reports.length === 0;
  byId('actor-hint').textContent = actorHelp[state.actor];
  byId('draft-help').textContent = state.aiAvailable
    ? 'Gemini can use an image and description to suggest an editable draft.'
    : 'Gemini is unavailable in this workspace. You can review and submit a manual report.';
  byId('draft').disabled = !state.aiAvailable;
  renderReports();
  const analytics = state.analytics;
  byId('analytics').replaceChildren();
  if (analytics) {
    const mean = analytics.meanTimeToAssignmentMs === null ? 'no assignments yet'
      : Math.round(analytics.meanTimeToAssignmentMs / 1000) + ' s mean to assignment';
    byId('analytics').append(node('p', 'Sandbox totals · ' + analytics.observed
      + ' reviewed · ' + analytics.independentlyResolved + ' independently resolved · ' + mean, 'muted'));
  }
  byId('private-note').hidden = state.actor !== 'resident';
  const savedNote = state.privateNote?.text ?? '';
  if (state.actor !== 'resident' || byId('note-text').dataset.saved !== savedNote) {
    byId('note-text').value = savedNote;
    byId('note-text').dataset.saved = savedNote;
  }
  byId('delete-note').hidden = !state.privateNote;
  renderRoutes();
  renderJourney();
}

function encodeImage(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mimeType: blob.type, data: reader.result.split(',')[1] });
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.readAsDataURL(blob);
  });
}

byId('locale').addEventListener('change', () => {
  const locale = byId('locale').value;
  byId('description-label').textContent = samples[locale].label;
  byId('description-label').lang = locale;
  byId('description').lang = locale;
});

byId('sample').addEventListener('click', () => {
  byId('description').value = samples[byId('locale').value].description;
  byId('category').value = 'broken_footpath';
  byId('summary').value = '';
  byId('observation').value = '';
  byId('unknowns').value = '';
  byId('image').value = '';
  byId('segment').value = 'station_approach';
  byId('sample-preview').hidden = false;
  byId('image-info').textContent = 'Synthetic footpath illustration selected.';
  useSample = true;
  reportRequestId = undefined;
});

byId('image').addEventListener('change', () => {
  const file = byId('image').files[0];
  useSample = false;
  byId('sample-preview').hidden = true;
  byId('image-info').textContent = file ? file.name : '';
});

byId('draft').addEventListener('click', async () => {
  if (!byId('description').reportValidity() || inFlight) return;
  inFlight = true;
  byId('draft').disabled = true;
  feedback('Generating editable draft…', '', 'report-feedback');
  try {
    let file = byId('image').files[0];
    if (useSample) {
      const response = await fetch('/prototype-assets/footpath-sample.png');
      if (!response.ok) throw new Error('Could not load the sample image.');
      file = await response.blob();
    }
    if (file && (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      throw new Error('Use a JPEG, PNG or WebP image up to 2 MB.');
    }
    const result = await call('/draft', 'POST', {
      locale: byId('locale').value,
      description: byId('description').value.trim(),
      ...(file ? { image: await encodeImage(file) } : {}),
    });
    byId('category').value = result.draft.category;
    byId('summary').value = result.draft.summary;
    byId('observation').value = result.draft.observation ?? '';
    byId('unknowns').value = result.draft.unknowns.join(', ');
    feedback('Draft generated by ' + result.model + '. Review and edit before submitting.', '', 'report-feedback');
    byId('category').focus();
  } catch (error) {
    feedback(navigator.onLine ? error.message : 'Offline. Your draft remains in the form.', 'error', 'report-feedback');
  } finally {
    inFlight = false;
    byId('draft').disabled = !state.aiAvailable;
  }
});

byId('report-form').addEventListener('input', () => { reportRequestId = undefined; });
byId('report-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  reportRequestId ??= crypto.randomUUID();
  const ok = await mutate('/reports', {
    requestId: reportRequestId,
    locale: byId('locale').value,
    segment: byId('segment').value,
    category: byId('category').value,
    summary: byId('summary').value.trim() || byId('description').value.trim().slice(0, 480),
    observation: byId('observation').value.trim() || null,
    unknowns: byId('unknowns').value.split(',').map(item => item.trim()).filter(Boolean),
    retentionHours: Number(byId('retention').value),
  }, null, 'POST', 'report-feedback');
  if (ok) {
    clearReportForm();
    byId('report-panel').close();
    byId('report-search').value = '';
    byId('report-filter').value = 'all';
    renderReports();
    feedback('Report submitted. Switch to the West ward reviewer to review it.', '', 'queue-feedback');
    byId('cases-title').focus();
  }
});

function clearReportForm() {
  byId('report-form').reset();
  byId('locale').dispatchEvent(new Event('change'));
  byId('image-info').textContent = '';
  byId('report-feedback').hidden = true;
  byId('sample-preview').hidden = true;
  useSample = false;
  reportRequestId = undefined;
}

function openReport() {
  if (!state || state.actor !== 'resident' || inFlight) return;
  byId('report-panel').showModal();
}

byId('new-report').addEventListener('click', openReport);
byId('report-search').addEventListener('input', renderReports);
byId('report-filter').addEventListener('change', renderReports);
for (const button of document.querySelectorAll('[data-report-filter]')) {
  button.addEventListener('click', () => {
    byId('report-filter').value = button.dataset.reportFilter;
    renderReports();
    byId('cases-title').focus();
  });
}

const navigation = document.querySelector('.sidebar-nav');
const menuToggle = byId('menu-toggle');
menuToggle.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', String(menuToggle.getAttribute('aria-expanded') === 'false'));
});
function syncNavigation() {
  const current = location.hash || '#overview';
  for (const link of navigation.querySelectorAll('a')) {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
navigation.addEventListener('click', event => {
  if (!event.target.closest('a')) return;
  if (menuToggle.getAttribute('aria-expanded') === 'true') {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.focus({ preventScroll: true });
  }
});
window.addEventListener('hashchange', syncNavigation);
syncNavigation();

byId('role').addEventListener('change', async () => {
  const actor = byId('role').value;
  if (await mutate('/actor', { actor }, 'Active account: ' + state.actors[actor] + '.')) {
    for (const target of ['queue-feedback', 'journey-feedback', 'note-feedback']) byId(target).hidden = true;
  }
});
byId('preference').addEventListener('change', renderRoutes);
byId('expire-reports').addEventListener('click', () => { void mutate('/simulate-report-expiry', {}, 'Report expiry simulated. Route coverage updated.', 'POST', 'queue-feedback'); });
byId('reset').addEventListener('click', async () => {
  if (!await confirmAction('Reset the workspace?', 'All reports, notes and the simulated journey in this workspace will be removed.', 'Reset workspace')) return;
  if (await mutate('/reset', {}, 'Workspace reset.')) {
    clearReportForm();
    byId('report-search').value = '';
    byId('report-filter').value = 'all';
    byId('note-text').value = '';
    for (const target of ['queue-feedback', 'journey-feedback', 'note-feedback']) byId(target).hidden = true;
    renderReports();
  }
});
byId('journey-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void mutate('/journey', { shareWithFriend: byId('consent-friend').checked, shareRedWithParent: byId('consent-parent').checked }, 'Simulated journey started.', 'POST', 'journey-feedback');
});
byId('private-note-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void mutate('/private-note', { text: byId('note-text').value.trim() }, 'Private note saved in this sandbox.', 'POST', 'note-feedback');
});
byId('delete-note').addEventListener('click', async () => {
  if (await confirmAction('Delete the private note?', 'The saved note will be removed from this workspace.', 'Delete note')) {
    const ok = await mutate('/private-note', undefined, 'Private note deleted.', 'DELETE', 'note-feedback');
    if (ok) byId('note-text').focus({ preventScroll: true });
  }
});
window.addEventListener('offline', () => feedback('Offline. Report actions require a connection and are never queued.', 'error'));
window.addEventListener('online', () => feedback('Back online. You can retry an unfinished action.'));

call('/state').then((result) => {
  state = result;
  render();
  feedback('Sandbox workspace ready. Synthetic accounts can be switched here.');
}).catch((error) => feedback('Could not open the sandbox. Reload to try again. ' + error.message, 'error'));
