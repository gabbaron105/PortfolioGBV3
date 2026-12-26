// Wszystkie treści strony. Zdjęcia projektów są w src/shots/<id>.jpg
const gh = (path) => `https://github.com/${path}`;

export const projects = [
  { id: 'licyolo', name: 'licYolo', url: gh('gabbaron105/licYolo'), tech: 'Flutter, Python, YOLO, Gemini, ESP32-CAM',
    pl: 'Naszyjnik z kamerą dla osób starszych i słabowidzących. ESP32-CAM wysyła zdjęcia na serwer, YOLO wykrywa przedmioty, a Gemini opisuje, gdzie leżą. Wyniki trafiają do aplikacji we Flutterze.',
    en: 'A camera necklace for older and visually impaired people. An ESP32-CAM sends photos to a server, YOLO detects objects and Gemini describes where they are. Results show up in a Flutter app.' },
  { id: 'finder', name: 'Repo Finder', url: gh('gabbaron105/Repo_Finder'), tech: 'Node.js, JavaScript, Gemini API, GitHub API',
    pl: 'Wyszukiwarka projektów z GitHuba. Piszesz zwykłym zdaniem, czego szukasz, a AI układa zapytanie, tłumaczy, czym jest projekt i jak go uruchomić. Bez zewnętrznych zależności, z testami.',
    en: 'A search engine for GitHub projects. Describe what you need in plain words and AI builds the query, then explains what each project is and how to run it. No dependencies, with tests.' },
  { id: 'torch', name: 'AI_torchGB', url: gh('gabbaron105/AI_torchGB'), tech: 'Python, PyTorch, FastAPI, OpenCV',
    pl: 'Sieci neuronowe rozpoznające litery A–Z, trenowane na zbiorze EMNIST. Do porównania są dwa modele, CNN i MLP, a całość ma własne API i stronę do testów.',
    en: 'Neural networks that recognise the letters A–Z, trained on EMNIST. Two models to compare, a CNN and an MLP, with an API and a test page.' },
  { id: 'mojinst', name: 'MojInst', url: gh('gabbaron105/mojinst'), tech: 'Next.js, TypeScript, Tailwind CSS, Sanity',
    pl: 'Aplikacja społecznościowa inspirowana Instagramem: posty ze zdjęciami, polubienia, profile i wyszukiwarka.',
    en: 'A social app inspired by Instagram: photo posts, likes, profiles and search.' },
  { id: 'eleshop', name: 'Eleshop', url: gh('JKrispel/Eleshop'), tech: 'JavaScript, Firebase, HTML, CSS',
    pl: 'Sklep internetowy z elektroniką: przeglądanie produktów, koszyk i zakupy. Projekt zespołowy.',
    en: 'An online electronics store with product browsing, a cart and checkout. A team project.' },
  { id: 'bhl', name: 'BHL 2023', url: gh('rblac/bhl23'), tech: 'JavaScript, Node.js, Express',
    pl: 'Hackathon BHL 2023. Zespołowo zbudowana aplikacja do zarządzania magazynem. Moja część to głównie strona i serwer.',
    en: 'The BHL 2023 hackathon. A warehouse management app built as a team. I mainly worked on the website and the server.' },
];

export const skills = [
  ['Frontend', 'React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML, CSS'],
  ['Backend', 'Node.js, Express, REST API, Python, SQL, MongoDB'],
  ['Mobile', 'Flutter, Dart'],
  ['AI', 'PyTorch, YOLO, OpenCV, Gemini API'],
  [{ pl: 'Narzędzia', en: 'Tools' }, 'Git, GitHub, VS Code'],
];

// Doświadczenie i edukacja z CV, od najnowszych
export const jobs = [
  { when: { pl: '05/2024 – obecnie', en: '05/2024 – present' }, where: 'ISS, Warszawa',
    pl: ['Pomoc w sprawach administracyjnych', 'Zastępuję pracowników na różnych stanowiskach: wsparcie IT, recepcja, pomoc techniczna i administracja. Pomagam w bieżących problemach technicznych i organizacyjnych.'],
    en: ['Administrative support', 'I cover for colleagues in different roles: IT support, reception, technical help and administration. I help with day-to-day technical and organisational problems.'] },
  { when: { pl: '06/2025 – 04/2026', en: '06/2025 – 04/2026' }, where: 'ISS, Warszawa',
    pl: ['IT Helpdesk', 'Rozwiązywałem problemy użytkowników z Windowsem i pakietem Microsoft Office, diagnozowałem usterki sprzętu i oprogramowania, wymieniałem dyski i baterie. Prowadziłem też bazę uprawnień dostępu do drukarek.'],
    en: ['IT Helpdesk', 'I solved users\' problems with Windows and Microsoft Office, diagnosed hardware and software faults, and replaced drives and batteries. I also maintained the database of printer access permissions.'] },
  { when: { pl: '05/2019 – 10/2019', en: '05/2019 – 10/2019' }, where: 'Programistrz sp. z o.o., Milanówek',
    pl: ['Nauczyciel programowania', 'Prowadziłem zajęcia z podstaw JavaScriptu dla dzieci i młodzieży i pomagałem im w prostych projektach.'],
    en: ['Programming teacher', 'I taught JavaScript basics to children and teenagers and helped them with simple projects.'] },
];

