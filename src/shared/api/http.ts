export type RequestOptions = RequestInit & {
  json?: unknown
}

export const request = async <TResponse>(
  path: string,
  options: RequestOptions = {},
) => {
  const { json, headers, ...rest } = options

  const response = await fetch(`/api${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: json ? JSON.stringify(json) : rest.body,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      typeof data?.message === 'string' ? data.message : 'Request failed'
    throw new Error(message)
  }

  return data as TResponse
}
