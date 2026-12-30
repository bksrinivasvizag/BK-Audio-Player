// The words behind the ⓘ button of every window (renderer/info.js shows them).
// In a text, one item per line: "# Heading", "**Name as on screen** — what it does.", or a plain paragraph.
window.WINDOW_HELP = {

settings: { title: 'Settings', text: `
Here you choose how the player looks, sounds and behaves.
Most choices work at once and are kept. Player name, a remote key you type and the PIN have their own button.

# What you can do
Click a heading to open that section. All sections are folded when Settings opens.
**Find a setting…** — type a word to see only the settings with it. Enter goes to the first. Esc clears the box.
**Look in Help** — shown while you search. It searches Help for the same words.
Ctrl + F (⌘ + F on a Mac) goes to the search box. F1 opens Help. Esc closes the window.

# The options

# Help
**Search help** — type a word to find a topic about it.

# Theme
**Midnight, Studio, Serene, Serene Dark** — the colours of the player. Midnight is the default.

# Display
**Player name** — shown in the top bar, as the window’s title and on the phone remote. Up to 40 letters. Press Save or Enter. Empty means the computer’s name.
**Interface size** — makes everything smaller or larger, 75% to 150%. Default: Auto (fit my screen).
**Text size** — Small to Huge. A− and A+ go one step. Default: Normal.

# Show / hide
Untick what you don’t use. Everything is shown at first, except song lengths in the Songs list and the level meters.
**View** — a set of shown and hidden parts under a name, one for each person. New… makes one from what is shown now. While it is chosen, every change is kept in it. Right-click the gear in the main window to change to another.
**Library panel (left side)** — the folders and the song list.
**Library folders section** — the list of your folders.
**Song list / search results** — the songs under the folders.
**Timeline panel (right side)** — what plays when. A narrow window has no room for it.
**Library list** — Favourites, Recently played, Most played, YouTube live channels, Add all, Rescan.
**Songs** — the media filter, folder names, format tags, song lengths, quick buttons, pre-listen buttons.
**Queue** — the YouTube button, the save / playlists / clear buttons and the ⋯ button.
**Player** — album art and each control of the player. Hiding Speed sets it to 1×. Hiding Sleep timer turns it off. Hiding the “Stop the music at a time” button removes its times.
**Level meters** — how loud the music is, left and right, before the volume. Red means very loud. Off at first: while they move, they take a little of the processor.
**Waveform** — the time bar shows the shape of the song: loud parts are high, quiet parts low. It is worked out once for each song file, and kept. Not for videos, YouTube or live streams.
**Panel divider** — the arrow between the library and the queue.
**Timeline** — its four parts, A to D.
**Top bar** — Recorder, Marker and REC 1 2 3 buttons, the ⓘ buttons of the main window, clock, song name, library button, mini player button, theme picker.
**Show everything** — brings every part back.
You can also right-click many controls to hide them.

# Sound output
**Player** — the sound card that plays the music. Default: System default. If your card is unplugged, the default plays until it is back.
**Test** — plays a short beep on that sound card.
**Pre-listen — hear a song on a second sound card (headphones) before it plays** — on at first.
**Pre-listen (headphones)** — the second sound card. If it is not connected, you are asked to choose another.

# Playback
**Times around the progress bar** — played and time left (default), with or without the full length.
**Fade-out length** — 1 to 30 seconds. Default: 3. The sleep timer uses it too, but takes at least 5 seconds.
**Long songs: play only the first** — off at first. Play 3 minutes of songs longer than 10 minutes. You can type 1 to 600. Empty or 0 goes back to 3 or 10.
**Skip silence at the start and the end of songs** — off at first. Not for YouTube, live streams or videos.
**Remember where I stopped in long tracks (10 min or more)** — on at first. Unticking forgets all saved places.
**When BK Audio Player opens, carry on playing if it was playing when it was closed** — off at first.
The queue is kept when you close the player. Songs on a drive that is off stay in it, shown as not found.
**Start BK Audio Player when Windows starts** — off at first. On a Mac: Open BK Audio Player when I log in.
**Show BK Audio Player in the File Explorer right-click menu** — works in the installed app only. On a Mac it is the Finder menu.
**Global shortcuts** — Ctrl + Alt + Shift + Space or an arrow key works while the app is in the background. On at first. A key that another program has is listed under it.

# Folders in the queue
These are for every folder in the queue that has no options of its own.
**Each time** — all songs, a number of songs (1 to 200) or minutes of songs (1 to 600). Default: 4 songs.
**Each song** — plays to its end (default), or at most some minutes (1 to 600).
**Order** — At random (default) or By name (1, 2, 3…).
**Songs already played** — not again until every song has played (default), or any song.
**Songs added to the folder later** — Join in (default) or Play first.
**When every song has played** — Start a new round (default) or Pass the folder over.
**After the folder’s songs** — Go on with the queue (default), Play this folder again, or Stop.
**With its subfolders** — on at first.
A number that is too big becomes the biggest allowed. Empty or 0 keeps the old number.

# Extra features
**Stop after each song (cue mode — press Play for the next one)** — off at first.
**Clear the queue list when the last song has finished (Shift + K)** — off at first. Songs that wait for a set time are kept.
**Remove each song from the queue after it has played (or when Next skips it)** — off at first.
**Between songs** — play straight on (default), 2 to 30 seconds of silence, a smooth fade of 3 to 8 seconds, or a crossfade: the next song starts while the one before is still fading out, 3 to 12 seconds.
**Even out loudness (quiet and loud recordings play at a similar level)** — off at first.
**Write the song playing now into a text file** — off at first. For OBS and other programs that show a text from a file.
**Text file** — the file that is written. Choose a place the other program can read.
**It says** — the words in the file. {song} is the song’s name, {next} the song after it, {folder} its folder, {start} the time it started. Empty means only the name.
**When nothing plays** — the words in the file while the music is paused or stopped. Empty leaves the file empty.
**Minimize the main window when the mini player opens** — on at first.
**Announcement button — lowers the music to** — off at first. 10% to 50% of its volume, default 20%. Its key is A.

# YouTube
**YouTube live channels** — paste a channel’s live page (youtube.com/@name/live), type a name if you like, and press Add. A wrong link gives a message. You can move up, rename or remove each channel.
**Save folder** — where downloads go. Default: Music › BK Audio Player YouTube. Use Choose folder… or Open folder.
**Also on a NAS (or another folder)** — No (default), Copy, or Move. The other folder must be outside the save folder. If it can’t be reached, songs wait and are tried again every minute.
**Copy the songs already saved** — shown with Copy or Move. It does the same for old downloads. It reads “Move…” when Move is chosen. Not while a download runs.
**Download quality** — MP3 128 to 320 kbps, or the original sound (M4A). Default: MP3 192.
**Add the save folder to the library** — on at first.
**Copy to this folder** — the NAS or other folder. It reads Move to this folder when Move is chosen.
**Update now** — gets the newest YouTube tool (yt-dlp). It also updates itself about once a day.

# Scheduler
**Scheduler on — schedules play at their times** — on at first. Off: no schedule plays and no schedule records.
**Warn me when a schedule I save overlaps another one** — off at first. You can still save it.
**Add a new schedule** — opens a new schedule.
**Open the Scheduler** — shows the list of schedules.
**Scheduled songs copied to this computer** — songs from a NAS or USB drive are kept here. Open folder shows them.

# Recording
**Record from** — the microphone or line input to record, or what this player plays. Refresh looks for inputs again.
**Format** — MP3 (default), WAV or FLAC.
**MP3 quality** — 64 to 320 kbps. Default: 192. Only for MP3.
**Mono — one channel** — off at first. Enough for a talk.
**Ask before “Stop and save” ends a recording** — on at first.
**Also keep the markers as a list beside the recording** — off at first. It writes a .csv file.
**New file** — one file for the whole recording (default), or a new one every 15 or 30 minutes, every hour, or every 2 or 4 hours. Nothing is lost between two files.
**Warn when no sound comes in** — after a minute at first; 30 seconds to 5 minutes, or Never. It goes on recording.
**Recorders with settings of their own** — Recorder 1 is on at first. Tick Recorder 2 and Recorder 3 when you need them. Each has its own sound card, format, folder and times.
**File name starts with** — up to 60 letters. Empty means “Recording”. The date and time are added. Signs that a file name can’t have become spaces.
**Choose folder…** — where recordings are saved. Default: Music › BK Audio Player recordings.
**Open the Recorder** — opens the Recorder window.
A change made while recording counts from the next recording.

# Running unattended
**Keep the computer awake** — No (default), Always, or Between two times of the day.
**From** — the start and end time in hours, minutes and seconds, 05:00 to 22:00 at first. A later start runs over midnight. The same two times mean all day.
**Keep the screen on too** — off at first.
**When the queue ends, play on from the default folder** — off at first. Its songs play one after another, so there is no silence.
**Default folder** — the folder those songs come from, with its subfolders. It also fills silences in the queue.
**Fill every silence before a set time** — off at first; until you choose, it follows the setting above it. Songs of the default folder play until a song with a set time starts. One that fits the time is chosen first. For one silence only: right-click its green row in the queue.
**This music starts and ends softly** — how long it takes to come in and to fade out, 5 seconds at first. It has faded out when the next song starts. Only for the music in silences.
**Its songs play** — at random (default) or by name. No song plays twice until all of them have played.
This works only while the player is open. It can’t wake a sleeping computer.

# Remote control (Stream Deck / phone)
**Turn on remote control** — off at first.
**Allow phones and tablets on the same Wi-Fi** — off at first.
**Type my own key** — 8 to 40 letters or numbers. Anything else is refused.
**New random key** — old links and QR codes stop working.
After 10 wrong keys a phone has to wait 10 minutes, longer each time.

# Updates
**Check for new versions automatically** — on at first. Installed app only.
**Check now** — looks for a new version.
**Restart and update** — shown when a new version is ready. Some copies show Download instead.

# Backup
**Save backup file…** — one file with your settings, queue, playlists and schedules. Your songs are not in it.
**Restore from backup file…** — asks first, then puts everything back and restarts.
**Save a backup by itself every day — keep the last** — off at first. 14 days; 1 to 365. A wrong number becomes 14.
**Choose folder…** — for the daily backups. Default: Documents › BK Audio Player backups. Use Open folder to see them.
**Back up now** — writes today’s backup file.

# Operator lock
**PIN (4 to 8 digits)** — type it, then type it again. Letters or two different PINs are refused.
**Turn the lock on** — Settings and the Scheduler then ask for the PIN. Later it reads Change the PIN.
**Turn the lock off** — removes the lock.

# Exit protection
**When the player is closed** — it closes at once (default), asks first, or asks for a code.
**Code (4 to 8 digits)** — type it twice and press Save the code. It has nothing to do with the PIN of the operator lock. Write it down: it can’t be shown again.

# Keyboard shortcuts
This is only a list of the keys. There is nothing to set.
` },

playlists: { title: 'Playlists', text: `
Keep a queue as a playlist, to use it again. You can also open and save playlist files.

# What you can do
Save the queue under a name. Load or add a saved playlist. Open or write a playlist file.

# The options
**Save current queue** — type a name and press Save or Enter. The same name replaces the old playlist without asking. No name, or an empty queue, gives a message.
**Save queue to a file…** — saves an .m3u8 file in any folder. It uses the typed name, or “Queue”.
**Open playlist file…** — adds the songs of an .m3u or .m3u8 file to the end of the queue. Songs already there are not added twice.
**Choose folder…** — keeps playlists as .m3u8 files in your folder. Your playlists are copied there.
**Open folder** — shows the playlists folder.
**Use app folder** — keeps playlists inside the app again (the default). Shown only after you chose a folder.
**Load** — replaces the queue with the playlist. The music stops.
**Append** — adds the playlist to the end of the queue.
**Save a copy as a file in another folder** — the disk button on a playlist.
**Delete playlist** — the bin button. It asks first. Songs are not deleted. A playlist kept inside the app is removed for good.
Playlists keep “play only part” and waits, but not set times. Scheduled songs and songs picked by a folder are not saved.
If songs can’t be found, a message says how many are missing. They are left out.
` },

cueCard: { title: 'Pre-listen sound card', text: `
This opens when the sound card for pre-listen is not connected. Pre-listen never moves to another card by itself.

# What you can do
Choose another card, or plug the old one back in. Then this window closes by itself.

# The options
**Play pre-listen on** — the connected sound cards. The one marked “main player” also plays the music, so everyone would hear the pre-listen.
**Use for pre-listen** — saves your choice. Pre-listen then carries on.
**Cancel** — closes the window and changes nothing.
You can also choose the card in Settings › Sound output.
` },

plPick: { title: 'Add to playlist', text: `
Adds the songs you picked to a saved playlist. The top line names them.

# What you can do
Make a new playlist with these songs, or add them to one you have.

# The options
**New playlist** — type a name for it.
**Make playlist** — makes it (Enter does the same). If the name is already used, the songs are added to that playlist. No name gives a message.
**Saved playlists** — click one, or its Add button. Songs already in it are not added twice, and a message says so.
` },

youtube: { title: 'Add from YouTube', text: `
Adds the sound of YouTube videos, playlists or live streams. Only the sound plays.

# What you can do
Make a list of links, choose how each one plays, and add them all at once.
Paste with Ctrl + V (⌘ + V), or drag a link from your browser.

# The options
**Paste YouTube links here** — pasted links join the list at once. A typed link needs Enter or Add. Other links give a message.
**Add** — puts the link in the list.
**Stream** — plays from YouTube. It needs the internet all the time. This is the first choice.
**Download** — saves the sound as a file and adds it to the queue.
**Save only** — saves the file and adds nothing to the queue.
A live stream can only be streamed.
**Set all:** — sets every link, and new ones, to the same choice.
**Clear** — empties the list. The × on a row removes one link.
**Add to** — the end of the queue (default), or after the current song.
**Download quality** — MP3 128 to 320 kbps, or original sound. Default: MP3 192.
**Cancel** — closes the window. It reads Close when the list is empty.
**Add to queue** — adds everything (Ctrl + Enter). Its words change with your choices. With an empty list it asks for a link.
**Open folder** — shows where downloads are saved.
**Clear finished** — removes finished downloads from the Status list.
Downloads go on after you close the window, one at a time. A video already in the queue is not added twice.
The first time, the YouTube tool is downloaded.
Download only your own videos, or videos you have permission to download.
` },

folder: { title: 'Folder options', text: `
A folder can be one entry in the queue. On its turn some of its songs play, then the queue goes on.

# What you can do
Give this folder its own options. The note at the bottom says in words what will happen.

# The options
**Use the default options (Settings › Folders in the queue)** — ticked until the folder has its own. Untick it to change them.
**Each time** — all songs, a number of songs (1 to 200) or minutes (1 to 600). Default: 4 songs. With minutes, only songs that fit are picked.
**Each song** — plays to its end (default), or at most some minutes (1 to 600), then fades to the next.
**Order** — At random (default), or By name, going on from where it stopped.
**Songs already played** — not again until every song has played (default), or any song.
**Songs added to the folder later** — Join in (default) or Play first.
**When every song has played** — Start a new round (default) or Pass the folder over.
**After the folder’s songs** — Go on with the queue (default), Play this folder again, or Stop. “Play this folder again” never moves on by itself.
**With its subfolders** — on at first.
**Start the round again** — every song may play again. It asks first.
**Cancel** — closes and keeps the old options.
**Save** — keeps these options for this folder.
A number that is too big becomes the biggest allowed. Empty or 0 keeps the old number.
“Default” here means a new player’s choice. Your own defaults are in Settings.
` },

timing: { title: 'Song timing', text: `
Play only part of a song or a folder, or wait after it. You see the one you chose in the right-click menu.

# What you can do
Set how much plays and what happens then, or how long the silence after it is.
Double-click a tag beside the song to change it. To remove it, right-click and choose Play the whole song, No wait after it or Don’t stop after it.

# The options
**The first** — minutes and seconds of the song. At least 5 seconds, up to 10 hours. A shorter song plays to its end.
**Play for** — for a folder: For a length of time (10 minutes at first), or Until a time of day.
**Continue the queue** — the next song follows (default).
**Stop** — the music stops. Press Play for the next song. (For the stop alone: right-click › Stop after this song.)
**Wait, then continue** — silence, then the next song.
**For a length of time** — the wait, 4 minutes at first. At least 1 second.
**Until a time of day** — the wait ends at that time. If the song ends later, there is no wait. The three numbers are hours, minutes and seconds (HH, MM, SS above the box); the seconds are 00 until you type others.
**Until the next song’s set time** — needs a song in the queue with a set time.
**Cancel** — closes without changes.
**Save** — keeps it (Enter does the same).
A missing time gives a message. A countdown under the song shows a wait; Play now ends it.
It is only for the entries you picked, and is kept in playlists. Scheduled songs and songs picked by a folder don’t use it. A live stream can’t play only part.
` },

stopAt: { title: 'Stop the music at a time', text: `
The music stops by itself at a time of day. You can set several times.

# What you can do
Add a time, change one, take one out, or turn them all off.

# The options
**Change this time** — the pencil, or click the row. Click again to go back.
**Take this time out** — the × on a row.
**Add a new time instead** — keeps the one you opened and adds another.
**Stop at** — the time, in hours, minutes and seconds. The next full hour at first.
**Silent at the time** — the fade ends at that time (default).
**The fade-out starts at the time** — the music plays until then, then fades.
**Fade out over** — 1 to 300 seconds, default 10. Empty or 0 means 10.
**The next time only** — stops once (default). The time then leaves the list.
**Every day** — stops every day until you take it out.
**Turn it off** — removes the time. With more than one it reads Turn all off.
**Close** — closes the window.
**Set** — keeps the time. It can read Add this time or Save the change. It is grey until there is a time.
After a stop the queue does not go on: press Play. Scheduled songs still play at their times.
` },

pin: { title: 'Operator lock', text: `
Settings, the Scheduler, and skipping or changing a schedule in Coming up are locked. Type the PIN to go on.

# What you can do
Type the PIN and press Enter or Unlock.

# The options
**PIN** — 4 to 8 digits. A wrong PIN is refused. After 5 wrong tries, wait 30 seconds.
**Unlock** — opens what you asked for. If the note says “do it again”, repeat your click.
**Cancel** — closes this box.
It stays open until 2 minutes after you close Settings or the Scheduler. The padlock in the top bar locks at once.
Forgotten the PIN? See Help › Operator lock.
` },

at: { title: 'Play or end at a specific time', text: `
Gives a song or a folder in the queue a time of day to play, or a song a time to end.

# What you can do
Set, change or cancel the time.

# The options
**Play it at** — the time. HH, MM and SS above the box show which number is the hours, the minutes and the seconds. 10 minutes from now at first. A time already past today means tomorrow. An empty time gives a message.
**End it at** — from End at a specific time…, for one song. The song finishes at this time. The player counts back its length: a 5-minute song that ends at 06:00 starts at 05:55. If it is too late for that today, it is tomorrow.
**in 5 min, in 10 min, in 15 min, in 30 min, in 1 hour** — fill in the time for you. For an end time, those shorter than the song are grey.
**Cancel the set time** — it plays in its turn again (if it stands above the playing song, drag it down or choose Play next). Shown only when a time is set.
**Cancel** — closes without changes.
**Save** — keeps the time (Enter does the same).
It stays in its place in the queue: the songs above it play until then, the songs below it play after it.
If the songs above it are over before its time, it is silent until then: a green row above it shows that. Right-click that row to fill the silence with music from a folder. **Fill with songs** in it: the songs below play until its time.
At its time the playing song fades out and this plays, even if nothing is playing. Then the queue goes on after it. A schedule playing then goes first.
The song playing now gets no time. Starting an entry yourself cancels its time.
A time is kept when you close the player, if it is still to come. It is not saved in playlists.
` },

sched: { title: 'Scheduler', text: `
Schedules play songs, or start the Recorder, at set times. The player must be open.

# What you can do
Add, change, try or delete schedules, and see what they did.

# The options
**Scheduler on** — on at first. Off: no schedule plays and no recording schedule records.
**Stop** — ends the scheduled songs that play now.
**Show what it does** — the arrow, or click the row. It tells the schedule in plain words.
**This schedule on / off** — the tick box of a row.
**Play it now (to try it)** — plays the schedule at once.
**Edit** — the pencil.
**Delete** — the bin. It asks first. Your songs and recordings stay.
Deleting or turning off a schedule also cancels a start that is waiting.
**Add schedule** — a new schedule of songs.
**Add recording schedule** — a new recording time.
**History** — what was played and skipped.
**Calendar** — every schedule and recording by week or month. Double-click an empty place to add one, or a block to change it.
**Recording** — your recording schedules are listed under this heading. Click a row to change it.
Times use this computer’s clock. A time missed by more than 2 minutes is skipped. A time with “until” still plays late, until it ends.
With the operator lock on, the Scheduler and changes from Coming up ask for the PIN.
` },

schedLog: { title: 'Scheduler', text: `
History: what the schedules did, and every song the player played.

# What you can do
Read it, search it, open its files, or save a month for Excel.

# The options
**Back** — the list of schedules.
**Schedule log** — what each schedule played or skipped, and why.
**Everything played** — every song, how long, and how it ended. A song playing now is added when it ends.
**Find** — type a name, a song or a date. Only matching entries stay.
**Read it again** — the round arrow. It reads the log once more.
**Open the log file** — opens this month’s text file.
**Open its folder** — shows all the log files. They are kept for 24 months.
**Print…** — on paper or as a PDF, with your name and logo at the top.
**Export to Excel…** — on Everything played. Choose the month, then where to save. It writes two CSV files: every line, and each song’s totals.
The newest lines are at the bottom. The screen shows recent lines only; older ones are in the files.
` },

mFolders: { title: 'Library Folders', text: `
Your music folders. The songs of the ticked folders are in the list below.

# What you can do
**Add** — choose folders with music: on this computer, a USB drive or a NAS. You can also drop a folder here.
**The tick** — only ticked folders are searched and listed.
Click a folder to see only its songs. Right-click it to play it, add its songs to the queue, or put it in the queue as a folder.
**The round arrow** — looks for new and removed songs in all folders.
**Favourites, Recently played, Most played** — lists the player keeps by itself. A song becomes a favourite with the heart or the key F.
**YouTube live** — your channels from Settings › YouTube.
Right-click also opens its place on the disk or takes it out of the library. Your files are never deleted.
` },
mSongs: { title: 'Songs', text: `
The songs of the ticked folders, or of the folder you clicked.

# What you can do
**Search** — type a few letters of the name. Ctrl + F goes to the box.
Double-click a song to add it to the queue, or drag it there. Right-click it for more: play it next, play it now, add it to a playlist.
**Add all** — every song that is listed goes to the queue.
**All / Songs / Videos** — shown when there are videos. Only the sound of a video plays.
**The headphones** — pre-listen: hear a song on the second sound card before it plays.
Ctrl or Shift + click picks several songs.
` },
mQueue: { title: 'Queue', text: `
What plays, from top to bottom. The playing song is lit. The line above it shows how much music is left.

# What you can do
Drag songs to change their order. Double-click one to play it now. The key Delete takes it out; the file stays.
Right-click a song: play it next, play or end it at a specific time, play only a part of it, wait or stop after it.
**The red button** — adds the sound of a YouTube video, playlist or live stream.
**The yellow clock** — the Scheduler: songs and recordings at set times. Its songs are amber.
**The Timeline button** — what plays when, for the next 6 hours.
**Save, Playlists, Clear** — keep the queue under a name, open a saved one, or empty it. Undo brings a cleared queue back.
**⋯** — sort, shuffle once, remove duplicates and more.
**Coming up** — shows above the queue before a schedule starts. Skip leaves it out this time.
` },
mPlayer: { title: 'Player', text: `
The song playing now and its controls. Rest the mouse on a button to see its name and its key.

# The buttons
**Shuffle, Loop all, Loop one** — songs in any order, the whole queue again and again, or this song again and again.
**Stop after each song** — the next one waits for Play.
**Clear at end, Remove played** — the queue empties itself after the last song, or each song leaves it when it has played.
**Fade out and stop** — turns the music down softly, then stops. The number beside it is how many seconds.
**The time bar** — click it to go to another place. With the waveform it shows the shape of the song. Click the time on the right to change how it is shown.
**Stop at…** — the music stops by itself at a time of day.
**The heart** — makes the song a favourite.
**Between songs** — a small button beside the volume while a silence, a smooth fade or a crossfade is set.
**The megaphone** — turns the music down while you speak, when it is on in Settings › Extra features.
**Sound output, speed, sleep timer** — the sound card, 0.5× to 2×, and stopping after some minutes or after this song.
Right-click a button to hide it. Settings › Show / hide brings it back, and has the level meters.
` },

print: { title: 'Print a log', text: `
**Log** — Everything played (each song, from when to when) or the Schedule log (what each schedule did).
**Days** — today, yesterday, this week, this month, last month, or any two days with “From – to…”.
**Name and logo at the top** — for example your centre or station. They are kept for the next time. The logo is a PNG or JPG picture.
**Only the songs that played** — without the notes, waits and songs that were not played.
**Each song’s total at the end** — how often each song played, and for how long.
**Save as PDF…** — a file to send or keep.
**Print…** — opens the printer’s own window.
# Good to know
The logs are kept for two years. For a table to count with, use “Export to Excel…” in the window before this one.` },
exit: { title: 'Exit protection', text: `
Somebody is closing the player. This keeps it from being closed by a slip.

# The options
**Minimize instead** — puts the window away; the music goes on.
**Keep it open** — nothing changes.
**Close the player** — closes it. With a code, it wants the right code first. After five wrong ones, wait 30 seconds.
Settings › Exit protection turns this on or off.
` },
cal: { title: 'Schedule calendar', text: `
Every schedule and planned recording, by week or by month.

# What you can do
**Double-click an empty place** — a new schedule on that day, at that time.
**Double-click a block** — change it. Save or Cancel brings you back here.
**Right-click** — skip it this time, play it now, show only this one, or add a recording.

# The options
**‹ Today ›** — the week or month before, now, and the next. The date box goes to any day.
**Show** — everything, only songs, only recordings, or only one schedule.
**Week / Month** — in the month, a schedule with many times is one line: 06:00 ×16.
**New schedule** — opens an empty one.

# The colours
Amber: songs on the player's sound card. Blue: on another sound card. Red: a recording. The theme's colour: a song of the queue with a set time.
Pale: it is over. Crossed out: skipped. Dashed: it is off. The red line is now.
A block is as tall as its songs are long. Without a known length, a song counts as 4 minutes.
` },
schedEdit: { title: 'Edit schedule', text: `
One schedule: which songs play, at what times, on which days.

# What you can do
Choose the songs and times, then press Save.

# The options
**Name** — up to 80 letters. It may be left empty.
**Songs I choose** — they play one after another. Up to 200. The arrows move a song, × removes it.
**Songs from a folder, in turn** — some songs of a folder each time. No song comes again until all have played.
**Choose folder…** — the folder. Its subfolders count too.
**Each time** — 1 to 20 songs, or 1 to 600 minutes of songs. Too big becomes the maximum; empty or 0 keeps the old number.
**At random / By name (1, 2, 3…)** — the order.
**Start the round again** — all songs of the folder may play again.
**Search the library to add songs…** — find songs and add them.
**Add a playlist…** — adds all its songs.
**Add a YouTube live channel…** — shown when you have channels in Settings.
**Add the playing song** — adds the song playing now.
**Add files…** — choose song files.
**Add** — adds the YouTube link you pasted: a video, a playlist or a channel’s live page.
Songs on a NAS or USB drive are copied to this computer when you save.
**Starts at** (default) — the songs start at this time. The three numbers are hours, minutes and seconds (HH, MM, SS above the box); the seconds are 00 until you type others.
**Ends at** — the songs finish at this time. The player adds up their lengths and starts them earlier. A 5-minute song that ends at 07:00 starts at 06:55. The time in the list shows the start. Not for a YouTube live.
**until** — optional, with Starts at: when the songs stop. A YouTube live needs it. A time before the start means the next day. The same time is refused.
**Add this time** — adds the time. A time still in the box is not saved without it.
**Every day, Today only, Selected days** — when it plays.
**Dates** — one date or several. Click the days in the small calendar; click a day again to take it out. The arrows show other months.
**From – to** — a first day and a last day, and the days of the week that count between them.
**Each day has its own time** — a line for each day: Monday 11:00, Thursday 10:30. The + adds a time on that day, the ✕ takes one out. Without the tick all days have the same times.
**Sound card** — the player’s card stops the music for the schedule. Another card plays beside the music.
**Volume** — only for another card. 0 to 100, default 80.
**When its time comes** — start at the time (default): the playing song fades out. Or wait until the playing song ends, however long it is, or for 5 to 60 minutes at most. Player’s card only, and not with Ends at.
**Before its time, fade the playing song out** — off at first. 1 to 300 seconds, default 10. Player’s card only.
**After the scheduled songs** — go back to the interrupted song (default), next song in the queue, or stop. Player’s card only.
**This schedule is on** — on at first.
**Cancel** — throws your changes away.
**Save** — keeps the schedule. If something is missing, a message says what.
` },

recSchedEdit: { title: 'Edit recording schedule', text: `
The Recorder starts by itself at the times you set here.

# What you can do
Set the name, the times and the days, then press Save.

# The options
**Name** — up to 60 letters, shown in the list.
**Automatic, with date and time** — the usual file name (default).
**My own name, with date and time** — your name starts the file name.
**Starts with** — that name, up to 60 letters. Signs that a file name can’t have become spaces. Empty is refused.
**Saves in** — the folder the file goes to. **Open** shows it. It is chosen in Settings › Recording.
**Start** — the time it begins, 07:00 at first. The three numbers are hours, minutes and seconds (HH, MM, SS above the box); the seconds are 00 until you type others.
**Stop after** — 1 to 1440 minutes, 60 at first. A wrong number gives a message.
**Stop at** — a time of day. A time before the start means the next day. The same time is refused.
**I stop it myself** — it records until you press Stop and save.
**Add this time** — adds it. The same start time replaces the old one.
**Every day, Today only, Selected days** — the days it records.
**Dates** — one date or several. Click the days in the small calendar; click a day again to take it out. The arrows show other months.
**From – to** — a first day and a last day, and the days of the week that count between them.
**Each day has its own time** — a line for each day: Monday 11:00, Thursday 10:30. The + adds a time on that day, the ✕ takes one out. Without the tick all days have the same times.
**This recording schedule is on** — on at first.
**Cancel** — throws your changes away.
**Save** — keeps it. If no time was added yet, the one in the boxes is used. A missing date or day gives a message.
It uses the input, format and folder in Settings › Recording. If a recording is already running, it goes on and gets a marker.
If the sound goes away for a moment, the recording waits and goes on in the same file. If it stays away, what was recorded is saved, and it is tried again until the end of its time.
` },

mini: { title: 'Mini player', text: `
A small player that stays on top.

# What you can do
Drag it anywhere. Space plays or pauses. Esc closes it.

# The options
**Previous** — the start of the song, or the song before.
**Play / pause** — starts or pauses.
**Next** — the next song.
The bar moves through the song.
**Show the full player** — back to the main window.
**Close the mini player** — closes it and shows the main window.
` },

timeline: { title: 'Timeline', text: `
Shows what plays when in the next 6 hours: the song now, the queue and the schedules.

# What you can do
See when each song starts and when this one ends.
If you are paused or stopped, the times are as if you press Play now.

# The options
Double-click a song or folder of the queue to play it now.
**Scheduler** — opens the Scheduler in the main window. It asks for the PIN if locked.
**Window** — in the panel: opens the Timeline in a window of its own.
The pin keeps this window with the player. Esc closes it.
A ~ means the length is not known yet, so about 4 minutes is used. ✂ means only part plays. Schedules are in amber.
With shuffle on, the songs to come are not known, so only the current song and schedules show.
` },

rack: { title: 'Recorders', text: `
Up to three recorders beside the main Recorder. Each one has its own sound card, format, folder and times. All of them can record at the same time.

# What you can do
Start and stop each one by hand, or let it record by itself at set times. The music goes on as usual.

# The options
**Record / Stop** — starts this recorder, or stops it and saves the file. Stop asks first.
**Saves in** — the folder of its recordings. The small folder button opens it.
**The gear** — its settings: sound card, format, folder, times.
**The bar** — how loud the sound is, while it records.
**More recorders** — opens Settings › Recording, where Recorder 2 and Recorder 3 are turned on.
**REC in the top bar** — a red number is recording. An orange number needs you: no sound comes in, or it could not start. In a very narrow window it shows only while one records.

# Good to know
When the sound goes away (a cable, a USB sound card), the recording waits for it, up to a minute, and goes on in the same file. The gap is silence, so the length stays right. It never changes to another microphone by itself.
If the sound stays away longer, or the drive is full or gone, what was recorded is saved. A recording that belongs to a set time is tried again until its end.
If the player is closed during a set time and opened again, the rest of that time is recorded.
With less than 500 MB free on the drive, the recording is stopped and saved.
What the recorders did is in the Scheduler’s History too.
` },

rackEdit: { title: 'One recorder', text: `
The settings of this recorder only. The other two, and the main Recorder, keep their own.

# The options
**Name** — shown in the list, and the start of the file’s name. The date and time follow it.
**Record from** — three kinds: a microphone, line input or mixer; what this player plays; or everything one sound card plays, from any program (Windows only).
**The bar** — moves when sound comes in, so you see that the right source is chosen.
**Volume** — 100% is the sound as it comes. Turn it down when the bar is red.
**Format and Quality** — MP3 is small. WAV and FLAC lose nothing and are larger.
**Mono** — one channel: enough for a talk.
**New file** — cuts a long recording into parts, by the clock. Nothing is lost between two parts.
**Saved in** — the folder of this recorder. **Open** shows it, **Choose…** changes it.
**Record by itself at these times** — each row is one recording, from – to (hours, minutes, seconds). With “to” left empty it records until you press Stop.
**Every day, Selected days** — the days the times count for.
**Dates** — one date or several. Click the days in the small calendar; click a day again to take it out. The arrows show other months.
**From – to** — a first day and a last day, and the days of the week that count between them.
**Each day has its own time** — a line for each day: Monday 11:00, Thursday 10:30. The + adds a time on that day, the ✕ takes one out. Without the tick all days have the same times.
**Warn when no sound comes in** — it goes on recording, but tells you.

# Good to know
Two times of one recorder can’t overlap. Use another recorder for one of them.
The player must be open and the computer awake at the set times.
“Scheduler on” does not turn these times off: use the tick here.
` },

recorder: { title: 'Recorder', text: `
Records from a microphone, a line input, a mixer or what the player plays. The music goes on as usual.

# What you can do
Record, pause, mark places, and save. You can also let it stop by itself.

# The options
**Record** — starts recording.
**Pause** — holds it. It then reads Resume.
**Marker** — marks this moment (key M), while recording.
**Stop at…** — stops by itself, while recording.
**Stop and save** — asks first, unless you turned that off in Settings.
**Recording volume** — 0% to 200%, default 100%. Double-click it to go back to 100%.
**Settings** — the input, format and folder.
**Show in folder** — shows the saved file.
**After a length of time** — hours (0 to 23) and minutes (0 to 59). 1 hour at first.
**At a time of day** — hours, minutes and seconds. A time already past means tomorrow.
**Set** — starts that timer. It is grey until there is a time.
**Turn it off** — removes the timer. Cancel closes without changes.
At the set time it saves without asking.
In the meters, red means too loud: turn the volume down.

# Good to know
**A new file every hour** — Settings › Recording › New file.
**No sound** — it can warn you: Settings › Recording › Warn when no sound comes in.
**Full drive** — with less than 500 MB free, the recording is stopped and saved.
Closing this window does not stop a recording. Closing the whole app asks first.
When the sound goes away (a cable, a USB sound card), the recording waits for it, up to a minute, and goes on in the same file. The gap is silence, so the length stays right. It never changes to another microphone by itself.
If the sound stays away longer, what was recorded is saved.
` },

};
