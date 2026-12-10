// The words on the focused pages (see scripts/build-pages.js):
//  - WRAPPED: one "wrapped" page per platform, for the year in review card
//  - CARD_PAGES: one page per popular card on the big four platforms
// Each page answers one search, like "leetcode heatmap github" or
// "codeforces wrapped", with its own text, so no two pages read the same.
// {year} is replaced with the year the Wrapped pages are about.

export const WRAPPED = {
  codeforces: {
    slug: "codeforces-wrapped",
    title: "Codeforces Wrapped {year}: Your Year in Review Card",
    description:
      "Your Codeforces Wrapped {year}: problems solved this year, active days, longest streak, busiest month and rating change, on one card for GitHub, LinkedIn or X. Free.",
    lede: "Your Codeforces year on one card: new problems solved, active days, longest streak, busiest month and how your rating moved from January to now. Type your handle, then share it as a PNG or put it on your GitHub profile.",
    counts:
      "On Codeforces the big number is problems solved, not submissions. Each problem counts once, on the day you first got it accepted, so retries and wrong answers don't pad it.",
    faq: [
      ["Does it count problems from contests, practice and the gym?", "Yes. Every problem you first got accepted this year counts once, wherever you solved it: during a round, in upsolving, in the problemset or in the gym."],
      ["Why is my rating change missing?", "The rating part needs at least one rated round this year. If you only practiced, the card shows your solving instead, and the rating line fills in after your next rated contest."],
      ["Is there an official Codeforces Wrapped?", "Codeforces doesn't make one. This card is built from the official Codeforces API, so the numbers match your profile, and it keeps updating until the year ends."],
    ],
  },
  leetcode: {
    slug: "leetcode-wrapped",
    title: "LeetCode Wrapped {year}: Your LeetCode Year in Review",
    description:
      "Make your LeetCode Wrapped {year}: submissions this year, active days, longest streak, busiest month and contest rating change, on one card. Share it as a PNG or add it to GitHub.",
    lede: "Your LeetCode year on one card: how many submissions you made, how many days you showed up, your longest daily streak, your busiest month and your contest rating change. Type your username and share it.",
    counts:
      "LeetCode shares a calendar of daily submissions, so the big number is submissions this year. Active days and your longest streak come from the same calendar that powers your LeetCode profile.",
    faq: [
      ["Why submissions and not problems solved?", "LeetCode's public data gives a daily count of submissions, not which problems were new that day. Submissions show how much you practiced; for your total solved by difficulty, use the LeetCode profile card."],
      ["Does the daily challenge streak count?", "Every day you submitted something counts as an active day, daily challenge or not, so your longest streak here can be longer than your daily challenge streak."],
      ["Can I make one for LeetCode China?", "Not yet. leetcode.cn is a separate site with separate data, so this card works with leetcode.com usernames."],
    ],
  },
  atcoder: {
    slug: "atcoder-wrapped",
    title: "AtCoder Wrapped {year}: Year in Review Card for AtCoder",
    description:
      "Your AtCoder Wrapped {year}: submissions, active days, longest streak, busiest month and rating change across ABC, ARC and AGC, on one card for GitHub or social media.",
    lede: "Your AtCoder year on one card: submissions, active days, longest streak and busiest month, plus how your rating moved across the ABC, ARC and AGC rounds you took. Type your AtCoder user name to see it.",
    counts:
      "The daily counts come from AtCoder Problems, the community site that tracks every AtCoder submission, and your rating comes from AtCoder's own contest history.",
    faq: [
      ["Do virtual contests on AtCoder Problems count?", "Submissions you make during a virtual contest are normal AtCoder submissions, so yes, they count toward your days and streak. They don't change your rating."],
      ["My newest submissions are missing. Why?", "AtCoder Problems collects submissions in batches, so the last few hours can take a little while to appear. The card refreshes every 30 minutes and catches up on its own."],
      ["Does it show my color?", "Yes. The rating part uses AtCoder's colors, from gray to red, for your rating at the start and end of the year."],
    ],
  },
  codechef: {
    slug: "codechef-wrapped",
    title: "CodeChef Wrapped {year}: Your CodeChef Year in Review",
    description:
      "Make your CodeChef Wrapped {year}: submissions, active days, longest streak, busiest month and star rating change through the Starters, on one card. Free, no sign up.",
    lede: "Your CodeChef year on one card: submissions, active days, longest streak and busiest month, plus how your rating and stars moved through the Starters you took. Type your CodeChef username to see it.",
    counts:
      "The daily counts come from the activity heatmap on your public CodeChef profile, and the rating part follows your contest history, stars included.",
    faq: [
      ["Do Starters and practice both count?", "Yes. Any day with a submission counts, whether it was in a Starters round or in practice. Only rated contests move the rating line."],
      ["Will it show my stars?", "Yes. Your rating at the start and end of the year shows in CodeChef's star colors, so going from 2 to 3 stars is easy to see."],
      ["Why are a few days different from my profile?", "CodeChef only shows the activity heatmap on its profile page, so the card reads it from there every 30 minutes. A day near midnight can land on the next day depending on time zones."],
    ],
  },
};

