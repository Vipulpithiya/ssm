/** Checks the identifier format used by the database icon fields. */
export function isDatabaseIconName(value: string): boolean
{
    return /^[A-Z][A-Za-z0-9]*Icon$/u.test(value);
}

/** Resolves the exact legacy class pair still present in existing rows. */
export function resolveDatabaseIconName(value: string): string | null
{
    const name = value.trim();
    if (isDatabaseIconName(name)) return name;

    const legacy = /^e-icons\s+e-([a-z0-9]+(?:-[a-z0-9]+)*)$/iu.exec(name);
    if (!legacy) return null;
    const component = `${legacy[1]!.split("-").map((part) => part[0]!.toUpperCase() + part.slice(1).toLowerCase()).join("")}Icon`;
    return isDatabaseIconName(component) ? component : null;
}
