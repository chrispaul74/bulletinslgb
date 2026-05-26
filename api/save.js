export const config = {
  api: {
    bodyParser: false,
    sizeLimit: '10mb',
  },
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const APPS_SCRIPT_URL = 'https://script.google.com/a/macros/ecolint.ch/s/AKfycby9WkG-lxXPL6WCkcJjiBhoaxCQNgeMnvRc0XBHpHiIVRazmaSepqThHaWtqqJ4yTNr/exec';

  try {
    if (req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const rawBody = Buffer.concat(chunks).toString('utf-8');
      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: rawBody
      });
      const text = await response.text();
      try {
        return res.status(200).json(JSON.parse(text));
      } catch {
        return res.status(200).json({ success: true, raw: text.substring(0, 200) });
      }
    }

    if (req.method === 'GET') {
      const params = new URLSearchParams();
      if (req.query.schoolId) params.set('schoolId', req.query.schoolId);
      if (req.query.action)   params.set('action', req.query.action);
      const url = `${APPS_SCRIPT_URL}?${params.toString()}`;
      const response = await fetch(url);
      const text = await response.text();
      try {
        return res.status(200).json(JSON.parse(text));
      } catch {
        return res.status(500).json({ success: false, error: 'Invalid JSON from Apps Script', raw: text.substring(0, 200) });
      }
    }
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
