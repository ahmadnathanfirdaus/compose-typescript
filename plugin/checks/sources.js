export const isFramework = (source) => /^compose-typescript(\/|$)/.test(source);
/** Files of the same project. What a package exports with a capital letter can be anything. */
export const isOwn = (source) => /^(\.|\/|~|#|@\/|src\/)/.test(source);
