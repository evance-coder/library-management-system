// Turns a failed API response into a message a person can act on.
export async function getErrorMessage(res) {
  if (res.status === 429) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  try {
    const body = await res.json();
    // class-validator sends an array of messages; other errors send a string.
    if (Array.isArray(body.message)) return body.message.join('. ');
    if (typeof body.message === 'string') return body.message;
  } catch {
    // Response had no JSON body; fall through to the generic message.
  }
  return `Something went wrong (status ${res.status}).`;
}

export const NETWORK_ERROR =
  'The server can\u2019t be reached. Check that the API is running and try again.';