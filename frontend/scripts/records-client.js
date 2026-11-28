/* Translate account record API responses into the existing diary model. */
(function (root) {
  const record = value => ({
    id: value.id, text: value.text, recordDate: value.record_date,
    version: value.version, favorite: value.favorite,
    createdAt: value.created_at, updatedAt: value.updated_at,
    analysis: value.analysis,
  });
  const url = id => `/api/records/${encodeURIComponent(id)}`;
  const send = (path, method, body) => root.MomentAuth.request(path, {
    method, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  root.MomentRecords = {
    list: async () => (await root.MomentAuth.request('/api/records')).records.map(record),
    create: async entry => record(await send('/api/records', 'POST', {
      record_id: entry.id, text: entry.text, record_date: entry.recordDate,
      favorite: !!entry.favorite,
    })),
    update: async entry => record(await send(url(entry.id), 'PUT', {
      text: entry.text, record_date: entry.recordDate, expected_version: entry.version,
    })),
    favorite: async (id, favorite) => record(await send(`${url(id)}/favorite`, 'PATCH', { favorite })),
    deleteImpact: id => root.MomentAuth.request(`${url(id)}/delete-impact`),
    remove: (id, confirmCardDeletion = false) => send(`${url(id)}?confirm_card_deletion=${confirmCardDeletion}`, 'DELETE'),
    removeAll: (confirmCardDeletion = false) => send(`/api/records?confirm_card_deletion=${confirmCardDeletion}`, 'DELETE'),
    importRecords: entries => send('/api/records/import', 'POST', { entries }),
  };
})(globalThis);
