// The owner pass holds a random level key. Only a password-wrapped copy of
// that key persists locally. A guest receives the current room, never this key.
const utf = new TextEncoder();
const from64 = (s) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (x) =>
    x.charCodeAt(0),
  );
const as64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
async function derive(password, salt) {
  const base = await crypto.subtle.importKey(
    "raw",
    utf.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(password, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    from64(pass),
  );
  return JSON.stringify({ salt: as64(salt), iv: as64(iv), body: as64(body) });
}
export async function unseal(password, blob) {
  const { salt, iv, body } = JSON.parse(blob);
  const key = await derive(password, from64(salt));
  return as64(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: from64(iv) },
      key,
      from64(body),
    ),
  );
}
export async function openLevels(pass, pack) {
  const key = await crypto.subtle.importKey(
    "raw",
    from64(pass),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: from64(pack.iv) },
    key,
    from64(pack.body),
  );
  return JSON.parse(new TextDecoder().decode(data));
}
