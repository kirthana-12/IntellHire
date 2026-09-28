import { supabase } from "../lib/supabase";

/* =========================
   SIGN UP
========================= */

export async function signUp(
  email: string,
  password: string
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  return { data, error };
}

/* =========================
   SIGN IN
========================= */

export async function signIn(
  email: string,
  password: string
) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  return { data, error };
}

/* =========================
   FORGOT PASSWORD
========================= */

export async function resetPassword(
  email: string,
  resetPath:
    | "/hr/reset-password"
    | "/candidate/reset-password"
) {
  const redirectTo =
    `${window.location.origin}${resetPath}`;

  const { data, error } =
    await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo,
      }
    );

  return { data, error };
}

/* =========================
   UPDATE PASSWORD
========================= */

export async function updatePassword(
  password: string
) {
  const { data, error } =
    await supabase.auth.updateUser({
      password,
    });

  return { data, error };
}

/* =========================
   SIGN OUT
========================= */

export async function signOut() {
  const { error } =
    await supabase.auth.signOut();

  return { error };
}