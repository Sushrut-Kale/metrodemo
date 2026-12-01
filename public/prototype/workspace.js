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

function feedback(message, tone = '') {
  byId('feedback').textContent = message;
  byId('feedback').dataset.tone = tone;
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

async function mutate(path, body, message, method = 'POST') {
  if (inFlight) return false;
  inFlight = true;
  byId('role').disabled = true;
  try {
    state = await call(path, method, body);
    render();
    feedback(message);
    return true;
  } catch (error) {
    feedback(navigator.onLine ? error.message : 'Offline. Reconnect and submit again.', 'error');
    if (state) byId('role').value = state.actor;
    return false;
  } finally {
    inFlight = false;
    byId('role').disabled = false;
  }
}

function reportCard(report) {
  const card = node('article', '', 'case');
  const title = node('h4', report.summary);
  title.lang = report.locale;
  card.append(node('p', statusLabels[report.status], 'tag'), title, node('p', locations[report.segment], 'muted'));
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
      const ok = await mutate('/reports/' + report.id + '/action', { action: transition.action, note: note?.value.trim() }, 'Report status updated.');
      if (ok) byId('role').focus();
    });
    card.append(form);
  }
  if (report.canDelete) {
    card.append(actionButton('Delete report', async () => {
      if (window.confirm('Delete this simulated report and its case history?')) {
        await mutate('/reports/' + report.id, undefined, 'Report deleted.', 'DELETE');
      }
    }));
  }
  return card;
}

function renderRoutes() {
  if (!state) return;
  const preference = byId('preference').value;
  const relevant = {
    all: Object.keys(categories),
    access: ['broken_footpath', 'access_barrier', 'transit'],
    lighting: ['broken_streetlight'],
  }[preference];
  byId('routes').replaceChildren(...Object.entries(locations).map(([segment, label]) => {
    const reports = state.reports.filter(report => report.segment === segment && relevant.includes(report.category));
    const confirmed = new Set(['confirmed', 'assigned', 'action_recorded', 'resolved', 'reopened']);
    const active = reports.slice().reverse().find(report => confirmed.has(report.status) && report.status !== 'resolved');
    const latest = active ?? reports.slice().reverse().find(report => report.status === 'resolved');
    const card = node('article', '', 'route-card');
    card.append(node('p', latest ? statusLabels[latest.status] : 'Unknown · no current verified observation', 'tag'), node('h3', label));
    if (latest) {
      const description = node('p', latest.summary);
      description.lang = latest.locale;
      card.append(description, node('p', 'Updated ' + time(latest.timeline.at(-1).at), 'muted'));
    }
    return card;
  }));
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
        void mutate('/journey/action', { action, requestId: crypto.randomUUID() }, 'Simulated journey updated.');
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
  byId('report-panel').hidden = state.actor !== 'resident';
  byId('expire-reports').hidden = state.actor !== 'resident' || state.reports.length === 0;
  byId('actor-hint').textContent = actorHelp[state.actor];
  byId('draft-help').textContent = state.aiAvailable
    ? 'Gemini can use an image and description to suggest an editable draft.'
    : 'Gemini is unavailable in this workspace. You can review and submit a manual report.';
  byId('draft').disabled = !state.aiAvailable;
  const reports = byId('reports');
  reports.className = 'case-list';
  reports.replaceChildren(...(state.reports.length ? state.reports.slice().reverse().map(reportCard) : [node('p', 'No reports are visible to this account.', 'empty')]));
  const analytics = state.analytics;
  byId('analytics').replaceChildren();
  if (analytics) {
    const mean = analytics.meanTimeToAssignmentMs === null ? 'no assignments yet'
      : Math.round(analytics.meanTimeToAssignmentMs / 1000) + ' s mean to assignment';
    byId('analytics').append(node('p', 'Sandbox totals · ' + analytics.observed
      + ' reviewed · ' + analytics.independentlyResolved + ' independently resolved · ' + mean, 'muted'));
  }
  byId('private-note').hidden = state.actor !== 'resident';
  byId('note-text').value = state.privateNote?.text ?? '';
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
  feedback('Generating editable draft…');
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
    feedback('Draft generated by ' + result.model + '. Review and edit before submitting.');
    byId('category').focus();
  } catch (error) {
    feedback(navigator.onLine ? error.message : 'Offline. Your draft remains in the form.', 'error');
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
  }, 'Report submitted. Switch to the West ward reviewer to review it.');
  if (ok) {
    clearReportForm();
    byId('report-title').tabIndex = -1;
    byId('report-title').focus();
  }
});

function clearReportForm() {
  byId('report-form').reset();
  byId('locale').dispatchEvent(new Event('change'));
  byId('image-info').textContent = '';
  byId('sample-preview').hidden = true;
  useSample = false;
  reportRequestId = undefined;
}

byId('role').addEventListener('change', async () => {
  const actor = byId('role').value;
  await mutate('/actor', { actor }, 'Active account: ' + state.actors[actor] + '.');
});
byId('preference').addEventListener('change', renderRoutes);
byId('expire-reports').addEventListener('click', () => { void mutate('/simulate-report-expiry', {}, 'Report expiry simulated. Route coverage updated.'); });
byId('reset').addEventListener('click', async () => {
  if (window.confirm('Reset this synthetic workspace and remove its reports and journey?')) {
    if (await mutate('/reset', {}, 'Workspace reset.')) clearReportForm();
  }
});
byId('journey-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void mutate('/journey', { shareWithFriend: byId('consent-friend').checked, shareRedWithParent: byId('consent-parent').checked }, 'Simulated journey started.');
});
byId('private-note-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void mutate('/private-note', { text: byId('note-text').value.trim() }, 'Private note saved in this sandbox.');
});
byId('delete-note').addEventListener('click', () => {
  void mutate('/private-note', undefined, 'Private note deleted.', 'DELETE');
});
window.addEventListener('offline', () => feedback('Offline. Report actions require a connection and are never queued.', 'error'));
window.addEventListener('online', () => feedback('Back online. You can retry an unfinished action.'));

call('/state').then((result) => {
  state = result;
  render();
  feedback('Sandbox workspace ready. Synthetic accounts can be switched here.');
}).catch((error) => feedback('Could not open the sandbox. Reload to try again. ' + error.message, 'error'));
