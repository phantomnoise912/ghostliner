// Серверная функция Vercel. Секретный ключ остаётся на сервере.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Метод не поддерживается' });
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return res.status(500).json({ error: 'Сервер не настроен' });

  const b = req.body || {};
  const s = v => String(v || '');
  let fn, args;
  if (b.action === 'register') {
    const birth = s(b.birth).split('.').reverse().join('-');
    fn = 'register_user';
    args = { p_email: s(b.email), p_phone: s(b.phone), p_password: s(b.password), p_birth: birth || null, p_city: s(b.city), p_tg: s(b.tg) };
  } else if (b.action === 'login') {
    fn = 'check_login';
    args = { p_login: s(b.login), p_password: s(b.password) };
  } else if (b.action === 'password') {
    fn = 'change_password';
    args = { p_login: s(b.login), p_old: s(b.password), p_new: s(b.newPassword) };
  } else return res.status(400).json({ error: 'Неизвестное действие' });

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    const data = await r.json();
    if (!r.ok) {
      if (data.code === '23505') return res.status(409).json({ error: 'Аккаунт с таким email или телефоном уже есть' });
      if (data.code === 'P0001') return res.status(400).json({ error: data.message });
      console.error(data.code, data.message);
      return res.status(500).json({ error: 'Ошибка сервера' });
    }
    if (!data) return res.status(401).json({ error: 'Неверные данные или вход временно заблокирован' });
    return res.status(200).json({ user: data });
  } catch (e) {
    console.error(e.message);
    return res.status(500).json({ error: 'Ошибка сервера' });
  }
};
