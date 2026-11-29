/* Closing choices reuse the existing song deck, library and button styles. */
(() => {
  const scene=document.querySelector('[data-scene-id="closing-song"] .scene-inner');
  if(!scene || !document.body.classList.contains('minute-before'))return;
  const deck=document.getElementById('songDeck'),library=document.getElementById('songLibraryReview');
  const group=document.createElement('div');group.className='closing-media';group.setAttribute('aria-label','בחירת מתנה לסיום הבוקר');
  const make = (label, onClick, parent = group) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = parent === group ? 'closing-tile' : 'secondary-button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    parent.append(button);
    return button;
  };
  const category = (id, label) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'surprise-film mantra-dialog';
    dialog.setAttribute('aria-labelledby', id);
    dialog.innerHTML = '<header><h2></h2><form method="dialog"><button class="secondary-button">סגירה וחזרה</button></form></header>';
    const heading = dialog.querySelector('h2');
    heading.id = id;
    heading.textContent = label;
    document.body.append(dialog);
    return dialog;
  };
  const songs = category('closingSongOptionsTitle', 'שיר');
  const songOptions = document.createElement('div');
  songOptions.className = 'closing-options';
  songs.append(songOptions);
  make('שיר', () => songs.showModal()).setAttribute('aria-haspopup', 'dialog');
  const reveal=()=>{deck.hidden=false;};
  make('בחירה אינטואיטיבית',()=>{
    songs.close();
    library.open=false;library.hidden=true;reveal();
    const draw=document.getElementById('drawClosingSong');
    document.getElementById('closingSongCard').hidden=true;
    document.getElementById('songDeckBack').hidden=false;
    deck.classList.remove('is-revealed');draw.disabled=false;draw.hidden=false;draw.click();
    deck.scrollIntoView({block: 'nearest'});
  }, songOptions);
  make('מהרשימה שלי', () => {
    songs.close();
    deck.hidden = true;
    library.hidden = false;
    library.open = true;
    document.getElementById('songLibrarySearch').focus();
  }, songOptions);
  const waitingMantras = document.getElementById('arrivalSongSelect');
  if (waitingMantras?.options.length) {
    const dialog = document.createElement('dialog');
    dialog.className = 'surprise-film mantra-dialog';
    dialog.setAttribute('aria-labelledby', 'closingMantraTitle');
    dialog.innerHTML = `
      <header>
        <h2 id="closingMantraTitle">מנטרות</h2>
        <form method="dialog">
          <button class="secondary-button" type="submit">סגירה וחזרה</button>
        </form>
      </header>
      <label for="closingMantraSelect">איזו מנטרה תרצי לשמוע?</label>
      <select id="closingMantraSelect" autofocus></select>
      <audio controls preload="none" aria-label="נגן מנטרות"></audio>
      <p role="status"></p>`;
    document.body.append(dialog);

    const select = dialog.querySelector('select');
    select.append(...Array.from(waitingMantras.options, option => option.cloneNode(true)));
    const audio = dialog.querySelector('audio');
    const status = dialog.querySelector('[role="status"]');
    let selectionRevision=0;
    const selectTrack = async () => {
      const revision=++selectionRevision,src=select.value,playing=!audio.paused;
      status.textContent = '';
      await window.KAMA_AUDIO_FADE.pause(audio);
      if(revision!==selectionRevision)return;
      audio.src = src;
      if(playing)window.KAMA_AUDIO_FADE.play(audio).catch(()=>{status.textContent='אפשר להפעיל את המנטרה בנגן.';});
    };
    select.addEventListener('change', selectTrack);
    selectTrack();
    audio.addEventListener('play', () => document.dispatchEvent(new Event('kama:play-surprise-film')));
    audio.addEventListener('error', () => {
      status.textContent = 'המנטרה לא נטענה. אפשר לבחור מנטרה אחרת.';
    });
    dialog.addEventListener('close', () => window.KAMA_AUDIO_FADE.pause(audio));
    make('מנטרות', () => dialog.showModal()).setAttribute('aria-haspopup', 'dialog');
  }
  if (window.kamaSurpriseFilms?.length) {
    const dialog = document.createElement('dialog');
    dialog.id = 'surpriseFilmDialog';
    dialog.className = 'surprise-film';
    dialog.setAttribute('aria-labelledby', 'surpriseFilmTitle');
    dialog.innerHTML = `
      <header>
        <h2 id="surpriseFilmTitle">בחירת סרטון לבוקר</h2>
        <form method="dialog">
          <button class="secondary-button" autofocus>סגירה וחזרה</button>
        </form>
      </header>
      <div class="film-options" role="group" aria-label="סרטונים לפי יום"></div>
      <video controls playsinline preload="none" hidden></video>
      <p role="status"></p>`;
    document.body.append(dialog);
    const video = dialog.querySelector('video');
    const status = dialog.querySelector('[role="status"]');
    const weekday = new Intl.DateTimeFormat('he-IL', {
      timeZone: 'Asia/Bangkok', weekday: 'long'
    });
    const options = dialog.querySelector('.film-options');
    const films = window.kamaSurpriseFilms;

    video.addEventListener('error', () => {
      if (dialog.open) status.textContent = 'הסרטון לא נטען. אפשר לסגור ולפתוח שוב.';
    });
    dialog.addEventListener('close', () => {
      video.pause();
      video.hidden = true;
      video.removeAttribute('src');
      video.load();
    });

    films.forEach((film, index) => {
      const day = weekday.format(new Date(film.date + 'T00:00:00Z'));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'film-option';
      button.dataset.color = String(index % 5);
      button.dataset.day = day;
      button.setAttribute('aria-pressed', 'false');
      const label = document.createElement('span');
      label.textContent = day;
      const title = document.createElement('strong');
      title.textContent = film.title;
      button.append(label, title);
      options.append(button);
      button.addEventListener('click', () => {
        document.dispatchEvent(new Event('kama:play-surprise-film'));
        options.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        status.textContent = '';
        video.setAttribute('aria-label', film.title);
        video.src = film.src;
        video.hidden = false;
        video.play().catch(() => { /* Native controls remain available. */ });
      });
    });

    make('סרטון', () => {
      const today = weekday.format(new Date());
      for (const button of options.children) {
        const matchesToday = button.dataset.day === today;
        button.toggleAttribute('data-today', matchesToday);
        button.firstChild.textContent = matchesToday ? today + ' · היום' : button.dataset.day;
        button.setAttribute('aria-pressed', 'false');
      }
      status.textContent = '';
      dialog.showModal();
    }).setAttribute('aria-haspopup', 'dialog');
  }

  const cards = category('closingCardsTitle', 'קלפים');
  cards.append(scene.querySelector('.closing-cards'));
  make('קלפים', () => cards.showModal()).setAttribute('aria-haspopup', 'dialog');

  library.addEventListener('click',event=>{if(event.target.closest('.song-library-card button')){reveal();library.open=false;library.hidden=true;}});
  scene.querySelector('.song-deck-intro').insertAdjacentElement('afterend',group);
  deck.hidden=true;library.hidden=true;
})();
