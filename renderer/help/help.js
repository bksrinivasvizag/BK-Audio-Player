/* BK Audio Player — Help topics (Settings › Help, F1). Searchable: title, summary, words (what people call
   things) and the text. Pictures are in this folder (taken from the app with a demo library). On a Mac "Ctrl" is
   shown as ⌘. Each topic: id, group, title, summary, words, body (HTML), see (related topics). */
window.HELP_TOPICS = [

// ---------------------------------------------------------------- Getting started
{ id: 'overview', group: 'Getting started', title: 'The main window at a glance',
  summary: 'What each part of the window is for — with a numbered picture.',
  words: 'start begin beginner first time overview tour layout window screen parts introduction where how',
  see: ['add-music', 'queue', 'controls'],
  body: `
<p>BK Audio Player has two halves: on the <b>left</b> your music (the library), on the <b>right</b> what plays (the queue) with the player buttons under it.</p>
<img src="help/main-window.webp" alt="The main window with numbered parts">
<span class="cap">The main window — the numbers are explained below.</span>
<ol>
<li><b>Library folders</b> — the folders with your music, and the lists <span class="ui">Favourites</span>, <span class="ui">Recently played</span> and <span class="ui">Most played</span>. See <a data-topic="add-music">Add your music</a>.</li>
<li><b>Song list</b> — the songs of the folders that are ticked (or of the folder you clicked). Double-click a song to add it to the queue.</li>
<li><b>Search box</b> — type a few letters to find a song. See <a data-topic="search">Find songs</a>.</li>
<li><b>Queue</b> — the songs that will play, in this order. The playing song is lit. See <a data-topic="queue">The queue</a>.</li>
<li><b>YouTube</b> (red) and <b>Scheduler</b> (yellow clock) buttons, then <span class="ui">Save queue as playlist</span>, <span class="ui">Playlists</span>, <span class="ui">Clear queue</span> and the <span class="ui">⋯</span> queue tools.</li>
<li><b>Play modes</b> — Shuffle, Loop all, Loop one, Stop after each song, Clear at end, Remove played. See <a data-topic="controls">Play, pause, next</a>.</li>
<li><b>Player buttons</b> — Previous, Stop, Play / Pause, Fade out and stop, Next; the volume is on the right.</li>
<li><b>Sound output</b> (which sound card plays), <b>speed</b> and <b>sleep timer</b>.</li>
<li><b>Settings and Help</b> — this window. Beside it: the library panel button, the mini player button and the theme.</li>
</ol>
<div class="tip">Rest the mouse on any button for a moment: a tip says what it does and which key does the same.</div>` },

{ id: 'add-music', group: 'Getting started', title: 'Add your music (library folders)',
  summary: 'Add the folders with your songs. New files are found by themselves.',
  words: 'library folder folders add music songs import scan rescan files mp3 drive pendrive usb nas network new remove subfolder browse',
  see: ['search', 'explorer-menu', 'favourites'],
  body: `
<p>The player shows the songs of the folders you add. Your files stay where they are — nothing is copied or moved.</p>
<h5>Add a folder</h5>
<ol>
<li>Click <span class="ui">+ Add</span> at the top of <span class="ui">Library Folders</span> and choose one or more folders.</li>
<li>Or drag folders from File Explorer (Finder on a Mac) onto the left side of the window.</li>
<li>Or right-click a folder in File Explorer → <span class="ui">Add to BK Audio Player library</span>.</li>
</ol>
<img src="help/library.webp" alt="Library folders with a folder opened and its songs">
<span class="cap">A folder opened with its arrow; clicking “Meditation” shows only that folder’s songs.</span>
<h5>Working with folders</h5>
<ul>
<li>The <b>tick box</b> decides whether a folder’s songs are in the song list and in searches.</li>
<li>The <b>arrow</b> opens the subfolders. Click a subfolder to see only its songs — the song list then says “in BK Songs › Meditation”; click its <b>×</b> to see everything again.</li>
<li>New songs you copy into a folder appear by themselves. The <span class="ui">↻</span> button scans all folders again.</li>
<li><b>Right-click a folder</b> for: <span class="ui">Play all (replace queue)</span>, <span class="ui">Add all to queue</span>, <span class="ui">Browse this folder</span>, <span class="ui">Open in Explorer</span>, <span class="ui">Rescan</span> and <span class="ui">Remove from library</span> (this only removes it from the list — the files are not deleted).</li>
<li>A folder on a pendrive or network drive that is not connected shows in orange; its songs come back when the drive is back.</li>
</ul>` },

{ id: 'search', group: 'Getting started', title: 'Find songs: search',
  summary: 'Type a few letters of a song or folder name; add the results to the queue.',
  words: 'search find filter look for name letters type results ctrl+f query select several add all videos',
  see: ['add-music', 'queue', 'favourites'],
  body: `
<p>Click the search box at the bottom of the song list (or press <kbd>Ctrl</kbd>+<kbd>F</kbd>) and type.</p>
<img src="help/search.webp" alt="Searching for 'song'">
<span class="cap">Searching for “song”: the matching letters are lit.</span>
<ul>
<li>Every word you type must appear in the song name or its folder name. Songs whose name <b>starts</b> with what you typed come first.</li>
<li>Only the folders that are ticked are searched.</li>
<li><kbd>Esc</kbd> or the <b>×</b> in the box clears the search.</li>
<li><span class="ui">+ Add N results</span> adds all the songs found to the queue.</li>
<li>Double-click a song to add it to the queue. Select several with <kbd>Ctrl</kbd>+click (one more) or <kbd>Shift</kbd>+click (a range): a bar appears with <span class="ui">Add to queue</span> and <span class="ui">Play next</span>. <kbd>Enter</kbd> adds the selected songs.</li>
<li>Right-click a song for <span class="ui">Play now</span>, <span class="ui">Play next</span>, <span class="ui">Pre-listen</span>, favourites, <span class="ui">Add to playlist…</span> and more.</li>
<li>When your library has video files, <span class="ui">All</span> / ♪ / 🎬 buttons above the list show everything, only songs, or only videos.</li>
</ul>` },

{ id: 'favourites', group: 'Getting started', title: 'Favourites, Recently played, Most played',
  summary: 'Lists the player keeps for you — mark favourites with the heart.',
  words: 'favourite favourites favorite heart like love recent recently history played most popular count top list youtube live channels',
  see: ['search', 'playlists'],
  body: `
<ul>
<li><b>Favourites</b> — click the <b>♡</b> beside the playing song (or press <kbd>F</kbd>), or right-click any song → <span class="ui">Add to favourites</span>.</li>
<li><b>Recently played</b> — the songs you played, newest first.</li>
<li><b>Most played</b> — the songs you play most often, with how many times.</li>
<li><b>YouTube live</b> — your <a data-topic="live">YouTube live channels</a> (Settings › YouTube). Play or add one and it plays what the channel streams live now; “… is not live now” when nothing is on air. Right-click the list → <span class="ui">Add / remove live channels…</span>; right-click a channel → <span class="ui">Remove this live channel</span>.</li>
</ul>
<p>Click a list at the top of <span class="ui">Library Folders</span> to show its songs in the song list. Right-click the list for <span class="ui">Play all (replace queue)</span>, <span class="ui">Add all to queue</span>, <span class="ui">Clear favourites</span> / <span class="ui">Clear history</span> / <span class="ui">Reset play counts</span>, or <span class="ui">Hide from this list</span>.</p>
<p>Right-click a song in Recently played → <span class="ui">Remove from history</span>; in Most played → <span class="ui">Reset play count</span>.</p>
<div class="tip">A hidden list comes back in Settings › Show / hide.</div>` },

{ id: 'settings', group: 'Getting started', title: 'Settings: where to find an option',
  summary: 'Open Settings, then click a heading to show its options.',
  words: 'settings options preferences setup configure configuration gear cog sections headings open close where find option',
  see: ['look', 'cards', 'start'],
  body: `
<p>Click the <b>gear</b> button at the top right to open Settings (<kbd>F1</kbd> opens it at Help). Settings has its own window, which remembers its size and place.</p>
<img src="help/settings.webp" alt="Settings with every section closed">
<span class="cap">Every section closed: click a heading to show its options.</span>
<ul>
<li>One section is open at a time; click its heading again to close it.</li>
<li>Changes work at once — there is no Save button. <kbd>Esc</kbd> closes Settings.</li>
</ul>
<h5>What is where</h5>
<ul>
<li><b>Theme</b>, <b>Display</b> (sizes, the player’s name) and <b>Show / hide</b> — how the player looks. See <a data-topic="look">Themes, sizes and what is shown</a>.</li>
<li><b>Sound output</b> — the sound card, and pre-listen on / off with its card. See <a data-topic="cards">Sound cards</a>.</li>
<li><b>Playback</b> — starting with Windows, carrying on playing, global shortcuts, the File Explorer menu, fade-out length, long tracks, times around the progress bar.</li>
<li><b>Extra features</b> — between songs (silence, fade, crossfade), even loudness, the now-playing text file, the mini player.</li>
<li><b>Recording</b> — the Recorder, and Recorders 1, 2 and 3. <b>Running unattended</b> — keeping the computer awake, and a default folder so there is no silence. <b>Exit protection</b> — the player is not closed by a slip.</li>
<li><b>YouTube</b> (the save folder, the quality and your YouTube live channels), <b>Scheduler</b>, <b>Remote control</b> (phone and Stream Deck), <b>Updates</b> and <b>Keyboard shortcuts</b>.</li>
<li><b>Backup</b> — every setting in one file, and putting it back after a reinstall. See <a data-topic="backup">Backup</a>.</li>
</ul>` },

// ---------------------------------------------------------------- Queue and playing
{ id: 'queue', group: 'Queue and playing', title: 'The queue: add, arrange, remove',
  summary: 'Add songs, change the order, play next, select several, undo a removal.',
  words: 'queue order add remove delete move drag drop next up top bottom select several multiple undo duplicate already playlist list right-click menu',
  see: ['queue-tools', 'playlists', 'controls'],
  body: `
<h5>Adding songs</h5>
<ul>
<li>Double-click a song in the song list, or drag songs into the queue (they go where you drop them).</li>
<li>Right-click a song → <span class="ui">Play next</span> puts it right after the playing song; <span class="ui">Play now</span> plays it at once.</li>
<li>Drag song files from File Explorer onto the queue.</li>
<li>The same song is never added twice: the player says it is already in the queue.</li>
</ul>
<img src="help/queue.webp" alt="The queue with two songs selected">
<span class="cap">Two songs selected (Ctrl+click): the bar at the bottom moves or removes them together.</span>
<h5>In the queue</h5>
<ul>
<li><b>Double-click</b> a song to play it.</li>
<li><b>Drag</b> a song by its <b>⠿</b> handle to change the order.</li>
<li>When you rest the mouse on a song, quick buttons appear: <b>🎧</b> pre-listen, <b>↗</b> show the file in Explorer, <b>×</b> remove.</li>
<li>Select several with <kbd>Ctrl</kbd>+click or <kbd>Shift</kbd>+click: the bar offers <span class="ui">Play next</span>, <span class="ui">Top</span>, <span class="ui">Bottom</span> and <span class="ui">Remove</span>. <kbd>Delete</kbd> removes the selected songs, <kbd>Ctrl</kbd>+<kbd>A</kbd> selects all.</li>
<li>Removed several by mistake? Click <span class="ui">Undo</span> above the queue or press <kbd>Ctrl</kbd>+<kbd>Z</kbd>.</li>
<li>The <b>trash</b> button clears the queue (the playing song stays).</li>
</ul>
<img src="help/song-menu.webp" alt="Right-click menu of a queue song">
<span class="cap">Right-click a song in the queue for everything you can do with it.</span>` },

{ id: 'queue-tools', group: 'Queue and playing', title: 'Queue tools (the ⋯ menu)',
  summary: 'Remove duplicates or played songs, shuffle once, sort, reverse.',
  words: 'tools menu more dots duplicates double sort alphabetical name folder reverse shuffle once random tidy clean',
  see: ['queue', 'controls'],
  body: `
<p>Click <span class="ui">⋯</span> at the top right of the queue:</p>
<img src="help/queue-tools.webp" alt="The queue tools menu">
<ul>
<li><span class="ui">Remove duplicates</span> — keeps each song once.</li>
<li><span class="ui">Remove played songs</span> — removes the songs above the playing one.</li>
<li><span class="ui">Shuffle the order (once)</span> — mixes the queue once; the playing song stays first. (The Shuffle button instead picks songs at random as it goes.)</li>
<li><span class="ui">Sort by name (A–Z)</span>, <span class="ui">Sort by folder</span>, <span class="ui">Reverse the order</span>.</li>
<li><span class="ui">Add YouTube links…</span> and <span class="ui">Clear the queue</span>.</li>
</ul>` },

{ id: 'controls', group: 'Queue and playing', title: 'Play, pause, next — and the play modes',
  summary: 'The player buttons, and what Shuffle, Loop, Stop after each, Clear at end and Remove played do.',
  words: 'play pause stop next previous back skip fade out shuffle random loop repeat one all cue mode stop after each clear at end remove played buttons seek position time',
  see: ['sound', 'transitions', 'keys'],
  body: `
<img src="help/controls.webp" alt="The player buttons">
<span class="cap">The player: song, position, play modes on the left, player buttons in the middle, volume on the right.</span>
<h5>Player buttons</h5>
<ul>
<li><b>Previous</b> — back to the start of the song (or the song before, in its first 3 seconds).</li>
<li><b>Stop</b> · <b>Play / Pause</b> (<kbd>Space</kbd>) · <b>Fade out and stop</b> — the music fades away (Settings › Playback › Fade-out length) and stops · <b>Next</b>.</li>
<li>Click or drag the <b>progress bar</b> to jump; <kbd>←</kbd> / <kbd>→</kbd> jump 5 seconds. Click the time on the right to choose how the times are shown.</li>
</ul>
<h5>Play modes (on = lit)</h5>
<ul>
<li><b>Shuffle</b> (<kbd>S</kbd>) — plays the songs in a random order, each once per round.</li>
<li><b>Loop all</b> — starts the queue again after the last song. <b>Loop one</b> — repeats the playing song. (<kbd>L</kbd> goes off → all → one.)</li>
<li><b>Stop after each song</b> (cue mode) — the next song is made ready, and waits for you to press Play. Good for programmes and announcements.</li>
<li><b>Clear at end</b> (<kbd>Shift</kbd>+<kbd>K</kbd>) — empties the queue list when the last song has finished.</li>
<li><b>Remove played</b> — each song leaves the queue after it has played (or when Next skips it).</li>
</ul>` },

{ id: 'sound', group: 'Queue and playing', title: 'Volume, speed and sleep timer',
  summary: 'Volume and mute, playing faster or slower, stopping after a while.',
  words: 'volume loud louder quiet softer mute speed faster slower tempo pitch sleep timer stop later night bedtime minutes',
  see: ['controls', 'transitions'],
  body: `
<ul>
<li><b>Volume</b> — the slider at the right of the player, or <kbd>↑</kbd> / <kbd>↓</kbd>. <b>Mute</b> — the speaker button or <kbd>M</kbd>.</li>
<li><b>Speed</b> (the gauge at the bottom) — 0.5× to 2×. The pitch stays the same, so voices still sound natural.</li>
<li><b>Stop the music at a time</b> (<span class="ui">Stop at…</span>, above the heart) — choose a time of day (hours, minutes, seconds): whatever plays then fades out and stops, and the queue does not go on. <span class="ui">Silent at the time</span> starts the fade before the time, so that at the time itself nothing plays; <span class="ui">The fade-out starts at the time</span> plays until the time and fades then. Give the seconds the fade takes, and whether it is for the next time only or every day. Several times can be set — 07:00 every day, 10:00 every day, 22:30 once: press <span class="ui">Add this time</span> for each, and the dialog keeps their list (click one to change it, × to take it out, <span class="ui">Turn all off</span> for all). While a time is set the button shows the next one in red, with “+2” when two more are set (the last minute it counts down). Songs of the Scheduler still play at their times.</li>
<li><b>Sleep timer</b> (the moon) — stops playing after 5 minutes to 2 hours, or <span class="ui">After this song</span>. The time left shows beside it; the music fades out at the end.</li>
</ul>` },

{ id: 'transitions', group: 'Queue and playing', title: 'Between songs, even loudness, fade-out, long tracks',
  summary: 'Silence or a smooth fade between songs, evening out loud and quiet recordings, and more.',
  words: 'between songs gap silence pause crossfade cross-fade overlap mix dj smooth fade transition loudness level normalize volume even quiet loud fade-out length long tracks resume remember where stopped',
  see: ['controls', 'start'],
  body: `
<p>These are in Settings › <b>Extra features</b> and › <b>Playback</b>:</p>
<img src="help/settings-extra.webp" alt="Settings, Extra features">
<ul>
<li><span class="ui">Between songs</span> — <i>Play straight on</i>, a few seconds of <i>silence</i>, a <i>smooth fade</i> (one song goes down, then the next one comes up), or a <i>crossfade</i> (see below). While one of them is set, a small button beside the volume shows it (for example <i>5s</i>): click it to choose another or to turn it off.</li>
<li><span class="ui">Even out loudness</span> — quiet and loud recordings play at a similar level, so you don’t have to keep changing the volume.</li>
<li><span class="ui">Fade-out length</span> (Playback) — how long “Fade out and stop” takes (the sleep timer’s fade takes at least 5 s).</li>
<li><span class="ui">Remember where I stopped in long tracks</span> (Playback) — songs of 10 minutes or more carry on where you left them.</li>
<li><span class="ui">Times around the progress bar</span> (Playback) — played, time left and / or full length.</li>
</ul>
<h5>Crossfade — two songs overlap</h5>
<ul>
<li>The next song starts while the one before is still fading out, for 3, 5, 8 or 12 seconds. There is no pause at all between them, and the loudness stays even.</li>
<li>It works between two songs that are files, on this computer or on a NAS. Before and after a video or a YouTube song the player plays straight on.</li>
<li>There is no overlap where you asked for something else: a wait or “stop after it”, a song that plays only a part, Stop after each song, Loop one, and before scheduled songs. A very short song plays whole too (with 3 seconds: one under 10 seconds; with 12: one under 28).</li>
<li>With “Skip silence” on, the overlap is counted from the song’s last sound.</li>
<li>Pause, Stop, Next or choosing another song ends the overlap at once.</li>
</ul>` },

{ id: 'cards', group: 'Queue and playing', title: 'Sound cards (sound output) and the Test beep',
  summary: 'Choose which speakers or sound card plays, and check it with a short beep.',
  words: 'sound card output device speaker speakers headphones usb audio interface hdmi bluetooth test beep default missing unplugged choose',
  see: ['prelisten', 'trouble'],
  body: `
<p>Choose the sound card at the bottom of the window (<span class="ui">Sound output</span>) or in Settings › <b>Sound output</b>.</p>
<img src="help/settings-sound.webp" alt="Settings, Sound output">
<ul>
<li><span class="ui">Test</span> plays a short beep on that card — an easy way to check which speakers it is.</li>
<li>If the chosen card is unplugged or switched off, the music plays on the system’s default card for the time being, and moves back by itself when the card is there again.</li>
<li>The <span class="ui">↻</span> button beside the list reads the cards again (after plugging one in).</li>
<li>The second card, <span class="ui">Pre-listen (headphones)</span>, is for <a data-topic="prelisten">pre-listening</a>. No second card? Untick <span class="ui">Pre-listen</span> above it: every pre-listen button is hidden.</li>
</ul>
<div class="tip">On a Mac, if it asks to use the microphone when a song starts: the app never records. Choose an output-only device (the Mac’s speakers or HDMI) and the question goes away.</div>` },

{ id: 'prelisten', group: 'Queue and playing', title: 'Pre-listen on headphones (second sound card)',
  summary: 'Listen to a song on headphones while the music plays on the speakers.',
  words: 'pre-listen prelisten preview cue headphones second sound card check listen before dj next turn off hide no second card',
  see: ['cards', 'queue'],
  body: `
<p>Pre-listen plays a song on a <b>second sound card</b> (for example headphones), so you can check it while the music goes on for everyone.</p>
<ol>
<li>Choose the headphones in Settings › Sound output › <span class="ui">Pre-listen (headphones)</span>.</li>
<li>Click the <b>🎧</b> on a song (rest the mouse on it), or right-click → <span class="ui">Pre-listen</span>, or press <kbd>N</kbd> for the next song in the queue.</li>
</ol>
<img src="help/prelisten.webp" alt="The pre-listen bar under the player">
<span class="cap">The pre-listen bar: the song, its position, speed and volume; its sound card and buttons.</span>
<ul>
<li>Buttons: back 10 s, play, pause, stop, forward 10 s, pre-listen the next song. <kbd>P</kbd> plays / pauses, <kbd>Shift</kbd>+<kbd>P</kbd> stops.</li>
<li><span class="ui">Add to queue</span> adds the song to the end of the queue; <span class="ui">Play in main</span> plays it in the main player from where the pre-listen is; the boxed <span class="ui">×</span> at the end of the song’s name closes the bar.</li>
<li>Pre-listen never moves to another card by itself (that could be the speakers everybody hears). If its card is unplugged, the player asks you to choose another.</li>
<li>A red outline means pre-listen uses the same card as the music.</li>
</ul>
<div class="tip">No second sound card? Untick <span class="ui">Pre-listen</span> in Settings › Sound output: its buttons, menu entries, keys and bar are hidden — on the phone and tablet too. Tick it again to bring them back.</div>` },

{ id: 'playlists', group: 'Queue and playing', title: 'Playlists: save and load',
  summary: 'Save the queue as a playlist, load it later, or add songs to a playlist.',
  words: 'playlist playlists save load open m3u m3u8 file export import folder list collection append add to playlist',
  see: ['queue', 'favourites'],
  body: `
<p>Click <b>Save queue as playlist</b> or <b>Playlists</b> above the queue:</p>
<img src="help/playlists.webp" alt="The Playlists window">
<ul>
<li><b>Save</b> — type a name and click <span class="ui">Save</span>: the queue becomes a playlist.</li>
<li><b>Saved playlists</b> — <span class="ui">Load</span> replaces the queue with it, <span class="ui">Append</span> adds it to the end. The save icon keeps a copy as a file in another folder; the bin deletes it.</li>
<li><span class="ui">Save queue to a file…</span> and <span class="ui">Open playlist file…</span> work with .m3u / .m3u8 files.</li>
<li><b>Playlists folder</b> — “Inside the app”, or choose a folder: the playlists are then .m3u8 files you can copy or open in other players.</li>
<li>A live stream from a <a data-topic="live">YouTube live channel</a> is saved as the channel (its <i>…/live</i> page), not as that day’s broadcast: loading the playlist plays what the channel streams live then (not live then: counted as missing).</li>
</ul>
<h5>Add songs to a playlist</h5>
<p>Right-click a song (or several selected) in the queue or the song list → <span class="ui">Add to playlist…</span>, then choose a saved playlist or type a new name. Songs already in it are left out.</p>
<img src="help/add-to-playlist.webp" alt="Add to playlist">` },

{ id: 'play-at-time', group: 'Queue and playing', title: 'Play or end a song at a specific time; the clock',
  summary: 'Right-click anything in the queue › Play at a specific time… — it plays at that time and stays in its place in the queue: the songs below it play after it. Or End at a specific time… — a song finishes at that time. The clock at the top shows the time with seconds.',
  words: 'play at time specific time silence gap before drag below stays order place fill with songs music set time end at ends finish by clock seconds digital sync internet time ntp wrong clock correct cancel time',
  see: ['queue', 'fill-silence', 'timeline', 'schedule-play'],
  body: `
<p><b>Play at a specific time…</b> (right-click a song or a folder in the queue): choose the time in hours, minutes and seconds (or “in 5 / 10 / 15 / 30 min”, “in 1 hour”). A time that has passed today means tomorrow.</p>
<ul>
<li>It <b>stays in its place</b> in the queue. The songs above it play until then; the songs below it play after it. Nothing in the queue is moved.</li>
<li>When the songs above it are over before its time, it is <b>silent</b> until then. A green row above it shows the silence and how long it is. <b>Play now</b>, Play or Next starts it at once.</li>
<li><b>Music in the silence</b> — right-click the green row › <span class="ui">Fill with music from…</span>: songs of a folder play until its time (see <i>Music in the silences</i>).</li>
<li><b>Fill with songs</b> in that row: the songs below it play until its time, and then it cuts in. It then stands where its time falls. To undo it, drag a song below it.</li>
<li>When it is the first in the queue and you press Play, the songs below it wait too: it is silent, or music plays, until its time. Press Play again to start it at once.</li>
<li>With Shuffle on, the other songs play at random until its time. With Loop all, the queue starts again from the top without waiting for it, and it cuts in at its time.</li>
<li>A song you add below it waits for it too; the message says so. <b>Play next</b> during the silence puts a song before it, and that song plays at once.</li>
<li>If its time comes while songs above it have not played yet, it plays at its time, and they follow it.</li>
<li>At its time the playing song fades out and it plays — also when nothing is playing then. Then the queue goes on after it. A schedule playing at that time goes first; it plays right after it.</li>
<li>Its time shows beside it in the queue in yellow; <b>×</b> cancels it (it plays in its turn again; if it stands above the playing song, drag it down or choose <b>Play next</b>). Starting it yourself (double-click) cancels the time too.</li>
<li>The set time is kept when the player is closed and opened again; a time that passed while it was closed is dropped (you get a note).</li>
</ul>
<p><b>End at a specific time…</b> (right-click a song in the queue): choose when the song must <b>finish</b>, in hours, minutes and seconds. The player counts back its length and starts it that much earlier — a 5-minute song that ends at 06:00 starts at 05:55. The window shows the start before you save; in the queue the song shows <i>ends 06:00</i> in yellow.</p>
<ul>
<li>The music’s fade-out ends just as the song starts. The playing speed, “Skip silence” and “Play only part of it” are counted in. A long song starts from its beginning.</li>
<li>If it is already too late for the song to end at that time today, it is set for tomorrow.</li>
<li>If a schedule is playing at its start, the song waits for it. When it could only start more than 2 minutes late, its time is cancelled and it plays in its turn (you get a note).</li>
<li>It is for one song at a time, not for a folder or a live stream. For several songs that end together, use the Scheduler with <i>Ends at</i>.</li>
</ul>
<p><b>The clock</b> at the top shows the time now with seconds (Settings › Show / hide › Top bar). The <b>sync button</b> beside it checks the computer's clock with internet time; if it is off, it offers to set Windows' clock right (Windows asks for permission). The schedules and set times follow the computer's clock.</p>
`},
{ id: 'fill-silence', group: 'Queue and playing', title: 'Music in the silences: a folder fills the time before a set time',
  summary: 'Right-click a silence in the queue › Fill with music from… — songs of a folder play until the next song starts at its time.',
  words: 'fill gap gaps silence silences default folder instrumental melody filler background music before set time wait after soft fade in fade out leave silent',
  see: ['play-at-time', 'song-timing', 'unattended'],
  body: `
<p>When the queue has to wait for a song with a set time, it is silent until then. Songs of a folder can play in that silence — for example soft instrumental music.</p>
<ul>
<li><b>One silence</b>: right-click its green row in the queue › <span class="ui">Fill with music from “…”</span> (your default folder) or <span class="ui">Fill from another folder…</span>. <span class="ui">Leave it silent</span> takes the music out again.</li>
<li><b>All of them</b>: right-click a song or an empty part of the queue › <span class="ui">Fill every silence in the queue</span>.</li>
<li><b>By itself, always</b>: Settings › <b>Running unattended</b> › <span class="ui">Fill every silence before a set time with its music</span>. There you also choose the default folder, whether its songs play at random or by name, and how softly the music starts and ends.</li>
<li>A <b>wait after a song</b> (right-click › Wait after this song…) stays silent unless you fill it: right-click its green row.</li>
</ul>
<p><b>How it plays</b></p>
<ul>
<li>A song that fits the time is chosen first. If none fits, any song plays. No song plays twice until all have played, except one that fits the time exactly.</li>
<li>The music starts softly and has faded out when the silence is over, so the next song starts exactly at its time.</li>
<li>Meanwhile <b>Next</b> plays another song of the folder, <b>Play / Pause</b> pauses the music, and <b>Stop</b> ends it (Play starts it again). The song with the set time still plays at its time. <b>Play now</b> in the green row starts it at once.</li>
<li>A silence shorter than 15 seconds stays silent, and so does “Stop after each song”.</li>
<li>If the folder can’t be reached (a NAS that is off), it is tried again every 20 seconds.</li>
</ul>
`},
{ id: 'play-log', group: 'Queue and playing', title: 'History — everything played (the Play log)',
  summary: 'Every song the player played — from the queue, folders and schedules — with its time, how long it played and how it ended.',
  words: 'history log play log everything played record report what played when songs played list file audit',
  see: ['song-timing', 'queue-folder', 'play-at-time'],
  body: `
<p><b>Queue › … › History — everything played…</b> (or <b>Scheduler › History › Everything played</b>) shows the Play log: a line for every song the player played, written when it stops — the song, where it came from (the queue, a folder, a schedule), from–to, how long it played, and how it ended: to the end, ✂ faded out (play only part, or a folder’s time), another song was started, a schedule cut in, or stopped.</p>
<p>In between: 📁 a folder’s turn (how many songs were picked), ⌛ a wait after a song, ⏰ a set time, ■ the music stopped or the queue ended. <b>Find</b> keeps the lines that match (a song, a folder, a date).</p>
<p><b>Schedules</b> (the other tab) is the schedule log: what each schedule did. Both are plain text files, one per month, kept for two years — <b>Open the log file</b> / <b>Open its folder</b>.</p>
`},
{ id: 'song-timing', group: 'Queue and playing', title: 'Play only part of a song; wait or stop after a song',
  summary: 'Right-click a song in the queue: play only its first few minutes then fade to the next, wait some minutes after it before the next song, or stop the music after it.',
  words: 'stop after this song play only part first minutes cut short long song fade out next wait after song pause silence gap timer minutes countdown limit each song at most long songs rule',
  see: ['queue', 'queue-folder', 'timeline'],
  body: `
<p><b>Play only part of it…</b> (right-click a song in the queue): type how much of it plays, in minutes and seconds (for example 2 min 30 sec). It plays that much, then fades out. <b>After it:</b> continue the queue, stop, or wait some time and then continue.</p>
<p><b>Wait after this song…</b>: only the time — when the song has finished there is silence for that long (for example 4 min), then the next song plays. A strip right under the song in the queue shows the wait: while the song plays it counts down to the wait (“starts in 0:48”), for later songs it shows the clock times, and during the wait it counts down to the next song, with <b>Play now</b> to end it. For that song only.</p>
<p>The wait can also end at a time of the clock: choose <b>Until a time of day</b> and type the time in hours, minutes and seconds (for example 07:00:00). After the song there is silence until then, and the next song plays at that time — whatever the moment the song ended. If the song ends after that time, the next song plays at once. (A time more than 12 hours ahead counts as passed.)</p>
<p>Or choose <b>Until the next song’s set time</b>: when a song of the queue has a time of its own (right-click it › <b>Play at a specific time…</b>), the song before it waits in silence until that time, and then it plays — nothing else is played in between, and the queue goes on after it. If no song has a set time to come, the next song plays at once.</p>
<p><b>Stop after this song</b>: one click — when the song has finished the music stops, and the next song is ready and waits for Play. The song shows a <b>stop</b> tag in the queue. It works for the song that is playing now too, also with Loop one on, and takes the place of a wait after it. It stays with the song until you right-click it › <b>Don’t stop after it</b>. A song with a set time, and the schedules, still play at their times.</p>
<p>All of these work on several selected songs at once, and are kept in the saved queue and in playlists.</p>
<p><b>Double-click a tag</b> beside a song (✂, the hourglass or “stop”) to change it.</p>
<p><b>A folder in the queue</b> (right-click it): <b>Play for a time, or until a time…</b> — its songs play for that long instead of its usual number of songs: when those have played and time is left, more are picked; at the time the song playing fades out and the queue goes on. For example, a folder set to 2 songs, with “up to 10 min”, plays songs for 10 minutes. <b>Wait after it…</b> — silence for that long after its songs, then the next. <b>Start at a specific time…</b> — it starts at that time.</p>
<p><b>Folders in the queue:</b> Folder options › <b>Each song plays at most (min)</b> — every song of the folder that is longer is faded out after that time. With “minutes” each song counts as at most that long.</p>
<p><b>Settings › Playback › Long songs:</b> every song longer than a time you set plays only its first minutes. A song’s own choice and a folder’s option come first. Live streams and scheduled songs are never cut.</p>
`},
{ id: 'timeline', group: 'Queue and playing', title: 'Timeline — what plays when',
  summary: 'See the time now, when the song ends, what comes next and when each schedule cuts in — in a window, in the queue, or as a bar under the player.',
  words: 'timeline what plays when next song ends start time schedule cuts in bar hour window queue times overview plan',
  see: ['queue', 'schedule-play', 'queue-folder'],
  body: `
<p>The Timeline works out, from the song playing now, the queue after it and your schedules, <b>what will play at what time</b>. It is shown in three ways — use one, two or all three (<b>Settings › Show / hide › Timeline</b>):</p>
<ul>
<li><b>A — the Timeline window.</b> The button beside the Scheduler's clock in the queue. It shows the time now, the song playing and when it ends, then every song, folder and schedule after it with its start time, for the next 6 hours. Schedules are in amber; where one cuts into a song it says so, and “Back to …” shows where the music goes on. Double-click a song in it to play it now.</li>
<li><b>B — times in the queue.</b> Each song in the queue shows the time it should start, and an amber mark shows where a schedule will cut into it.</li>
<li><b>C — a bar under the player.</b> The next hour as coloured blocks: songs in your colour, folders in teal, schedules in amber. Point at a block to see what it is; click the bar to open the Timeline window.</li>
<li><b>D — a panel on the right.</b> The same list as the window, inside the main window. Click the small <b>Timeline</b> tab at the right edge to open it; the small arrow on its divider folds it away again. Drag the divider to make it wider or narrower (double-click it: back to the usual width).</li>
</ul>
<p>The times follow the player's own rules: a schedule on the player's sound card fades the song out and plays at its time, then goes back to the song, to the next one or stops — as it is set. One on another sound card plays alongside. Shuffle, Loop one, Stop after each song, the sleep timer and a folder's “then” are all taken into account.</p>
<p>A song whose length isn't known yet counts as about 4 minutes, shown with <b>~</b>. When the music is paused or stopped, the times are as if you press Play now. After the queue has played to its end, Play starts it again from the top (or from the song you select), and the times show it that way. With nothing playing, Play starts from the selected song — songs above it get no time.</p>
`},
{ id: 'queue-folder', group: 'Queue and playing', title: 'A folder in the queue (some of its songs each turn)',
  summary: 'One queue entry for a whole folder: when its turn comes, a few of its songs play, then the queue goes on.',
  words: 'folder in queue playlist rotation turn songs each time minutes random by name round not again repeat subfolders pass over play first new songs stop again defaults',
  see: ['queue', 'playlists', 'schedule-make'],
  body: `
<p>A folder can be <b>one entry</b> in the queue. When its turn comes, some of its songs go in right under it (shown indented) and play; then the queue goes on. Its songs leave the queue when the music moves on — next time the folder plays other songs.</p>
<ul>
<li><b>Add one</b> — right-click a library folder (or a subfolder) → <span class="ui">Add to queue as a folder</span>, or the queue’s <b>⋯</b> menu → <span class="ui">Add a folder…</span> (any folder, also on a NAS or a pendrive).</li>
<li><b>Its options</b> — right-click it → <span class="ui">Folder options…</span> (or the gear on its row). Without options of its own it follows <b>Settings › Folders in the queue</b>.</li>
<li><b>Each time</b> — <i>all songs</i>, a number of <i>songs</i> (1–200), or <i>minutes</i> (1–600): as many whole songs as fit, none cut off (songs longer than the time are left out; by name it stops before a song that would go over).</li>
<li><b>Order</b> — <i>At random</i>, or <i>By name</i> (1, 2, 3…), going on from where it stopped last time.</li>
<li><b>Songs already played</b> — <i>Not again until every song has played</i> (remembered, also after a restart; the row shows <i>23 of 100 played</i>), or <i>Any song, chosen afresh each time</i>.</li>
<li><b>Songs added to the folder later</b> — join in, or play first. <b>When every song has played</b> — start a new round, or pass the folder over (until you <span class="ui">Start its round again</span>).</li>
<li><b>After the folder’s songs</b> — go on with the queue, play this folder again (it stays on the folder), or stop.</li>
<li><b>With its subfolders</b> — on or off.</li>
</ul>
<div class="tip">With Shuffle on, a folder is one of the entries shuffled; its songs still play together. A folder is saved in playlists too (as one line other players skip).</div>` },

// ---------------------------------------------------------------- YouTube
{ id: 'youtube', group: 'YouTube', title: 'YouTube: stream, download or save',
  summary: 'Play the sound of YouTube videos and playlists, or keep it as MP3.',
  words: 'youtube you tube video videos link links url paste stream download save mp3 m4a audio sound shorts playlist internet yt-dlp quality',
  see: ['live', 'youtube-nas', 'trouble'],
  body: `
<p>Open <b>Add from YouTube</b> with the red YouTube button above the queue, by pressing <kbd>Ctrl</kbd>+<kbd>V</kbd> after copying a link, or by dragging a link from your browser onto the player.</p>
<img src="help/youtube.webp" alt="The Add from YouTube window">
<ol>
<li>Paste one or more links — videos, Shorts, whole playlists, or a channel’s live page (<i>youtube.com/@name/live</i>: what the channel streams live now) — and click <span class="ui">Add</span>. Keep pasting to add more.</li>
<li>For each link choose:
  <ul>
  <li><b>Stream</b> — plays the sound straight from YouTube. Needs the internet the whole time.</li>
  <li><b>Download</b> — saves the sound as a file and adds it to the queue; it then plays without the internet.</li>
  <li><b>Save only</b> — just saves the file in your folder; nothing is added to the queue.</li>
  </ul>
  <span class="ui">Set all</span> changes every link at once.</li>
<li>Choose <span class="ui">Add to</span> (end of the queue, or after the current song) and the <span class="ui">Download quality</span>, then click the button at the bottom.</li>
</ol>
<ul>
<li>Downloads go on after you close the window. The YouTube button shows how many are waiting or running.</li>
<li>Right-click a YouTube song → <span class="ui">Save sound</span> to keep it later, or <span class="ui">Open on YouTube</span>.</li>
<li>Settings › YouTube: the save folder, the quality, and <span class="ui">Add the save folder to the library</span>. The YouTube tool updates itself every day (<span class="ui">Update now</span> if YouTube stops working).</li>
</ul>
<div class="warn">Downloading is only for your own videos or videos you have permission to download.</div>` },

{ id: 'live', group: 'YouTube', title: 'YouTube live streams',
  summary: 'Live broadcasts play too — they show LIVE instead of a length.',
  words: 'live stream streams broadcast radio 24/7 on air reconnect interrupted lofi premiere channel live page @name channel link live channels list private ended',
  see: ['youtube'],
  body: `
<p>A YouTube <b>live stream</b> that is on air plays like any YouTube link (Stream only):</p>
<ul>
<li>It shows <span class="ui">LIVE</span> instead of a length, and the progress bar can’t be moved — a live stream always plays “now”.</li>
<li>It can’t be downloaded or saved (it never ends). With Download or Save only chosen, it is streamed instead.</li>
<li>If the internet drops for a moment, it carries on by itself. After a longer gap it says “interrupted — reconnecting…” and plays again when the connection is back.</li>
<li>A live stream that has not started yet can’t be added; try again when it is on air.</li>
<li><b>A channel’s live page</b> works too — <i>youtube.com/@name/live</i> or <i>youtube.com/channel/…/live</i>: it plays what the channel streams live now (“The channel is not live now” when nothing is on air). When that broadcast ends and the channel starts a new one, the player follows it as it reconnects. The <a data-topic="schedule-make">Scheduler</a> can play such a page at set times, from a start until an end time.</li>
</ul>
<h5>YouTube live channels (Settings › YouTube)</h5>
<p>A live stream’s own link (<i>watch?v=…</i>) stops working when that broadcast ends — many channels start a new one every day, and the old one becomes private. So keep the channels you listen to by their <b>live page</b>:</p>
<img src="help/settings-youtube.webp" alt="Settings, YouTube, with YouTube live channels">
<ul>
<li>Paste the channel’s live page — <i>youtube.com/channel/UC…/live</i> (the channel ID) or <i>youtube.com/@name/live</i> — type a name if you like (empty: the channel’s own name) and click <span class="ui">Add</span>. The message says whether it is live now.</li>
<li>Each channel can be moved up, renamed or removed.</li>
<li>The same list is in the library (<span class="ui">YouTube live</span>, under Most played), on the phone remote (<span class="ui">Live</span> in the library) and in the Scheduler (<span class="ui">Add a YouTube live channel…</span>).</li>
<li>A live stream that came from a channel follows it: when its broadcast has ended or became private, Play (or a reconnect) plays what the channel streams live now.</li>
<li>A live stream that shows “playing” but gives no sound for 20 seconds is reconnected by itself.</li>
</ul>` },

{ id: 'youtube-nas', group: 'YouTube', title: 'Keep YouTube downloads on a NAS (or another folder)',
  summary: 'Copy or move each download to a network drive; waiting songs go over by themselves.',
  words: 'nas network drive share copy move folder backup synology qnap server youtube downloads second folder offline',
  see: ['youtube'],
  body: `
<p>In Settings › <b>YouTube</b> › <span class="ui">Also on a NAS (or another folder)</span>:</p>
<img src="help/settings-youtube.webp" alt="Settings, YouTube, with Move to a NAS folder">
<ul>
<li><b>Copy</b> — each finished download is copied to that folder and also stays in the save folder.</li>
<li><b>Move</b> — each download is moved there, so it no longer takes space on this computer. The queue, favourites and playlists follow the song to its new place.</li>
<li>Click <span class="ui">Choose folder…</span> to pick the NAS or network folder.</li>
<li>When the NAS or network drive can’t be reached, songs wait in the save folder and go over by themselves when it is back.</li>
<li><span class="ui">Copy / Move the songs already saved</span> does the same for songs downloaded before.</li>
</ul>` },

// ---------------------------------------------------------------- Scheduler
{ id: 'scheduler', group: 'Scheduler', title: 'Scheduler: play songs at set times',
  summary: 'Songs that play by themselves at a time — every day, today, on dates you choose, from a day to a day, or on chosen days.',
  words: 'calendar week month overview scheduler schedule schedules timer alarm time clock automatic announcement bell traffic control daily weekly date routine programme program',
  see: ['schedule-make', 'schedule-play'],
  body: `
<p>The Scheduler plays songs by itself at set times — for example a bell, a traffic control song or a morning class. Open it with the <b>yellow clock</b> above the queue, or in Settings › Scheduler.</p>
<img src="help/scheduler.webp" alt="The Scheduler window with three schedules">
<span class="cap">The list, arranged by time of day; the box on top shows a scheduled song that is playing now.</span>
<ul>
<li>Each schedule shows its times, its days, where it plays, its songs and when it plays next.</li>
<li>The <b>tick box</b> turns one schedule on or off; <span class="ui">Scheduler on</span> (top right) turns all of them on or off.</li>
<li><b>▶</b> plays a schedule now, to try it · <b>✎</b> edits it · the <b>bin</b> deletes it (the songs themselves are not touched).</li>
<li><span class="ui">Add schedule</span> makes a new one — see <a data-topic="schedule-make">Make a schedule</a>.</li>
<li><span class="ui">Calendar</span> shows every schedule and planned recording by <b>week</b> or by <b>month</b>, as blocks at their times. Double-click an empty place to add a schedule on that day and at that time; double-click a block to change it. Right-click a block to skip it this once, or to play it now. Amber is the player’s sound card, blue another sound card, red a recording.</li>
</ul>
<div class="warn">Schedules play while BK Audio Player is open, by this computer’s clock. A time missed while the app was closed (or the computer asleep) is not played late — unless it has an end time (“until”): then it still plays, until its end. Tip: Settings › Playback › <span class="ui">Start BK Audio Player when Windows starts</span>.</div>` },

{ id: 'schedule-make', group: 'Scheduler', title: 'Make a schedule, step by step',
  summary: 'Name, songs, times, days, sound card and what happens afterwards.',
  words: 'wait until song ends finish first cut in new schedule add create edit make times time days date songs every day today only dates several dates calendar from to period range selected days each day own time different time sound card after save until end time ends at finish by youtube live channel',
  see: ['scheduler', 'schedule-play'],
  body: `
<img src="help/schedule-edit.webp" alt="Editing a schedule: on four days, each with its own time">
<ol>
<li><b>Name</b> — for example “Traffic control”.</li>
<li><b>Songs</b> — they play one after another. Add them by searching the library, choosing a saved playlist, <span class="ui">Add the playing song</span>, <span class="ui">Add files…</span>, <span class="ui">Add a YouTube live channel…</span> (your channels from Settings › YouTube), or a YouTube link (streamed) — a video, or a <b>channel’s live page</b> (<i>youtube.com/@name/live</i>, <i>…/channel/…/live</i>): it plays what the channel streams live at that time, and it need not be live when you add it. The arrows change the order; × takes a song out.</li>
<li><b>Songs from a folder, in turn</b> — instead of choosing songs, click <span class="ui">Choose folder…</span>. Each time, a number of its songs play (<i>songs</i>, 1 to 20) — or <i>minutes</i> (1 to 600): as many whole songs as fit in that time, none cut off (by name it stops before a song that would go over, so 8 minutes is often 6 or 7; songs longer than the time are left out) — <i>At random</i> or <i>By name</i> (1, 2, 3…). No song plays again until every song in the folder (and its subfolders) has played — with 10 songs and 1 a day, a song comes back after 10 days. Songs you add to the folder join in. A time that is skipped, or missed because the computer was off, uses up no song; <b>▶</b> (try it) plays the next song without counting it. The editor shows the round (<i>23 of 100 played · next: …</i>); <span class="ui">Start the round again</span> lets every song play again.</li>
<li><b>Times</b> — choose a time (hours, minutes and seconds; the seconds are 00 until you type others) and click <span class="ui">Add this time</span>. Add as many times a day as you like. <span class="ui">until</span> (optional) is when the scheduled songs stop — the time shows as <i>06:00 – 07:30</i>. An end at or before the start is the next day (23:00 – 01:00). A YouTube live needs an end for every time (a live stream never ends by itself); a time without one is outlined in amber.<br><b>Starts at / Ends at</b> — <i>Starts at</i> is the usual choice. With <i>Ends at</i> you choose when the songs must <b>finish</b>: the player adds up their lengths and starts them that much earlier (a 5-minute song that ends at 07:00 starts at 06:55). The time shows as <i>ends 07:00 · starts 06:55:00</i>. If music is playing, its fade-out ends just as the songs start. The playing speed and “Skip silence” are counted in. It can’t be used with a YouTube live, which has no length.</li>
<li><b>Play on</b> — <i>Every day</i>; <i>Today only</i>; <i>Dates</i>: one or several, clicked in a small calendar; <i>From – to</i>: a first and a last day, and the days of the week that count between them; or <i>Selected days</i> of the week.</li>
<li><b>Each day has its own time</b> — tick it when the times differ: Monday 11:00, Thursday 10:30. Every day has a line, one below the other, with its time and its “until”. <span class="ui">+</span> adds another time on that day, <span class="ui">✕</span> takes one out. Take the tick off, and all days have the same times again.</li>
<li><b>Sound card</b> — the player’s own card (the music fades out for it), or another card (it plays alongside the music, with its own volume).</li>
<li><b>When its time comes</b> — usually the playing song fades out at the time. Choose to <i>wait</i> instead and the playing song ends first, then the scheduled songs start: however long that takes, or for 5, 10, 15, 30 or 60 minutes at most (then it cuts in). <b>Next</b> starts them at once. Only on the player’s card, and not with <i>Ends at</i>.</li>
<li><b>After the scheduled songs</b> — go back to the interrupted song (from where it was), the next song in the queue, or stop.</li>
<li>Click <span class="ui">Save</span>. The message tells you when it plays next.</li>
</ol>
<img src="help/schedule-dates.webp" alt="Dates, chosen in the small calendar">
<span class="cap">Dates: click the days. The line below counts them.</span>
<div class="tip">Each song shows where it plays from. Songs on a network drive (NAS) or a USB drive are copied to this computer when you save, so they play even when the NAS is off or the pendrive is out.</div>` },

{ id: 'schedule-play', group: 'Scheduler', title: 'What happens at a scheduled time',
  summary: 'The fade, the amber songs in the queue, "Coming up", and what follows.',
  words: 'amber orange yellow coming up skip skipped undo today history log record played counted describe description arrow songs list dropdown each song another song swap right-click end now fade keep shuffle turn off after it next hour fade interrupted resume afterwards stop alongside other card network usb copied countdown glow until end time late youtube live not live waiting reconnect',
  see: ['scheduler', 'schedule-make'],
  body: `
<img src="help/scheduled-queue.webp" alt="Coming up, and a scheduled song playing in amber">
<span class="cap">“Coming up — next hour” above the queue, and a scheduled song playing (amber).</span>
<ul>
<li><b>Coming up</b> — what plays within the next hour is shown above the queue, with the time and a countdown. Click it to open that schedule. <span class="ui">Skip</span> on it: <i>Skip this time</i>, <i>Skip today</i> (all its times today), or for a folder schedule <i>Play another song from the folder</i>. A skipped time stays there, crossed out, with <span class="ui">Undo</span> until its time has gone; it uses up no song.</li>
<li><b>Its songs, one by one</b> — the small <span class="ui">7 songs ▾</span> on a time in Coming up shows the songs it will play (with their lengths when known). <span class="ui">Skip</span> on a song: <i>Skip it at this time</i> (the others play; a folder’s skipped song is not counted, so it comes another time), or for a folder schedule <i>Play another song from the folder in its place</i> (with minutes: as many as fit in its place; by name: still in name order). A skipped song shows crossed out with <span class="ui">Undo</span>.</li>
<li><b>Right-click a scheduled (amber) song in the queue</b> — for that song: <i>Play this song now</i>, <i>Play it next</i>, <i>Skip this song</i> / <i>Take this song out of the schedule</i>. For this time’s songs: <i>End it now</i>, <i>Fade out and end it</i>, <i>After it:</i> back to the music / the next song in the queue / stop (this time only), <i>Play all its songs</i> (not stopped at its end time), <i>Shuffle the songs still to come</i>, <i>Keep its songs in the queue</i> (they become ordinary songs and stay). For the schedule: <i>Skip it for the rest of today</i>, <i>Open this schedule…</i>, <i>Turn this schedule off</i>.</li>
<li><b>On the player’s card</b> — at the time the music fades out (fade-out length), and the scheduled songs play, shown in <b>amber</b> right after the playing song. Each leaves the queue when it has played. Then what you chose: back to the interrupted song, the next song, or stop. Music that wasn’t playing is not started afterwards.</li>
<li><b>Fade out before the time</b> — in a schedule, tick <span class="ui">Before its time, fade the playing song out</span> and give the seconds (1 to 300): the playing song then starts to fade that many seconds early, and the scheduled songs start exactly at the time (without it the fade begins at the time, so they start a few seconds after it). Such a schedule shows a small fade tag with its seconds — in the Scheduler’s list, under <span class="ui">Coming up</span> and on its songs in the queue. If nothing is playing, the songs simply start at the time.</li>
<li><b>On another card</b> — the songs play there, alongside the music; the music keeps playing.</li>
<li>While a scheduled song plays, the clock button glows. <span class="ui">Next</span> skips to the next scheduled song; <span class="ui">Stop</span> (or Stop in the Scheduler) ends them; choosing another song ends them too.</li>
<li>Two schedules at the same time: the second one’s songs follow the first.</li>
<li><b>What a schedule does</b> — in the Scheduler, the small <span class="ui">▸</span> on a schedule (or a click on its row) shows in plain words when it plays, which songs or which folder (how many, in what order, how far the round is, the next songs), how it plays and what follows, and its last times. Nothing can be changed there; only <span class="ui">✎</span> opens it to edit.</li>
<li><b>History (the schedule log)</b> — Scheduler › <span class="ui">History</span>: when each schedule started (▶), each song played with its times (♪), each song skipped or not reached and why (⤼), how it ended and what followed (■), and the changes made in Coming up (·). <i>Find</i> keeps what matches (a schedule’s name, a song, a date). <span class="ui">Open the log file</span> opens it as a text file (one per month, kept two years). A song counts as played when it played to the end or more than half of it; a folder’s song that was skipped or didn’t get its turn is not counted as played, so it comes another time.</li>
<li><b>Until</b> — at the end time the scheduled songs stop (“Schedule … ended at 07:30”), then what you chose. With an end time, a schedule missed at its start (the app was closed or busy) still starts late, any time before its end. “Coming up” and the list show <i>06:00–07:30</i>. <span class="ui">▶</span> (try it) plays until the end of the time it is in, or as long as its first time lasts.</li>
<li><b>YouTube live</b> — at the start time the player asks YouTube what the channel streams live now and plays that. Not live yet: it says so and tries again every 30 seconds until the end time, while the music goes on. If the stream drops before the end it reconnects by itself (also to the channel’s next broadcast). <span class="ui">Stop</span> in the Scheduler also ends the waiting.</li>
</ul>
<img src="help/settings-scheduler.webp" alt="Settings, Scheduler">
<span class="cap">Settings › Scheduler: on / off, the next schedule, and the folder with the copied network / USB songs.</span>` },

// ---------------------------------------------------------------- Phone, tablet, Stream Deck
{ id: 'phone', group: 'Phone, tablet and Stream Deck', title: 'Control it from a phone or tablet',
  summary: 'Scan the QR code: the phone becomes a remote control (the sound plays on the computer).',
  words: 'phone mobile tablet ipad android iphone remote control wifi wi-fi qr code scan browser link key app customize',
  see: ['streamdeck', 'trouble'],
  body: `
<p>Any phone or tablet on the same Wi-Fi can control the player in its web browser — nothing to install. The sound always plays on this computer.</p>
<ol>
<li>Settings › <b>Remote control</b>: tick <span class="ui">Turn on remote control</span> and <span class="ui">Allow phones and tablets on the same Wi-Fi</span>.</li>
<li>Scan the <b>QR code</b> with the phone’s camera (or <span class="ui">Copy link</span> and send it to the phone). <span class="ui">Bigger QR</span> makes it easier to scan.</li>
<li>If the computer is on several networks, choose the one the phone uses under <span class="ui">Network</span>.</li>
</ol>
<img src="help/settings-remote.webp" alt="Settings, Remote control, with the QR code">
<p>The phone opens the remote: the playing song and its buttons, the queue, the library (search, folders, favourites, YouTube live channels), playlists, YouTube links, pre-listen, the computer’s sound cards and the sleep timer. Messages from the player show on the phone too.</p>
<img src="help/phone-now.webp" alt="The remote on a phone">
<span class="cap">On a phone held upright: the queue with the player at the bottom.</span>
<img src="help/phone-library.webp" alt="The library on a phone">
<span class="cap">The buttons at the bottom switch between the player, the queue, the library, playlists and more. Here the library: search, folders, favourites, recent and most played.</span>
<ul>
<li><b>Customize</b> (⚙ on the phone) — which parts and buttons show (<i>Simple</i> or <i>Everything</i>), the layout (player at the bottom or on top; on a tablet on the right or the left), icons only or names, dark or light, text size.</li>
<li>The <b>remote key</b> keeps others out. <span class="ui">Type my own key</span> lets you type your own (8–40 letters or numbers); <span class="ui">New random key</span> makes one. Old links stop working — scan the new QR code. A phone that tries too many wrong keys has to wait a few minutes before it can try again.</li>
<li>The phone remembers the key, so the page also opens later without it.</li>
<li>The top of the phone shows the <b>player’s name</b> (Settings › Display › <span class="ui">Player name</span>; empty: the computer’s name), so with several players on one network you can see which one this phone controls. On a narrow phone only the name shows there.</li>
</ul>
<img src="help/tablet.webp" alt="The remote on a tablet">
<span class="cap">On a tablet (or a phone held sideways): the section buttons on top, the queue and the player side by side.</span>` },

{ id: 'streamdeck', group: 'Phone, tablet and Stream Deck', title: 'Stream Deck and other controllers',
  summary: 'Control the player with web commands — Stream Deck, Companion, macros.',
  words: 'stream deck elgato companion bitfocus module button buttons controller http url web request api command commands macro automation jump back forward seconds live feedback qr code',
  see: ['phone', 'start'],
  body: `
<ol>
<li>Settings › Remote control: tick <span class="ui">Turn on remote control</span>.</li>
<li>In the Stream Deck use a <b>web request</b> (website / HTTP) action with the address shown there, for example <b>http://127.0.0.1:8765/api/next?k=KEY</b> (your port and key are shown in Settings).</li>
</ol>
<p>Replace <b>next</b> with: <b>playpause</b>, <b>play</b>, <b>pause</b>, <b>prev</b>, <b>stop</b>, <b>fade</b>, <b>volup</b>, <b>voldown</b>, <b>mute</b>, <b>shuffle</b>, <b>loop</b>, <b>stopeach</b> — or <b>volume?v=50</b> (0–100), <b>seek?s=30</b> (go to 30 seconds) and <b>jump?s=-10</b> (10 seconds back; <b>jump?s=10</b> forward).</p>
<p>From another computer, use this computer’s address instead of 127.0.0.1 (with <span class="ui">Allow phones and tablets on the same Wi-Fi</span> ticked).</p>
<h5>Bitfocus Companion: live buttons</h5>
<p>With the <b>BK Audio Player</b> module in Companion the buttons light up by themselves (playing, loop, shuffle, mute, sleep timer, pre-listen, favourite…) and can show the title and the time left. Add a BK Audio Player connection with this computer’s address (127.0.0.1 when Companion runs on this computer), port <b>8765</b> and the remote key. Its QR code buttons open the phone remote — tick <span class="ui">Allow phones and tablets on the same Wi-Fi</span> for those.</p>
<div class="tip">Without any controller: <a data-topic="start">global shortcuts</a> and the keyboard’s media keys also work while the player is in the background.</div>` },

// ---------------------------------------------------------------- Look and comfort
{ id: 'mini', group: 'Look and comfort', title: 'Mini player',
  summary: 'A small window that stays on top of other windows.',
  words: 'mini small little window always on top compact float floating',
  see: ['look'],
  body: `
<p>Click the <b>mini player</b> button in the top bar for a small window that stays on top of other programs:</p>
<img src="help/mini-player.webp" alt="The mini player">
<ul>
<li>It shows the song and its position, with Previous, Play / Pause and Next.</li>
<li><b>⤢</b> (the two arrows) goes back to the big window; <b>×</b> closes the mini player.</li>
<li>Settings › Extra features › <span class="ui">Minimize the main window when the mini player opens</span>.</li>
</ul>` },

{ id: 'look', group: 'Look and comfort', title: 'Themes, sizes and what is shown',
  summary: 'Light or dark themes, bigger text, hiding parts you don’t use.',
  words: 'view views profile profiles person user waveform wave shape level meter meters vu loudness info help icon theme themes dark light colour color look appearance size bigger smaller text font zoom interface hide show buttons panel library ctrl+b fold player name rename computer name pill which player title',
  see: ['mini', 'keys'],
  body: `
<img src="help/settings-theme.webp" alt="Settings, Theme">
<ul>
<li><b>Theme</b> — Midnight, Studio, Serene (light) or Serene Dark: in Settings › Theme or the picker in the top bar.</li>
<li><b>Interface size</b> (Settings › Display) — makes everything bigger or smaller (<kbd>Ctrl</kbd> + plus / minus, <kbd>Ctrl</kbd>+<kbd>0</kbd> for automatic). <b>Text size</b> changes only the text (<kbd>Ctrl</kbd>+<kbd>Shift</kbd> + plus / minus).</li>
<li><b>Player name</b> (Settings › Display) — a name for this player, up to 40 letters, for example <i>Hall PC</i>. It shows as a small pill on the left of the top bar (the playing song is in the middle), it is the window’s title (only the name, never the song — so other programs can find this player’s window by it) and it shows on the phone remote — handy when several players run on one network. Type it and click <span class="ui">Save</span> (or press <kbd>Enter</kbd>); empty means the computer’s own name.</li>
<li><b>Find a setting…</b> — the box at the top of Settings (<span class="ui">Ctrl + F</span> goes to it). Type a word — “fade”, “sound card”, “startup”, “password” — and only the settings with it stay, each under its section, with the word marked. <span class="ui">Esc</span> or ✕ clears it; a click on a section’s heading opens the whole section; <span class="ui">Look in Help</span> searches the Help topics for the same words.</li>
<li><b>Show / hide</b> — untick the parts and buttons you don’t use; <span class="ui">Show everything</span> brings them all back.</li>
<li><b>Views — each person their own</b> — in <span class="ui">Show / hide › View</span>, <span class="ui">New…</span> keeps what is shown now under a name, for example <i>Ramesh</i>. While a view is chosen, everything you show or hide is kept in it. Change to another view there, or right-click the gear in the main window. The first view, <i>Standard</i>, is always there. A view changes only what is on screen, not the music or the other settings.</li>
<li><b>Waveform</b> — the time bar shows the shape of the song: loud parts high, quiet parts low. Each song file is looked at once, for a moment, and its shape is kept. Untick it in <span class="ui">Show / hide › Player</span> for the plain bar.</li>
<li><b>Level meters</b> — two thin bars over the time bar, left and right: how loud the music is before the volume. Off at first; tick them in <span class="ui">Show / hide › Player</span>. They rest while the window is minimized or the music is paused.</li>
<li><b>The ⓘ buttons</b> — a click tells what an option or a part of the window does. Those in the main window can be hidden in <span class="ui">Show / hide › Top bar</span>.</li>
<li><b>Song lengths in the Songs list</b> — off at first. Tick it in <span class="ui">Show / hide › Songs</span> and each song shows its length (3:45) at the right of its row, as in the queue. A length that is not known yet is read when the song comes on screen and is kept for next time, so a long list on a network drive fills in as you scroll.</li>
<li>The separate windows — Settings, the Timeline, the Recorder, Add from YouTube and the mini player — each have a small <b>pin</b>: in their title bar, right before the minimize button (on a Mac, in their top right corner; in the mini player, among its buttons). Pinned, a window sticks to the player’s window: move the player’s window and it moves along. It can still be moved by itself, and the pin is remembered. Click the pin again to unstick it. On a Mac, Settings, the Timeline and Add from YouTube start out pinned, as they have always moved with the player there; unpinned, such a window is on its own and can go behind the player’s window.</li>
<li>Hide the whole library panel with the button in the top bar or <kbd>Ctrl</kbd>+<kbd>B</kbd>. Fold away <span class="ui">Library Folders</span> or the song list with their arrows. Drag the dividers to change the sizes (double-click a divider to reset it).</li>
</ul>
<img src="help/settings-display.webp" alt="Settings, Display">` },

{ id: 'start', group: 'Look and comfort', title: 'Start with Windows, carry on playing, global keys',
  summary: 'Open the player when the computer starts and carry on where it was.',
  words: 'start startup login boot windows mac automatically open resume continue carry on after restart power cut global shortcuts hotkeys media keys background keyboard',
  see: ['keys', 'updates'],
  body: `
<p>In Settings › <b>Playback</b>:</p>
<img src="help/settings-playback.webp" alt="Settings, Playback">
<ul>
<li><span class="ui">Start BK Audio Player when Windows starts</span> (on a Mac: when I log in).</li>
<li><span class="ui">When BK Audio Player opens, carry on playing if it was playing when it was closed</span> — also handy after a power cut. After “Restart and update” it always carries on.</li>
<li><span class="ui">Global shortcuts</span> — <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd> with <kbd>Space</kbd> (play / pause), <kbd>←</kbd> / <kbd>→</kbd> (previous / next) and <kbd>↑</kbd> / <kbd>↓</kbd> (volume) work while another program is in front. The keyboard’s media keys always work.</li>
</ul>` },

{ id: 'explorer-menu', group: 'Look and comfort', title: 'Right-click menu in File Explorer / Finder',
  summary: 'Add folders, queue or play songs straight from File Explorer.',
  words: 'explorer file explorer finder right click right-click context menu send to open with add queue play folder library quick action mac windows 11 show more options',
  see: ['add-music', 'playlists'],
  body: `
<p>In File Explorer, right-click:</p>
<ul>
<li>a <b>folder</b> → <span class="ui">Add to BK Audio Player library</span>;</li>
<li>a <b>song or video file</b> (or several) → <span class="ui">Add to BK Audio Player queue</span>, <span class="ui">Add to BK Audio Player playlist</span> (your saved playlists, or <i>New playlist…</i>) or <span class="ui">Play in BK Audio Player</span>.</li>
</ul>
<p>On Windows 11 they are under <span class="ui">Show more options</span> (or <kbd>Shift</kbd> + right-click). On a Mac they are in Finder’s right-click menu under <span class="ui">Quick Actions</span>.</p>
<p>Turn the menu on or off in Settings › Playback › <span class="ui">Show BK Audio Player in the File Explorer right-click menu</span>.</p>` },

{ id: 'video', group: 'Look and comfort', title: 'Video files: only the sound plays',
  summary: 'MP4, MKV and other videos play their sound; which formats work.',
  words: 'video videos mp4 mkv avi mov wmv flv mpg movie film sound only open video formats flac wav ogg opus m4a m4b aac webm',
  see: ['search', 'youtube'],
  body: `
<ul>
<li>Songs: MP3, M4A, M4B, AAC, WAV, FLAC, OGG, OPUS and WEBM.</li>
<li>Videos: MP4, M4V, MOV, MKV, AVI, WMV, FLV and MPG — only their sound plays. They are marked with a small video sign.</li>
<li>Right-click a video → <span class="ui">Open video</span> to watch it in your video player.</li>
<li>When the library has videos, the song list offers <span class="ui">All</span> / songs / videos buttons.</li>
</ul>` },

{ id: 'keys', group: 'Look and comfort', title: 'Keyboard shortcuts',
  summary: 'Space, arrows and the other keys that save clicks.',
  words: 'keyboard shortcuts keys key hotkeys space arrows ctrl shift delete enter',
  see: ['start', 'controls'],
  body: `
<ul>
<li><kbd>F1</kbd> — this Help.</li>
<li><kbd>Space</kbd> — play / pause · <kbd>←</kbd> / <kbd>→</kbd> — jump 5 seconds · <kbd>Ctrl</kbd>+<kbd>←</kbd> / <kbd>→</kbd> — previous / next song.</li>
<li><kbd>↑</kbd> / <kbd>↓</kbd> — volume · <kbd>M</kbd> — mute · <kbd>S</kbd> — shuffle · <kbd>L</kbd> — loop · <kbd>F</kbd> — favourite.</li>
<li><kbd>Ctrl</kbd>+<kbd>F</kbd> — search · <kbd>Ctrl</kbd>+<kbd>V</kbd> — Add from YouTube with the copied links · <kbd>Ctrl</kbd>+<kbd>B</kbd> — library panel.</li>
<li><kbd>Enter</kbd> — play the selected queue song (song list: add the selected songs) · <kbd>Delete</kbd> — remove the selected queue songs · <kbd>Ctrl</kbd>+<kbd>Z</kbd> — undo a removal · <kbd>Ctrl</kbd>+<kbd>A</kbd> — select all.</li>
<li><kbd>P</kbd> / <kbd>Shift</kbd>+<kbd>P</kbd> — pre-listen play-pause / stop · <kbd>N</kbd> — pre-listen the next song · <kbd>Shift</kbd>+<kbd>K</kbd> — Clear at end.</li>
<li><kbd>Ctrl</kbd> + plus / minus / <kbd>0</kbd> — interface size · <kbd>Ctrl</kbd>+<kbd>Shift</kbd> + plus / minus — text size.</li>
</ul>
<p>The full list is in Settings › <b>Keyboard shortcuts</b>.</p>` },

{ id: 'updates', group: 'Look and comfort', title: 'Updates',
  summary: 'New versions come by themselves; how to check now.',
  words: 'update updates new version upgrade install download latest release check restart',
  see: ['start'],
  body: `
<ul>
<li>The player checks for new versions by itself (Settings › Updates › <span class="ui">Check for new versions automatically</span>; <span class="ui">Check now</span> to check at once).</li>
<li><b>Windows (installed)</b> — a new version downloads by itself and is installed when you close the player. Or click <span class="ui">Restart and update</span> in the top bar: it restarts at once and carries on with the song that was playing.</li>
<li><b>Mac</b> — the same: a new version downloads by itself and is installed when you quit the player (BK Audio Player › Quit), or at once with <span class="ui">Restart and update</span>. The player must be in the Applications folder and opened from there; started straight from the .dmg or the Downloads folder, the button opens the download page instead.</li>
<li><b>Portable version</b> — the button in the top bar opens the download page.</li>
<li>Your library, queue, playlists and settings are kept.</li>
</ul>` },

{ id: 'backup', group: 'Look and comfort', title: 'Backup: all settings in one file (new computer, reinstall)',
  summary: 'Save every setting in one file; after a reinstall or on a new computer, restore it in one go.',
  words: 'backup back up restore reinstall format formatted new computer new pc new mac move transfer copy settings save file keep safe lost crash windows macos pendrive',
  see: ['updates', 'playlists', 'scheduler'],
  body: `
<p>In Settings › <b>Backup</b>:</p>
<img src="help/settings-backup.webp" alt="Settings, Backup">
<ul>
<li><span class="ui">Save backup file…</span> — saves one file (<i>BK Audio Player backup 2026-11-28.bkbackup</i>) with: the library folders, the queue, favourites, Recently / Most played, playlists, schedules with their copied songs, the remote key, sound cards and every other option. Keep it on a pendrive, a NAS or a cloud drive — not only on this computer.</li>
<li><span class="ui">Restore from backup file…</span> — after Windows or macOS is installed again, or on a new computer: install BK Audio Player, click it and choose the file. It shows what is in the backup and asks first; then everything is put back and the app starts again.</li>
<li>The current settings are replaced, but a copy of them is kept (<i>config.before-restore.json</i> in the app’s settings folder).</li>
<li>When the new computer’s user name is different, places inside your own folder follow it (for example <i>C:\\Users\\Old\\Music</i> → <i>C:\\Users\\New\\Music</i>). Folders on another drive or a NAS keep their names — connect them before restoring, or they show as missing in the library until they are back.</li>
<li>Settings › Backup shows when the last backup was saved and where (<span class="ui">Show in Explorer</span> / <span class="ui">Show in Finder</span>).</li>
</ul>
<div class="warn">The songs themselves are not in the backup file — keep them on another drive or a NAS. Save a new backup after big changes (new folders, schedules or playlists).</div>
<div class="tip">A backup made on Windows can be restored on a Mac (and the other way round), but the folder places differ there: add the library folders again.</div>` },

// ---------------------------------------------------------------- options that are off until turned on
{ id: 'operator-lock', group: 'Look and comfort', title: 'Operator lock: a PIN for Settings and the Scheduler',
  summary: 'Volunteers can play and stop; Settings and the Scheduler ask for a PIN.',
  words: 'lock pin password operator volunteer volunteers protect protection settings scheduler locked forgot forgotten padlock admin child safe',
  see: ['settings', 'scheduler', 'backup'],
  body: `
<p>Off until you turn it on — in Settings › <b>Operator lock</b>: type a PIN of 4 to 8 digits twice and press <span class="ui">Turn the lock on</span>.</p>
<ul>
<li><b>Locked:</b> opening Settings (also Help, which is inside Settings), opening the Scheduler and its History, and skipping or changing a schedule in “Coming up”.</li>
<li><b>Free:</b> everything used to play music — Play, Stop, Next, the queue, the library and search, playlists, the volume, the Timeline, the mini player.</li>
<li>A padlock appears in the top bar. After the right PIN, Settings and the Scheduler stay open to you until two minutes after you close them; click the padlock to lock at once.</li>
<li>Five wrong tries: 30 seconds of waiting.</li>
<li><span class="ui">Change the PIN</span> and <span class="ui">Turn the lock off</span> are in the same place (you are asked for the PIN on the way into Settings).</li>
</ul>
<div class="warn"><b>Forgotten the PIN?</b> Close BK Audio Player. Open its settings folder (Windows: type <i>%APPDATA%\\Audio Player</i> in File Explorer’s address bar; Mac: <i>~/Library/Application Support/Audio Player</i>), open <i>config.json</i> in Notepad, delete the part that begins with <i>"operatorLock"</i> up to its closing <i>}</i> (and the comma after it), save, and start the player again. Or restore a backup made before the lock was turned on.</div>
<div class="tip">The lock keeps changes from being made by mistake; it is not a safe. Someone who can edit the settings file can remove it, as described above.</div>` },

{ id: 'exit-protection', group: 'Look and comfort', title: 'Exit protection: the player is not closed by a slip',
  summary: 'Before it closes, the player asks — or asks for a code.',
  words: 'exit protection close closing quit shut window x code password pin are you sure ask minimize forgot forgotten',
  see: ['operator-lock', 'unattended'],
  body: `
<p>Off until you turn it on — in Settings › <b>Exit protection</b>:</p>
<ul>
<li><b>Ask first</b> — a question with <span class="ui">Keep it open</span>, <span class="ui">Close the player</span> and <span class="ui">Minimize instead</span>.</li>
<li><b>Ask for a code</b> — type a code of 4 to 8 digits twice and press <span class="ui">Save the code</span>. Then only someone who knows it can close the player, or change this setting. Five wrong tries: 30 seconds of waiting.</li>
</ul>
<p>Shutting the computer down or signing out, and <span class="ui">Restart and update</span>, are not held up. If a recording is running, that question comes too, as before.</p>
<div class="warn"><b>Forgotten the code?</b> End BK Audio Player in the Task Manager (Mac: Force Quit). Open its settings folder (Windows: type <i>%APPDATA%\\Audio Player</i> in File Explorer’s address bar; Mac: <i>~/Library/Application Support/Audio Player</i>), open <i>config.json</i> in Notepad, delete the part that begins with <i>"exitLock"</i> up to its closing <i>}</i> (and the comma after it), save, and start the player again.</div>` },

{ id: 'unattended', group: 'Look and comfort', title: 'Running unattended: keep the computer awake, daily backup',
  summary: 'Stop the computer going to sleep before a schedule; a backup file written by itself every day.',
  words: 'default folder fallback filler empty queue no silence continue awake sleep sleeping standby hibernate screen off unattended alone by itself all day power keep awake daily backup automatic auto every day crash reload restart window',
  see: ['backup', 'scheduler', 'start'],
  body: `
<p>For a computer that plays by itself all day. Both are off until you turn them on.</p>
<p><b>Keep the computer awake</b> — Settings › <b>Running unattended</b>:</p>
<ul>
<li><span class="ui">Always, while BK Audio Player is open</span>, or <span class="ui">Between two times of the day</span> (for example 05:00 to 22:00; 22:00 to 06:00 goes over midnight).</li>
<li>The screen may still turn off; tick <span class="ui">Keep the screen on too</span> if you want it lit.</li>
<li>A sleeping computer plays nothing, and the player can’t wake it. Choose hours that begin while the computer is still awake, and that cover all your schedules.</li>
</ul>
<p><b>A backup by itself every day</b> — Settings › <b>Backup</b> › <span class="ui">Save a backup by itself every day</span>:</p>
<ul>
<li>One file a day (<i>BK Audio Player backup 2026-12-09 (auto).bkbackup</i>), written the first time the player is open that day — the same file as <span class="ui">Save backup file…</span>.</li>
<li>They go to <i>Documents › BK Audio Player backups</i>, or the folder you choose — another disk, a NAS or a cloud drive is safest. The last 14 are kept (you can change the number).</li>
<li>When the folder can’t be reached (a NAS that is off) Settings › Backup says so, and it is tried again every 15 minutes.</li>
</ul>
<p><b>No silence when the queue ends</b> — Settings › <b>Running unattended</b> › <span class="ui">When the queue ends, play on from the default folder</span>:</p>
<ul>
<li>Choose the default folder above it. When the last song of the queue is over, its songs play one after another, at random or by name. No song plays twice until all of them have played.</li>
<li>Add a song to the queue at any time: it plays after the song that is on. When it is over, the default folder goes on.</li>
<li>Stop, “stop after it” and the sleep timer still stop the music. Schedules play at their times and then the folder goes on.</li>
<li>If the folder can’t be reached (a NAS that is off), it is tried again every 20 seconds, until you press Stop. A song put in the queue meanwhile plays first.</li>
<li>It also plays when none of the queue’s songs can be played (their drive is off). Those songs stay in the queue.</li>
<li>The same folder can fill the silences before songs with a set time: see <i>Music in the silences</i>. While you have not chosen, it does so whenever this setting is on.</li>
</ul>
<div class="tip">If the window ever stops working, the player opens it again by itself and carries on with the music. That needs no setting.</div>` },

{ id: 'announce', group: 'Queue and playing', title: 'Announcement button: lower the music while you speak',
  summary: 'One press lowers the music softly; another press brings it back.',
  words: 'announce announcement microphone mic speak talk duck ducking lower music volume down background talk over voice',
  see: ['controls', 'sound', 'keys'],
  body: `
<p>Off until you turn it on — Settings › <b>Extra features</b> › <span class="ui">Announcement button</span>, and choose how low the music goes (10% to 50% of its volume).</p>
<ul>
<li>A megaphone button appears beside the volume. Press it (or the key <b>A</b>) before you speak: the music goes down in half a second and keeps playing.</li>
<li>Press it again: the music comes back up gently.</li>
<li>Nothing else changes meanwhile — the queue, schedules, set times and the sleep timer go on as usual. A scheduled song that starts during an announcement is lowered too, until you press the button again.</li>
<li>The Play log notes when an announcement began and ended.</li>
</ul>
<div class="tip">The player does not handle the microphone itself — that goes through your mixer or amplifier as before.</div>` },

{ id: 'skip-silence', group: 'Queue and playing', title: 'Skip silence at the start and end of songs',
  summary: 'Songs start at their first sound; the next one starts when the last sound has ended.',
  words: 'silence silent quiet gap trim cut start end beginning empty seconds pause between songs dead air blank',
  see: ['transitions', 'song-timing'],
  body: `
<p>Off until you turn it on — Settings › <b>Playback</b> › <span class="ui">Skip silence at the start and the end of songs</span>.</p>
<ul>
<li>Some recordings have a few quiet seconds before the music or after it. With this on, a song starts at its first sound, and counts as ended when only silence is left.</li>
<li>For songs in your folders. Not for YouTube streams, live streams or video files.</li>
<li>Each file is measured once, the first time it plays (the first and last 40 seconds are listened to); the song after it is measured ahead of its turn. The files themselves are never changed.</li>
<li>“Silence” is anything quieter than −50 dB for at least a third of a second. A very soft ending fades into that and is shortened a little.</li>
<li>If you move the progress bar into the silence at the end, the song plays to the file’s real end that time.</li>
</ul>` },

{ id: 'play-report', group: 'Scheduler', title: 'Play log as a monthly report for Excel',
  summary: 'Save a month of the Play log as a table (CSV), with each song’s total.',
  words: 'print printer paper pdf logo report export excel csv spreadsheet table month monthly play log history list songs played statistics count total royalty',
  see: ['play-log', 'scheduler'],
  body: `
<p>Scheduler › <span class="ui">History</span> › <span class="ui">Everything played</span>: choose a month at the bottom and press <span class="ui">Export to Excel…</span>.</p>
<ul>
<li>Two files are saved, and the folder opens: <i>BK Audio Player - Play log 2026-12.csv</i> — one row for every line of the log (date, song, where it came from, started, ended, how long it played, how it ended) — and <i>… - songs.csv</i> — each song with how many times it played and for how long, most played first.</li>
<li>Double-click a file to open it in Excel (or LibreOffice, Google Sheets). Names in any language read correctly.</li>
<li>The song playing at the moment is written to the log when it ends, so it is in the next export.</li>
</ul>
<h5>On paper or as a PDF</h5>
<ul>
<li>Scheduler › <span class="ui">History</span> › <span class="ui">Print…</span>: choose the log (everything played, or the schedule log) and the days: today, this week, this month, or any two days.</li>
<li>Give a <b>name</b> and a <b>logo</b> for the top of the page, for example of your centre or station. They are kept for the next time.</li>
<li><span class="ui">Save as PDF…</span> makes a file to send or keep; <span class="ui">Print…</span> opens the printer’s own window. <i>Each song’s total at the end</i> adds how often each song played.</li>
</ul>` },

{ id: 'now-file', group: 'Queue and playing', title: 'The song playing now in a text file (OBS and other programs)',
  summary: 'Show the name of the song in a live stream or on a screen.',
  words: 'now playing text file txt obs vmix stream streaming live overlay title name of the song screen display output',
  see: ['play-report', 'timeline'],
  body: `
<p>Off until you turn it on — Settings › <b>Extra features</b> › <span class="ui">Write the song playing now into a text file</span>. Choose where the file goes.</p>
<ul>
<li>The file changes the moment another song starts. While the music is paused or stopped it holds the words of <span class="ui">When nothing plays</span>, or nothing.</li>
<li><b>In OBS:</b> add a source <i>Text (GDI+)</i>, tick <i>Read from file</i> and choose the file. OBS shows the new song by itself.</li>
<li><span class="ui">It says</span> — the words in the file. <b>{song}</b> is the song’s name, <b>{next}</b> the song after it, <b>{folder}</b> its folder and <b>{start}</b> the time it started. For example: <i>Now: {song} · Next: {next}</i>. With Shuffle on, the next song is not known yet and stays empty.</li>
</ul>` },

{ id: 'schedule-overlap', group: 'Scheduler', title: 'Warning when schedules overlap',
  summary: 'Be told, when saving a schedule, that it runs into another one.',
  words: 'overlap overlapping clash conflict same time two schedules warning warn collide cut in together',
  see: ['schedule-make', 'schedule-play'],
  body: `
<p>Off until you turn it on — Settings › <b>Scheduler</b> › <span class="ui">Warn me when a schedule I save overlaps another one</span>.</p>
<ul>
<li>When you press Save, the schedule’s times are compared with every other schedule that is on, plays on the same days and uses the same sound card. If one would start while another is still playing, a list is shown and you choose <span class="ui">Save anyway</span> or go back.</li>
<li>How long a time lasts: until its end time if it has one; else the length of its songs. “About” means some lengths are not known yet and were counted as 4 minutes a song.</li>
<li>A schedule on the second sound card plays beside the music, so it is not counted as a clash with one on the main card.</li>
</ul>` },

{ id: 'recorder', group: 'Look and comfort', title: 'Recorder: record from a microphone, a mixer or the player',
  summary: 'A part of its own: record a class, a talk or a programme to MP3, WAV or FLAC.',
  words: 'record recording recorder microphone mic line in mixer input capture save class talk murli programme mp3 wav flac format folder volume level meter gain pause resume stop marker markers cue audition flag confirm schedule scheduled timer automatic start stop minutes clock time daily',
  see: ['settings', 'sound', 'announce'],
  body: `
<p>The Recorder has nothing to do with playing: it records while the music plays, while it is stopped, or while a schedule runs. Click the round red button in the top bar, beside the clock.</p>
<ul>
<li><span class="ui">Record</span> starts, <span class="ui">Pause</span> / <span class="ui">Resume</span> leaves a part out, <span class="ui">Stop and save</span> finishes the file. <span class="ui">Show in folder</span> then finds it.</li>
<li>The two bars (L, R) show how loud the sound comes in, before and during a recording. Green and yellow are good; red at the right end is too loud and will sound distorted.</li>
<li><span class="ui">Recording volume</span>: 100% is the sound as it comes in; lower it when the bars reach red, raise it (up to 200%) for a quiet input. Double-click the slider for 100%.</li>
<li>While it records, the top bar shows a red time. The Recorder’s window can be closed; the recording goes on. Click the red time to open it again. While it is paused, the time and the <span class="ui">Resume</span> button flash yellow.</li>
<li><span class="ui">Marker</span> (or the key M in the Recorder’s window, or the small marker button beside the red time) notes this moment of the recording: Marker 01, Marker 02 … A WAV or MP3 file keeps its markers inside, so Adobe Audition and other editors show them at their places; a FLAC file gets a list beside it (Audition: Markers panel › Import markers). Settings › Recording can keep that list for every recording.</li>
<li><span class="ui">Stop at…</span> (before <span class="ui">Stop and save</span>) lets a running recording stop by itself: after a length of time from now (hours and minutes), or at a time of day (hours, minutes and seconds). The button then shows that time; click it again to change it, or <span class="ui">Turn it off</span> to go on recording. In its last 30 minutes the time left flashes beside the Recorder’s time and beside the red time in the top bar. At its time the recording is saved without asking.</li>
<li>Recording by itself: Scheduler › <span class="ui">Add recording schedule</span>. Give it a name, choose the file’s name (automatic, or a name of your own — the date and the time follow either), one or more start times — each with its stop: after a number of minutes, at a time of the clock, or by hand — and the days (every day, today only, dates, from – to, selected days; each day can have its own time). At that time the Recorder starts, and the file is saved when its time is up. If the player is started after a time that stops by itself, it records what is left of it. If a recording is already running, it goes on and gets a marker.</li>
<li><span class="ui">Stop and save</span> asks first, so a recording is not ended by a slip; it goes on recording until you answer. Settings › Recording turns the question off.</li>
</ul>
<p>Everything else is in Settings › <b>Recording</b>:</p>
<ul>
<li><span class="ui">Record from</span> — any sound input of the computer (a microphone, the line input, a USB mixer or sound card), or <i>What this player plays</i>: the music as it goes to the sound card. On Windows also <i>Everything this computer plays</i>, and what any one of its sound cards plays (a browser, a meeting, another player).</li>
<li><span class="ui">Format</span> — MP3 (small; choose the quality, 64 to 320 kbps), WAV (nothing lost, about 690 MB an hour) or FLAC (nothing lost, about half of WAV). <span class="ui">Mono</span> is enough for a talk.</li>
<li><span class="ui">File name starts with</span> — for example “Murli class”; the date and time are added: <i>Murli class 2026-12-09 06-30-00.mp3</i>.</li>
<li>The folder the recordings are saved in (at first <i>Music › BK Audio Player recordings</i>). The Recorder, the recording schedules and the Recorders show it as <i>Saves in</i>; <span class="ui">Open</span> beside it opens the folder.</li>
<li><span class="ui">New file</span> — a long recording in parts: every 15 or 30 minutes, every hour on the hour, every 2 or 4 hours. Nothing is lost between two files.</li>
<li><span class="ui">Warn when no sound comes in</span> — it goes on recording, but tells you: a cable is out, or the mixer is off.</li>
<li><b>When the sound goes away</b> (a loose cable, a USB sound card that is gone for a moment): the recording waits for it, up to a minute, and goes on in the same file. The gap is silence, so the length stays right. If it stays away longer, what was recorded is saved, and a recording schedule tries again until the end of its time. It never changes to another microphone by itself.</li>
<li>The drive is watched: with less than 500 MB free the recording is stopped and saved, so the file is never broken. A recording schedule tries again when there is more space.</li>
</ul>
<div class="tip">To record a speaker, plug the mixer’s recording output into the computer’s line input (or use a USB mixer) and choose that input. The player does not play the input back, so nothing can howl.</div>
<div class="warn">If no input is listed, or the bars stay empty: Windows Settings › Privacy &amp; security › Microphone must allow desktop apps to use the microphone. If the computer goes to sleep the recording ends there — see “Running unattended”.</div>` },

{ id: 'recorders123', group: 'Look and comfort', title: 'Recorders 1, 2 and 3: several recordings at the same time',
  summary: 'Each with its own sound card, file format, folder and times.',
  words: 'rec 1 2 3 recorder one two three multiple several recorders record at the same time sound card each input source format folder name times days start stop schedule hall class logger',
  body: `
<p>Beside the main Recorder there are up to three more. Each has settings of its own, and they can all record at the same time — recorder 1 the microphone, recorder 2 the mixer, recorder 3 what a sound card plays.</p>
<ul>
<li><span class="ui">REC</span> in the top bar (beside the round Recorder button) opens them. Its numbers show the state: red — it records; orange — something is wrong (the window says what).</li>
<li>At first there is only Recorder 1. Settings › <b>Recording</b> turns <b>Recorder 2</b> and <b>Recorder 3</b> on. One that is turned off keeps its settings, but does not record.</li>
<li><span class="ui">Record</span> and <span class="ui">Stop</span> start and end one by hand. The gear opens its settings: <b>name</b>, <b>record from</b> (its own microphone, line input, mixer, or a sound card), <b>volume</b>, <b>format</b> and quality, <b>folder</b>, a <b>new file</b> every so often, and the <b>no sound</b> warning.</li>
<li><b>Times</b>: “from – to” on every day, on dates, from a first to a last day, or on selected days; each day can have its own time. It then records by itself. Two times that meet (06:00–07:00 and 07:00–08:00) give two files with nothing lost between them.</li>
<li>If the sound goes away for a moment, the recording waits up to a minute and goes on in the same file. If it stays away, or the drive is full or not there, what was recorded is saved, and it tries again until the end of its time. If the player is closed and opened again in the middle of a time, it records what is left of it.</li>
</ul>
<div class="tip">What a sound card plays can be recorded on Windows only. A Mac gives no program the sound of another.</div>` },

// ---------------------------------------------------------------- Problems
{ id: 'trouble', group: 'Problems', title: 'Something doesn’t work — what to try',
  summary: 'No sound, a song won’t play, YouTube, the phone, the Scheduler, the Mac.',
  words: 'problem problems help no sound silent quiet error not working broken fix trouble can’t cannot play youtube fails phone connect damaged mac open anyway firewall missed schedule',
  see: ['cards', 'phone', 'scheduler'],
  body: `
<h5>No sound</h5>
<ul><li>Check the volume and mute (player and computer), then the <span class="ui">Sound output</span> card — press <span class="ui">Test</span> in Settings › Sound output to hear a beep. See <a data-topic="cards">Sound cards</a>.</li></ul>
<h5>A song won’t play</h5>
<ul><li>The file may have been moved, or its drive is not connected (the folder shows in orange). Formats the player can’t open directly are converted by itself; a damaged file is skipped.</li></ul>
<h5>YouTube doesn’t work</h5>
<ul><li>Check the internet. Settings › YouTube › <span class="ui">Update now</span> gets the newest YouTube tool. “Asking for a sign-in check”: try again later. Private and age-restricted videos can’t be played.</li></ul>
<h5>The phone can’t connect</h5>
<ul><li>The phone must be on the same Wi-Fi, with <span class="ui">Allow phones and tablets on the same Wi-Fi</span> ticked. Try the other <span class="ui">Network</span> in Settings. If the key was changed, scan the new QR code. Allow BK Audio Player through the Windows firewall on private networks.</li></ul>
<h5>A schedule didn’t play</h5>
<ul><li>The player must be open, <span class="ui">Scheduler on</span> and the schedule ticked. A time missed by more than two minutes is not played late (a time with an “until” still starts, up to 30 s before that end). A schedule on another sound card needs that card connected.</li></ul>
<h5>Pre-listen asks for a sound card</h5>
<ul><li>Its card is unplugged: choose another, or plug the card back in — pre-listen goes back to it by itself.</li></ul>
<h5>On a Mac: “can’t check the app” or “damaged”</h5>
<ul><li>Open System Settings › Privacy &amp; Security and click <span class="ui">Open Anyway</span> (once).</li></ul>` },
];
