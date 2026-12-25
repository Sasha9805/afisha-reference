// Asks GitHub for the identity token of this job and prints what is written in it.
// The token itself is never printed: until it expires, it IS the job
const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: key } = process.env;
if (!url) {
  console.error('::error::no address to ask: the job needs `permissions: id-token: write`');
  process.exit(1);
}

// `aud` says for whom the token is: a cloud refuses a token made for somebody else
const audience = process.argv[2] ?? 'sts.amazonaws.com';
const response = await fetch(`${url}&audience=${encodeURIComponent(audience)}`, {
  headers: { authorization: `bearer ${key}` },
});
if (!response.ok) {
  console.error(`::error::GitHub answered ${response.status}`);
  process.exit(1);
}
const { value: token } = await response.json();
console.error(`::add-mask::${token}`); // before anything else, in case somebody prints it later

// a token is `header.claims.signature`. The claims are not encrypted, only signed
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
const names = [
  'iss',
  'aud',
  'sub',
  'repository',
  'ref',
  'environment',
  'event_name',
  'job_workflow_ref',
];

console.log('| Claim | Value |');
console.log('|---|---|');
for (const name of names) console.log(`| ${name} | \`${claims[name] ?? '-'}\` |`);
console.log(`\nThe token lives ${(claims.exp - claims.iat) / 60} minutes.`);
