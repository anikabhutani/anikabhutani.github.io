// Builds activity.json from GitHub's own data. Runs in the "Refresh GitHub activity" workflow.
// Any failure exits before writing, so the last good copy stays live.
import { writeFile } from 'node:fs/promises';

const USER = 'anikabhutani';
// Left off the site on purpose.
const EXCLUDE = new Set(['anikabhutani/cadence-takehome', 'andrewyzhou/nexus', 'J-Ngaiii/spacebio', 'jvuo728/Luelsign']);
const [out = 'activity.json'] = process.argv.slice(2);
const api = process.env.GITHUB_API_URL || 'https://api.github.com';
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is not set');

async function github(path, body) {
  const res = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

const to = new Date(), from = new Date(to - 364 * 864e5);
from.setUTCHours(0, 0, 0, 0);

const { data, errors } = await github('/graphql', {
  query: `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){
    contributionCalendar{weeks{contributionDays{date contributionCount}}}
    commitContributionsByRepository(maxRepositories:100){repository{nameWithOwner isPrivate}}}}}`,
  variables: { login: USER, from: from.toISOString(), to: to.toISOString() },
});
if (errors?.length || !data?.user) throw new Error(`GraphQL: ${errors?.[0]?.message ?? 'no user returned'}`);

const { contributionCalendar, commitContributionsByRepository } = data.user.contributionsCollection;
const days = {};
for (const week of contributionCalendar.weeks) {
  for (const d of week.contributionDays) if (d.contributionCount) days[d.date] = d.contributionCount;
}

const repos = commitContributionsByRepository.map((r) => r.repository)
  .filter((r) => !r.isPrivate && !EXCLUDE.has(r.nameWithOwner)).map((r) => r.nameWithOwner);
const commits = [];
// GitHub returns UTC. This formats as "2026-12-05 21:40" in Berkeley time.
const berkeley = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', dateStyle: 'short', timeStyle: 'short' });
for (const repo of repos) {
  for (let page = 1; page <= 5; page++) {
    const batch = await github(`/repos/${repo}/commits?author=${USER}&since=${from.toISOString()}&per_page=100&page=${page}`);
    for (const c of batch) {
      const [date, time] = berkeley.format(new Date(c.commit.author.date)).split(' ');
      commits.push({ date, time, repo, sha: c.sha.slice(0, 7), message: c.commit.message.split('\n')[0].slice(0, 120) });
    }
    if (batch.length < 100) break;
  }
}
if (!commits.length) throw new Error('No commits came back, so keeping the last good copy');
commits.sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));

await writeFile(out, JSON.stringify({ to: to.toISOString().slice(0, 10), days, commits }));
console.log(`${commits.length} commits from ${repos.length} repositories`);
