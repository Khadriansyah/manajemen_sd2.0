/* ============================================
   SIAKAD SD Lite — Supabase REST Client
   ============================================ */

// ---- Configuration ----
const SUPABASE_URL = 'https://vunmcjmjlimijwvtzial.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wcg4hMFtPBTY3U1xeblOmw_sOCsXguF';

// ---- Column Name Conversion ----
function camelToSnake(str) {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

function snakeToCamel(str) {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function objToSnake(obj) {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[camelToSnake(key)] = value;
  }
  return result;
}

function objToCamel(obj) {
  if (!obj) return obj;
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[snakeToCamel(key)] = value;
  }
  return result;
}

// Strip auto-generated fields before sending to Supabase
function prepareForDB(obj) {
  const snake = objToSnake(obj);
  delete snake.created_at;
  delete snake.updated_at;
  return snake;
}

// ---- Supabase REST Client ----
const SupabaseClient = {
  _headers() {
    return {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    };
  },

  async fetchAll(table) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&order=created_at.asc`, {
      headers: this._headers()
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`GET ${table} failed (${res.status}): ${body}`);
    }
    return await res.json();
  },

  async insert(table, data) {
    const payload = Array.isArray(data) ? data : [data];
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`INSERT ${table} failed (${res.status}): ${body}`);
    }
    return await res.json();
  },

  async update(table, id, data) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: this._headers(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`UPDATE ${table} (${id}) failed (${res.status}): ${body}`);
    }
    return await res.json();
  },

  async delete(table, id) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this._headers()
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`DELETE ${table} (${id}) failed (${res.status}): ${body}`);
    }
  },

  async deleteWhere(table, filters) {
    let url = `${SUPABASE_URL}/rest/v1/${table}?`;
    const params = Object.entries(filters).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`);
    url += params.join('&');
    const res = await fetch(url, {
      method: 'DELETE',
      headers: this._headers()
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`DELETE WHERE ${table} failed (${res.status}): ${body}`);
    }
  },

  // Test connection
  async ping() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/teachers?select=id&limit=1`, {
      headers: this._headers()
    });
    return res.ok;
  }
};
