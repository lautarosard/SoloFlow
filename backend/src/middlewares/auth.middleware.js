import { supabase } from '../config/supabase.js';

function unauthorized(res, message) {
  return res.status(401).json({ status: 'error', data: { message } });
}

/**
 * Validates the Supabase access token sent as `Authorization: Bearer <token>`,
 * makes sure a matching row exists in public.users (so inserts into `clients`
 * never violate the user_id foreign key) and exposes it as `req.user`.
 */
export async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (!/^Bearer$/i.test(scheme || '') || !token) {
      return unauthorized(res, 'Token de autenticación requerido');
    }

    const { data, error } = await supabase.auth.getUser(token);
    const authUser = data?.user;
    if (error || !authUser) {
      return unauthorized(res, 'Token de autenticación inválido o expirado');
    }

    const email = authUser.email;
    const name =
      (typeof authUser.user_metadata?.name === 'string' && authUser.user_metadata.name.trim()) ||
      (email ? email.split('@')[0] : 'Usuario');

    // Idempotent: insert on first sight, never overwrite an existing profile
    // (name/role_title may have been edited by the user afterwards).
    const { error: upsertError } = await supabase
      .from('users')
      .upsert(
        { id: authUser.id, email, name, role_title: 'Freelancer' },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    if (upsertError) {
      throw new Error(`Error al sincronizar el usuario: ${upsertError.message}`);
    }

    req.user = { id: authUser.id, email, name };
    return next();
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      data: { message: error.message || 'Error de autenticación' }
    });
  }
}
