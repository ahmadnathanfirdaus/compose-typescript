const MAX_BODY = 1_000_000;

/** What the page of the dev server sends as JSON. Null when it was not the page, and then the answer is already given. */
export const readReport = async (req, res) => {
  // Other websites cannot send this type without asking first, and the answer to that is no.
  if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) {
    res.statusCode = 400;
    res.end();
    return null;
  }
  let body = "";
  for await (const chunk of req.setEncoding("utf8")) {
    body += chunk;
    if (body.length > MAX_BODY) throw new Error("The report of a page is too long.");
  }
  return JSON.parse(body);
};
