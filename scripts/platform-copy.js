// The words on each platform page (see scripts/build-pages.js).
// Each page gets its own title, description and answers, written for what people
// search for on that platform, so the pages don't read as copies of each other.

export const COPY = {
  codeforces: {
    slug: "codeforces-stats-card",
    title: "Codeforces Rating Badge & Stats Card for GitHub README",
    description:
      "Show your Codeforces rating, rank color, rating graph, solved problems and submission heatmap on your GitHub profile README. Free, live and updated every 30 minutes.",
    h1: "Codeforces stats card for your GitHub README",
    lede: "Put your Codeforces rating, rank color and rating graph on your GitHub profile. Type your handle, pick a card and copy one line. Your card follows every contest on its own.",
    shows: [
      "Your rating and max rating in your rank color, from Newbie to Legendary Grandmaster",
      "A rating graph of every rated contest over the rank color bands",
      "Problems solved by difficulty, with your top tags",
      "A year of submissions as a heatmap, plus your current and longest streak",
      "Your last five contests with rank and rating change",
    ],
    source: "Coder Stats Card reads the official Codeforces API, so your numbers match codeforces.com exactly.",
    faq: [
      ["Why does my rating graph look empty?", "The rating graph only shows rated contests. If you haven't taken part in a rated round yet, the card shows your profile and solved problems instead, and the graph fills in after your first rated contest."],
      ["Does it count problems from the gym and mashups?", "Solved counts come from your accepted submissions on Codeforces, so problems you solved in the main problemset, contests and gym all count once each."],
    ],
    example: "tourist",
  },
  leetcode: {
    slug: "leetcode-stats-card",
    title: "LeetCode Stats Card for GitHub README | Solved, Rating & Streak",
    description:
      "Add your LeetCode stats to your GitHub profile README: problems solved by Easy, Medium and Hard, contest rating, Knight and Guardian badges, heatmap and streak. Free and live.",
    h1: "LeetCode stats card for your GitHub README",
    lede: "Show your LeetCode progress on your GitHub profile: Easy, Medium and Hard counts, contest rating, streak and a year of submissions. Type your username and copy one line.",
    shows: [
      "Problems solved, split into Easy, Medium and Hard",
      "Your contest rating, with Knight and Guardian colors, and your global rank",
      "A contest rating graph and your recent contests",
      "Your daily submission heatmap and streak",
      "Achievement trophies for your solved count and streaks",
    ],
    source: "Coder Stats Card reads LeetCode's public profile data, the same numbers anyone sees on your LeetCode page.",
    faq: [
      ["Does it work with LeetCode China (leetcode.cn)?", "Not yet. The cards read leetcode.com profiles. Use the username from your leetcode.com profile address."],
      ["My heatmap is empty but I solve every day. Why?", "LeetCode only shares the calendar of public profiles. Check that your profile is public in your LeetCode settings, then wait for the next refresh."],
    ],
    example: "neal_wu",
  },
  atcoder: {
    slug: "atcoder-stats-card",
    title: "AtCoder Rating Badge & Stats Card for GitHub README",
    description:
      "Show your AtCoder rating and color, rating history, problems solved and heatmap on your GitHub profile README. Free, live and made for competitive programmers.",
    h1: "AtCoder stats card for your GitHub README",
    lede: "Show your AtCoder rating in its color, from gray to red, with your rating history and solved problems. Type your AtCoder user name and copy one line.",
    shows: [
      "Your rating and highest rating in AtCoder colors, gray, brown, green, cyan, blue, yellow, orange and red",
      "A rating graph of every rated ABC, ARC and AGC you took part in",
      "Problems accepted, your AC rank and highest performance",
      "A heatmap of your submissions and your streak",
      "Your recent contests with performance and rating change",
    ],
    source: "Contest history comes from AtCoder itself, and solved counts come from the AtCoder Problems project.",
    faq: [
      ["Does it show my heuristic (AHC) rating?", "The card shows your algorithm rating, which is the one most people mean. Heuristic contests are not counted in the rating graph."],
      ["Why is my solved count a little behind?", "Solved counts come from AtCoder Problems, which updates on its own schedule, so new accepted problems can take a few hours to appear."],
    ],
    example: "tourist",
  },
  codechef: {
    slug: "codechef-stats-card",
    title: "CodeChef Rating Badge & Stats Card for GitHub README",
    description:
      "Put your CodeChef stars, rating, rating graph, global rank and heatmap on your GitHub profile README. Free, live and updated every 30 minutes.",
    h1: "CodeChef stats card for your GitHub README",
    lede: "Show your CodeChef stars and rating on your GitHub profile, with your rating graph and global rank. Type your CodeChef username and copy one line.",
    shows: [
      "Your rating and stars, from 1★ to 7★, in CodeChef colors",
      "A rating graph of your Starters and other rated contests",
      "Problems solved, with your global and country rank",
      "A heatmap of your submissions and your streak",
      "Your recent contests and rating changes",
    ],
    source: "CodeChef has no public API, so Coder Stats Card reads your public profile page, the same numbers anyone sees there.",
    faq: [
      ["My card shows an error. What now?", "CodeChef sometimes changes its profile page. If your card can't be read, report it on GitHub with your username and it gets fixed quickly. Old cards keep showing your last numbers in the meantime."],
      ["Does it show my division?", "The card shows your stars and rating, which tell people your level at a glance. Your division follows from your rating."],
    ],
    example: "",
  },
  gfg: {
    slug: "geeksforgeeks-stats-card",
    title: "GeeksforGeeks (GFG) Stats Card for GitHub README",
    description:
      "Show your GeeksforGeeks coding score, problems solved by difficulty, streak and contest rating on your GitHub profile README. Free and live.",
    h1: "GeeksforGeeks stats card for your GitHub README",
    lede: "Show your GeeksforGeeks coding score and solved problems on your GitHub profile, split by difficulty. Type your GFG handle and copy one line.",
    shows: [
      "Your coding score and monthly score",
      "Problems solved by School, Basic, Easy, Medium and Hard",
      "Your longest problem of the day streak",
      "Your contest rating, stars and institute rank when you have them",
      "Achievement trophies for your progress",
    ],
    source: "GeeksforGeeks has no public API, so Coder Stats Card reads your public profile page.",
    faq: [
      ["Where do I find my GeeksforGeeks handle?", "Open your GeeksforGeeks profile. Your handle is the last part of the address, after /user/."],
      ["Does it show a heatmap?", "GeeksforGeeks doesn't share daily activity on public profiles, so the profile, solved and achievement cards are available for it."],
    ],
    example: "",
  },
  hackerrank: {
    slug: "hackerrank-stats-card",
    title: "HackerRank Badges & Stars Card for GitHub README",
    description:
      "Show your HackerRank badges and stars for Problem Solving, Python, Java, SQL and more on your GitHub profile README. Free, live and no sign up.",
    h1: "HackerRank stats card for your GitHub README",
    lede: "Show your HackerRank badges and stars on your GitHub profile, from Problem Solving to SQL. Type your HackerRank username and copy one line.",
    shows: [
      "Every badge you earned with its stars, like Problem Solving ★★★★★",
      "Your top skill badges as bars, so the strongest stand out",
      "Your badge count as the headline number",
      "Achievement trophies for your progress",
    ],
    source: "Coder Stats Card reads HackerRank's public badge data for your profile.",
    faq: [
      ["Does it show my certificates?", "Not yet. The card shows your skill badges and stars, which update as you solve more."],
      ["Which badges are shown first?", "Badges with the most stars come first, so your best skills lead the card."],
    ],
    example: "",
  },
  topcoder: {
    slug: "topcoder-stats-card",
    title: "TopCoder Stats Card for GitHub README | SRM & Marathon Rating",
    description:
      "Show your TopCoder algorithm rating, rating color, marathon rating, challenges and wins on your GitHub profile README. Free and live.",
    h1: "TopCoder stats card for your GitHub README",
    lede: "Show your TopCoder algorithm rating and color on your GitHub profile, with your marathon rating and challenge wins. Type your TopCoder handle and copy one line.",
    shows: [
      "Your max algorithm rating in TopCoder colors, gray, green, blue, yellow and red",
      "Your marathon match rating",
      "Challenges taken part in and wins",
      "Achievement trophies for your record",
    ],
    source: "Coder Stats Card reads TopCoder's public member API.",
    faq: [
      ["Why does it show my max rating?", "TopCoder rounds are less frequent than before, so your best rating says the most about your level."],
      ["Does it work for design or development tracks?", "The card focuses on competitive programming: algorithm and marathon ratings, plus challenge wins."],
    ],
    example: "tourist",
  },
  codewars: {
    slug: "codewars-stats-card",
    title: "Codewars Stats Card for GitHub README | Kyu Rank & Honor",
    description:
      "Show your Codewars honor, kyu or dan rank, completed kata and top languages on your GitHub profile README. Free, live and no sign up.",
    h1: "Codewars stats card for your GitHub README",
    lede: "Show your Codewars honor and rank on your GitHub profile, with your kata count and best languages. Type your Codewars username and copy one line.",
    shows: [
      "Your honor and overall kyu or dan rank",
      "Completed kata and your leaderboard position",
      "Your top languages as bars in their rank colors",
      "Achievement trophies for your progress",
    ],
    source: "Coder Stats Card reads the public Codewars API.",
    faq: [
      ["Which languages are shown?", "Your five strongest languages by score, each in its kyu or dan color."],
      ["How fast does new honor show up?", "Within about 30 minutes, the same as every other card."],
    ],
    example: "g964",
  },
  dmoj: {
    slug: "dmoj-stats-card",
    title: "DMOJ Stats Card for GitHub README | Rating & Points",
    description:
      "Show your DMOJ rating, rating graph, performance points and problems solved on your GitHub profile README. Free, live and open source.",
    h1: "DMOJ stats card for your GitHub README",
    lede: "Show your DMOJ rating and performance points on your GitHub profile, with your rating graph and solved count. Type your DMOJ username and copy one line.",
    shows: [
      "Your rating in DMOJ colors, from Newbie upward",
      "A rating graph of your rated contests",
      "Performance points, points and problems solved",
      "Achievement trophies for your progress",
    ],
    source: "Coder Stats Card reads the public DMOJ API.",
    faq: [
      ["What are performance points?", "DMOJ weights your best solved problems more than the rest. The card shows that number as the headline, the same as your DMOJ profile."],
      ["Does it work on other judges built on DMOJ?", "The card reads dmoj.ca accounts."],
    ],
    example: "",
  },
  spoj: {
    slug: "spoj-stats-card",
    title: "SPOJ Stats Card for GitHub README | World Rank & Solved",
    description:
      "Show your SPOJ world rank, points, problems solved and submissions on your GitHub profile README. Free, live and no sign up.",
    h1: "SPOJ stats card for your GitHub README",
    lede: "Show your SPOJ world rank and points on your GitHub profile, with problems solved and submissions. Type your SPOJ username and copy one line.",
    shows: [
      "Your points and world rank",
      "Problems solved and solutions submitted",
      "Achievement trophies for your progress",
    ],
    source: "SPOJ has no public API, so Coder Stats Card reads your public profile page.",
    faq: [
      ["Why does SPOJ load a little slower?", "The card reads your SPOJ profile page, which takes longer than an API. After the first load, the card is kept ready for 30 minutes."],
      ["Are classical and challenge problems both counted?", "The card shows the solved count from your SPOJ profile, which includes every problem SPOJ counts for you."],
    ],
    example: "",
  },
  kattis: {
    slug: "kattis-stats-card",
    title: "Kattis Stats Card for GitHub README | Score & Rank",
    description:
      "Show your Open Kattis score, rank and problems solved on your GitHub profile README. Free, live and made for competitive programmers.",
    h1: "Kattis stats card for your GitHub README",
    lede: "Show your Open Kattis score and rank on your GitHub profile, with your solved count. Type your Kattis username and copy one line.",
    shows: ["Your Kattis score and rank", "Problems solved", "Achievement trophies for your progress"],
    source: "Kattis has no public API, so Coder Stats Card reads your public Open Kattis profile page.",
    faq: [
      ["Where do I find my Kattis username?", "Open your profile on open.kattis.com. Your username is the last part of the address, after /users/."],
      ["Does it work with university Kattis sites?", "The card reads accounts on open.kattis.com."],
    ],
    example: "",
  },
  uva: {
    slug: "uva-stats-card",
    title: "UVa Online Judge Stats Card for GitHub README | uHunt Stats",
    description:
      "Show your UVa Online Judge problems solved, accepted submissions, heatmap and streak on your GitHub profile README, using uHunt data. Free and live.",
    h1: "UVa Online Judge stats card for your GitHub README",
    lede: "Show your UVa Online Judge progress on your GitHub profile: problems solved, accepted submissions, a heatmap and your streak. Type your UVa username and copy one line.",
    shows: [
      "Problems solved, submissions and accepted count",
      "A heatmap of your submissions over the last year",
      "Your current and longest streak",
      "A snake and a 3D skyline of your year",
    ],
    source: "Coder Stats Card reads your UVa activity from uHunt.",
    faq: [
      ["Which username should I use?", "Your UVa Online Judge username, the one uHunt shows for you."],
      ["Why can the heatmap be quiet?", "The heatmap covers the last 12 months. Older solves count in your solved total but not on the map."],
    ],
    example: "felix_halim",
  },
  cses: {
    slug: "cses-stats-card",
    title: "CSES Problem Set Stats Card for GitHub README | Progress",
    description:
      "Show your CSES Problem Set progress on your GitHub profile README: how many problems you solved and your completion percent. Free, live and open source.",
    h1: "CSES Problem Set stats card for your GitHub README",
    lede: "Show how far you are through the CSES Problem Set on your GitHub profile, with problems solved and your progress. Type your CSES user number and copy one line.",
    shows: ["Problems solved out of the whole set", "Your completion percent", "Achievement trophies as you get through it"],
    source: "Coder Stats Card reads your public CSES user page.",
    faq: [
      ["Why a user number instead of a name?", "CSES addresses profiles by number. Open your CSES profile and copy the number at the end of the address, like 12345."],
      ["Does it update when I solve more?", "Yes, every 30 minutes, the same as every other card."],
    ],
    example: "",
  },
};

