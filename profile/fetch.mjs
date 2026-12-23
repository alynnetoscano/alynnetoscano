import { readFile, writeFile, mkdir } from 'node:fs/promises';
const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('GITHUB_TOKEN ausente: busca ignorada (o render usa dados de exemplo).'); process.exit(0); }

async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${token}`, 'User-Agent': 'profile-cards' }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors ?? j));
  return j.data.user;
}
const u = await gql(`query($login:String!){ user(login:$login){ avatarUrl(size:460) followers{totalCount} pullRequests{totalCount} issues{totalCount}
 contributionsCollection{ totalCommitContributions contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`, { login: username });
const recent = [], commits = [];
let after = null, repos = 0, stars = 0; const langs = {};
do {
  const { repositories: p } = await gql(`query($login:String!,$after:String){ user(login:$login){ repositories(first:100,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
   totalCount pageInfo{hasNextPage endCursor} nodes{ defaultBranchRef{target{... on Commit{history(first:4){nodes{messageHeadline committedDate author{user{login}}}}}}} name url description isArchived primaryLanguage{name} repositoryTopics(first:3){nodes{topic{name}}} stargazerCount languages(first:20){ edges{ size node{name} } } } } } }`, { login: username, after });
  repos = p.totalCount;
  for (const n of p.nodes) { stars += n.stargazerCount; for (const e of n.languages.edges) langs[e.node.name] = (langs[e.node.name] ?? 0) + e.size; }
  for (const n of p.nodes) if (!n.isArchived && n.name.toLowerCase() !== username.toLowerCase() && recent.length < 4) recent.push({ name: n.name, url: n.url, description: n.description, language: n.primaryLanguage?.name, tags: n.repositoryTopics.nodes.map(t => t.topic.name) });
  for (const n of p.nodes) if (n.name.toLowerCase() !== username.toLowerCase()) for (const h of n.defaultBranchRef?.target?.history?.nodes ?? []) if (h.author?.user?.login.toLowerCase() === username.toLowerCase()) commits.push({ message: h.messageHeadline, at: h.committedDate });
  after = p.pageInfo.hasNextPage ? p.pageInfo.endCursor : null;
} while (after);
const cal = u.contributionsCollection.contributionCalendar;
const dir = new URL('data/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL('github.json', dir), JSON.stringify({
  commits: u.contributionsCollection.totalCommitContributions, prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
  projects: recent, log: commits.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4), stars, repos, followers: u.followers.totalCount, total: cal.totalContributions,
  days: cal.weeks.flatMap(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount }))), languages: langs }, null, 2));
const img = await fetch(u.avatarUrl);
if (img.ok) await writeFile(new URL('avatar', dir), Buffer.from(await img.arrayBuffer()));
console.log('Dados salvos em profile/data/github.json');
