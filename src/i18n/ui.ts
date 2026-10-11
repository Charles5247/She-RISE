import extended from "./extended.json";
import igbo from "./ig-ui.json";
import messages from "./messages.json";
import errors from "./errors.json";
// UI copy only. Participant posts, messages and course files keep their authors' language.
// Each entry is English, Hausa, Yoruba, Nigerian Pidgin.
export const UI_STRINGS: [string, string, string, string][] = [
  ["New post", "Sabon saƙo", "Àtẹ̀jáde tuntun", "New post"],
  [
    "Tag a milestone",
    "Zaɓi irin nasarar",
    "Yan àṣeyọrí kan",
    "Choose the kind of win",
  ],
  [
    "Share your win, in your own words…",
    "Raba nasararki da kalmominki…",
    "Pín àṣeyọrí rẹ ní ọ̀rọ̀ tirẹ…",
    "Share your win with your own words…",
  ],
  ["Posting…", "Ana wallafawa…", "Ń tẹ̀ jáde…", "E dey post…"],
  [
    "Write something before posting.",
    "Rubuta wani abu kafin wallafawa.",
    "Kọ nǹkan kan kí o tó tẹ̀ jáde.",
    "Write something before you post.",
  ],
  [
    "Posts stay inside the SheRISE community.",
    "Saƙonni suna cikin al'ummar SheRISE kawai.",
    "Àwọn àtẹ̀jáde wà nínú àwùjọ SheRISE nìkan.",
    "Posts dey stay inside SheRISE community.",
  ],
  ["No milestone", "Babu nasara da aka zaɓa", "Kò sí àṣeyọrí", "No milestone"],
  ["First income", "Kuɗin shiga na farko", "Owó àkọ́kọ́", "First money"],
  ["Week complete", "An kammala mako", "Ọ̀sẹ̀ ti parí", "Week don finish"],
  ["New skill", "Sabuwar ƙwarewa", "Òye tuntun", "New skill"],
  ["Help & safety", "Taimako da tsaro", "Ìrànlọ́wọ́ àti ààbò", "Help and safety"],
  ["In an emergency", "A lokacin gaggawa", "Nígbà pàjáwìrì", "For emergency"],
  [
    "You're not alone. Help is one tap away.",
    "Ba ke kaɗai ba ce. Danna don samun taimako.",
    "Ìwọ kò dá wà. Tẹ̀ láti rí ìrànlọ́wọ́.",
    "You no dey alone. Tap to get help.",
  ],
  [
    "Call emergency line",
    "Kira lambar gaggawa",
    "Pe nọ́mbà pàjáwìrì",
    "Call emergency line",
  ],
  [
    "Panic hide",
    "Ɓoye shafi da sauri",
    "Fi ojúewé pamọ́ lẹ́sẹ̀kẹsẹ̀",
    "Hide app quick",
  ],
  [
    "Talk to a trainer",
    "Yi magana da mai koyarwa",
    "Bá olùkọ́ sọ̀rọ̀",
    "Talk to your trainer",
  ],
  [
    "Lesson complete!",
    "An kammala darasi!",
    "O ti parí ẹ̀kọ́!",
    "Lesson don finish!",
  ],
  ["Go to feed", "Je zuwa al'umma", "Lọ sí àwùjọ", "Go to community"],
  ["Steps", "Matakai", "Àwọn ìgbésẹ̀", "Steps"],
  ["✓ Completed", "✓ An kammala", "✓ Ó ti parí", "✓ Don finish"],
  ["Milestone", "Nasara", "Àṣeyọrí", "Milestone"],
  ["Verified by", "Wanda ya tabbatar", "Ẹni tó jẹ́rìí sí i", "Verified by"],
  [
    "Trainer · Verified",
    "Mai koyarwa · An tabbatar",
    "Olùkọ́ · A ti jẹ́rìí",
    "Trainer · Verified",
  ],
  ["% complete", "% an kammala", "% ti parí", "% don finish"],
  ["View pathway", "Duba hanyar koyo", "Wo ọ̀nà ẹ̀kọ́", "See learning path"],
  [
    "Other pathways",
    "Sauran hanyoyin koyo",
    "Àwọn ọ̀nà ẹ̀kọ́ mìíràn",
    "Other learning paths",
  ],
  ["State", "Jiha", "Ìpínlẹ̀", "State"],
  ["Select state", "Zaɓi jiha", "Yan ìpínlẹ̀", "Choose state"],
  [
    "Local Government Area",
    "Ƙaramar hukuma",
    "Ìjọba ìbílẹ̀",
    "Local government",
  ],
  [
    "Say hello to start your conversation.",
    "Ki ce sannu don fara hirarki.",
    "Sọ pé pẹ̀lẹ́ láti bẹ̀rẹ̀ ìjíròrò.",
    "Say hello to start your chat.",
  ],
  [
    "Couldn't load this",
    "Ba a iya loda wannan ba",
    "A kò lè gbé èyí wọlé",
    "This one no load",
  ],
  [
    "Your unsent posts and drafts stay safe on this device.",
    "Saƙonnin da ba ki aika ba suna nan a wannan na'ura.",
    "Àwọn àtẹ̀jáde tí o kò tíì fi ránṣẹ́ wà lórí ẹ̀rọ yìí.",
    "Posts wey you never send dey safe for this device.",
  ],
  [
    "Data & downloads",
    "Bayanan intanet da saukewa",
    "Dátà àti gbígbà sílẹ̀",
    "Data and downloads",
  ],
  [
    "Wifi-only downloads",
    "Sauke abubuwa da Wi-Fi kawai",
    "Gbà sílẹ̀ pẹ̀lú Wi-Fi nìkan",
    "Download only with Wi-Fi",
  ],
  [
    "Always available via long-press",
    "Ana iya amfani da shi ta dogon dannawa",
    "Tẹ̀ mọ́lẹ̀ láti lò ó",
    "Press and hold to use am",
  ],
  [
    "{name} sent you an assignment: {title}",
    "{name} ta aika miki aiki: {title}",
    "{name} fi iṣẹ́ ránṣẹ́ sí ọ: {title}",
    "{name} send you assignment: {title}",
  ],
  [
    "{name} sent you a message",
    "{name} ta aika miki saƙo",
    "{name} fi ìfiránṣẹ́ ránṣẹ́ sí ọ",
    "{name} send you message",
  ],
  [
    "New course added: {title}",
    "An ƙara sabon kwas: {title}",
    "A ti fi ẹ̀kọ́ tuntun kún un: {title}",
    "New course don land: {title}",
  ],
  [
    "of {count} available lessons",
    "daga cikin darussa {count}",
    "nínú ẹ̀kọ́ {count} tó wà",
    "out of {count} lessons",
  ],
  ["Home", "Gida", "Ilé", "Home"],
  ["Community", "Al'umma", "Àwùjọ", "Our community"],
  ["Learn", "Koyo", "Kọ́ ẹ̀kọ́", "Learn"],
  ["Progress", "Ci gaba", "Ìlọsíwájú", "Your progress"],
  ["Me", "Ni", "Èmi", "Me"],
  ["Language", "Harshe", "Èdè", "Language"],
  ["Light", "Haske", "Ìmọ́lẹ̀", "Light"],
  ["Dark", "Duhu", "Òkùnkùn", "Dark"],
  ["Welcome back", "Barka da dawowa", "Ẹ káàbọ̀ padà", "Welcome back"],
  [
    "Use the phone number or email and password your administrator gave you.",
    "Yi amfani da lambar waya ko imel da kalmar sirrin da mai kula ya ba ki.",
    "Lo nọ́mbà fóònù tàbí ímeèlì àti ọ̀rọ̀ aṣínà tí alábòójútó fún ọ.",
    "Use the phone number or email and password wey your admin give you.",
  ],
  [
    "Phone or email",
    "Lambar waya ko imel",
    "Nọ́mbà fóònù tàbí ímeèlì",
    "Phone number or email",
  ],
  ["Password", "Kalmar sirri", "Ọ̀rọ̀ aṣínà", "Password"],
  ["Your password", "Kalmar sirrinki", "Ọ̀rọ̀ aṣínà rẹ", "Your password"],
  ["Log in", "Shiga", "Wọlé", "Sign in"],
  ["Logging in...", "Ana shiga...", "Ń wọlé...", "We dey sign you in..."],
  [
    "Forgot password?",
    "Kin manta kalmar sirri?",
    "Ṣé o gbàgbé ọ̀rọ̀ aṣínà?",
    "You forget your password?",
  ],
  [
    "Need an account? Ask your programme administrator.",
    "Kina bukatar asusu? Tambayi mai kula da shirin.",
    "Ṣé o nílò àkọọ́lẹ̀? Béèrè lọ́wọ́ alábòójútó ètò rẹ.",
    "You need account? Ask your programme admin.",
  ],
  ["Staff sign in", "Shigar ma'aikata", "Ìwọlé òṣìṣẹ́", "Staff sign in"],
  [
    "Need help signing in?",
    "Kina bukatar taimako wajen shiga?",
    "Ṣé o nílò ìrànlọ́wọ́ láti wọlé?",
    "You need help to sign in?",
  ],
  [
    "Ask your programme administrator to reset your password. You do not need a verification code.",
    "Tambayi mai kula da shirin ya sake saita kalmar sirrinki. Ba ki bukatar lambar tabbatarwa.",
    "Béèrè lọ́wọ́ alábòójútó láti tún ọ̀rọ̀ aṣínà rẹ ṣe. O kò nílò kóòdù ìmúdájú.",
    "Ask your programme admin to reset your password. You no need any verification code.",
  ],
  [
    "Back to sign in",
    "Koma shafin shiga",
    "Padà sí ìwọlé",
    "Go back to sign in",
  ],
  [
    "YOUR NEXT CHAPTER",
    "SABON MATAKI A RAYUWARKI",
    "ÌPELE TUNTUN RẸ",
    "YOUR NEXT CHAPTER",
  ],
  [
    "Keep rising,",
    "Ci gaba da bunƙasa,",
    "Máa tẹ̀síwájú,",
    "Keep moving forward,",
  ],
  [
    "Every lesson, every small win. Your progress is right here.",
    "Kowane darasi da kowace nasara. Ga ci gabanki a nan.",
    "Gbogbo ẹ̀kọ́ àti gbogbo àṣeyọrí. Ìlọsíwájú rẹ wà níbí.",
    "Every lesson and every small win. See your progress here.",
  ],
  [
    "Continue learning",
    "Ci gaba da koyo",
    "Tẹ̀síwájú nínú ẹ̀kọ́",
    "Continue to learn",
  ],
  [
    "day streak",
    "kwanakin koyo a jere",
    "ọjọ́ ẹ̀kọ́ tẹ̀léra",
    "days you learn back to back",
  ],
  [
    "Keep your momentum going.",
    "Ki ci gaba da ƙoƙari.",
    "Máa tẹ̀síwájú.",
    "Keep am going.",
  ],
  [
    "Your next lesson starts a new streak.",
    "Darasi na gaba zai fara sabon jerin koyo.",
    "Ẹ̀kọ́ tó kàn yóò bẹ̀rẹ̀ ọjọ́ ẹ̀kọ́ tẹ̀léra tuntun.",
    "Your next lesson go start new learning streak.",
  ],
  [
    "Lessons completed",
    "Darussan da aka kammala",
    "Àwọn ẹ̀kọ́ tí o parí",
    "Lessons wey you finish",
  ],
  ["Medals earned", "Lambobin yabo", "Àwọn àmì ẹ̀yẹ", "Medals wey you earn"],
  [
    "Your learning achievements",
    "Nasarorinki a koyo",
    "Àṣeyọrí ẹ̀kọ́ rẹ",
    "Your learning wins",
  ],
  [
    "Recorded earnings",
    "Kuɗin shiga da aka rubuta",
    "Owó tí o rí gbà tí a kọ sílẹ̀",
    "Money wey you record",
  ],
  [
    "From your income milestones",
    "Daga nasarorin samun kuɗinki",
    "Láti àwọn àṣeyọrí owó rẹ",
    "From your money milestones",
  ],
  ["Learning XP", "Makin koyo", "Àwọn àmì ẹ̀kọ́", "Learning points"],
  [
    "Points earned through learning",
    "Makin da kika samu daga koyo",
    "Àwọn àmì tí o rí nínú ẹ̀kọ́",
    "Points wey you get from learning",
  ],
  [
    "ONE STEP AT A TIME",
    "MATAKI ƊAYA A LOKACI",
    "ÌGBÉSẸ̀ KỌ̀Ọ̀KAN",
    "ONE STEP AT A TIME",
  ],
  [
    "Your learning journey",
    "Tafiyarki ta koyo",
    "Ìrìnàjò ẹ̀kọ́ rẹ",
    "Your learning journey",
  ],
  ["View progress", "Duba ci gaba", "Wo ìlọsíwájú", "See your progress"],
  [
    "lessons completed",
    "darussan da aka kammala",
    "ẹ̀kọ́ tí o parí",
    "lessons wey you finish",
  ],
  [
    "Your assignments",
    "Ayyukan da aka ba ki",
    "Àwọn iṣẹ́ rẹ",
    "Your assignments",
  ],
  [
    "No assignments yet. New activities from your trainer or admin will appear here.",
    "Babu aikin da aka ba ki tukuna. Sabbin ayyuka daga mai koyarwa ko mai kula za su bayyana a nan.",
    "Kò sí iṣẹ́ síbẹ̀. Àwọn iṣẹ́ tuntun láti ọ̀dọ̀ olùkọ́ tàbí alábòójútó yóò hàn níbí.",
    "No assignment yet. New work from your trainer or admin go show here.",
  ],
  ["Due", "Ranar ƙarshe", "Ọjọ́ ìparí", "Finish before"],
  ["From", "Daga", "Láti", "From"],
  [
    "Recent activity",
    "Ayyukan baya-bayan nan",
    "Àwọn iṣẹ́ àìpẹ́",
    "Your recent activity",
  ],
  [
    "Your latest steps forward",
    "Sabbin matakan ci gabanki",
    "Àwọn ìgbésẹ̀ tuntun rẹ",
    "Your latest progress",
  ],
  [
    "Complete your first lesson to start your activity record.",
    "Kammala darasinki na farko don fara tarihin ayyukanki.",
    "Parí ẹ̀kọ́ àkọ́kọ́ rẹ láti bẹ̀rẹ̀ àkọsílẹ̀ iṣẹ́ rẹ.",
    "Finish your first lesson to start your activity record.",
  ],
  [
    "Lesson completed",
    "An kammala darasi",
    "O ti parí ẹ̀kọ́",
    "Lesson don finish",
  ],
  ["Notifications", "Sanarwa", "Àwọn ìfitónilétí", "Notifications"],
  ["unread", "ba a karanta ba", "tí a kò kà", "never read"],
  [
    "Assignments, messages, and new courses.",
    "Ayyuka, saƙonni, da sabbin kwasa-kwasai.",
    "Iṣẹ́, ìfiránṣẹ́ àti àwọn ẹ̀kọ́ tuntun.",
    "Assignments, messages and new courses.",
  ],
  [
    "Loading notifications...",
    "Ana loda sanarwa...",
    "Ń gbé ìfitónilétí wọlé...",
    "We dey load notifications...",
  ],
  [
    "You’re all caught up. New activity will appear here.",
    "Kin ga komai. Sabbin ayyuka za su bayyana a nan.",
    "O ti rí gbogbo rẹ̀. Iṣẹ́ tuntun yóò hàn níbí.",
    "You don see everything. New activity go show here.",
  ],
  ["View all", "Duba duka", "Wo gbogbo rẹ̀", "See all"],
  [
    "Mark all read",
    "Sa alamar an karanta duka",
    "Fi àmì pé o ti ka gbogbo rẹ̀",
    "Mark all as read",
  ],
  ["Your achievements", "Nasarorinki", "Àwọn àṣeyọrí rẹ", "Your achievements"],
  ["Earned", "An samu", "O ti rí gbà", "You don earn am"],
  ["Keep going", "Ci gaba", "Tẹ̀síwájú", "Keep going"],
  ["First Lesson", "Darasi na Farko", "Ẹ̀kọ́ Àkọ́kọ́", "First Lesson"],
  ["First Income", "Kuɗin Shiga na Farko", "Owó Àkọ́kọ́", "First Money"],
  ["7-Day Streak", "Kwana 7 na Koyo", "Ọjọ́ 7 Tẹ̀léra", "7 Days Back to Back"],
  [
    "30-Day Streak",
    "Kwana 30 na Koyo",
    "Ọjọ́ 30 Tẹ̀léra",
    "30 Days Back to Back",
  ],
  [
    "Halfway Hero",
    "An Kai Rabin Hanya",
    "O Ti Dé Ìdajì",
    "You Don Reach Halfway",
  ],
  [
    "Pathway Complete",
    "An Kammala Hanyar Koyo",
    "O Ti Parí Ọ̀nà Ẹ̀kọ́",
    "Learning Path Don Finish",
  ],
  ["Community Voice", "Muryar Al'umma", "Ohùn Àwùjọ", "Community Voice"],
  ["Helping Hand", "Mai Taimako", "Olùrànlọ́wọ́", "Helping Hand"],
  [
    "Course Graduate",
    "Wadda ta Kammala Kwas",
    "Ẹni Tó Parí Ẹ̀kọ́",
    "Course Graduate",
  ],
  ["Try again", "Sake gwadawa", "Gbìyànjú lẹ́ẹ̀kan sí i", "Try again"],
  ["Loading…", "Ana lodawa…", "Ń gbé wọlé…", "E dey load…"],
  [
    "Loading your dashboard...",
    "Ana loda shafinki...",
    "Ń gbé ojúewé rẹ wọlé...",
    "We dey load your dashboard...",
  ],
  [
    "Loading your activity...",
    "Ana loda ayyukanki...",
    "Ń gbé iṣẹ́ rẹ wọlé...",
    "We dey load your activity...",
  ],
  [
    "Something went wrong. Please try again.",
    "An samu matsala. Ki sake gwadawa.",
    "Ìṣòro kan wáyé. Jọ̀wọ́ gbìyànjú lẹ́ẹ̀kan sí i.",
    "Something no work. Abeg try again.",
  ],
  [
    "Incorrect phone/email or password.",
    "Lambar waya, imel ko kalmar sirri ba daidai ba ce.",
    "Nọ́mbà fóònù, ímeèlì tàbí ọ̀rọ̀ aṣínà kò tọ́.",
    "Phone, email or password no correct.",
  ],
  [
    "Your feed is quiet — for now",
    "Babu sabon saƙo a yanzu",
    "Kò sí ìròyìn tuntun síbẹ̀",
    "Your community quiet for now",
  ],
  [
    "Join a circle or share your first milestone to see the community here.",
    "Shiga rukuni ko raba nasararki ta farko don ganin al'umma a nan.",
    "Darapọ̀ mọ́ ẹgbẹ́ tàbí pín àṣeyọrí àkọ́kọ́ rẹ láti rí àwùjọ níbí.",
    "Join one circle or share your first win to see community activity here.",
  ],
  ["Browse circles", "Duba rukunoni", "Wo àwọn ẹgbẹ́", "See circles"],
  ["Share a win", "Raba nasara", "Pín àṣeyọrí", "Share your win"],
  ["No posts yet", "Babu saƙonni tukuna", "Kò sí àtẹ̀jáde síbẹ̀", "No post yet"],
  [
    "Be the first in your circle to share a milestone.",
    "Ki zama ta farko a rukuninki wajen raba nasara.",
    "Jẹ́ ẹni àkọ́kọ́ nínú ẹgbẹ́ rẹ láti pín àṣeyọrí.",
    "Be the first person for your circle to share a win.",
  ],
  ["Today", "Yau", "Lónìí", "Today"],
  ["Earlier", "A baya", "Ṣáájú", "Before now"],
  [
    "No notifications yet",
    "Babu sanarwa tukuna",
    "Kò sí ìfitónilétí síbẹ̀",
    "No notification yet",
  ],
  [
    "You'll see cheers, comments, and trainer messages here.",
    "Za ki ga goyon baya, sharhi, da saƙonnin mai koyarwa a nan.",
    "Ìwọ yóò rí ìyìn, ọ̀rọ̀ àti ìfiránṣẹ́ olùkọ́ níbí.",
    "You go see cheers, comments and trainer messages here.",
  ],
  ["Settings", "Saituna", "Àwọn ètò", "Settings"],
  ["Account", "Asusu", "Àkọọ́lẹ̀", "Account"],
  ["Safety", "Tsaro", "Ààbò", "Safety"],
  ["About", "Game da mu", "Nípa wa", "About"],
  ["Log out", "Fita", "Jáde", "Sign out"],
  ["Save", "Ajiye", "Fipamọ́", "Save"],
  ["Saving...", "Ana ajiyewa...", "Ń fipamọ́...", "E dey save..."],
  ["Cancel", "Soke", "Fagilé", "Cancel"],
  ["Back", "Koma baya", "Padà", "Go back"],
  ["Edit profile", "Gyara bayanai", "Ṣàtúnṣe àkọọ́lẹ̀", "Edit profile"],
  ["First name", "Sunan farko", "Orúkọ àkọ́kọ́", "First name"],
  ["Last name", "Sunan iyali", "Orúkọ ìdílé", "Surname"],
  ["Phone number", "Lambar waya", "Nọ́mbà fóònù", "Phone number"],
  ["Email address", "Adireshin imel", "Àdírẹ́sì ímeèlì", "Email address"],
  ["Medals", "Lambobin yabo", "Àwọn àmì ẹ̀yẹ", "Medals"],
  ["Streak", "Kwanakin koyo a jere", "Ọjọ́ ẹ̀kọ́ tẹ̀léra", "Learning streak"],
  [
    "XP earned",
    "Makin da aka samu",
    "Àwọn àmì tí o rí gbà",
    "Points wey you earn",
  ],
  [
    "Income trend",
    "Yadda kuɗin shiga ke tafiya",
    "Ìṣàn owó tí o rí gbà",
    "How your money dey grow",
  ],
  [
    "Most recent income",
    "Kuɗin shiga na baya-bayan nan",
    "Owó tí o rí gbà láìpẹ́",
    "Latest money wey you record",
  ],
  ["Milestones", "Nasarori", "Àwọn àṣeyọrí", "Milestones"],
  ["Complete", "An kammala", "Ó ti parí", "Complete"],
  [
    "Your pathways",
    "Hanyoyin koyonki",
    "Àwọn ọ̀nà ẹ̀kọ́ rẹ",
    "Your learning paths",
  ],
  ["Your learning path", "Hanyar koyonki", "Ọ̀nà ẹ̀kọ́ rẹ", "Your learning path"],
  [
    "All pathways",
    "Dukkan hanyoyin koyo",
    "Gbogbo ọ̀nà ẹ̀kọ́",
    "All learning paths",
  ],
  ["Start learning", "Fara koyo", "Bẹ̀rẹ̀ ẹ̀kọ́", "Start to learn"],
  ["Continue", "Ci gaba", "Tẹ̀síwájú", "Continue"],
  ["Join", "Shiga", "Darapọ̀", "Join"],
  ["Joined", "An shiga", "O ti darapọ̀", "You don join"],
  ["Circles", "Rukunoni", "Àwọn ẹgbẹ́", "Circles"],
  ["My circles", "Rukunonina", "Àwọn ẹgbẹ́ mi", "My circles"],
  ["All circles", "Dukkan rukunoni", "Gbogbo ẹgbẹ́", "All circles"],
  ["Share", "Raba", "Pín", "Share"],
  ["Publish", "Wallafa", "Tẹ̀ jáde", "Post am"],
  ["Post", "Saƙo", "Àtẹ̀jáde", "Post"],
  ["Cheer", "Goyi baya", "Ṣe ìyìn", "Cheer"],
  ["Hold", "Taimaka", "Ṣe àtìlẹ́yìn", "Support"],
  ["Celebrate", "Yi murna", "Ṣe ayẹyẹ", "Celebrate"],
  ["Send", "Aika", "Firanṣẹ́", "Send"],
  ["Send message", "Aika saƙo", "Fi ìfiránṣẹ́ ránṣẹ́", "Send message"],
  ["New assignment", "Sabon aiki", "Iṣẹ́ tuntun", "New assignment"],
  ["New message", "Sabon saƙo", "Ìfiránṣẹ́ tuntun", "New message"],
  ["New course", "Sabon kwas", "Ẹ̀kọ́ tuntun", "New course"],
  ["New activity", "Sabon aiki", "Ìṣẹ̀lẹ̀ tuntun", "New activity"],
  ["Read", "An karanta", "O ti kà", "Don read"],
  ["Unread", "Ba a karanta ba", "O kò tíì kà", "Never read"],
];
export function normalizeUi(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[’‘]/g, "'")
    .replace(/\.\.\./g, "…")
    .toLowerCase();
}
const maps: Record<string, Record<string, string>> = Object.fromEntries(
  ["ha", "yo", "pcm", "ig"].map((locale, i) => [
    locale,
    Object.fromEntries([
      ...UI_STRINGS.filter((row) => row[i + 1]).map((row) => [
        normalizeUi(row[0]),
        row[i + 1],
      ]),
      ...extended.map((row) => [normalizeUi(row[0]), row[i + 1]]),
      ...messages.map((row) => [normalizeUi(row[0]), row[i + 1]]),
      ...errors.map((row) => [normalizeUi(row[0]), row[i + 1]]),
      ...(locale === "ig"
        ? Object.entries(igbo).map(([key, value]) => [normalizeUi(key), value])
        : []),
    ]),
  ]),
);
export function hasUiTranslation(locale: string, text: string): boolean {
  return (
    locale === "en" || Object.hasOwn(maps[locale] ?? {}, normalizeUi(text))
  );
}
function resolveUi(locale: string, text: string): string {
  if (locale === "en" || !Object.hasOwn(maps, locale)) return text;
  const key = normalizeUi(text);
  const translated = Object.hasOwn(maps[locale], key)
    ? maps[locale][key]
    : undefined;
  if (translated)
    return (
      (text.match(/^\s*/)?.[0] ?? "") +
      translated +
      (text.match(/\s*$/)?.[0] ?? "")
    );
  const patterns: [RegExp, string, string[]][] = [
    [
      /^(.+) sent you an assignment: (.+)$/,
      "{name} sent you an assignment: {title}",
      ["name", "title"],
    ],
    [/^(.+) sent you a message$/, "{name} sent you a message", ["name"]],
    [/^New course added: (.+)$/, "New course added: {title}", ["title"]],
    [/^of (\d+) available lessons$/, "of {count} available lessons", ["count"]],
    [
      /^(.+) nominated a participant for sponsorship\.$/,
      "{name} nominated a participant for sponsorship.",
      ["name"],
    ],
    [
      /^(\d+) participants registered\. They can sign in immediately without OTP\.$/,
      "{count} participants registered. They can sign in immediately without OTP.",
      ["count"],
    ],
  ];
  for (const [pattern, key, fields] of patterns) {
    const match = text.match(pattern);
    const template = maps[locale][normalizeUi(key)];
    if (match && template)
      return template.replace(/\{(\w+)\}/g, (placeholder, field: string) => {
        const index = fields.indexOf(field);
        return index >= 0 ? match[index + 1] : placeholder;
      });
  }
  return text;
}

export type UiValues = Record<string, string | number>;
export function translateUi(
  locale: string,
  text: string,
  values?: UiValues,
): string {
  const translated = resolveUi(locale, text);
  if (!values) return translated;
  return translated.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}
