type CookieOptions = Record<string, unknown>;

// Substituto em memória do `cookies()` de `next/headers`, que só funciona dentro de um
// request real do Next. Guarda também as opções passadas em `set` para os testes
// conferirem httpOnly/maxAge/etc.
export const cookieJar = {
  values: new Map<string, { value: string; options: CookieOptions }>(),

  clear() {
    this.values.clear();
  },

  store() {
    return {
      get: (name: string) => {
        const entry = cookieJar.values.get(name);

        return entry ? { name, value: entry.value } : undefined;
      },
      set: (name: string, value: string, options: CookieOptions = {}) => {
        cookieJar.values.set(name, { value, options });
      },
    };
  },
};