export const schools = [
  { when: { pl: '10/2026 – obecnie', en: '10/2026 – present' }, where: 'Uniwersytet WSB Merito Warszawa',
    pl: ['Informatyka, studia magisterskie'], en: ['Computer science, master\'s degree'] },
  { when: { pl: '10/2021 – 07/2025', en: '10/2021 – 07/2025' }, where: 'Uniwersytet SWPS, Warszawa',
    pl: ['Informatyka, studia licencjackie'], en: ['Computer science, bachelor\'s degree'] },
];

export const words = {
  pl: {
    role: 'Full-stack developer. Rozejrzyj się po moim pokoju.', home: 'Pokój', projects: 'Projekty', about: 'O mnie', contact: 'Kontakt', game: 'Gra', tictac: 'Kółko i krzyżyk', yours: 'Twój ruch. Stawiasz krzyżyki.', bots: 'Bot się zastanawia…', X: 'Wygrywasz! Dobra robota.', O: 'Bot wygrywa. Rewanż?', draw: 'Remis.', you: 'Ty', bot: 'Bot', easy: 'Łatwy', hard: 'Trudny', again: 'Nowa gra', cell: 'Pole', empty: 'puste', back: 'Wróć', board: 'Na tablicę',
    menu: 'Menu', close: 'Zamknij menu', other: 'English', rainOn: 'Włącz deszcz', rainOff: 'Wycisz deszcz', lampOn: 'Zapal lampkę', lampOff: 'Zgaś lampkę',
    code: 'Kod na GitHubie', prev: 'Poprzedni', next: 'Następny', tech: 'Technologie', jobs: 'Doświadczenie', schools: 'Edukacja', langs: 'Języki', speak: 'Polski (ojczysty), angielski (B2+/C1), rosyjski (tylko w mowie)',
    bio: ['Cześć, jestem Gabriel. Skończyłem informatykę i jestem full-stack developerem: robię wszystko od bazy danych, przez API, po to, co widać na ekranie. Teraz robię studia magisterskie, też z informatyki.', 'Pracowałem na helpdesku IT, więc umiem dojść do źródła problemu i wytłumaczyć go komuś, kto nie jest z branży. Wcześniej uczyłem dzieci i młodzież programowania.', 'Po godzinach rozwijam się w AI i cyberbezpieczeństwie. Najwięcej uczę się na własnych projektach. Wiszą na tablicy obok.'],
    write: 'Napisz do mnie', name: 'Imię', email: 'E-mail', message: 'Wiadomość', send: 'Wyślij', sending: 'Wysyłam…', sent: 'Wysłane. Dzięki, odezwę się!',
    fail: 'Nie udało się wysłać. Spróbuj później albo złap mnie na GitHubie.', invalid: 'Sprawdź, czy wszystkie pola są poprawne.', limit: 'Za dużo wiadomości naraz. Spróbuj za kilka minut.',
    ping: 'Masz pytanie? Napisz.', now: 'teraz',
  },
  en: {
    role: 'Full-stack developer. Have a look around my room.', home: 'Room', projects: 'Projects', about: 'About me', contact: 'Contact', game: 'Game', tictac: 'Tic-tac-toe', yours: 'Your move. You play crosses.', bots: 'The bot is thinking…', X: 'You win! Nice one.', O: 'The bot wins. Rematch?', draw: 'A draw.', you: 'You', bot: 'Bot', easy: 'Easy', hard: 'Hard', again: 'New game', cell: 'Square', empty: 'empty', back: 'Back', board: 'To the board',
    menu: 'Menu', close: 'Close menu', other: 'Polski', rainOn: 'Turn rain on', rainOff: 'Mute rain', lampOn: 'Lamp on', lampOff: 'Lamp off',
    code: 'Code on GitHub', prev: 'Previous', next: 'Next', tech: 'Technologies', jobs: 'Experience', schools: 'Education', langs: 'Languages', speak: 'Polish (native), English (B2+/C1), Russian (spoken only)',
    bio: ['Hi, I am Gabriel. I have a computer science degree and I am a full-stack developer: I build everything from the database, through the API, to what you see on screen. I am now doing a master\'s degree, also in computer science.', 'I have worked on an IT helpdesk, so I know how to get to the root of a problem and explain it to someone outside the field. Before that I taught programming to children and teenagers.', 'After hours I learn about AI and cybersecurity. My own projects teach me the most. They hang on the board next to this screen.'],
    write: 'Write to me', name: 'Name', email: 'E-mail', message: 'Message', send: 'Send', sending: 'Sending…', sent: 'Sent. Thanks, I will get back to you!',
    fail: 'Could not send it. Try later or find me on GitHub.', invalid: 'Please check that all fields are correct.', limit: 'Too many messages at once. Try again in a few minutes.',
    ping: 'Got a question? Write to me.', now: 'now',
  },
};
