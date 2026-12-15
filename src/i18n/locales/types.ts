/** The same shape as `T`, with every leaf a string: how English must match Indonesian. */
export type Messages<T> = { [K in keyof T]: T[K] extends string ? string : Messages<T[K]> } & {
  /** English may add plural forms (`_one`) that Indonesian does not have. */
  [extra: string]: string | object;
};
