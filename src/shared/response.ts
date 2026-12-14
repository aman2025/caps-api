export function success<T>(data: T) {
  return { code: 200, message: "success", data };
}