export const CARD_PAGES = [
  {
    slug: "codeforces-rating-graph",
    short: "Every rated round over the rank colors",
    platform: "codeforces",
    card: "rating",
    name: "Rating graph",
    title: "Codeforces Rating Graph for GitHub README | Live and Free",
    description:
      "Put your Codeforces rating graph on your GitHub profile README: every rated contest over the rank color bands, from Newbie to Grandmaster. Live, updated every 30 minutes.",
    h1: ["Codeforces rating graph", "for your GitHub README"],
    lede: "The same rating graph as your Codeforces profile, live on your GitHub profile: every rated round over the rank color bands, with your current and best rating. Type your handle and copy one line.",
    shows: [
      "A line through every rated contest you've taken, oldest to newest",
      "The rank bands behind it: gray Newbie, green Pupil, cyan Specialist, blue Expert, purple Candidate Master, orange Master and red Grandmaster",
      "Your current rating and max rating, in your rank color",
      "How many rated contests you've taken",
    ],
    why: "A rating graph tells a story a single number can't: how fast you climbed, whether you're still going up, and how steady you are across rounds. Recruiters and other coders read it at a glance.",
    faq: [
      ["Why is my graph empty?", "The graph only shows rated rounds. Unrated rounds, virtual contests and gym contests don't change your rating, so they don't appear. It fills in after your first rated contest."],
      ["Does the graph update after a contest?", "Yes. Codeforces publishes new ratings a little after each round ends, and the card picks them up within 30 minutes of that."],
      ["Can I show only the last year?", "The graph shows your whole history so the climb is visible. For just this year, use the Year in code card, which includes your rating at the start and end of the year."],
    ],
  },
  {
    slug: "codeforces-heatmap",
    short: "A year of submissions in green squares",
    platform: "codeforces",
    card: "heatmap",
    name: "Heatmap",
    title: "Codeforces Heatmap for GitHub README | Submission Calendar",
    description:
      "Show a year of Codeforces submissions as a GitHub style heatmap on your profile README, with active days and your streak. Free, live and updated every 30 minutes.",
    h1: ["Codeforces submission heatmap", "for your GitHub README"],
    lede: "Codeforces has no activity calendar on its profile, so this card makes one: a year of your submissions as green squares, just like GitHub's contribution graph. Type your handle and copy one line.",
    shows: [
      "Every day of the last 12 months as a square, darker on busier days",
      "Your total submissions and active days for the year",
      "Month labels along the top, so busy stretches are easy to place",
    ],
    why: "Your GitHub contribution graph shows code you push, not the problems you solve. Putting a Codeforces heatmap next to it shows the practice behind the profile.",
    faq: [
      ["Does Codeforces have its own heatmap?", "No. Codeforces doesn't show an activity calendar, so the card builds one from your submission history in the official API."],
      ["Do wrong answers count?", "Yes. Every submission counts, accepted or not, because the heatmap shows when you practiced. The Year in code card counts only new problems solved."],
      ["Which time zone are the days in?", "Days are counted in UTC, the same as most Codeforces timestamps. A late night submission in India can land on the next day's square."],
    ],
  },
  {
    slug: "codeforces-rating-badge",
    short: "A small badge in your rank color",
    platform: "codeforces",
    card: "badge",
    name: "Rating badge",
    title: "Codeforces Rating Badge for GitHub README | Rank Color Badge",
    description:
      "A small Codeforces rating badge in your rank color for your GitHub README, next to your other badges: Newbie to Legendary Grandmaster, live and updated every 30 minutes.",
    h1: ["Codeforces rating badge", "in your rank color"],
    lede: "A one line Codeforces badge that sits next to your other README badges and shows your rating in your rank color. When your rank changes, the badge changes color too.",
    shows: [
      "Your current Codeforces rating",
      "Your rank, from Newbie to Legendary Grandmaster, in its real color",
      "The same height as shields.io badges, so it lines up with them",
    ],
    why: "Not every README has room for a big card. A badge says \"Expert, 1734\" in one glance, and the color alone tells other competitive programmers where you stand.",
    faq: [
      ["What colors does it use?", "Codeforces' own: gray below 1200, green from 1200, cyan from 1400, blue from 1600, purple from 1900, orange from 2100 and red from 2400."],
      ["Can I put it in a row with other badges?", "Yes. It's the same height as shields.io badges, so it lines up when you put them on one line in your README."],
      ["Does it link to my profile?", "The copied code links the badge to your Codeforces profile, so a click takes people there."],
    ],
  },
  {
    slug: "leetcode-heatmap",
    short: "Your submission calendar, live on GitHub",
    platform: "leetcode",
    card: "heatmap",
    name: "Heatmap",
    title: "LeetCode Heatmap for GitHub README | Submission Calendar Card",
    description:
      "Add your LeetCode submission heatmap to your GitHub profile README: a year of daily activity in green squares, with active days and streak. Free and live.",
    h1: ["LeetCode heatmap", "for your GitHub README"],
    lede: "The submission calendar from your LeetCode profile, live on GitHub: a year of daily practice as squares, with your active days and total submissions. Type your username and copy one line.",
    shows: [
      "Every day of the last 12 months, darker on days with more submissions",
      "Your total submissions and active days for the year",
      "Month labels along the top, laid out like GitHub's contribution graph",
    ],
    why: "Interviewers know LeetCode takes steady practice. A heatmap full of squares shows months of it, not a weekend of cramming, right on the profile they already visit.",
    faq: [
      ["Is it the same as the calendar on my LeetCode profile?", "Yes. It reads the same submission calendar LeetCode shows on your profile, so the squares match."],
      ["My profile is private. Will it work?", "The card needs a public LeetCode profile. If the calendar is hidden on your profile, LeetCode doesn't share it, and the card can't either."],
      ["Does it work for leetcode.cn?", "No, only leetcode.com usernames for now. leetcode.cn is a separate site with separate data."],
    ],
  },
  {
    slug: "leetcode-contest-rating-card",
    short: "Contest rating graph with Knight and Guardian",
    platform: "leetcode",
    card: "rating",
    name: "Contest rating",
    title: "LeetCode Contest Rating Card for GitHub | Knight & Guardian",
    description:
      "Show your LeetCode contest rating on GitHub: a rating graph of every weekly and biweekly contest, your Knight or Guardian badge and global rank. Free, live, no sign up.",
    h1: ["LeetCode contest rating", "card for GitHub"],
    lede: "Your LeetCode contest rating as a live graph on your GitHub profile: every weekly and biweekly contest you've taken, your current and best rating, and your Knight or Guardian badge.",
    shows: [
      "A rating graph through every weekly and biweekly contest you've taken",
      "Your current and best contest rating",
      "Knight and Guardian colors when you've earned them",
      "Your number of contests attended",
    ],
    why: "A solved count shows practice; a contest rating shows how you do under time pressure. Together they paint a much fuller picture for anyone reading your profile.",
    faq: [
      ["What are Knight and Guardian?", "LeetCode gives the Knight badge to roughly the top 25% of contest rated users, and Guardian to roughly the top 5%. The card uses their colors once you hold them."],
      ["I haven't done a contest yet. What shows?", "The graph needs at least one rated contest. Until then, use the Profile card, which shows your solved counts by difficulty."],
      ["When does it update after a contest?", "LeetCode usually publishes new ratings a day or so after a contest. The card picks them up within 30 minutes after that."],
    ],
  },
  {
    slug: "leetcode-streak",
    short: "Current and longest streak, with a flame",
    platform: "leetcode",
    card: "streak",
    name: "Streak",
    title: "LeetCode Streak Card for GitHub README | Current & Longest Streak",
    description:
      "Show your LeetCode streak on your GitHub profile: current streak, longest streak and total active days, with a flame that grows as you keep going. Live and free.",
    h1: ["LeetCode streak", "for your GitHub README"],
    lede: "Keep your LeetCode streak where everyone can see it: your current run of days, your longest ever and your total active days, live on your GitHub profile.",
    shows: [
      "Your current streak in days, with today counted as soon as you submit",
      "Your longest streak, with the dates it ran",
      "Total active days in the last year",
    ],
    why: "A streak is a promise to yourself. Putting it on your profile adds a little public pressure to keep it going, and shows visitors you practice every day.",
    faq: [
      ["Is this the daily challenge streak?", "No. It counts every day you submitted anything on LeetCode, so it's usually equal to or longer than your daily challenge streak."],
      ["When does today count?", "As soon as you make a submission today. Days follow UTC, the same as LeetCode's own calendar."],
      ["What if I miss a day?", "Your current streak starts again, but your longest streak stays on the card, so the record you set is still there."],
    ],
  },
  {
    slug: "leetcode-badge",
    short: "A small badge for your README badge row",
    platform: "leetcode",
    card: "badge",
    name: "Badge",
    title: "LeetCode Badge for GitHub README | Solved Count & Rating Badge",
    description:
      "A small LeetCode badge for your GitHub README with your problems solved or contest rating, the same size as shields.io badges. Live, free and no sign up.",
    h1: ["LeetCode badge", "for your GitHub README"],
    lede: "A one line LeetCode badge for the top of your README, next to your other badges. It shows your contest rating, or your problems solved if you haven't done a contest, and stays live.",
    shows: [
      "Your contest rating with your Knight or Guardian color",
      "Or your total problems solved, if you have no contest rating yet",
      "The same height as shields.io badges, so a row of them lines up",
    ],
    why: "Many READMEs start with a row of badges for languages and links. A LeetCode badge fits right into that row without taking the space of a full card.",
    faq: [
      ["Can it show problems solved instead of rating?", "Yes. If you have no contest rating, the badge shows your solved count. For both, use the Profile card."],
      ["Does it link to my LeetCode profile?", "Yes, the copied code links the badge to your leetcode.com profile."],
      ["Will it read on a dark README?", "Yes. Badges keep the same solid colors in light and dark mode, like shields.io badges, so they read well on both GitHub themes."],
    ],
  },
  {
    slug: "leetcode-solved-problems-card",
    short: "Easy, Medium and Hard solved, with rings",
    platform: "leetcode",
    card: "solved",
    name: "Solved problems",
    title: "LeetCode Solved Problems Card for GitHub | Easy, Medium, Hard",
    description:
      "Show how many LeetCode problems you've solved on your GitHub profile, split into Easy, Medium and Hard with progress rings. Live, free and updated every 30 minutes.",
    h1: ["LeetCode problems solved", "by difficulty"],
    lede: "Your LeetCode solved count on GitHub, split into Easy, Medium and Hard, each against the total LeetCode has. It updates on its own as you solve more.",
    shows: [
      "Total problems solved",
      "Easy, Medium and Hard counts, each out of LeetCode's total for that level",
      "A ring for each difficulty, so the balance is easy to see",
    ],
    why: "The split matters more than the total. 300 problems with a healthy share of Mediums and Hards says more than 500 Easys, and this card shows that split at a glance.",
    faq: [
      ["Does it include premium problems?", "It counts every problem LeetCode marks as solved on your public profile, premium ones included if you solved them."],
      ["Why don't my totals match the problem list?", "LeetCode adds new problems every week. The card reads the current totals from LeetCode, so the \"out of\" numbers grow over time."],
      ["Can I show solved count and rating together?", "Yes. The Profile card shows both, along with your rank."],
    ],
  },
  {
    slug: "codechef-rating-graph",
    short: "Every rated contest over the star bands",
    platform: "codechef",
    card: "rating",
    name: "Rating graph",
    title: "CodeChef Rating Graph for GitHub README | Stars & Contests",
    description:
      "Put your CodeChef rating graph on your GitHub profile: every rated Starters contest over the star bands, from 1 star to 7 stars. Live, free and no sign up.",
    h1: ["CodeChef rating graph", "for your GitHub README"],
    lede: "Your CodeChef rating history as a live graph on GitHub: every rated contest over the star color bands, with your current rating, best rating and stars.",
    shows: [
      "A line through every rated CodeChef contest you've taken",
      "Star bands behind it, from 1 star up to 7 stars",
      "Your current and highest rating, with your stars",
    ],
    why: "Going from 2 stars to 4 takes months of Starters. The graph shows that climb, which is a lot more convincing than a single number.",
    faq: [
      ["Where do the star bands start?", "CodeChef's own cutoffs: 2 stars from 1400, 3 from 1600, 4 from 1800, 5 from 2000, 6 from 2200 and 7 from 2500."],
      ["Do unrated contests show?", "No. Only rated contests change your rating, so only they appear on the graph."],
      ["How does it read my rating?", "CodeChef has no public API, so the card reads your public profile page every 30 minutes. If CodeChef changes that page, the card may need a fix, and you can report it on the feedback page."],
    ],
  },
  {
    slug: "codechef-rating-badge",
    short: "Your stars and rating in a small badge",
    platform: "codechef",
    card: "badge",
    name: "Rating badge",
    title: "CodeChef Star Rating Badge for GitHub README | Live Badge",
    description:
      "A small CodeChef badge for your GitHub README with your rating and stars in CodeChef's colors. Same size as shields.io badges, live and updated every 30 minutes.",
    h1: ["CodeChef star badge", "for your GitHub README"],
    lede: "A one line CodeChef badge with your stars and rating in CodeChef's colors, made to sit in a row with your other README badges. It changes as your stars do.",
    shows: [
      "Your stars, from 1 to 7, in CodeChef's star color",
      "Your current CodeChef rating",
      "The same height as shields.io badges",
    ],
    why: "In India, CodeChef stars are a common way to describe your level. A badge puts \"4★ 1850\" right at the top of your profile, where recruiters look first.",
    faq: [
      ["What colors does it use?", "CodeChef's star colors: gray for 1 star, green for 2, blue for 3, purple for 4, yellow for 5, orange for 6 and red for 7."],
      ["Does it link to my CodeChef profile?", "Yes, the copied code links the badge to your profile on codechef.com."],
      ["How fast do new stars show?", "Within 30 minutes of CodeChef updating your profile after a contest."],
    ],
  },
  {
    slug: "atcoder-rating-graph",
    short: "ABC, ARC and AGC over AtCoder's colors",
    platform: "atcoder",
    card: "rating",
    name: "Rating graph",
    title: "AtCoder Rating Graph for GitHub README | ABC, ARC & AGC",
    description:
      "Show your AtCoder rating graph on your GitHub profile: every rated ABC, ARC and AGC over AtCoder's color bands, from gray to red. Live, free and no sign up.",
    h1: ["AtCoder rating graph", "for your GitHub README"],
    lede: "Your AtCoder rating history on GitHub, drawn over the same color bands as atcoder.jp: every rated ABC, ARC and AGC, with your current and highest rating.",
    shows: [
      "A line through every rated AtCoder contest you've taken",
      "AtCoder's color bands: gray, brown, green, cyan, blue, yellow, orange and red",
      "Your current and highest rating, and your number of rated contests",
    ],
    why: "AtCoder colors are well known, and reaching green or cyan is a real milestone. The graph shows when you got there and how steadily you're climbing.",
    faq: [
      ["Where do the colors start?", "AtCoder's own cutoffs: brown from 400, green from 800, cyan from 1200, blue from 1600, yellow from 2000, orange from 2400 and red from 2800."],
      ["Why does my rating look low after only a few contests?", "AtCoder lowers the shown rating for your first contests on purpose, and it rises as you take more. The card shows the same rating as your AtCoder profile."],
      ["Does it include heuristic contests?", "The graph follows your main algorithm rating, the one most people mean by AtCoder rating."],
    ],
  },
  {
    slug: "atcoder-heatmap",
    short: "A year of AtCoder practice as squares",
    platform: "atcoder",
    card: "heatmap",
    name: "Heatmap",
    title: "AtCoder Heatmap for GitHub README | Daily Submission Calendar",
    description:
      "Add an AtCoder submission heatmap to your GitHub profile: a year of daily AtCoder practice as squares, with active days and streak. Live and free.",
    h1: ["AtCoder submission heatmap", "for your GitHub README"],
    lede: "A year of your AtCoder practice as a GitHub style calendar, built from AtCoder Problems: every day you submitted, darker on busier days. Type your user name and copy one line.",
    shows: [
      "Every day of the last 12 months, darker on busier days",
      "Your total submissions and active days for the year",
      "Month labels along the top",
    ],
    why: "Lots of AtCoder practice happens outside contests, on old ABC problems. The heatmap shows that work, which your rating alone doesn't.",
    faq: [
      ["Where does the data come from?", "From AtCoder Problems, the community site that tracks every AtCoder submission. AtCoder itself doesn't show an activity calendar."],
      ["My latest day is empty. Why?", "AtCoder Problems collects new submissions in batches, so the last few hours can take a while to show. The card refreshes every 30 minutes."],
      ["Do virtual contests count?", "Yes. Submissions in virtual contests are normal AtCoder submissions, so they show up on the heatmap."],
    ],
  },
];
