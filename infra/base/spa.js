// Runs in CloudFront before the search for a file. This is not Node: no modules, no network
function handler(event) {
  const request = event.request;
  // a file has a dot in its name, a page has not. A missing file stays an error:
  // index.html in place of a lost app.js would give «Unexpected token <»
  if (!request.uri.split('/').pop().includes('.')) request.uri = '/index.html';
  return request;
}