// Each platform page takes on that platform's own colors.
// a1 is the main accent (links, focus), a2 and a3 fill the gradient text,
// btn is the button gradient (dark enough for white text in both themes).
export const PALETTE = {
  codeforces: { light: { a1: "#1f6fb2", a2: "#d9363e", a3: "#c98a00", btn: ["#1f6fb2", "#2a52be"] }, dark: { a1: "#5aa6e6", a2: "#ff6b6b", a3: "#ffd24a", btn: ["#2a7bd0", "#3a4fc8"] } },
  leetcode: { light: { a1: "#c77700", a2: "#e8a317", a3: "#b45309", btn: ["#d97706", "#b45309"] }, dark: { a1: "#ffa116", a2: "#ffc01e", a3: "#ff7a45", btn: ["#e08a00", "#c2560f"] } },
  atcoder: { light: { a1: "#1d5fb4", a2: "#3d9a46", a3: "#0c8f8f", btn: ["#1d5fb4", "#1f7a5a"] }, dark: { a1: "#6aa0ff", a2: "#5ec98a", a3: "#45d6ea", btn: ["#2f6fd1", "#1f8a63"] } },
  codechef: { light: { a1: "#7a4f2e", a2: "#b5651d", a3: "#d18a2c", btn: ["#7a4f2e", "#9a5a1e"] }, dark: { a1: "#e0b48f", a2: "#e8a96b", a3: "#ffd08a", btn: ["#8a5a36", "#a8651f"] } },
  gfg: { light: { a1: "#2f8d46", a2: "#3fbf5a", a3: "#0f766e", btn: ["#2f8d46", "#0f766e"] }, dark: { a1: "#4cc46b", a2: "#7ee08f", a3: "#45d6ea", btn: ["#2f8d46", "#13806f"] } },
  hackerrank: { light: { a1: "#1a8a4a", a2: "#2ec866", a3: "#0e7a5f", btn: ["#1a8a4a", "#0e6e55"] }, dark: { a1: "#2ec866", a2: "#7ee8a6", a3: "#45d6ea", btn: ["#1a9a52", "#0e7a5f"] } },
  topcoder: { light: { a1: "#1c6ea4", a2: "#29a8e0", a3: "#ef4a24", btn: ["#1c6ea4", "#155a8a"] }, dark: { a1: "#4ea8de", a2: "#7cc8f0", a3: "#ff7a59", btn: ["#2380bd", "#1b5f94"] } },
  codewars: { light: { a1: "#b1361e", a2: "#e25d42", a3: "#7a1f12", btn: ["#b1361e", "#8a2414"] }, dark: { a1: "#ff7a5c", a2: "#ff9b80", a3: "#ffb08f", btn: ["#c23e24", "#962a17"] } },
  dmoj: { light: { a1: "#946f00", a2: "#c99a00", a3: "#c2410c", btn: ["#a07800", "#b45309"] }, dark: { a1: "#f0c419", a2: "#ffdf6b", a3: "#ff9d4a", btn: ["#a88200", "#b4580c"] } },
  spoj: { light: { a1: "#2f6ea8", a2: "#4a8fd0", a3: "#1e3a8a", btn: ["#2f6ea8", "#1e3a8a"] }, dark: { a1: "#7ab0e8", a2: "#8fbff0", a3: "#45d6ea", btn: ["#3576b8", "#27459a"] } },
  kattis: { light: { a1: "#b5650d", a2: "#e08a20", a3: "#9a3412", btn: ["#b5650d", "#9a3412"] }, dark: { a1: "#f0a03c", a2: "#ffc26b", a3: "#ff8a4a", btn: ["#c06c12", "#a03c16"] } },
  uva: { light: { a1: "#7b3fa0", a2: "#a660c8", a3: "#3b62d6", btn: ["#7b3fa0", "#4f46c8"] }, dark: { a1: "#c79ae0", a2: "#d6a8e6", a3: "#7aa7ff", btn: ["#8a4cb0", "#5a4fd6"] } },
  cses: { light: { a1: "#0e7490", a2: "#0aa2c0", a3: "#1e3a8a", btn: ["#0e7490", "#1e4f9a"] }, dark: { a1: "#45d6ea", a2: "#7ee8f5", a3: "#8f80ff", btn: ["#0f86a6", "#2b56b0"] } },
};
