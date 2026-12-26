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
Untick what you don’t use. Everything is shown at first, except song lengths in the Songs list.
**Library panel (left side)** — the folders and the song list.
**Library folders section** — the list of your folders.
**Song list / search results** — the songs under the folders.
**Timeline panel (right side)** — what plays when. A narrow window has no room for it.
**Library list** — Favourites, Recently played, Most played, YouTube live channels, Add all, Rescan.
**Songs** — the media filter, folder names, format tags, song lengths, quick buttons, pre-listen buttons.
**Queue** — the YouTube button, the save / playlists / clear buttons and the ⋯ button.
**Player** — album art and each control of the player. Hiding Speed sets it to 1×. Hiding Sleep timer turns it off. Hiding the “Stop the music at a time” button removes its times.
**Panel divider** — the arrow between the library and the queue.
**Timeline** — its four parts, A to D.
**Top bar** — Recorder and Marker buttons, clock, song name, library button, mini player button, theme picker.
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
**Between songs** — play straight on (default), 2 to 30 seconds of silence, or a smooth fade of 3 to 8 seconds.
**Even out loudness (quiet and loud recordings play at a similar level)** — off at first.
**Minimize the main window when the mini player opens** — on at first.
**Announcement button — lowers the music to** — off at first. 10% to 50% of its volume, default 20%. Its key is A.

# YouTube
**YouTube live channels** — paste a channel’s live page (youtube.com/@name/live), type a name if you like, and press Add. A wrong link gives a message. You can move up, rename or remove each channel.
**Save folder** — where downloads go. Default: Music › BK Audio Player YouTube. Use Choose folder… or Open folder.
**Also on a NAS (or another folder)** — No (default), Copy, or Move. The other folder must be outside the save folder. If it can’t be reached, songs wait and are tried again every minute.
**Copy the songs already saved** — shown with Copy or Move. It does the same for old downloads. It reads “Move…” when Move is chosen. Not while a download runs.
**Download quality** — MP3 128 to 320 kbps, or the original sound (M4A). Default: MP3 192.
**Add the save folder to the library** — on at first.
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
**File name starts with** — up to 60 letters. Empty means “Recording”. The date and time are added. Signs that a file name can’t have become spaces.
**Choose folder…** — where recordings are saved. Default: Music › BK Audio Player recordings.
**Open the Recorder** — opens the Recorder window.
A change made while recording counts from the next recording.

# Running unattended
**Keep the computer awake** — No (default), Always, or Between two times of the day.
**From** — the start and end time, 05:00 to 22:00 at first. A later start runs over midnight. The same two times mean all day.
**Keep the screen on too** — off at first.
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
**Stop** — the music stops. Press Play for the next song.
**Wait, then continue** — silence, then the next song.
**For a length of time** — the wait, 4 minutes at first. At least 1 second.
**Until a time of day** — the wait ends at that time. If the song ends later, there is no wait.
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
**Stop at** — the time. The next full hour at first.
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

at: { title: 'Play at a specific time', text: `
Gives a song or a folder in the queue a time of day to play.

# What you can do
Set, change or cancel the time.

# The options
**Play it at** — the time. 10 minutes from now at first. A time already past today means tomorrow. An empty time gives a message.
**in 5 min, in 10 min, in 15 min, in 30 min, in 1 hour** — fill in the time for you.
**Cancel the set time** — it plays in its turn again. Shown only when a time is set.
**Cancel** — closes without changes.
**Save** — keeps the time (Enter does the same).
Until then the queue passes it over. It moves to where the queue will be at that time.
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
**Export to Excel…** — on Everything played. Choose the month, then where to save. It writes two CSV files: every line, and each song’s totals.
The newest lines are at the bottom. The screen shows recent lines only; older ones are in the files.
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
**Starts at** (default) — the songs start at this time.
**Ends at** — the songs finish at this time. The player adds up their lengths and starts them earlier. A 5-minute song that ends at 07:00 starts at 06:55. The time in the list shows the start. Not for a YouTube live.
**until** — optional, with Starts at: when the songs stop. A YouTube live needs it. A time before the start means the next day. The same time is refused.
**Add this time** — adds the time. A time still in the box is not saved without it.
**Every day, Today only, A date, Selected days** — when it plays.
**Sound card** — the player’s card stops the music for the schedule. Another card plays beside the music.
**Volume** — only for another card. 0 to 100, default 80.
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
**Start** — the time it begins, 07:00 at first.
**Stop after** — 1 to 1440 minutes, 60 at first. A wrong number gives a message.
**Stop at** — a time of day. A time before the start means the next day. The same time is refused.
**I stop it myself** — it records until you press Stop and save.
**Add this time** — adds it. The same start time replaces the old one.
**Every day, Today only, A date, Selected days** — the days.
**This recording schedule is on** — on at first.
**Cancel** — throws your changes away.
**Save** — keeps it. If no time was added yet, the one in the boxes is used. A missing date or day gives a message.
It uses the input, format and folder in Settings › Recording. If a recording is already running, it goes on and gets a marker.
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
The pin keeps this window with the player. Esc closes it.
A ~ means the length is not known yet, so about 4 minutes is used. ✂ means only part plays. Schedules are in amber.
With shuffle on, the songs to come are not known, so only the current song and schedules show.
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
**At a time of day** — a time already past means tomorrow.
**Set** — starts that timer. It is grey until there is a time.
**Turn it off** — removes the timer. Cancel closes without changes.
At the set time it saves without asking.
In the meters, red means too loud: turn the volume down.
Closing this window does not stop a recording. Closing the whole app asks first. If the input is unplugged, what was recorded is saved.
` },

};
